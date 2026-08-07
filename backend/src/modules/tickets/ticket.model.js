import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema({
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
    ticketTypeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "TicketType",
        required: true,
    },
    seat: { type: String, default: "Tự do" },
    orderItemId: { type: mongoose.Schema.Types.ObjectId, ref: "OrderItem" }, //, required: true },
    ticketCode: { type: String, required: true, unique: true },
    qrCodeUrl: String,
    qrCodeEncrypted: String,
    totpSecret: String,
    status: {
        type: String,
        enum: [
            "active",
            "checked_in",
            "cancelled",
            "transferred",
            "listed",
            "locked",
        ],
        default: "active",
    },
    cancellationReason: String,
    checkedInAt: Date,
    checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    checkInGate: String,
    purchasePrice: { type: Number, default: 0 },
    issuedAt: { type: Date, default: Date.now },
});

ticketSchema.index({ eventId: 1, status: 1 });

const ticketTransferSchema = new mongoose.Schema({
    ticketId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Ticket",
        required: true,
    },
    fromUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    toUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    transferType: { type: String, enum: ["gift", "resale"], required: true },
    salePrice: Number,
    status: {
        type: String,
        enum: ["pending", "accepted", "rejected", "cancelled", "expired"],
        default: "pending",
    },
    requestedAt: { type: Date, default: Date.now },
    completedAt: Date,
    expiresAt: Date,
    lockedUntil: Date,
    lockedByOrderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ResaleOrder",
    },
    createdAt: { type: Date, default: Date.now },
});

ticketTransferSchema.index({ status: 1, createdAt: 1 });
ticketTransferSchema.index({ status: 1, lockedUntil: 1, transferType: 1 });
ticketTransferSchema.index({ status: 1, expiresAt: 1, transferType: 1 });

const ticketHistorySchema = new mongoose.Schema({
    ticketId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Ticket",
        required: true,
    },
    action: {
        type: String,
        enum: [
            "issued",
            "transferred",
            "locked",
            "cancelled",
            "rejected",
            "expired",
            "listed",
            "checked_in"
        ],
        required: true,
    },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reason: String,
    createdAt: { type: Date, default: Date.now },
});

const checkinLogSchema = new mongoose.Schema({
    ticketId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Ticket",
        required: true,
    },
    eventId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
        required: true,
    },
    checkedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    checkTime: { type: Date, default: Date.now },
    gate: String,
    deviceInfo: String,
    result: { type: String, enum: ["success", "failed"], required: true },
    failReason: String,
    ipAddress: String,
});

export const Ticket = mongoose.model("Ticket", ticketSchema);
export const TicketTransfer = mongoose.model(
    "TicketTransfer",
    ticketTransferSchema,
);
export const TicketHistory = mongoose.model(
    "TicketHistory",
    ticketHistorySchema,
);
export const CheckinLog = mongoose.model("CheckinLog", checkinLogSchema);
