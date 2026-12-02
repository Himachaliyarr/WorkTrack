import {Router} from 'express';
import {Client,Project,Task,TaskUpdate} from '../models.js';
import {protect} from '../middleware/auth.js';
import {asyncHandler} from '../middleware/asyncHandler.js';

const r=Router();
r.use(protect);

r.get('/',asyncHandler(async(req,res)=>{
  const isAdmin=req.user.role==='admin';
  const taskFilter=isAdmin?{}:{assignedTo:req.user._id};
  const visibleTaskIds=isAdmin?null:await Task.find(taskFilter).distinct('_id');
  const activityFilter=isAdmin?{}:{task:{$in:visibleTaskIds}};
  const currentWeekStart=new Date();
  currentWeekStart.setUTCHours(0,0,0,0);
  currentWeekStart.setUTCDate(currentWeekStart.getUTCDate()-((currentWeekStart.getUTCDay()+6)%7));
  const trendStart=new Date(currentWeekStart);
  trendStart.setUTCDate(trendStart.getUTCDate()-21);
  const projectMatch={client:{$type:7}};
  const [clients,projects,tasks,completed,updates,taskList,projectList,weeklyActivityCounts]=await Promise.all([
    Client.countDocuments(),
    Project.countDocuments({status:'active',client:{$type:7}}),
    isAdmin?Task.countDocuments():Task.countDocuments(taskFilter),
    isAdmin?Task.countDocuments({status:'completed'}):Task.countDocuments({...taskFilter,status:'completed'}),
    TaskUpdate.find(activityFilter).populate('employee','name').populate({path:'task',populate:{path:'project',match:projectMatch,populate:{path:'client',select:'companyName'}}}).sort({createdAt:-1}).limit(8),
    Task.find({...taskFilter,status:{$ne:'completed'}}).populate({path:'project',match:projectMatch,populate:{path:'client',select:'companyName'}}).sort({dueDate:1}).limit(6),
    isAdmin?Project.find({client:{$type:7}}).populate('client','companyName').populate('plan'):[],
    TaskUpdate.aggregate([
      {$match:{createdAt:{$gte:trendStart},...activityFilter}},
      {$group:{_id:{$dateTrunc:{date:'$createdAt',unit:'week',startOfWeek:'monday',timezone:'UTC'}},count:{$sum:1}}},
      {$sort:{_id:1}}
    ])
  ]);
  const activityByWeek=new Map(weeklyActivityCounts.map(item=>[new Date(item._id).toISOString().slice(0,10),item.count]));
  const weeklyActivity=Array.from({length:4},(_,index)=>{
    const weekStart=new Date(currentWeekStart);
    weekStart.setUTCDate(weekStart.getUTCDate()+(index-3)*7);
    return {weekStart:weekStart.toISOString(),count:activityByWeek.get(weekStart.toISOString().slice(0,10))||0};
  });
  res.json({clients,projects,tasks,completed,pending:tasks-completed,updates,taskList,projectList,weeklyActivity});
}));

export default r;
