import mongoose from 'mongoose';
import dotenv from 'dotenv';
import {Client,Project,Task,TaskUpdate,User} from '../src/models.js';

dotenv.config();

const DEMO_PREFIX='WORKTRACK-DEMO';
const demoClientName='WorkTrack Demo Client';
const demoProjectTitle='Weekly activity demo';
const demoTaskTitle='Sample task updates';

async function seedDashboardDemo(){
  if(!process.argv.includes('--confirm')){
    throw new Error('This writes demo records to MongoDB. Re-run with -- --confirm after verifying server/.env points to a development database.');
  }
  if(!process.env.MONGO_URI)throw new Error('MONGO_URI is required in server/.env.');

  try{
    await mongoose.connect(process.env.MONGO_URI);
    const admin=await User.findOne({role:'admin'}).select('_id').lean();
    if(!admin)throw new Error('Create an admin account before seeding dashboard demo data.');

    let client=await Client.findOne({companyName:demoClientName,notes:DEMO_PREFIX});
    if(!client)client=await Client.create({
      companyName:demoClientName,
      contactPerson:'Demo Contact',
      email:'demo-client@example.invalid',
      notes:DEMO_PREFIX
    });

    let project=await Project.findOne({client:client._id,title:demoProjectTitle,description:DEMO_PREFIX});
    if(!project)project=await Project.create({
      client:client._id,
      title:demoProjectTitle,
      description:DEMO_PREFIX,
      status:'active'
    });

    let task=await Task.findOne({project:project._id,title:demoTaskTitle,description:DEMO_PREFIX});
    if(!task)task=await Task.create({
      project:project._id,
      title:demoTaskTitle,
      description:DEMO_PREFIX,
      assignedTo:admin._id,
      status:'in-progress',
      progress:70,
      dueDate:new Date(Date.now()+3*24*60*60*1000)
    });

    await TaskUpdate.deleteMany({task:task._id,message:{$regex:`^${DEMO_PREFIX}`}});
    const progressByDay=[15,25,32,40,52,61,70];
    const messages=[
      'Scope and project goals confirmed.',
      'Initial requirements reviewed.',
      'Work plan and milestones prepared.',
      'First implementation started.',
      'Core workflow completed.',
      'Review feedback addressed.',
      'Weekly progress checkpoint recorded.'
    ];
    const updates=progressByDay.map((progress,index)=>{
      const createdAt=new Date();
      createdAt.setUTCDate(createdAt.getUTCDate()-(progressByDay.length-1-index));
      createdAt.setUTCHours(12,0,0,0);
      return {
        task:task._id,
        employee:admin._id,
        message:`${DEMO_PREFIX}: ${messages[index]}`,
        status:index<2?'pending':'in-progress',
        progress,
        createdAt,
        updatedAt:createdAt
      };
    });
    await TaskUpdate.insertMany(updates,{timestamps:false});
    await Task.updateOne({_id:task._id},{$set:{status:'in-progress',progress:70}});

    console.log(`Seeded ${updates.length} demo task updates across the last seven days.`);
    console.log(`Demo records: ${demoClientName} → ${demoProjectTitle} → ${demoTaskTitle}`);
  }finally{
    await mongoose.disconnect();
  }
}

seedDashboardDemo().catch(error=>{
  console.error(`Dashboard demo seed failed: ${error.message}`);
  process.exitCode=1;
});
