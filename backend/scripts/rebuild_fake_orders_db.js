import mongoose from "mongoose";
import dotenv from "dotenv";
import { Order } from "../src/modules/orders/order.model.js";
import { OrderItem } from "../src/modules/orders/orderItem.model.js";
import { Ticket } from "../src/modules/tickets/ticket.model.js";
import { TicketType, Event } from "../src/modules/events/event.model.js";

dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://localhost:27017/koncert-database";

async function rebuildFakeOrders() {
    try {
        console.log("Connecting to database...");
        await mongoose.connect(MONGODB_URL);
        console.log("Connected to database successfully");

        // Find orders that don't have order items
        const orders = await Order.find({ status: "completed" });
        console.log(`Checking ${orders.length} orders...`);

        let updatedCount = 0;

        for (const order of orders) {
            const items = await OrderItem.find({ orderId: order._id });
            if (items.length === 0) {
                // This order is missing items and tickets
                const event = await Event.findById(order.eventId);
                if (!event) continue;

                const ticketTypes = await TicketType.find({ eventId: event._id });
                if (ticketTypes.length === 0) continue;

                // Pick a random ticket type
                const ticketType = ticketTypes[Math.floor(Math.random() * ticketTypes.length)];

                // Calculate quantity based on totalAmount
                // Since totalAmount was random in boost_revenue, let's just make it 1 or 2 tickets and override the totalAmount to match
                const quantity = Math.floor(Math.random() * 2) + 1;
                const unitPrice = ticketType.price || 500000;
                const subTotal = quantity * unitPrice;
                
                order.totalAmount = subTotal;
                order.finalAmount = subTotal;
                order.platformFee = Math.floor(subTotal * 0.1);
                await order.save();

                await OrderItem.create({
                    orderId: order._id,
                    ticketTypeId: ticketType._id,
                    quantity,
                    unitPrice,
                    subTotal,
                    createdAt: order.createdAt
                });

                // Create tickets
                for (let i = 0; i < quantity; i++) {
                    await Ticket.create({
                        userId: order.userId,
                        eventId: event._id,
                        ticketTypeId: ticketType._id,
                        orderId: order._id,
                        seat: `Khu ${String.fromCharCode(65 + Math.floor(Math.random() * 5))}`, // Khu A-E
                        ticketCode: `KNC-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`,
                        status: "active",
                        purchasePrice: unitPrice,
                        issuedAt: order.createdAt
                    });
                }

                updatedCount++;
            }
        }

        console.log(`Successfully rebuilt items and tickets for ${updatedCount} fake orders.`);
        process.exit(0);
    } catch (error) {
        console.error("Error:", error);
        process.exit(1);
    }
}

rebuildFakeOrders();
