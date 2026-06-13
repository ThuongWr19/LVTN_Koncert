import { Timestamp } from "mongodb";
import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        taxCode: { type: String },
        address: { type: String },
        logoUrl: { type: String },
        bankAccountInfo: { accountNumber: String, bankName: String, accountHolder: String, encrypted: Boolean },
        status: { type: String, enum: ["pending", "approved", "rejected", "locked"], default: "pending" },
    },
    { timestamps: true },
);

const organizerMemberSchema = new mongoose.Schema({
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "manager", "staff"], required: true },
    status: { type: String, enum: ["active", "pending", "revoked"], default: "pending" },
    invitedAt: { type: Date, default: Date.now },
    joinedAt: { type: Date },
});

const organizerRequestSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        orgName: { type: String, required: true },
        taxCode: { type: String },
        address: { type: String },
        verificationDocument: [String],
        status: { type: String, enum: ["pending", "approve", "rejected"], default: "pending" },
        approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        approvedAt: Date,
        rejectionReason: String,
        orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization" },
    },
    { timestamps: true },
);

export const Organization = mongoose.model("Organization", organizationSchema);
export const OrganizerMember = mongoose.model("OrganizerMember", organizerMemberSchema);
export const OrganizerRequest = mongoose.model("OrganizerRequest", organizerRequestSchema);
