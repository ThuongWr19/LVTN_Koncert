import mongoose from "mongoose";

const systemVoucherSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, uppercase: true },
    target: { type: String, enum: ["organizer", "user"], required: true },
    discountType: { type: String, enum: ["percentage", "fixed"], required: true },
    discountValue: { type: Number, required: true },
    maxDiscountAmount: { type: Number },
    minOrderValue: { type: Number, default: 0 },
    validFrom: { type: Date, required: true },
    validUntil: { type: Date, required: true },
    usageLimit: { type: Number, default: 0 },
    usedCount: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "hidden"], default: "active" }
}, { timestamps: true });

export const SystemVoucher = mongoose.model("SystemVoucher", systemVoucherSchema);
