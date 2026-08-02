import cron from "node-cron";
import { EventCancellationRequest } from "../modules/events/eventCancellationRequest.model.js";
import { Event } from "../modules/events/event.model.js";
import { AuditLog } from "../modules/admin/admin.model.js";

// Chạy vào 3:00 sáng mỗi ngày
export const scheduleCancellationTimeout = () => {
    cron.schedule("0 3 * * *", async () => {
        console.log("[CRON] Bắt đầu quét Yêu cầu hủy sự kiện quá hạn...");

        try {
            const date7DaysAgo = new Date();
            date7DaysAgo.setDate(date7DaysAgo.getDate() - 7);

            // Tìm các yêu cầu hủy đang pending quá 7 ngày
            const expiredRequests = await EventCancellationRequest.find({
                status: "pending",
                createdAt: { $lt: date7DaysAgo }
            });

            for (const request of expiredRequests) {
                // Tự động từ chối
                request.status = "rejected";
                request.rejectionReason = "Tự động từ chối do quá 7 ngày không được xử lý.";
                request.processedAt = new Date();
                await request.save();

                // Trả Event về published
                const event = await Event.findById(request.eventId);
                if (event) {
                    event.status = "published";
                    await event.save();
                }

                await AuditLog.create({
                    actor_id: null,
                    action: "reject_event_cancellation_timeout",
                    target_type: "EventCancellationRequest",
                    target_id: request._id,
                    reason: "Hệ thống tự động từ chối yêu cầu hủy quá hạn (7 ngày)",
                    severity: "warning",
                });
                
                console.log(`[CRON] Đã tự động từ chối yêu cầu hủy ${request._id} của sự kiện ${request.eventId}`);
            }

            console.log("[CRON] Hoàn tất quét Yêu cầu hủy quá hạn.");
        } catch (error) {
            console.error("[CRON] Lỗi tổng quát trong cancellationTimeoutCron:", error);
        }
    });
};
