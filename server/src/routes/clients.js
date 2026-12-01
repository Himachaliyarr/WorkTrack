import {Router} from 'express';
import {Client,Project,Task,TaskUpdate} from '../models.js';
import {protect,adminOnly} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';

const r=Router();
r.use(protect);

r.get('/',asyncHandler(async(_req,res)=>{
  res.json(await Client.find().sort({createdAt:-1}));
}));

r.post('/',adminOnly,asyncHandler(async(req,res)=>{
  const {companyName,contactPerson,email,phone,notes}=req.body;
  res.status(201).json(await Client.create({companyName,contactPerson,email,phone,notes}));
}));

r.get('/:id',asyncHandler(async(req,res)=>{
  const client=await Client.findById(req.params.id);
  if(!client)return res.status(404).json({message:'Client not found'});
  const projects=await Project.find({client:client._id}).populate('plan');
  const tasks=await Task.find({project:{$in:projects.map(project=>project._id)}}).populate('assignedTo','name');
  const progress=tasks.length?Math.round(tasks.reduce((total,task)=>total+task.progress,0)/tasks.length):0;
  res.json({client,projects,tasks,progress});
}));

r.patch('/:id',adminOnly,asyncHandler(async(req,res)=>{
  const {companyName,contactPerson,email,phone,notes,active}=req.body;
  const client=await Client.findByIdAndUpdate(req.params.id,{companyName,contactPerson,email,phone,notes,active},{new:true,runValidators:true});
  if(!client)return res.status(404).json({message:'Client not found'});
  res.json(client);
}));

r.delete('/:id',adminOnly,asyncHandler(async(req,res)=>{
  const client=await Client.findById(req.params.id);
  if(!client)return res.status(404).json({message:'Client not found'});
  const projects=await Project.find({client:client._id}).select('_id');
  const projectIds=projects.map(project=>project._id);
  const tasks=await Task.find({project:{$in:projectIds}}).select('_id');
  await TaskUpdate.deleteMany({task:{$in:tasks.map(task=>task._id)}});
  await Task.deleteMany({project:{$in:projectIds}});
  await Project.deleteMany({_id:{$in:projectIds}});
  await client.deleteOne();
  res.json({message:'Client deleted'});
}));

export default r;
