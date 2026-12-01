import jwt from 'jsonwebtoken';
import {User} from '../models.js';
export async function protect(req,res,next){try{const token=req.headers.authorization?.split(' ')[1];if(!token)return res.status(401).json({message:'Authentication required'});const decoded=jwt.verify(token,process.env.JWT_SECRET);req.user=await User.findById(decoded.id).select('-password');if(!req.user||!req.user.active)return res.status(401).json({message:'User account is inactive or no longer exists'});next();}catch{return res.status(401).json({message:'Invalid token'});}}
export function adminOnly(req,res,next){if(req.user?.role!=='admin')return res.status(403).json({message:'Admin access required'});next();}
