import dns from 'node:dns';
import {once} from 'node:events';
import mongoose from 'mongoose';
import {createApp} from './app.js';
import {ensureInitialAdmin} from './services/initialAdminService.js';

function getPort(){
  const port=Number(process.env.PORT||5000);
  if(!Number.isInteger(port)||port<1||port>65535){
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  return port;
}

export async function startServer(){
  const port=getPort();
  const dnsServers=process.env.MONGODB_DNS_SERVERS?.split(',').map(server=>server.trim()).filter(Boolean);
  if(dnsServers?.length)dns.setServers(dnsServers);
  if(!process.env.MONGO_URI)throw new Error('MONGO_URI is required to start the API');

  await mongoose.connect(process.env.MONGO_URI);
  await ensureInitialAdmin();

  const server=createApp().listen(port);
  await once(server,'listening');
  console.log(`API running on ${port}`);
  return server;
}
