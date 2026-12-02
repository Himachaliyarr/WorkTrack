import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import dns from 'node:dns';
import bcrypt from 'bcryptjs';
import {User} from './models.js';
import authRoutes from './routes/auth.js';
import clientRoutes from './routes/clients.js';
import planRoutes from './routes/plans.js';
import projectRoutes from './routes/projects.js';
import taskRoutes from './routes/tasks.js';
import dashboardRoutes from './routes/dashboard.js';
import userRoutes from './routes/users.js';
import workflowRoutes from './routes/workflows.js';
dotenv.config();
const app = express();
async function ensureInitialAdmin() {
  if (await User.exists({ role: 'admin' })) return;

  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!name || !email || !password || password.length < 8) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (at least 8 characters) in server/.env to create the initial admin');
  }
  if (await User.exists({ email })) {
    throw new Error('Cannot create initial admin: ADMIN_EMAIL is already assigned to a non-admin account');
  }

  await User.create({ name, email, password: await bcrypt.hash(password, 10), role: 'admin' });
  console.log('Initial admin account created from environment configuration');
}
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5174' }));
app.use(express.json());
app.get('/', (_req,res)=>res.json({message:'WorkTrack API'}));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use((err,_req,res,_next)=>{
  console.error(err);
  const status = err.code === 11000 ? 409 : err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500;
  res.status(status).json({message:status === 500 ? 'Server error' : err.message});
});
const port=process.env.PORT||5000;
async function startServer(){
  const dnsServers=process.env.MONGODB_DNS_SERVERS?.split(',').map(server=>server.trim()).filter(Boolean);
  if(dnsServers?.length)dns.setServers(dnsServers);
  await mongoose.connect(process.env.MONGO_URI);
  await ensureInitialAdmin();
  app.listen(port,()=>console.log(`API running on ${port}`));
}
startServer().catch(err=>{console.error('API startup failed',err);process.exit(1);});
