import {Router} from 'express';
import {Client,Project,Task,TaskUpdate,User} from '../models.js';
import {protect,adminOnly} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';
import {buildClientReadFilter} from '../policies/clientAccess.js';

const r=Router();
r.use(protect);

function validQuotationUrl(workflow){
  if(!workflow?.quotationUrl)return true;
  try{
    const protocol=new URL(workflow.quotationUrl).protocol;
    return protocol==='http:'||protocol==='https:';
  }catch{return false}
}

r.get('/',asyncHandler(async(req,res)=>{
  res.json(await Client.find(buildClientReadFilter(req.user)).populate('accountManager','name').sort({createdAt:-1}));
}));

r.post('/',adminOnly,asyncHandler(async(req,res)=>{
  const {companyName,contactPerson,email,phone,notes,accountManager,scope,workflow}=req.body;
  if(!validQuotationUrl(workflow)){
    return res.status(400).json({message:'Quotation URL must use HTTP or HTTPS'});
  }
  if(accountManager&&!await User.exists({_id:accountManager,role:'employee',active:true})){
    return res.status(400).json({message:'Account manager must be an active employee'});
  }
  const client=await Client.create({companyName,contactPerson,email,phone,notes,accountManager:accountManager||undefined,scope,workflow});
  await client.populate('accountManager','name');
  res.status(201).json(client);
}));

r.get('/:id',asyncHandler(async(req,res)=>{
  const client=await Client.findOne(buildClientReadFilter(req.user,req.params.id));
  if(!client)return res.status(404).json({message:'Client not found'});
  const projects=await Project.find({client:client._id}).populate('plan');
  const tasks=await Task.find({project:{$in:projects.map(project=>project._id)}}).populate('assignedTo','name');
  const progress=tasks.length?Math.round(tasks.reduce((total,task)=>total+task.progress,0)/tasks.length):0;
  res.json({client,projects,tasks,progress});
}));

r.patch('/:id',adminOnly,asyncHandler(async(req,res)=>{
  const {companyName,contactPerson,email,phone,notes,active,accountManager,scope,workflow}=req.body;
  if(!validQuotationUrl(workflow)){
    return res.status(400).json({message:'Quotation URL must use HTTP or HTTPS'});
  }
  if(accountManager&&!await User.exists({_id:accountManager,role:'employee',active:true})){
    return res.status(400).json({message:'Account manager must be an active employee'});
  }
  const update={companyName,contactPerson,email,phone,notes,active};
  if(accountManager!==undefined)update.accountManager=accountManager||null;
  if(scope!==undefined)update.scope=scope;
  if(workflow!==undefined)update.workflow=workflow;
  const client=await Client.findByIdAndUpdate(req.params.id,update,{new:true,runValidators:true}).populate('accountManager','name');
  if(!client)return res.status(404).json({message:'Client not found'});
  res.json(client);
}));

r.delete('/:id',adminOnly,asyncHandler(async(req,res)=>{
  const client=await Client.findByIdAndUpdate(req.params.id,{active:false},{new:true,runValidators:true});
  if(!client)return res.status(404).json({message:'Client not found'});
  res.json({message:'Client archived'});
}));

export default r;
