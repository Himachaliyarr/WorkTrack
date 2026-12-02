import bcrypt from 'bcryptjs';
import {User} from '../models.js';

export async function ensureInitialAdmin(){
  if(await User.exists({role:'admin'}))return;

  const name=process.env.ADMIN_NAME?.trim();
  const email=process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password=process.env.ADMIN_PASSWORD;
  if(!name||!email||!password||password.length<8){
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (at least 8 characters) in server/.env to create the initial admin');
  }
  if(await User.exists({email})){
    throw new Error('Cannot create initial admin: ADMIN_EMAIL is already assigned to a non-admin account');
  }

  await User.create({name,email,password:await bcrypt.hash(password,10),role:'admin'});
  console.log('Initial admin account created from environment configuration');
}
