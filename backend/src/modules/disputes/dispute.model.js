import mongoose from "mongoose";

const disputeSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
    resolution: { type: String }
}, { timestamps: true });

export const Dispute = mongoose.model("Dispute", disputeSchema);
