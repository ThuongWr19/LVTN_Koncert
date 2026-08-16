import cron from "node-cron";
import cacheService from "./cacheService.js";
import { ReportSnapshot } from "../modules/admin/reportSnapshot.model.js";
import { Order, ResaleOrder } from "../modules/orders/order.model.js";
import { Ticket } from "../modules/tickets/ticket.model.js";
import { User } from "../modules/users/user.model.js";

class BiService {
    /**
     * Chạy Aggregation Pipeline lấy thông kê và cache lại
     */
    async generateDashboardStats() {
        try {
            console.log("[BI Service] Running aggregation pipeline...");
            
            // Lấy thời gian từ đầu tháng
            const currentMonthStart = new Date();
            currentMonthStart.setDate(1);
            currentMonthStart.setHours(0, 0, 0, 0);

            // Tái sử dụng/Mở rộng Aggregation từ order
            const orderAgg = await Order.aggregate([
                { $match: { status: "completed" } },
                { $group: { 
                    _id: null, 
                    totalRevenue: { 
                        $sum: { $cond: [{ $eq: ["$isSystemVoucher", true] }, "$totalAmount", "$finalAmount"] }
                    }, 
                    platformFee: { 
                        $sum: { $subtract: ["$platformFee", { $cond: [{ $eq: ["$isSystemVoucher", true] }, "$discountAmount", 0] }] } 
                    } 
                } },
            ]);

            const resaleAgg = await ResaleOrder.aggregate([
                { $match: { status: "completed" } },
                { $group: { _id: null, totalRevenue: { $sum: "$amount" }, platformFee: { $sum: "$platformFee" } } },
            ]);

            const newUsersCount = await User.countDocuments({ createdAt: { $gte: currentMonthStart } });
            const totalTicketsSold = await Ticket.countDocuments({ status: { $ne: "cancelled" } });

            // Phân bổ vé bán theo loại
            const ticketSalesByTypeAgg = await Ticket.aggregate([
                { $match: { status: { $ne: "cancelled" } } },
                { $lookup: { from: "tickettypes", localField: "ticketTypeId", foreignField: "_id", as: "typeData" } },
                { $unwind: "$typeData" },
                { $group: {
                    _id: "$ticketTypeId",
                    ticketTypeName: { $first: "$typeData.name" },
                    eventId: { $first: "$eventId" },
                    quantity: { $sum: 1 },
                    revenue: { $sum: "$typeData.price" }
                } },
                { $lookup: { from: "events", localField: "eventId", foreignField: "_id", as: "eventData" } },
                { $unwind: { path: "$eventData", preserveNullAndEmptyArrays: true } },
                { $project: {
                    _id: 1,
                    ticketTypeName: { 
                        $cond: {
                            if: { $ifNull: ["$eventData.name", false] },
                            then: { $concat: ["$eventData.name", " - ", "$ticketTypeName"] },
                            else: "$ticketTypeName"
                        }
                    },
                    quantity: 1,
                    revenue: 1
                }}
            ]);

            // Xếp hạng doanh thu theo sự kiện
            const revenueByEventAgg = await Order.aggregate([
                { $match: { status: "completed" } },
                { $group: { 
                    _id: "$eventId", 
                    revenue: { 
                        $sum: { $cond: [{ $eq: ["$isSystemVoucher", true] }, "$totalAmount", "$finalAmount"] }
                    }
                } },
                { $sort: { revenue: -1 } },
                { $limit: 10 },
                { $lookup: { from: "events", localField: "_id", foreignField: "_id", as: "eventData" } },
                { $unwind: "$eventData" },
                { $project: { _id: 0, eventId: "$_id", eventName: "$eventData.name", revenue: 1 } }
            ]);

            // Lưu hoặc cập nhật snapshot (All Time)
            const stats = {
                type: "all_time",
                startDate: new Date(2000, 0, 1),
                endDate: new Date(),
                totalRevenue: (orderAgg[0]?.totalRevenue || 0) + (resaleAgg[0]?.totalRevenue || 0),
                totalPlatformFee: (orderAgg[0]?.platformFee || 0) + (resaleAgg[0]?.platformFee || 0),
                totalTicketsSold: totalTicketsSold,
                newUsersCount: newUsersCount,
                revenueByEvent: revenueByEventAgg,
                ticketSalesByType: ticketSalesByTypeAgg,
                generatedAt: new Date()
            };

            await ReportSnapshot.findOneAndUpdate(
                { type: "all_time" },
                { $set: stats },
                { upsert: true, returnDocument: 'after' }
            );

            // Cache data
            cacheService.set("bi_dashboard_stats", stats, 900); // 15 mins TTL
            console.log("[BI Service] Dashboard stats generated and cached successfully");
            
            return stats;
        } catch (error) {
            console.error("[BI Service] Error generating dashboard stats:", error);
            throw error;
        }
    }

    /**
     * Khởi tạo Cron Job
     */
    runCronJobs() {
        // Chạy lúc 2:00 AM mỗi ngày để tính toán snapshot
        cron.schedule("0 2 * * *", async () => {
            console.log("[Cron] Running daily BI Snapshot...");
            await this.generateDashboardStats();
        });
        
        console.log("[BI Service] Cron jobs initialized");
    }
}

export default new BiService();
