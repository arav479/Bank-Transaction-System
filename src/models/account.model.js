const mongoose = require('mongoose');
const ledgerModel = require('./ledger.model');

const accountSchema = new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:[true,"Please provide a user"]
    },
    status:{
        type:String,
        enum:["ACTIVE","FROZEN","CLOSED"],
        default:"ACTIVE"
    },
    currency:{
        type:String,
        required:[true,"Please provide a currency"],
        default:"INR"
    }, 
    balance:{
        type:Number,
        required:[true,"Please provide a balance"],
        default:0
    },
    locked:{
        type:Boolean,
        default:false
    }
},{
    timestamps:true
})
accountSchema.index({user:1,status:1})
accountSchema.methods.getBalance = async function(session = null){
    const balanceData = await ledgerModel.aggregate([
        { $match: { account: this._id } },
        {
            $group:{
                _id:null,
                totalDebit:{
                    $sum:{
                        $cond:[{ $eq: ["$type", "DEBIT"] }, "$amount", 0]
                    }
                },
                totalCredit:{
                    $sum:{
                        $cond:[{ $eq: ["$type", "CREDIT"] }, "$amount", 0]
                    }
                }
            }
        },
        {
                $project:{
                    balance:{ $subtract:["$totalCredit","$totalDebit"] }
                }
        }
    ]).session(session)
    if (balanceData.length === 0) {
        return 0
    }
    return balanceData[0].balance

}
const accountModel = mongoose.model('Account', accountSchema);

module.exports = accountModel;