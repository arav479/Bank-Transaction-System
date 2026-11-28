const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")


async function authMiddleware(req,res,next){

    const token = req.cookies.token || req.headers.Authorisation?.split(" ")[1]

    if(!token){
        return res.status(401).json({
            token:token,
            message:"Unauthorised! missing access token"
        })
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

module.exports = {
    authMiddleware
}