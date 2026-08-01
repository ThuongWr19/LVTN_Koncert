import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: "TicketType", required: true },
    seatIds: { type: [String], default: [] },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    subTotal: { type: Number, reuqired: true },
    createdAt: { type: Date, default: Date.now },
});

orderItemSchema.index({ orderId: 1 });

export const OrderItem = mongoose.model("OrderItem", orderItemSchema);
