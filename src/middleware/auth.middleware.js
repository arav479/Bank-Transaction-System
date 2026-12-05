const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")


async function authMiddleware(req,res,next){

    const authHeader = req.headers.authorization
    const token = req.cookies?.token || authHeader?.split(" ")[1]

    if(!token){
        return res.status(401).json({

            message:"Unauthorised! missing access token"
        })
    }
    const isBlacklisted = await tokenBlacklistModel.findOne({ token: token });
    if (isBlacklisted) {
        return res.status(401).json({
            message: "Unauthorised! Token is blacklisted"
        });
    }
    try{
         const decoded = jwt.verify(token,process.env.JWT_SECRET)
         const user = await userModel.findById(decoded.userId).select("-password")
         if(!user){
            return res.status(401).json({
            token:token,
            message:"Unauthorised! missing access token"
        })
         }
         req.user = user
         return next()
    }catch(err){
        return res.status(401).json({
            message:`"Unauthorised! missing access token ${err}"`
        })
    }

}
async function authSystemUserMiddleware(req,res,next){
    header  = req.headers.authorization
    const token  = req.cookies?.token || header?.split(" ")[1]
    if(!token){
        return res.status(401).json({
            message:"Unauthorised! missing access token"
        })
    }
    try{
        const decoded = jwt.verify(token,process.env.JWT_SECRET)
        const user = await userModel.findById(decoded.userId).select("+systemUser")

        if(!user.systemUser){
            return res.status(401).json({
                message:"Can't authenticate user"
            })
        
        }
        req.user = user
        return next()
    }catch(err){
        return res.status(401).json({
            message : `Error in authentication${err}`
        })
    }

}
module.exports = {
    authMiddleware,
    authSystemUserMiddleware
}
