import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import { User } from './src/modules/users/user.model.js';

const MONGODB_URI = "mongodb://root:Jq2N64XDukyUKw7S@ac-ojrwhyy-shard-00-00.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-01.7u5lbnq.mongodb.net:27017,ac-ojrwhyy-shard-00-02.7u5lbnq.mongodb.net:27017/test?ssl=true&replicaSet=atlas-zj97gw-shard-0&authSource=admin&retryWrites=true&w=majority";

async function createCustomers() {
    try {
        console.log("Connecting to MongoDB...");
        await mongoose.connect(MONGODB_URI);
        console.log("Connected successfully.");

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash("123456", salt);

        console.log("Creating 20 new customers...");
        
        const customerDocs = [];
        for (let i = 1; i <= 20; i++) {
            customerDocs.push({
                email: `customer${i}@gmail.com`,
                password: passwordHash,
                full_name: `Khách Hàng ${i}`,
                role: "customer",
                status: "active",
                walletBalance: Math.floor(Math.random() * 5000000) + 500000 
            });
        }

        await User.insertMany(customerDocs);

        console.log("20 Customers created successfully!");
        process.exit(0);
    } catch (err) {
        console.error("Failed to create customers:", err);
        process.exit(1);
    }
}

createCustomers();
