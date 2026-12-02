import 'dotenv/config';
import {startServer} from './server.js';

startServer().catch(error=>{
  console.error('API startup failed',error);
  process.exit(1);
});
