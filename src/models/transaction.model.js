const mongoose = require("mongoose")

const transactionSchema = new mongoose.Schema({
    fromAccount:{
        type:mongoose.Schema.type.ObjectId,
        ref:"account",
        required:[true,"Transaction must be associate with from account"],
        index:true

    },
    toAccount:{
        type:mongoose.Schema.type.ObjectId,
        ref:"account",
        required:[true,"Transaction must be associate with from account"],
        index:true
    },
    status:{
        type:String,
        enum:["PENDING","COMPLETED","FAILED","REVERSED"],
        default:"PENDING"
    },
    amount:{
        type:Number,
        required:[true,"Amount to be given for the transaction"],
        min:[0,"Amount must be greater than 0"]
    },
    idempotencyKey:{
        type:String,
        required:[true,"Idempotency key is required for transaction"],
        unique:true,
        index:true
    }
},{
    timestamps:true
})

const Transaction = mongoose.model("Transaction",transactionSchema)

module.exports = Transaction