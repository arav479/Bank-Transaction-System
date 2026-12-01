const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    email:{
        type:String,
        required:[true,"Please enter an email"],
        unique:[true,"Email already exists"],
        trim:true,
        lowercase:true,
        match:[/^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/,"Please enter a valid email"]
    },
    name:{
        type:String,
        required:[true,"Please enter a name"],
        trim:true,
    },
    password:{
        type:String,
        required:[true,"Please enter a password"],
        minlength:[6,"Password must be at least 6 characters long"],
        select:false
    },
    systemUser:{
        type:Boolean,
        default:false,
        immutable:true
    }
},{timestamps:true});

userSchema.pre('save',async function(next){
    if(!this.isModified('password')){
        return
    }
    const hash = await bcrypt.hash(this.password,10);
    this.password = hash;
    return
});

userSchema.methods.comparePassword = async function(password){
    return await bcrypt.compare(password,this.password);
}

module.exports = mongoose.model('User',userSchema);

