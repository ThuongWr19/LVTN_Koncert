import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { User } from "./src/modules/users/user.model.js";
import { Organization, OrganizerMember } from "./src/modules/organizers/organizer.model.js";

dotenv.config();

const seedUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URL);
        console.log("Connected to MongoDB");

        const password = await bcrypt.hash("123456", 10);

        const usersData = [
            { email: "user1@gmail.com", full_name: "User 1", role: "customer", status: "active", password },
            { email: "user2@gmail.com", full_name: "User 2", role: "customer", status: "active", password },
            { email: "user3@gmail.com", full_name: "User 3", role: "customer", status: "active", password },
            { email: "admin@gmail.com", full_name: "Admin", role: "admin", status: "active", password },
            { email: "owner@gmail.com", full_name: "Chủ tổ chức", role: "organizer", status: "active", password },
            { email: "manager@gmail.com", full_name: "Quản lý", role: "organizer", status: "active", password },
            { email: "staff@gmail.com", full_name: "Nhân viên", role: "organizer", status: "active", password }
        ];

        for (const u of usersData) {
            const exists = await User.findOne({ email: u.email });
            if (!exists) {
                await User.create(u);
                console.log(`Created user: ${u.email}`);
            } else {
                console.log(`User already exists: ${u.email}`);
            }
        }

        // Create organization
        let org = await Organization.findOne({ name: "Công ty Sự Kiện Koncert" });
        if (!org) {
            org = await Organization.create({
                name: "Công ty Sự Kiện Koncert",
                taxCode: "123456789",
                address: "TP HCM",
                status: "approved"
            });
            console.log("Created Organization");
        }

        const ownerUser = await User.findOne({ email: "owner@gmail.com" });
        const managerUser = await User.findOne({ email: "manager@gmail.com" });
        const staffUser = await User.findOne({ email: "staff@gmail.com" });

        const members = [
            { userId: ownerUser._id, role: "owner" },
            { userId: managerUser._id, role: "manager" },
            { userId: staffUser._id, role: "staff" }
        ];

        for (const m of members) {
            const exists = await OrganizerMember.findOne({ orgId: org._id, userId: m.userId });
            if (!exists) {
                await OrganizerMember.create({
                    orgId: org._id,
                    userId: m.userId,
                    role: m.role,
                    status: "active",
                    joinedAt: new Date()
                });
                console.log(`Added member with role ${m.role}`);
            }
        }

        console.log("Seeding complete!");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedUsers();
