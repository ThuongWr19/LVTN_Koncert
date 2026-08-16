import mongoose from 'mongoose';
import { User } from '../src/modules/users/user.model.js';
import { Organization } from '../src/modules/organizers/organizer.model.js';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URL || 'mongodb://localhost:27017/koncert-database');
  const users = await User.find({ email: { $ne: null } }).limit(5);
  const orgs = await Organization.find({ email: { $ne: null } }).limit(5);
  
  console.log('=== Users ===');
  users.forEach(u => console.log(u.email));
  
  console.log('\n=== Organizers ===');
  orgs.forEach(o => console.log(o.email));
  
  process.exit(0);
}
run();
