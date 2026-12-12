# Bank Transaction System

A backend for a simple banking system, built with Node.js, Express and MongoDB. Users can register, open accounts and send money between accounts. The ledger is the source of truth: every balance is calculated from it, and transfers are atomic, idempotent and recorded as double entries.

## Features

- **JWT authentication**: you get a token when you register or log in, sent both as a cookie and in the response body. Protected routes accept either the cookie or an `Authorization: Bearer <token>` header.
- **Password hashing**: passwords are hashed with bcrypt and are never included in query results by default.
- **Logout with token blacklist**: logging out blacklists the token, so it stops working right away. Blacklist entries are deleted automatically by a TTL index after 3 days, the same time it takes a token to expire.
- **Multiple accounts per user**: each account has a status (`ACTIVE`, `FROZEN` or `CLOSED`) and a currency, which defaults to INR.
- **Double-entry ledger**: every transfer writes a `DEBIT` entry for the sender and a `CREDIT` entry for the receiver. Ledger entries can't be changed: updates and deletes are blocked at the schema level.
- **Balance from the ledger**: an account's balance is total credits minus total debits, calculated with an aggregation pipeline.
- **Idempotent transfers**: each transfer must include a unique `idempotencyKey`. Sending the same key again returns the existing transaction and doesn't move money a second time.
- **Atomic transfers**: the transaction record, both ledger entries and the status change all run in one MongoDB session. If any step fails, everything is rolled back.
- **Account locking**: while a transfer is running, the sender's account is locked, so two transfers from the same account can't run at once.
- **Email notifications**: users get emails on registration and when a transfer succeeds or fails. Emails are sent by Nodemailer through Gmail with OAuth2.
- **System funding**: a special system user can put initial funds into any account. The money comes from the system user's own account, so the ledger stays balanced.

## Tech stack

| Layer    | Tool                                   |
| -------- | -------------------------------------- |
| Runtime  | Node.js                                |
| Server   | Express 5                              |
| Database | MongoDB Atlas, Mongoose                |
| Auth     | jsonwebtoken, bcryptjs, cookie-parser  |
| Email    | Nodemailer (Gmail OAuth2)              |

## Project structure

```
src/
├── app.js                  # Express app, middleware and route mounting
├── server.js               # Entry point: connects DB, starts server on port 3000
├── config/
│   └── db.js               # MongoDB connection
├── controllers/
│   ├── auth.controller.js
│   ├── accounts.controller.js
│   └── transaction.controller.js
├── middleware/
│   └── auth.middleware.js  # authMiddleware, authSystemUserMiddleware
├── models/
│   ├── user.model.js
│   ├── account.model.js    # includes getBalance() from the ledger
│   ├── transaction.model.js
│   ├── ledger.model.js     # immutable DEBIT/CREDIT entries
│   └── blacklist.model.js  # revoked tokens with TTL
├── routes/
│   ├── auth.routes.js
│   ├── account.routes.js
│   └── transaction.routes.js
└── services/
    └── email.service.js
```

## Getting started

### Prerequisites

- Node.js 18 or later
- A MongoDB Atlas cluster. Transactions need a replica set, and every Atlas cluster is one.
- A Google Cloud OAuth2 client with a refresh token for the Gmail account that sends the emails

### Installation

```bash
git clone <your-repo-url>
cd "Bank Transaction System"
npm install
```

### Environment variables

Create a `.env` file in the project root:

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/<db>
JWT_SECRET=<a long random string>

EMAIL_USER=<sender gmail address>
CLIENT_ID=<google oauth client id>
CLIENT_SECRET=<google oauth client secret>
REFRESH_TOKEN=<google oauth refresh token>
```

### Run

```bash
npm run dev     # with nodemon
npm start       # plain node
```

The server starts at `http://localhost:3000`.

## API reference

The base URL is `http://localhost:3000`. Routes marked 🔒 need a valid token, sent as a cookie or a Bearer header.

