import {Router} from 'express';
import {Client,Project,Task,TaskUpdate} from '../models.js';
import {protect,adminOnly} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';
import {buildProjectReadFilter} from '../policies/projectAccess.js';
import {isValidProjectClientId} from '../projectValidation.js';

const r=Router();
r.use(protect);
const populateProject=query=>query.populate('client','companyName').populate('plan');
const withValidClientReference=filter=>Object.keys(filter).length
  ?{$and:[filter,{client:{$type:7}}]}
  :{client:{$type:7}};

r.get('/',asyncHandler(async(req,res)=>{
  const assignedClientIds=req.user.role==='admin'
    ?[]
    :await Client.find({accountManager:req.user._id}).distinct('_id');
  const filter=withValidClientReference(buildProjectReadFilter(req.user,assignedClientIds));
  res.json(await populateProject(Project.find(filter).sort({createdAt:-1})));
}));

r.post('/',adminOnly,asyncHandler(async(req,res)=>{
  const {client,plan,title,description,startDate,deadline,status}=req.body;
  if(!isValidProjectClientId(client)){
    return res.status(400).json({message:'Select a valid client for this project'});
  }
  const linkedClient=await Client.findById(client).select('_id active');
  if(!linkedClient){
    return res.status(404).json({message:'Client not found'});
  }
  if(linkedClient.active===false){
    return res.status(400).json({message:'Select an active client for this project'});
  }
  res.status(201).json(await Project.create({client,plan:plan||undefined,title,description,startDate,deadline,status}));
}));

r.get('/:id',asyncHandler(async(req,res)=>{
  const assignedClientIds=req.user.role==='admin'
    ?[]
    :await Client.find({accountManager:req.user._id}).distinct('_id');
  const filter=withValidClientReference(buildProjectReadFilter(req.user,assignedClientIds,req.params.id));
  const project=await populateProject(Project.findOne(filter));
  if(!project)return res.status(404).json({message:'Project not found'});
  res.json(project);
}));

r.patch('/:id',adminOnly,asyncHandler(async(req,res)=>{
  const {client,plan,title,description,startDate,deadline,status}=req.body;
  const update={title,description,startDate,deadline,status};
  if(client!==undefined){
    if(!isValidProjectClientId(client)){
      return res.status(400).json({message:'Select a valid client for this project'});
    }
    if(!await Client.exists({_id:client})){
      return res.status(404).json({message:'Client not found'});
    }
    update.client=client;
  }
  if(plan!==undefined)update.plan=plan||null;
  const project=await Project.findOneAndUpdate(withValidClientReference({_id:req.params.id}),update,{new:true,runValidators:true});
  if(!project)return res.status(404).json({message:'Project not found'});
  res.json(project);
}));

r.delete('/:id',adminOnly,asyncHandler(async(req,res)=>{
  const project=await Project.findOne(withValidClientReference({_id:req.params.id}));
  if(!project)return res.status(404).json({message:'Project not found'});
  const tasks=await Task.find({project:project._id}).select('_id');
  await TaskUpdate.deleteMany({task:{$in:tasks.map(task=>task._id)}});
  await Task.deleteMany({project:project._id});
  await project.deleteOne();
  res.json({message:'Project deleted'});
}));

export default r;
