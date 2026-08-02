import mongoose from "mongoose";

const eventCancellationRequestSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: { type: String, required: true },
    status: { 
        type: String, 
        enum: ['pending', 'approved', 'rejected', 'processing_refund', 'completed', 'failed'], 
        default: 'pending' 
    },
    rejectionReason: { type: String },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    processedAt: { type: Date }
}, { timestamps: true });

export const EventCancellationRequest = mongoose.model("EventCancellationRequest", eventCancellationRequestSchema);
