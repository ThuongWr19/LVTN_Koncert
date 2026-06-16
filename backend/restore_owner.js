import mongoose from "mongoose";
import dotenv from "dotenv";
import { User } from "./src/modules/users/user.model.js";
import { OrganizerMember } from "./src/modules/organizers/organizer.model.js";

dotenv.config();

const restoreOwner = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URL);
        const ownerUser = await User.findOne({ email: "owner@gmail.com" });
        if (ownerUser) {
            const member = await OrganizerMember.findOne({ userId: ownerUser._id });
            if (member) {
                member.role = "owner";
                await member.save();
                console.log("Restored owner role successfully!");
            } else {
                console.log("OrganizerMember not found for owner@gmail.com");
            }
        } else {
            console.log("User owner@gmail.com not found");
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

restoreOwner();
