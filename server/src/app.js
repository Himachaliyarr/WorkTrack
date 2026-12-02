import express from 'express';
import cors from 'cors';
import {errorHandler} from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import clientRoutes from './routes/clients.js';
import planRoutes from './routes/plans.js';
import projectRoutes from './routes/projects.js';
import taskRoutes from './routes/tasks.js';
import dashboardRoutes from './routes/dashboard.js';
import userRoutes from './routes/users.js';
import workflowRoutes from './routes/workflows.js';

const apiRoutes=[
  ['/auth',authRoutes],
  ['/users',userRoutes],
  ['/clients',clientRoutes],
  ['/plans',planRoutes],
  ['/projects',projectRoutes],
  ['/tasks',taskRoutes],
  ['/workflows',workflowRoutes],
  ['/dashboard',dashboardRoutes]
];

export function createApp(){
  const app=express();
  const allowedOrigins=(process.env.CLIENT_URL||'http://localhost:5173')
    .split(',')
    .map(origin=>origin.trim())
    .filter(Boolean);
  app.use(cors({
    origin(origin,callback){
      if(!origin||allowedOrigins.includes(origin)){
        callback(null,true);
        return;
      }
      callback(new Error('Origin not allowed'));
    }
  }));
  app.use(express.json());
  app.get('/',(_req,res)=>res.json({message:'WorkTrack API'}));
  apiRoutes.forEach(([path,router])=>app.use(`/api${path}`,router));
  app.use((_req,res)=>res.status(404).json({message:'Route not found'}));
  app.use(errorHandler);
  return app;
}
