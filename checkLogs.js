import mongoose from 'mongoose';
import { AuditLog } from './backend/src/modules/admin/admin.model.js';
import dotenv from 'dotenv';
dotenv.config({ path: './backend/.env' });

async function run() {
    await mongoose.connect(process.env.MONGO_URI);
    const logs = await AuditLog.find().sort({ created_at: -1 }).limit(5);
    console.log(JSON.stringify(logs, null, 2));
    mongoose.disconnect();
}
run();
