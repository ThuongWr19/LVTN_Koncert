import mongoose from "mongoose";

const eventSchema = new mongoose.Schema({
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    name: { type: String, required: true },
    description: String,
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    venueId: { type: mongoose.Schema.Types.ObjectId, ref: "Venue" },
    eventType: { type: String, enum: ["single", "recurring"], default: "single" },
    // isHybrid: { type: Boolean, default: false },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    imageUrl: String,
    seatmapImage: String,
    useCustomSeating: { type: Boolean, default: false },
    seatingLayout: { type: Object },
    visibility: { type: String, enum: ["public", "unlisted"], default: "public" },
    status: {
        type: String,
        enum: ["draft", "pending", "published", "locked", "cancelled", "completed", "removed"],
        default: "draft",
    },
    lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    lockedReason: String,
    cancellationReason: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    isFeatured: { type: Boolean, default: false },
    gates: [{ type: String }],
    assignedStaff: [{
        staffId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        gate: { type: String }
    }],
});

const ticketTypeSchema = new mongoose.Schema(
    {
        eventId: { $type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
        name: { $type: String, required: true },
        description: String,
        price: { $type: Number, required: true },
        quantity: { $type: Number, required: true },
        type: { $type: String, enum: ["seated", "standing"], default: "standing" },
        minPerOrder: { $type: Number, default: 1 },
        maxPerOrder: { $type: Number },
        saleStart: { $type: Date, required: true },
        saleEnd: { $type: Date, required: true },
        status: { $type: String, enum: ["available", "hidden", "locked"], default: "available" },
        isEarlyBird: { $type: Boolean, default: false },
        earlyBirdEnd: Date,
        createdAt: { $type: Date, default: Date.now },
        updatedAt: { $type: Date, default: Date.now },
    },
    { typeKey: "$type" },
);

const seatingChartSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, unique: true },
    venueId: { type: mongoose.Schema.Types.ObjectId, ref: "Venue" },
    externalSeatmapId: String,
    backgroundImage: String,
    createdAt: { type: Date, default: Date.now },
});

const sectionSchema = new mongoose.Schema({
    chartId: { type: mongoose.Schema.Types.ObjectId, ref: "SeatingChart", required: true },
    zoneId: { type: String },
    name: String,
    color: String,
    ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: "TicketType" },
    seatingType: { type: String, enum: ["reserved", "general_admission"], default: "reserved" },
    capacity: Number,
    positionX: Number,
    positionY: Number,
    width: Number,
    height: Number,
    rows: { type: [Number], default: [] },
    cols: { type: [Number], default: [] },
    rowStart: Number,
    rowEnd: Number,
    colStart: Number,
    colEnd: Number,
});

const rowSchema = new mongoose.Schema({
    sectionId: { type: mongoose.Schema.Types.ObjectId, ref: "Section", required: true },
    label: String,
    positionYOffset: Number,
});

const seatSchema = new mongoose.Schema({
    rowId: { type: mongoose.Schema.Types.ObjectId, ref: "Row", required: true },
    label: String,
    status: { type: String, enum: ["available", "reserved", "sold", "unavailable", "held", "locked"], default: "available" },
    positionXOffset: Number,
    externalSeatId: String,
    heldBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    lockedByOrder: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
    heldExpiresAt: Date,
});

const guestListSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: "TicketType", required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    invitationSent: { type: Boolean, default: false },
    ticketIssued: { type: Boolean, default: false },
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket" },
    createdAt: { type: Date, default: Date.now },
});

const promoSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    code: { type: String, required: true, unique: true },
    isPublic: { type: Boolean, default: false }, // Hiển thị công khai hay mã ẩn
    isActive: { type: Boolean, default: true },  // Cho phép ngưng sử dụng mã
    discountType: { type: String, enum: ["percentage", "fixed"], required: true },
    discountValue: { type: Number, required: true },
    maxDiscountAmount: { type: Number, default: null }, // Giới hạn số tiền giảm tối đa (nếu là percentage)
    
    // Các điều kiện áp dụng
    minOrderValue: { type: Number, default: 0 }, // Giá trị đơn hàng tối thiểu
    minTicketQuantity: { type: Number, default: 1 }, // Số lượng vé tối thiểu trong đơn
    applicableTicketTypes: [{ type: mongoose.Schema.Types.ObjectId, ref: "TicketType" }], // Mảng các hạng vé. Nếu trống -> áp dụng mọi hạng vé.
    
    // Các giới hạn lượt dùng
    maxUses: { type: Number, default: 1 },       // Tổng số lượt dùng tối đa
    usedCount: { type: Number, default: 0 },     // Đã dùng bao nhiêu lượt
    maxUsesPerUser: { type: Number, default: 1 },// Mỗi khách được dùng mấy lần
    
    // Thời hạn
    validFrom: { type: Date, required: true },
    validUntil: { type: Date, required: true },
    
    // Track Lịch sử sử dụng để biết User nào đã dùng đơn nào
    usedBy: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
        usedAt: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now },
});

const refundRequestSchema = new mongoose.Schema({
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    refundAmount: { type: Number, required: true },
    reason: String,
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: Date,
    rejectionReason: String,
    createdAt: { type: Date, default: Date.now },
});

const eventGateSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    gateName: { type: String, required: true },
});

const gateAssignmentSchema = new mongoose.Schema({
    gateId: { type: mongoose.Schema.Types.ObjectId, ref: "EventGate", required: true },
    staffUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    createdAt: { type: Date, default: Date.now },
});

const eventAssignmentSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    managerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedAt: { type: Date, default: Date.now },
});

const eventArtistSchema = new mongoose.Schema(
    {
        eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
        artistId: { type: mongoose.Schema.Types.ObjectId, ref: "Artist", required: true },
    },
    { timestamps: true },
);

const reviewSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
});

export const Event = mongoose.model("Event", eventSchema);
export const TicketType = mongoose.model("TicketType", ticketTypeSchema);
export const SeatingChart = mongoose.model("SeatingChart", seatingChartSchema);
export const Section = mongoose.model("Section", sectionSchema);
export const Row = mongoose.model("Row", rowSchema);
export const Seat = mongoose.model("Seat", seatSchema);
export const GuestList = mongoose.model("GuestList", guestListSchema);
export const PromoCode = mongoose.model("PromoCode", promoSchema);
export const RefundRequest = mongoose.model("RefundRequest", refundRequestSchema);
export const EventGate = mongoose.model("EventGate", eventGateSchema);
export const GateAssignment = mongoose.model("GateAssignment", gateAssignmentSchema);
export const EventAssignment = mongoose.model("EventAssignment", eventAssignmentSchema);
export const EventArtist = mongoose.model("EventArtist", eventArtistSchema);
export const Review = mongoose.model("Review", reviewSchema);
