const mongoose = require('mongoose');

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
    }
},{
    timestamps:true
})
accountSchema.index({user:1,status:1})
const accountModel = mongoose.model('Account', accountSchema);

module.exports = accountModel;