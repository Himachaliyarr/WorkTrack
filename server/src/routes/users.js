import {Router} from 'express';
import bcrypt from 'bcryptjs';
import {User} from '../models.js';
import {protect,adminOnly} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';

const r=Router();
r.use(protect,adminOnly);

r.get('/',asyncHandler(async(_req,res)=>{
  res.json(await User.find({role:'employee'}).select('-password').sort({name:1}));
}));

r.post('/',asyncHandler(async(req,res)=>{
  const name=req.body.name?.trim();
  const email=req.body.email?.trim().toLowerCase();
  const password=req.body.password;
  if(!name||!email||!password||password.length<8)return res.status(400).json({message:'Name, email and password (8+ characters) required'});
  const user=await User.create({name,email,password:await bcrypt.hash(password,10),role:'employee'});
  res.status(201).json({id:user._id,name:user.name,email:user.email,role:user.role,active:user.active});
}));

r.patch('/:id',asyncHandler(async(req,res)=>{
  const {name,active}=req.body;
  const update={};
  if(name!==undefined)update.name=name.trim();
  if(active!==undefined)update.active=active;
  const user=await User.findOneAndUpdate({_id:req.params.id,role:'employee'},update,{new:true,runValidators:true}).select('-password');
  if(!user)return res.status(404).json({message:'Employee not found'});
  res.json(user);
}));

export default r;
