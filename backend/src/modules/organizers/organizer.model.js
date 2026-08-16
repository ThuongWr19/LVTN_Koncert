import { Timestamp } from "mongodb";
import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        taxCode: { type: String },
        address: { type: String },
        email: { type: String },
        phone: { type: String },
        description: { type: String },
        logoUrl: { type: String },
        bankAccountInfo: { accountNumber: String, bankName: String, accountHolder: String, encrypted: Boolean },
        status: { type: String, enum: ["pending", "approved", "rejected", "locked"], default: "pending" },
        lockReason: { type: String },
        walletBalance: { type: Number, default: 0 },
    },
    { timestamps: true },
);

const orgWalletTransactionSchema = new mongoose.Schema(
    {
        orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
        eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
        amount: { type: Number, required: true },
        type: { type: String, enum: ["ticket_sale", "withdrawal", "refund", "escrow_release", "refund_event_cancelled", "platform_fee", "event_deposit", "deposit_refund", "mock_topup", "topup", "ads_payment"], required: true },
        status: { type: String, enum: ["pending", "success", "failed"], required: true },
        referenceId: { type: mongoose.Schema.Types.ObjectId, required: true },
        description: { type: String },
    },
    { timestamps: true }
);

const organizerMemberSchema = new mongoose.Schema({
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "manager", "staff"], required: true },
    status: { type: String, enum: ["active", "pending", "revoked", "rejected"], default: "pending" },
    invitedAt: { type: Date, default: Date.now },
    joinedAt: { type: Date },
    rejectionReason: { type: String },
    rejectedAt: { type: Date },
    revokedAt: { type: Date },
});

const organizerRequestSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        orgName: { type: String, required: true },
        taxCode: { type: String },
        address: { type: String },
        email: { type: String },
        phone: { type: String },
        description: { type: String },
        verificationDocument: [String],
        status: { type: String, enum: ["pending", "approve", "rejected"], default: "pending" },
        approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        approvedAt: Date,
        rejectionReason: String,
        orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization" },
    },
    { timestamps: true },
);

const pendingOrgInviteSchema = new mongoose.Schema({
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    email: { type: String, required: true },
    role: { type: String, enum: ["manager", "staff"], required: true },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    expiresAt: { type: Date, required: true }
}, { timestamps: true });

const followOrganizationSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    },
    { timestamps: true },
);
followOrganizationSchema.index({ userId: 1, orgId: 1 }, { unique: true });

export const Organization = mongoose.model("Organization", organizationSchema);
export const OrgWalletTransaction = mongoose.model("OrgWalletTransaction", orgWalletTransactionSchema);
export const FollowOrganization = mongoose.model("FollowOrganization", followOrganizationSchema);
export const OrganizerMember = mongoose.model("OrganizerMember", organizerMemberSchema);
export const OrganizerRequest = mongoose.model("OrganizerRequest", organizerRequestSchema);
export const PendingOrgInvite = mongoose.model("PendingOrgInvite", pendingOrgInviteSchema);
