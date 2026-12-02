import {Router} from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {User} from '../models.js';
import {protect} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';

const r=Router();

function publicUser(user) {
  return {id:user._id,name:user.name,email:user.email,role:user.role,active:user.active};
}

r.post('/register',asyncHandler(async(req,res)=>{
  if(process.env.NODE_ENV==='production'||process.env.ALLOW_PUBLIC_REGISTRATION!=='true'){
    return res.status(403).json({message:'Public registration is disabled'});
  }
  const name=req.body.name?.trim();
  const email=req.body.email?.trim().toLowerCase();
  const password=req.body.password;
  if(!name||!email||!password||password.length<8)return res.status(400).json({message:'Name, email and password (8+ characters) required'});
  const user=await User.create({name,email,password:await bcrypt.hash(password,10),role:'employee'});
  res.status(201).json({token:jwt.sign({id:user._id},process.env.JWT_SECRET,{expiresIn:'7d'}),user:publicUser(user)});
}));

r.post('/login',asyncHandler(async(req,res)=>{
  const email=req.body.email?.trim().toLowerCase();
  const user=await User.findOne({email});
  if(!user||!user.active||!await bcrypt.compare(req.body.password||'',user.password))return res.status(401).json({message:'Invalid credentials'});
  res.json({token:jwt.sign({id:user._id},process.env.JWT_SECRET,{expiresIn:'7d'}),user:publicUser(user)});
}));

r.get('/me',protect,asyncHandler(async(req,res)=>{
  res.json(publicUser(req.user));
}));

r.patch('/me',protect,asyncHandler(async(req,res)=>{
  const user=await User.findById(req.user._id);
  if(!user)return res.status(404).json({message:'User not found'});
  const name=req.body.name?.trim();
  if(name)user.name=name;
  if(req.body.newPassword){
    if(!req.body.currentPassword||!await bcrypt.compare(req.body.currentPassword,user.password))return res.status(400).json({message:'Current password is incorrect'});
    if(req.body.newPassword.length<8)return res.status(400).json({message:'New password must be at least 8 characters'});
    user.password=await bcrypt.hash(req.body.newPassword,10);
  }
  await user.save();
  res.json(publicUser(user));
}));

export default r;
