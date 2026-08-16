import mongoose from "mongoose";
import dotenv from "dotenv";
import { Order } from "../src/modules/orders/order.model.js";
import { OrderItem } from "../src/modules/orders/orderItem.model.js";
import { Ticket } from "../src/modules/tickets/ticket.model.js";
import { User } from "../src/modules/users/user.model.js";
import { OrganizerMember } from "../src/modules/organizers/organizer.model.js";
import { Event } from "../src/modules/events/event.model.js";

dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://localhost:27017/koncert-database";

async function deleteInvalidOrders() {
    try {
        console.log("Connecting to database...");
        await mongoose.connect(MONGODB_URL);
        console.log("Connected to database successfully");

        // 1. Find all admin users
        const adminUsers = await User.find({ role: "admin" });
        const adminUserIds = adminUsers.map(u => u._id.toString());
        console.log(`Found ${adminUserIds.length} admins.`);

        // 2. Find all organizer members
        const orgMembers = await OrganizerMember.find();
        
        // Let's get all orders
        const orders = await Order.find();
        let deletedCount = 0;

        for (const order of orders) {
            let shouldDelete = false;
            const orderUserIdStr = order.userId.toString();

            // Rule 1: Admin shouldn't buy tickets
            if (adminUserIds.includes(orderUserIdStr)) {
                shouldDelete = true;
            } else {
                // Rule 2: Organizer shouldn't buy their own event tickets
                const event = await Event.findById(order.eventId);
                if (event) {
                    const eventOrgIdStr = event.orgId?.toString();
                    // Check if this user is a member of the event's org
                    const isOrgMember = orgMembers.some(m => 
                        m.userId.toString() === orderUserIdStr && 
                        m.orgId.toString() === eventOrgIdStr
                    );
                    if (isOrgMember) {
                        shouldDelete = true;
                    }
                }
            }

            if (shouldDelete) {
                // Delete associated tickets and order items
                await Ticket.deleteMany({ orderId: order._id });
                await OrderItem.deleteMany({ orderId: order._id });
                await Order.findByIdAndDelete(order._id);
                deletedCount++;
            }
        }

        console.log(`Successfully deleted ${deletedCount} invalid orders (Admin purchases or Organizer's own event purchases).`);
        process.exit(0);
    } catch (error) {
        console.error("Error:", error);
        process.exit(1);
    }
}

deleteInvalidOrders();
