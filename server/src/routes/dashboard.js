import {Router} from 'express';
import {Client,Project,Task,TaskUpdate} from '../models.js';
import {protect} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';

const r=Router();
r.use(protect);

r.get('/',asyncHandler(async(_req,res)=>{
  const [clients,projects,tasks,completed,updates,taskList,projectList]=await Promise.all([
    Client.countDocuments(),
    Project.countDocuments({status:'active'}),
    Task.countDocuments(),
    Task.countDocuments({status:'completed'}),
    TaskUpdate.find().populate('employee','name').populate({path:'task',populate:{path:'project',populate:{path:'client',select:'companyName'}}}).sort({createdAt:-1}).limit(8),
    Task.find({status:{$ne:'completed'}}).populate({path:'project',populate:{path:'client',select:'companyName'}}).sort({dueDate:1}).limit(6),
    Project.find().populate('client','companyName').populate('plan')
  ]);
  res.json({clients,projects,tasks,completed,pending:tasks-completed,updates,taskList,projectList});
}));

export default r;
