import mongoose from "mongoose";

const advertisementPackageSchema = new mongoose.Schema({
    name: { type: String, required: true },
    durationInDays: { type: Number, required: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number },
    bonusDays: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "hidden"], default: "active" }
}, { timestamps: true });

const advertisementOrderSchema = new mongoose.Schema({
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'AdvertisementPackage', required: true },
    amount: { type: Number, required: true },
    paymentCode: { type: String, required: true, unique: true },
    paymentMethod: { type: String, enum: ["sepay", "wallet"], default: "sepay" },
    status: { type: String, enum: ["pending", "paid", "cancelled"], default: "pending" },
    voucherCode: { type: String, default: null },
    discountAmount: { type: Number, default: 0 },
    validFrom: { type: Date },
    validUntil: { type: Date }
}, { timestamps: true });

export const AdvertisementPackage = mongoose.model("AdvertisementPackage", advertisementPackageSchema);
export const AdvertisementOrder = mongoose.model("AdvertisementOrder", advertisementOrderSchema);
