import mongoose from "mongoose";
import dotenv from "dotenv";
import { Order } from "../src/modules/orders/order.model.js";
import { User } from "../src/modules/users/user.model.js";
import { Event } from "../src/modules/events/event.model.js";
import biService from "../src/services/biService.js";

dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://localhost:27017/koncert-database";

function getRandomDate(start, end) {
    return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

async function boostRevenue() {
    try {
        console.log("Connecting to database...");
        await mongoose.connect(MONGODB_URL);
        console.log("Connected to database successfully");

        const user = await User.findOne();
        const event = await Event.findOne();
        if (!user || !event) {
            console.error("No user or event found.");
            process.exit(1);
        }

        console.log(`Using User ID: ${user._id}, Event ID: ${event._id}`);

        const ordersToCreate = 100;
        const orders = [];
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        for (let i = 0; i < ordersToCreate; i++) {
            // Random amount between 1M and 50M
            const baseAmount = Math.floor(Math.random() * 49000000) + 1000000;
            // Platform fee is 10%
            const platformFee = Math.floor(baseAmount * 0.1);
            
            const randomDate = getRandomDate(thirtyDaysAgo, now);

            orders.push({
                userId: user._id,
                eventId: event._id,
                totalAmount: baseAmount,
                discountAmount: 0,
                platformFee: platformFee,
                finalAmount: baseAmount,
                status: "completed",
                paymentMethod: "sepay",
                paymentCode: `BOOST_ORG_${Date.now()}_${i}`,
                createdAt: randomDate,
                updatedAt: randomDate
            });
        }

        console.log(`Inserting ${ordersToCreate} organic orders to boost revenue...`);
        await Order.insertMany(orders);
        console.log("Orders inserted successfully.");

        console.log("Regenerating BI Dashboard Stats...");
        await biService.generateDashboardStats();
        console.log("BI Dashboard Stats regenerated.");

        console.log("Revenue boosted organically.");
        process.exit(0);
    } catch (error) {
        console.error("Error:", error);
        process.exit(1);
    }
}

boostRevenue();
