import {Router} from 'express';
import {Task,TaskUpdate} from '../models.js';
import {protect,adminOnly} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';
import {getTaskActivityMessage} from '../taskActivity.js';

const r=Router();
r.use(protect);
const projectMatch={client:{$type:7}};

r.get('/',asyncHandler(async(req,res)=>{
  const filter=req.user.role==='admin'?{}:{assignedTo:req.user._id};
  res.json(await Task.find(filter).populate({path:'project',match:projectMatch,populate:{path:'client',select:'companyName'}}).populate('assignedTo','name').sort({dueDate:1,createdAt:-1}));
}));

r.post('/',adminOnly,asyncHandler(async(req,res)=>{
  const {project,title,description,assignedTo,status,progress,dueDate}=req.body;
  const task=await Task.create({project,title,description,assignedTo:assignedTo||undefined,status,progress,dueDate});
  await TaskUpdate.create({
    task:task._id,
    employee:req.user._id,
    message:'Task created',
    status:task.status,
    progress:task.progress
  });
  res.status(201).json(task);
}));

r.patch('/:id',asyncHandler(async(req,res)=>{
  const task=await Task.findById(req.params.id);
  if(!task)return res.status(404).json({message:'Task not found'});
  const isAdmin=req.user.role==='admin';
  if(!isAdmin&&String(task.assignedTo)!==String(req.user._id))return res.status(403).json({message:'You can only update tasks assigned to you'});

  const changes=isAdmin
    ? (({project,title,description,assignedTo,status,progress,dueDate})=>({project,title,description,assignedTo,status,progress,dueDate}))(req.body)
    : (({status,progress})=>({status,progress}))(req.body);
  if(isAdmin&&changes.assignedTo==='')changes.assignedTo=null;
  if(changes.status==='completed')changes.progress=100;
  Object.entries(changes).forEach(([key,value])=>{if(value!==undefined)task[key]=value;});
  await task.save();

  const activityMessage=getTaskActivityMessage(req.body.message,changes);
  if(activityMessage){
    await TaskUpdate.create({task:task._id,employee:req.user._id,message:activityMessage,status:task.status,progress:task.progress});
  }
  await task.populate('assignedTo','name');
  await task.populate({path:'project',match:projectMatch,populate:{path:'client',select:'companyName'}});
  res.json(task);
}));

r.get('/:id/updates',asyncHandler(async(req,res)=>{
  const task=await Task.findById(req.params.id).select('_id assignedTo');
  if(!task)return res.status(404).json({message:'Task not found'});
  if(req.user.role!=='admin'&&String(task.assignedTo)!==String(req.user._id))return res.status(403).json({message:'You can only view updates for tasks assigned to you'});
  res.json(await TaskUpdate.find({task:task._id}).populate('employee','name').sort({createdAt:-1}));
}));

r.delete('/:id',adminOnly,asyncHandler(async(req,res)=>{
  const task=await Task.findById(req.params.id);
  if(!task)return res.status(404).json({message:'Task not found'});
  await TaskUpdate.deleteMany({task:task._id});
  await task.deleteOne();
  res.json({message:'Task deleted'});
}));

export default r;
