const transactionModel = require('../models/transaction.model');    
const ledgerModel = require('../models/ledger.model');
const userModel = require('../models/user.model');
const mongoose = require('mongoose')
const emailService = require('../services/email.service');
const accountModel = require('../models/account.model');


/**
 * - create new transaction
    * THE 10-STEP TRANSFER FLOW:
    * 1. Validate request
    * 2. Validate idempotency key
    * 3. Check account status
    * 4. Derive sender balance from ledger
    * 5. Create transaction (PENDING)
    * 6. Create DEBIT ledger entry
    * 7. Create CREDIT ledger entry
    * 8. Mark transaction COMPLETED
    * 9. Commit MongoDB session
    * 10. Send email notification
*/

async function createInitialFundsTransaction(req,res){
    
    const {toAccount,amount,idempotencyKey} = req.body
    console.log("req.body",req.body)
    if (!toAccount || !amount || !idempotencyKey){
        return res.status(401).json({
            message :"to Account , amount ,idempotency key are required"
        })
    }
    if (!req.user.systemUser) return res.status(403).json({
        message :"You are not authorized to perform this action"
    })
    const fromAccount = await accountModel.findOne({ user: req.user._id })
    console.log("fromAccount",fromAccount)
    if(!fromAccount){
        return res.status(401).json({
            message :"System Account is required"
        })
    }
    const session = await mongoose.startSession()
    session.startTransaction()
    let transaction;
    try{
     [transaction] = await transactionModel.create([{
        fromAccount:fromAccount._id,
        toAccount:toAccount,
        amount:amount,
        idempotencyKey:idempotencyKey,
        status:"PENDING"
    }],{session}) 
    const debitLedgerEntry = await ledgerModel.create([{
        account:fromAccount._id,
        amount:amount,
        type:"DEBIT",
        transaction:transaction._id
    }],{session})

    const creditLedgerEntry = await ledgerModel.create([{
        account:toAccount,
        amount:amount,
        type:"CREDIT",
        transaction:transaction._id
    }],{session})

    transaction.status = "COMPLETED"
    
    await transaction.save({session})
    await session.commitTransaction()
    }catch(err){
        session.abortTransaction()
        return res.status(500).json({
            message : err.message
        })
    }
    finally{
        session.endSession()
    }

    return res.status(201).json({
        message : "Initial fund transfer transaction is completed",
        transaction:transaction
    })
    
    
}
async function createTransaction(req, res) {

    /**
     * 1. Validate request
    */
    const {fromAccount,toAccount,amount,idempotencyKey} = req.body;
    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: "fromAccount, toAccount, amount, and idempotencyKey are required"
        });
    }
    
    const fromUserAccount  = await accountModel.findOne({
        _id: fromAccount
    })
    const toUserAccount  = await accountModel.findOne({
        _id: toAccount
    })
    
    if (!fromUserAccount || !toUserAccount) {
        return res.status(400).json({
            message: " fromAccount or toAccount not exist"
        });
    }
    if  (fromUserAccount.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({
            message: "You are not authorized to perform this transaction"
        });
    }

    /**
     * 2. Validate idempotency key
    */
    const isTransactionAlreadyExists  = await transactionModel.findOne({idempotencyKey: idempotencyKey})
    if (isTransactionAlreadyExists) {
        if (isTransactionAlreadyExists.status === "COMPLETED") {    
            return res.status(200).json({
                message: "Transaction with this idempotency key already exists",
                transaction: isTransactionAlreadyExists
            });
        }
        if(isTransactionAlreadyExists.status === "PENDING"){
            return res.status(200).json({
                message : "Transaction is still pending, please wait for it to complete",
                transaction : isTransactionAlreadyExists
            })
        }
        if(isTransactionAlreadyExists.status === "FAILED"){
            return res.status(500).json({
                message : "Transaction with this idempotency key has failed, please try again",
                transaction : isTransactionAlreadyExists
            })
        }
        if(isTransactionAlreadyExists.status === "REVERSED"){
            return res.status(500).json({
                message : "Transaction with this idempotency key has been reversed, please try again",
                transaction : isTransactionAlreadyExists
            })
        }
    }
    /**
     * 3. Check account status
    */
    if(fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE"){
        return res.status(400).json({
            message: "fromAccount or toAccount is not active"
        });
    }
    
    
    const session = await mongoose.startSession()
    session.startTransaction() 
    let transaction;

    try {
       const locked = await accountModel.updateOne({
            _id: fromAccount,
            locked:{$ne:true}
       },{
            $set:{
                locked:true
            }
       },{session}) 
        if (locked.modifiedCount !== 1) {
            throw new Error("Account is already busy with other transaction");
        }
        /**
        * 4. Derive sender balance from ledger
        */
        const fromAccountBalance = await fromUserAccount.getBalance(session)
        if (fromAccountBalance < amount) {
        return res.status(400).json({
            message: `Insufficient balance in fromAccount current balance ${fromAccountBalance} and requested amount ${amount}`
        });
    }
         /**
            * 5. Create transaction (PENDING)
        */
        [transaction] = await transactionModel.create([{
            fromAccount: fromAccount,
            toAccount: toAccount,
            amount: amount,
            idempotencyKey: idempotencyKey,
            status: "PENDING"
        }],{session})
        /**
         * 6. Create DEBIT ledger entry
         * 7. Create CREDIT ledger entry
        */
        const debitLedgerEntry = await ledgerModel.create([{
            account: fromAccount,
            amount: amount,
            type: "DEBIT",
            transaction: transaction._id
        }],{session});
        const creditLedgerEntry = await ledgerModel.create([{
            account: toAccount,
            amount: amount,
            type: "CREDIT",
            transaction: transaction._id
        }],{session});
        /**
         * 8. Mark transaction COMPLETED
        */
        transaction.status = "COMPLETED"    
        /**
         * 9. Commit MongoDB session
        */
        await accountModel.updateOne(
            { _id: fromAccount }, 
            { $set: {
                 locked: false 
                } 
            }, { session })
        await transaction.save({session});
        await session.commitTransaction()
    } catch (error) {
        await session.abortTransaction();
        /**
         * 10. Send failure email notification
        */
        emailService.sendTransactionfailNotificationMail(req.user.email, req.user.name, amount, toAccount)
        return res.status(500).json({
            message: error.message
        });
    }finally{
        await session.endSession();
    }
    /**
    * 10. Send success email notification
    */
    emailService.sendTransactionNotificationMail(req.user.email, req.user.name, amount, toAccount)
    return res.status(201).json({
        message: "Transaction created successfully",
        transaction: transaction
    });

    }
module.exports  = {
    createInitialFundsTransaction,
    createTransaction
}
