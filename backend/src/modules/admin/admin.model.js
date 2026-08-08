import mongoose from "mongoose";
const auditLogSchema = new mongoose.Schema(
    {
        actor_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        action: { type: String, required: true },
        target_type: { type: String, required: true },
        target_id: { type: mongoose.Schema.Types.ObjectId, required: true },
        reason: { type: String },
        severity: { type: String, enum: ["info", "warning", "critical"], default: "info" },
        details: { type: mongoose.Schema.Types.Mixed },
    },
    { timestamps: { createdAt: "created_at", updatedAt: false } },
);

const venueSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
        address: { type: String, required: true },
        city: { type: String, required: true },
        latitude: { type: Number },
        longitude: { type: Number },
        capacity: { type: Number },
        facilities: { type: mongoose.Schema.Types.Mixed },
        imageUrl: { type: String },
        seatingLayout: { type: mongoose.Schema.Types.Mixed },
    },
    { timestamps: true },
);

const categorySchema = new mongoose.Schema({ name: { type: String, required: true } }, { timestamps: true });

const systemSettingSchema = new mongoose.Schema(
    {
        ticketHoldTime: { type: Number, default: 10, min: 5, max: 30 },
        paymentTime: { type: Number, default: 15, min: 5, max: 30 },
        maintenanceMode: { type: Boolean, default: false },
        minWithdrawalAmount: { type: Number, default: 500000 },
        eventDepositFee: { type: Number, default: 500000 },
        supportEmail: { type: String, default: "support@koncert.com" },
        hotline: { type: String, default: "1900 1234" },
    },
    { timestamps: true },
);

const platformFeeSchema = new mongoose.Schema(
    {
        type: { type: String, enum: ["percentage", "fixed"], required: true },
        value: { type: Number, required: true, default: 5, min: 0, max: 100 },
        targetType: { type: String, enum: ["all", "organization", "event", "resale"], required: true, default: "all" },
        orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization" },
        eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
    },
    { timestamps: true },
);

export const Category = mongoose.model("Category", categorySchema);
export const Venue = mongoose.model("Venue", venueSchema);
export const AuditLog = mongoose.model("Auditlog", auditLogSchema);
export const SystemSetting = mongoose.model("SystemSetting", systemSettingSchema);
export const PlatformFee = mongoose.model("PlatformFee", platformFeeSchema);

// =============== ADVERTISEMENTS (B2B) ===============
const advertisementPackageSchema = new mongoose.Schema({
    name: { type: String, required: true }, // e.g., "Ghim Top Trang Chủ 7 Ngày"
    durationInDays: { type: Number, required: true },
    price: { type: Number, required: true },
    status: { type: String, enum: ["active", "hidden"], default: "active" }
}, { timestamps: true });

const advertisementOrderSchema = new mongoose.Schema({
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'AdvertisementPackage', required: true },
    amount: { type: Number, required: true },
    paymentCode: { type: String, required: true, unique: true }, // PRMKNC...
    status: { type: String, enum: ["pending", "paid", "cancelled"], default: "pending" },
    validFrom: { type: Date },
    validUntil: { type: Date }
}, { timestamps: true });

export const AdvertisementPackage = mongoose.model("AdvertisementPackage", advertisementPackageSchema);
export const AdvertisementOrder = mongoose.model("AdvertisementOrder", advertisementOrderSchema);
