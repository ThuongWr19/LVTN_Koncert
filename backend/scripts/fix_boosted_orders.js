import mongoose from "mongoose";
import dotenv from "dotenv";
import { Order } from "../src/modules/orders/order.model.js";
import { AdvertisementOrder } from "../src/modules/organizers/advertisement.model.js";
import { User } from "../src/modules/users/user.model.js";
import { Organization } from "../src/modules/organizers/organizer.model.js";

dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://localhost:27017/koncert-database";

async function fixBoostedOrders() {
    try {
        console.log("Connecting to database...");
        await mongoose.connect(MONGODB_URL);
        console.log("Connected to database successfully");

        const users = await User.find({ email: { $ne: null } });
        const orgs = await Organization.find({ email: { $ne: null } });

        if (users.length === 0 || orgs.length === 0) {
            console.error("No users or orgs found to assign.");
            process.exit(1);
        }

        console.log(`Found ${users.length} users and ${orgs.length} organizers.`);

        // Fix Ticket Orders
        const ticketOrders = await Order.find({ paymentCode: { $regex: /BOOST_ORG_/ } });
        let updatedTickets = 0;
        
        for (const order of ticketOrders) {
            const randomUser = users[Math.floor(Math.random() * users.length)];
            const randomString = Math.random().toString(36).substring(2, 8).toUpperCase();
            const timestamp = Date.now().toString().slice(-4);
            
            order.userId = randomUser._id;
            order.paymentCode = `KNC${randomString}${timestamp}`;
            await order.save();
            updatedTickets++;
        }
        console.log(`Updated ${updatedTickets} ticket orders with real users and standard payment codes.`);

        // Fix Advertisement Orders
        const adOrders = await AdvertisementOrder.find({ paymentCode: { $regex: /ADS_BOOST_ORG_/ } });
        let updatedAds = 0;
        
        for (const adOrder of adOrders) {
            const randomOrg = orgs[Math.floor(Math.random() * orgs.length)];
            const timestamp = Date.now().toString().slice(-6);
            const randomNum = Math.floor(Math.random() * 1000);
            
            adOrder.orgId = randomOrg._id;
            adOrder.paymentCode = `KNCPRM${timestamp}${randomNum}`;
            await adOrder.save();
            updatedAds++;
        }
        console.log(`Updated ${updatedAds} advertisement orders with real orgs and standard payment codes.`);

        console.log("All boosted orders have been successfully updated to look like real user/org purchases!");
        process.exit(0);
    } catch (error) {
        console.error("Error:", error);
        process.exit(1);
    }
}

fixBoostedOrders();