### Auth: `/api/auth`

| Method | Endpoint    | Description                                  |
| ------ | ----------- | -------------------------------------------- |
| POST   | `/register` | Create a user, return a token, send welcome email |
| POST   | `/login`    | Log in and return a token                    |
| POST   | `/logout`   | Clear the cookie and blacklist the token     |

**Register**

```json
POST /api/auth/register
{
  "name": "Aravind",
  "email": "aravind@example.com",
  "password": "secret123"
}
```

**Login**

```json
POST /api/auth/login
{
  "email": "aravind@example.com",
  "password": "secret123"
}
```

Response for both requests:

```json
{
  "user": { "_id": "...", "email": "aravind@example.com", "name": "Aravind" },
  "token": "<jwt>"
}
```

### Accounts: `/api/account`

| Method | Endpoint               | Description                          |
| ------ | ---------------------- | ------------------------------------ |
| POST   | `/` 🔒                 | Open a new account for the user      |
| GET    | `/accounts` 🔒         | List all accounts of the user        |
| GET    | `/balance/:accountId` 🔒 | Get the balance, calculated from the ledger |

### Transactions: `/api/transaction`

| Method | Endpoint                 | Description                                |
| ------ | ------------------------ | ------------------------------------------ |
| POST   | `/` 🔒                   | Transfer money between two accounts        |
| POST   | `/system/initialFunds` 🔒 | Add initial funds to an account (system user only) |

**Transfer**

```json
POST /api/transaction
{
  "fromAccount": "<accountId owned by the user>",
  "toAccount": "<destination accountId>",
  "amount": 500,
  "idempotencyKey": "b3f1c2e0-6a1d-4c8e-9f2a-1e7d5c4b3a21"
}
```

Create a new idempotency key (a UUID, for example) for each new transfer. To retry a transfer safely, send the same key again.

**Initial funds (system user)**

```json
POST /api/transaction/system/initialFunds
{
  "toAccount": "<accountId>",
  "amount": 10000,
  "idempotencyKey": "<unique key>"
}
```

## How a transfer works

1. Check that all fields are present, both accounts exist and the sender owns `fromAccount`.
2. Look up the idempotency key. If a transaction with that key already exists, return it and stop.
3. Check that both accounts are `ACTIVE`.
4. Start a MongoDB session and lock the sender's account.
5. Calculate the sender's balance from the ledger and reject the transfer if there isn't enough money.
6. Create the transaction with status `PENDING`.
7. Write the `DEBIT` ledger entry.
8. Write the `CREDIT` ledger entry.
9. Mark the transaction `COMPLETED`, unlock the account and commit.
10. Email the sender that the transfer succeeded. If any step fails, the session is aborted, nothing is saved and the sender gets a failure email.

## Data model

- **User**: `name`, `email` (unique), `password` (hashed, hidden), `systemUser` (immutable)
- **Account**: `user`, `status`, `currency`, `locked`
- **Transaction**: `fromAccount`, `toAccount`, `amount`, `status` (`PENDING` / `COMPLETED` / `FAILED` / `REVERSED`), `idempotencyKey` (unique)
- **Ledger**: `account`, `transaction`, `amount`, `type` (`CREDIT` / `DEBIT`). Entries can't be changed after they're written, and each account–transaction pair can appear only once.
- **TokenBlacklist**: `token` (unique), `blackListedAt` (TTL index, 3 days)

## Setting up a system user

The `systemUser` flag can't be changed through the API. To set one up:

1. Register a normal user.
2. Set `systemUser: true` on that user directly in MongoDB.
3. Log in as that user and open an account. Initial funds are taken from this account.

## Testing

All endpoints were tested manually with Postman. Automated tests haven't been added yet.

## Roadmap

- Automated tests (Jest + Supertest)
- Request validation and rate limiting
- Transaction history endpoint
- Splitting auth, accounts and transactions into separate services

## License

ISC
