import {Router} from 'express';
import {Client,MarketingWorkflow,Project} from '../models.js';
import {protect,adminOnly} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';
import {createWorkflowItems} from '../workflowChecklist.js';
import {createWorkflowDeliverables,updateWorkflowDeliverables} from '../workflowDeliverables.js';
import {filterValidProjectClientIds} from '../projectValidation.js';

const r=Router();
r.use(protect);
const workflowPopulate=query=>query
  .populate('client','companyName contactPerson phone scope accountManager workflow')
  .populate('accountManager','name')
  .populate('finalReview.preparedBy','name')
  .populate('finalReview.reviewedBy','name');

r.get('/',asyncHandler(async(req,res)=>{
  const filter={};
  if(req.user.role!=='admin'){
    const assignedClients=await Client.find({accountManager:req.user._id}).distinct('_id');
    filter.client={$in:assignedClients};
  }
  const workflows=await workflowPopulate(MarketingWorkflow.find(filter).sort({reportingMonth:-1,updatedAt:-1}));
  const clientIds=filterValidProjectClientIds(workflows.map(workflow=>String(workflow.client?._id||workflow.client)));
  const projects=clientIds.length?await Project.find({
    client:{$in:clientIds},
    status:'active',
    plan:{$ne:null}
  }).populate('plan','name features'):[];
  const projectsByClient=new Map();
  projects.forEach(project=>{
    const clientId=String(project.client);
    projectsByClient.set(clientId,[...(projectsByClient.get(clientId)||[]),project]);
  });
  workflows.forEach(workflow=>{
    const clientId=String(workflow.client?._id||workflow.client);
    workflow.items=createWorkflowItems(workflow.scope,projectsByClient.get(clientId)||[],workflow.items);
    if(!workflow.deliverables){
      workflow.deliverables=createWorkflowDeliverables(workflow.client?.workflow?.monthlyTargets);
    }
  });
  res.json(workflows);
}));

r.post('/',adminOnly,asyncHandler(async(req,res)=>{
  const {client:clientId,reportingMonth}=req.body;
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(reportingMonth||'')){
    return res.status(400).json({message:'Reporting month must use YYYY-MM format'});
  }
  const client=await Client.findOne({_id:clientId,active:{$ne:false}});
  if(!client)return res.status(404).json({message:'Active client not found'});
  const projects=await Project.find({client:client._id,status:'active',plan:{$ne:null}}).populate('plan','name features');
  const scope={
    youtube:client.scope?.youtube!==false,
    googleBusinessProfile:client.scope?.googleBusinessProfile!==false,
    metaAds:client.scope?.metaAds!==false
  };
  const workflow=await MarketingWorkflow.create({
    client:client._id,
    reportingMonth,
    accountManager:client.accountManager,
    scope,
    items:createWorkflowItems(scope,projects),
    deliverables:createWorkflowDeliverables(client.workflow?.monthlyTargets),
    finalReview:{preparedBy:client.accountManager||req.user._id}
  });
  res.status(201).json(await workflowPopulate(MarketingWorkflow.findById(workflow._id)));
}));

r.patch('/:id',asyncHandler(async(req,res)=>{
  const workflow=await MarketingWorkflow.findById(req.params.id);
  if(!workflow)return res.status(404).json({message:'Monthly workflow not found'});
  if(req.user.role!=='admin'){
    const client=await Client.findById(workflow.client).select('accountManager');
    if(!client||String(client.accountManager)!==String(req.user._id)){
      return res.status(403).json({message:'You can only update workflows for clients assigned to you'});
    }
    if(req.body.finalReview?.reviewed!==undefined){
      return res.status(403).json({message:'Only an admin can complete the final review'});
    }
  }

  if(req.body.items!==undefined){
    if(!Array.isArray(req.body.items))return res.status(400).json({message:'Checklist items must be an array'});
    const statusByKey=new Map(req.body.items.map(item=>[item.key,item.status]));
    const projects=await Project.find({
      client:workflow.client,
      status:'active',
      plan:{$ne:null}
    }).populate('plan','name features');
    workflow.items=createWorkflowItems(workflow.scope,projects,workflow.items);
    workflow.items.forEach(item=>{
      if(item.scope&&workflow.scope[item.scope]===false){item.status='na';return}
      const status=statusByKey.get(item.key);
      if(status!==undefined)item.status=status;
    });
  }
  if(req.body.deliverables!==undefined){
    const result=updateWorkflowDeliverables(workflow.deliverables,req.body.deliverables);
    if(result.error)return res.status(400).json({message:result.error});
    workflow.deliverables=result.deliverables;
  }
  if(req.body.contentMetrics!==undefined){
    const {planned,completed,remarks}=req.body.contentMetrics;
    Object.assign(workflow.contentMetrics,{planned,completed,remarks});
  }
  if(req.body.adsMetrics!==undefined){
    if(workflow.scope.metaAds===false){
      return res.status(400).json({message:'Meta Ads results cannot be recorded when Meta Ads are out of scope'});
    }
    const {spend,leads,bestCreative,remarks}=req.body.adsMetrics;
    Object.assign(workflow.adsMetrics,{spend,leads,bestCreative,remarks});
    workflow.adsMetrics.costPerLead=Number(leads)>0?Number(spend)/Number(leads):undefined;
  }
  if(req.body.performance!==undefined){
    const {achievements,issues,nextPriorities}=req.body.performance;
    Object.assign(workflow.performance,{achievements,issues,nextPriorities});
  }
  if(req.body.finalReview?.additionalRemarks!==undefined){
    workflow.finalReview.additionalRemarks=req.body.finalReview.additionalRemarks;
  }
  if(req.user.role==='admin'&&req.body.finalReview?.reviewed!==undefined){
    if(req.body.finalReview.reviewed&&workflow.items.some(item=>item.status==='pending')){
      return res.status(400).json({message:'Complete or mark N/A for every checklist item before final review'});
    }
    workflow.finalReview.reviewedBy=req.body.finalReview.reviewed?req.user._id:null;
    workflow.finalReview.reviewedAt=req.body.finalReview.reviewed?new Date():null;
  }
  await workflow.save();
  res.json(await workflowPopulate(MarketingWorkflow.findById(workflow._id)));
}));

export default r;
