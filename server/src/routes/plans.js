import {Router} from 'express';
import {Plan,Project} from '../models.js';
import {protect,adminOnly} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';

const r=Router();
r.use(protect);

r.get('/',asyncHandler(async(_req,res)=>{
  res.json(await Plan.find().sort({name:1}));
}));

r.post('/',adminOnly,asyncHandler(async(req,res)=>{
  const {name,price,description,features}=req.body;
  res.status(201).json(await Plan.create({name,price,description,features}));
}));

r.patch('/:id',adminOnly,asyncHandler(async(req,res)=>{
  const {name,price,description,features}=req.body;
  const plan=await Plan.findByIdAndUpdate(req.params.id,{name,price,description,features},{new:true,runValidators:true});
  if(!plan)return res.status(404).json({message:'Plan not found'});
  res.json(plan);
}));

r.delete('/:id',adminOnly,asyncHandler(async(req,res)=>{
  const plan=await Plan.findById(req.params.id);
  if(!plan)return res.status(404).json({message:'Plan not found'});
  await Project.updateMany({plan:plan._id},{$unset:{plan:1}});
  await plan.deleteOne();
  res.json({message:'Plan deleted'});
}));

export default r;
