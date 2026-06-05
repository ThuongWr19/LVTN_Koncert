import mongoose from "mongoose";
import dotenv from "dotenv";
import { Event } from "./src/modules/events/event.model.js";

dotenv.config();

mongoose.connect(process.env.MONGODB_URL).then(async () => {
    console.log("Connected to DB");
    const users = await mongoose.connection.collection("users").find({}).toArray();
    console.log("Users:", users.map(u => ({ email: u.email, role: u.role })));
    process.exit(0);
}).catch(console.error);
