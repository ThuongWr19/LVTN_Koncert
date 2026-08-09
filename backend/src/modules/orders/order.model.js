import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        eventId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Event",
            required: true,
        },
        totalAmount: { type: Number, required: true, min: 0 },
        discountAmount: { type: Number, default: 0 },
        platformFee: { type: Number, default: 0 },
        finalAmount: { type: Number, required: true },
        status: {
            type: String,
            enum: ["pending", "processing", "completed", "failed", "cancelled"],
            default: "pending",
        },
        paymentMethod: { type: String, enum: ["sepay", "wallet"], required: true },
        paymentCode: { type: String, unique: true, sparse: true },
        promoId: { type: mongoose.Schema.Types.ObjectId, ref: "PromoCode" },
        systemVoucherId: { type: mongoose.Schema.Types.ObjectId, ref: "SystemVoucher" },
        isSystemVoucher: { type: Boolean, default: false },
    },
    { timestamps: true },
);

orderSchema.index({ status: 1, createdAt: 1 });
orderSchema.index({ eventId: 1, status: 1 });

orderSchema.pre("save", async function () {
    if (this.paymentMethod === "sepay" && !this.paymentCode) {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 6).toUpperCase();
        this.paymentCode = `KNC${this._id.toString().slice(-6).toUpperCase()}${timestamp}${random}`;
    }
});

const resaleOrderSchema = new mongoose.Schema(
    {
        buyerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        ticketTransferId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "TicketTransfer",
            required: true,
        },
        amount: { type: Number, required: true, min: 0 },
        platformFee: { type: Number, default: 0 },
        sellerAmount: { type: Number, required: true },
        status: {
            type: String,
            enum: ["pending", "processing", "completed", "failed", "cancelled"],
            default: "pending",
        },
        paymentMethod: { type: String, enum: ["sepay", "wallet"], required: true },
        paymentCode: { type: String, unique: true, sparse: true },
    },
    { timestamps: true },
);

resaleOrderSchema.pre("save", async function () {
    if (this.paymentMethod === "sepay" && !this.paymentCode) {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 6).toUpperCase();
        this.paymentCode = `REKNC${this._id.toString().slice(-6).toUpperCase()}${timestamp}${random}`;
    }
});

resaleOrderSchema.index({ status: 1, createdAt: 1 });

export const Order = mongoose.model("Order", orderSchema);
export const ResaleOrder = mongoose.model("ResaleOrder", resaleOrderSchema);
