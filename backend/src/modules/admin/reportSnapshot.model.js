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
        
        // Dữ liệu doanh thu
        totalRevenue: { type: Number, default: 0 },
        totalPlatformFee: { type: Number, default: 0 },
        
        // Dữ liệu vé
        totalTicketsSold: { type: Number, default: 0 },
        ticketSalesByType: [
            {
                ticketTypeName: String,
                quantity: Number,
                revenue: Number
            }
        ],
        
        // Dữ liệu sự kiện
        revenueByEvent: [
            {
                eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
                eventName: String,
                revenue: Number,
                ticketsSold: Number
            }
        ],

        // Dữ liệu người dùng
        newUsersCount: { type: Number, default: 0 },
        
        // Bắt buộc
        generatedAt: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

// Indexing for faster query by type and date
reportSnapshotSchema.index({ type: 1, startDate: -1 });

export const ReportSnapshot = mongoose.model("ReportSnapshot", reportSnapshotSchema);
