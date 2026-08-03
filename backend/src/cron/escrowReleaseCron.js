import mongoose from "mongoose";
import { Event } from "../modules/events/event.model.js";
import { Dispute } from "../modules/disputes/dispute.model.js";
import { Organization, OrgWalletTransaction } from "../modules/organizers/organizer.model.js";
import { AuditLog } from "../modules/admin/admin.model.js";

// Chạy định kỳ mỗi 12 giờ
export const scheduleEscrowRelease = () => {
    setInterval(async () => {
        console.log("[CRON] Bắt đầu quét giải phóng Escrow cho các sự kiện đã kết thúc...");

        try {
            // Lấy các sự kiện đã completed hoặc ended
            const date14DaysAgo = new Date();
            date14DaysAgo.setDate(date14DaysAgo.getDate() - 14);

            const events = await Event.find({
                status: { $in: ["completed", "ended", "published"] },
                endDate: { $lt: date14DaysAgo },
                escrowBalance: { $gt: 0 }
            });

            for (const event of events) {
                // Kiểm tra có tranh chấp nào đang mở không
                const hasOpenDispute = await Dispute.exists({ eventId: event._id, status: "open" });
                
                if (hasOpenDispute) {
                    console.log(`[CRON] Sự kiện ${event._id} có khiếu nại chưa giải quyết. Bỏ qua giải phóng Escrow.`);
                    continue; // Bỏ qua sự kiện này
                }

                const session = await mongoose.startSession();
                session.startTransaction();

                try {
                    const totalEscrow = event.escrowBalance;
                    
                    // Giả sử lấy phí từ event, hoặc mặc định 5%
                    // Trong thực tế, PlatformFee cần được fetch theo config
                    const feePercent = 0.05; // 5%
                    const platformFee = Math.round(totalEscrow * feePercent);
                    const netRevenue = totalEscrow - platformFee;

                    // 1. Reset Escrow
                    event.escrowBalance = 0;
                    event.status = "completed"; // Đánh dấu hoàn thành chính thức
                    await event.save({ session });

                    const depositToRefund = event.depositAmount || 0;

                    // 2. Cộng tiền cho BTC
                    await Organization.findByIdAndUpdate(event.orgId, { $inc: { walletBalance: netRevenue + depositToRefund } }, { session });

                    // 3. Ghi nhận giao dịch BTC
                    const txs = [{
                        orgId: event.orgId,
                        eventId: event._id,
                        amount: netRevenue,
                        type: "escrow_release",
                        status: "success",
                        description: `Giải phóng tiền bán vé sau sự kiện (Đã trừ ${platformFee.toLocaleString()}đ phí nền tảng)`,
                        referenceId: event._id, // Có thể referenceId là event._id
                    }];

                    if (depositToRefund > 0) {
                        txs.push({
                            orgId: event.orgId,
                            eventId: event._id,
                            amount: depositToRefund,
                            type: "deposit_refund",
                            status: "success",
                            description: `Hoàn trả tiền ký quỹ sự kiện: ${event.name}`,
                            referenceId: event._id,
                        });
                    }

                    await OrgWalletTransaction.create(txs, { session });

                    // 4. Ghi nhận doanh thu Platform (AuditLog)
                    await AuditLog.create([{
                        actor_id: null,
                        action: "platform_fee_collected",
                        target_type: "Event",
                        target_id: event._id,
                        reason: "Hệ thống tự động thu phí nền tảng sau sự kiện",
                        severity: "info",
                        details: { platformFee, netRevenue, totalEscrow }
                    }], { session });

                    await session.commitTransaction();
                    session.endSession();
                    console.log(`[CRON] Đã giải phóng thành công ${totalEscrow}đ cho sự kiện ${event._id}`);
                } catch (err) {
                    await session.abortTransaction();
                    session.endSession();
                    console.error(`[CRON] Lỗi khi giải phóng Escrow cho sự kiện ${event._id}:`, err);
                }
            }
            
            console.log("[CRON] Hoàn tất quét giải phóng Escrow.");
        } catch (error) {
            console.error("[CRON] Lỗi tổng quát trong escrowReleaseCron:", error);
        }
    }, 12 * 60 * 60 * 1000); // 12 tiếng chạy 1 lần
};
