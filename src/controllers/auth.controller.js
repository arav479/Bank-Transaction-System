const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const emailService = require("../services/email.service")
const tokenBlacklistModel = require("../models/blacklist.model")
/**
*    -Register controller
*   -POST /api/auth/register
*/

async  function userRegisterController(req,res){
   const {email,name,password} = req.body

   const isExsist = await userModel.findOne({email:email})
   if(isExsist){
    return res.status(422).json({
        message:"Email already exists",
        status:"failed"
    })
   }
   const user = await userModel.create({
    email:email,
    name:name,
    password:password
   })
   const token = jwt.sign({userId:user._id},process.env.JWT_SECRET,{expiresIn:"3d"})
   res.cookie("token",token)
   res.status(201).json({ 
    user:{ 
        _id : user._id,
        email:user.email,
        name:user.name
     },
     token
    })
    await emailService.sendUserRegistrationMail(user.email,user.name)

}
async function userLoginController(req,res){
    const {email,password}= req.body

    const user = await userModel.findOne({email}).select('+password')

    if(!user){
        return res.status(401).json({
            message:"Invalid email or password",
            status:"failed"
        })
    }
    const isMatch = await user.comparePassword(password)
    if(!isMatch){
        return res.status(401).json({
            message:"Invalid email or password",
            status:"failed"
        })
    }
    const token = jwt.sign({userId:user._id},process.env.JWT_SECRET,{expiresIn:"3d"})
    res.cookie("token",token)
    res.status(200).json({
        user:{
            _id:user._id,
            email:user.email,
            name:user.name  },
        token
    }) 
}
async function userLogoutController(req,res){
    header  = req.headers.authorization
    const token  = req.cookies?.token || header?.split(" ")[1]
    if(!token){
        return res.status(200).json({
            message:"User already logged out"
        })
    }
    res.clearCookie("token")
    await tokenBlacklistModel.create({token:token})
    return res.status(200).json({
        message:"User logged out successfully"
    })
}
module.exports = {
    userRegisterController,
    userLoginController,
    userLogoutController
}