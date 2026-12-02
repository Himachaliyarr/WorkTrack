import mongoose from 'mongoose';
const {Schema,model}=mongoose;
const userSchema=new Schema({name:{type:String,required:true},email:{type:String,required:true,unique:true,lowercase:true},password:{type:String,required:true},role:{type:String,enum:['admin','employee'],default:'employee'},active:{type:Boolean,default:true}},{timestamps:true});
const countField=()=>({type:Number,min:0,validate:Number.isInteger,default:0});
const monthlyTargetsSchema=new Schema({
  reels:countField(),
  carousel:countField(),
  staticPosts:countField(),
  stories:countField(),
  gmbPosts:countField(),
  adVideos:countField()
},{_id:false});
const workflowDeliverablesSchema=new Schema({
  reels:{planned:countField(),completed:countField()},
  carousel:{planned:countField(),completed:countField()},
  staticPosts:{planned:countField(),completed:countField()},
  stories:{planned:countField(),completed:countField()},
  gmbPosts:{planned:countField(),completed:countField()},
  adVideos:{planned:countField(),completed:countField()}
},{_id:false});
const clientSchema=new Schema({
  companyName:{type:String,required:true},
  contactPerson:String,
  email:String,
  phone:String,
  notes:String,
  workflow:{
    deliveryDay:{type:Number,min:1,max:31,validate:Number.isInteger},
    monthlyTargets:{type:monthlyTargetsSchema,default:()=>({})},
    quotationUrl:String
  },
  accountManager:{type:Schema.Types.ObjectId,ref:'User'},
  scope:{
    youtube:{type:Boolean,default:true},
    googleBusinessProfile:{type:Boolean,default:true},
    metaAds:{type:Boolean,default:true}
  },
  active:{type:Boolean,default:true}
},{timestamps:true});
const planSchema=new Schema({name:{type:String,required:true},price:Number,description:String,features:[String]},{timestamps:true});
const projectSchema=new Schema({client:{type:Schema.Types.ObjectId,ref:'Client',required:true},plan:{type:Schema.Types.ObjectId,ref:'Plan'},title:{type:String,required:true},description:String,startDate:Date,deadline:Date,status:{type:String,enum:['active','completed','on-hold'],default:'active'}},{timestamps:true});
const taskSchema=new Schema({project:{type:Schema.Types.ObjectId,ref:'Project',required:true},title:{type:String,required:true},description:String,assignedTo:{type:Schema.Types.ObjectId,ref:'User'},status:{type:String,enum:['pending','in-progress','completed'],default:'pending'},progress:{type:Number,min:0,max:100,default:0},dueDate:Date},{timestamps:true});
const updateSchema=new Schema({task:{type:Schema.Types.ObjectId,ref:'Task',required:true},employee:{type:Schema.Types.ObjectId,ref:'User'},message:String,status:String,progress:Number},{timestamps:true});
const workflowItemSchema=new Schema({key:{type:String,required:true},section:{type:String,required:true},label:{type:String,required:true},projectName:String,planName:String,scope:{type:String,enum:['youtube','googleBusinessProfile','metaAds']},status:{type:String,enum:['pending','completed','na'],default:'pending'}},{_id:false});
const workflowSchema=new Schema({
  client:{type:Schema.Types.ObjectId,ref:'Client',required:true},
  reportingMonth:{type:String,required:true,match:/^\d{4}-(0[1-9]|1[0-2])$/},
  accountManager:{type:Schema.Types.ObjectId,ref:'User'},
  scope:{
    youtube:{type:Boolean,default:true},
    googleBusinessProfile:{type:Boolean,default:true},
    metaAds:{type:Boolean,default:true}
  },
  items:{type:[workflowItemSchema],default:[]},
  deliverables:{type:workflowDeliverablesSchema,default:undefined},
  contentMetrics:{
    planned:{type:Number,min:0,default:0},
    completed:{type:Number,min:0,default:0},
    remarks:String
  },
  adsMetrics:{
    spend:{type:Number,min:0,default:0},
    leads:{type:Number,min:0,default:0},
    costPerLead:{type:Number,min:0},
    bestCreative:String,
    remarks:String
  },
  performance:{
    achievements:String,
    issues:String,
    nextPriorities:String
  },
  finalReview:{
    preparedBy:{type:Schema.Types.ObjectId,ref:'User'},
    reviewedBy:{type:Schema.Types.ObjectId,ref:'User'},
    reviewedAt:Date,
    additionalRemarks:String
  }
},{timestamps:true});
workflowSchema.index({client:1,reportingMonth:1},{unique:true});
export const User=model('User',userSchema); export const Client=model('Client',clientSchema); export const Plan=model('Plan',planSchema); export const Project=model('Project',projectSchema); export const Task=model('Task',taskSchema); export const TaskUpdate=model('TaskUpdate',updateSchema); export const MarketingWorkflow=model('MarketingWorkflow',workflowSchema);
