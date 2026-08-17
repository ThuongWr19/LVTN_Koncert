import mongoose from "mongoose";

const reportSnapshotSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["daily", "weekly", "monthly", "all_time"],
            required: true,
        },
        startDate: { type: Date },
        endDate: { type: Date },
        
        totalRevenue: { type: Number, default: 0 },
        totalPlatformFee: { type: Number, default: 0 },
        
        totalTicketsSold: { type: Number, default: 0 },
        ticketSalesByType: [
            {
                ticketTypeName: String,
                quantity: Number,
                revenue: Number
            }
        ],
        
        revenueByEvent: [
            {
                eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
                eventName: String,
                revenue: Number,
                ticketsSold: Number
            }
        ],

        newUsersCount: { type: Number, default: 0 },
        
        generatedAt: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

reportSnapshotSchema.index({ type: 1, startDate: -1 });

export const ReportSnapshot = mongoose.model("ReportSnapshot", reportSnapshotSchema);
