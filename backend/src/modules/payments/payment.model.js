import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, unique: true },
        paymentMethod: { type: String, required: true },
        transactionCode: { type: String, unique: true, sparse: true },
        amount: { type: Number, required: true },
        gatewayResponse: { type: mongoose.Schema.Types.Mixed },
        status: { type: String, enum: ["pending", "success", "failed", "refunded"], default: "pending" },
        paidAt: { type: Date },
    },
    { timestamps: true },
);

export const Payment = mongoose.model("Payment", paymentSchema);
