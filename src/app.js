const express = require('express');
const cookieParser = require('cookie-parser');
const authRouter = require('./routes/auth.routes');
const newAccountRouter = require("./routes/account.routes.js")
const transactionRouter = require("./routes/transaction.routes.js")
const app = express();


app.use(express.json())
app.get("/",(req,res)=>{
    res.send("Welcome to the Banking API");
})
app.use(cookieParser());
app.use("/api/auth", authRouter);
app.use("/api/account",newAccountRouter);
app.use("/api/transaction",transactionRouter);
module.exports = app;