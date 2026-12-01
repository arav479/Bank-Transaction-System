const mongoose = require("mongoose")

const ledgerSchema = new mongoose.Schema({
    account:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Account",
        required:[true,"Ledger must be associate with account"],
        index:true  ,
        immutable:true
    },
    amount:{
        type:Number,
        required:[true,"Amount to be given for the ledger"],
        immutable:true
    },
    transaction:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Transaction",
        required:[true,"Ledger must be associate with transaction"],
        index:true,
        immutable:true

    },
    type:{
        type:String,
        enum:["CREDIT","DEBIT"],
        required:[true,"Ledger must have a type"],
        immutable:true

    }
},{
    timestamps:true
})
ledgerSchema.index({account:1,transaction:1},{unique:true})
function preventledegerChange(){
    throw new Error("Ledger is immutable and cannot be changed")
}
ledgerSchema.pre('remove',preventledegerChange)
ledgerSchema.pre('update',preventledegerChange)
ledgerSchema.pre('updateOne',preventledegerChange)
ledgerSchema.pre('updateMany',preventledegerChange)
ledgerSchema.pre('findOneAndUpdate',preventledegerChange)
ledgerSchema.pre('findByIdAndUpdate',preventledegerChange)
ledgerSchema.pre('deleteOne',preventledegerChange)
ledgerSchema.pre('deleteMany',preventledegerChange)
ledgerSchema.pre('findOneAndDelete',preventledegerChange)
ledgerSchema.pre('insertMany',preventledegerChange)
ledgerSchema.pre('insertOne',preventledegerChange)

    
const Ledger = mongoose.model("Ledger",ledgerSchema)

module.exports = Ledger
