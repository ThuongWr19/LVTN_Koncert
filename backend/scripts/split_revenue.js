import mongoose from "mongoose";
import dotenv from "dotenv";
import { Order } from "../src/modules/orders/order.model.js";
import { AdvertisementPackage, AdvertisementOrder } from "../src/modules/organizers/advertisement.model.js";
import { Organization } from "../src/modules/organizers/organizer.model.js";
import { Event } from "../src/modules/events/event.model.js";
import biService from "../src/services/biService.js";

dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://localhost:27017/koncert-database";

async function splitRevenueToAds() {
    try {
        console.log("Connecting to database...");
        await mongoose.connect(MONGODB_URL);
        console.log("Connected to database successfully");

        const event = await Event.findOne();
        const org = await Organization.findOne();

        if (!event || !org) {
            console.error("No event or organization found.");
            process.exit(1);
        }

        let adPackage = await AdvertisementPackage.findOne();
        if (!adPackage) {
            adPackage = await AdvertisementPackage.create({
                name: "Gói Quảng Cáo Mặc Định",
                durationInDays: 30,
                price: 5000000,
                status: "active"
            });
        }

        // Find the boost orders we created
        const boostOrders = await Order.find({ paymentCode: { $regex: /^BOOST_ORG_/ } });
        console.log(`Found ${boostOrders.length} boosted orders.`);

        if (boostOrders.length === 0) {
            console.log("No boosted orders found to split.");
            process.exit(0);
        }

        // Split about half of them to ads
        const ordersToDelete = boostOrders.slice(0, Math.floor(boostOrders.length / 2));
        
        const adOrdersToCreate = [];
        const orderIdsToDelete = [];

        for (const order of ordersToDelete) {
            orderIdsToDelete.push(order._id);
            // We transfer the platform fee as the ad revenue
            adOrdersToCreate.push({
                orgId: org._id,
                eventId: event._id,
                packageId: adPackage._id,
                amount: order.platformFee,
                paymentCode: `ADS_${order.paymentCode}`,
                status: "paid",
                createdAt: order.createdAt,
                updatedAt: order.updatedAt
            });
        }

        if (orderIdsToDelete.length > 0) {
            console.log(`Deleting ${orderIdsToDelete.length} ticket orders and converting to ad orders...`);
            await Order.deleteMany({ _id: { $in: orderIdsToDelete } });
            
            await AdvertisementOrder.insertMany(adOrdersToCreate);
            console.log("Successfully converted to advertisement orders.");
        }

        console.log("Regenerating BI Dashboard Stats...");
        await biService.generateDashboardStats();
        console.log("BI Dashboard Stats regenerated.");

        console.log("Revenue split successfully.");
        process.exit(0);
    } catch (error) {
        console.error("Error:", error);
        process.exit(1);
    }
}

splitRevenueToAds();
