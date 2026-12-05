const mongoose = require('mongoose');
const tokenBlacklistSchema = new mongoose.Schema({
    token: {
    type: String,
    required: [true, "Token is required to blacklist"],
    unique: [true, "Token is already blacklisted"]
    },
    blackListedAt:{
        type:Date,
        default:Date.now
    }
},{
    timestamps:true
})

tokenBlacklistSchema.index(
    { blacklistedAt: 1 },
    {
        expireAfterSeconds: 60 * 60 * 24 * 3
    }
);
const tokenBlacklistModel = mongoose.model('TokenBlacklist', tokenBlacklistSchema);
    
module.exports = tokenBlacklistModel;