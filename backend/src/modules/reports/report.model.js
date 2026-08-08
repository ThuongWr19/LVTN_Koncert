import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: { 
        type: String, 
        enum: ["scam", "inappropriate", "fake_tickets", "other"], 
        required: true 
    },
    details: { type: String, required: true },
    status: { 
        type: String, 
        enum: ["pending", "resolved", "dismissed"], 
        default: "pending" 
    },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const Report = mongoose.model("Report", reportSchema);
export default Report;
