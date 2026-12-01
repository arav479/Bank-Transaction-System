const transactionModel = require('../models/transaction.model');    
const ledgerModel = require('../models/ledger.model');
const userModel = require('../models/user.model');
const mongoose = require('mongoose')
const emailService = require('../services/email.service');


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

    const fromAccount  = await userModel.findOne({
        systemUser : true,
        user:req.user_id
    })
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

    const {fromAccount,toAccount,amount,idempotencyKey} = req.body;
    
    
}

module.exports  = {
    createInitialFundsTransaction,
    createTransaction
}
