import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", sparse: true },
        resaleOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "ResaleOrder", sparse: true },
        paymentMethod: { type: String, required: true },
        transactionCode: { type: String, unique: true, sparse: true },
        amount: { type: Number, required: true },
        gatewayResponse: { type: mongoose.Schema.Types.Mixed },
        status: { type: String, enum: ["pending", "success", "failed", "refunded"], default: "pending" },
        paidAt: { type: Date },
    },
    { timestamps: true },
);

const withdrawalRequestSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", sparse: true },
        eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
        amount: { type: Number, required: true },
        bankName: { type: String, required: true },
        accountNumber: { type: String, required: true },
        accountName: { type: String, required: true },
        status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
        adminNote: { type: String },
        proofImageUrl: { type: String },
    },
    { timestamps: true }
);

export const Payment = mongoose.model("Payment", paymentSchema);
export const WithdrawalRequest = mongoose.model("WithdrawalRequest", withdrawalRequestSchema);

const topupRequestSchema = new mongoose.Schema(
    {
        orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization" },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        amount: { type: Number, required: true },
        paymentCode: { type: String, required: true, unique: true },
        status: { type: String, enum: ["pending", "success", "failed"], default: "pending" }
    },
    { timestamps: true }
);

export const TopupRequest = mongoose.model("TopupRequest", topupRequestSchema);
