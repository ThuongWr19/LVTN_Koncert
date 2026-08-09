import mongoose from "mongoose";
import { Event } from "../modules/events/event.model.js";
import { Dispute } from "../modules/disputes/dispute.model.js";
import { Organization, OrgWalletTransaction } from "../modules/organizers/organizer.model.js";
import { AuditLog } from "../modules/admin/admin.model.js";

export const scheduleEscrowRelease = () => {
    setInterval(
        async () => {
            console.log("[CRON] Bắt đầu quét giải phóng Escrow cho các sự kiện đã kết thúc...");

            try {
                const date14DaysAgo = new Date();
                date14DaysAgo.setDate(date14DaysAgo.getDate() - 14);

                const events = await Event.find({
                    status: { $in: ["ended", "published"] },
                    endDate: { $lt: date14DaysAgo }
                });

                for (const event of events) {
                    const hasOpenDispute = await Dispute.exists({ eventId: event._id, status: "open" });

                    if (hasOpenDispute) {
                        console.log(
                            `[CRON] Sự kiện ${event._id} có khiếu nại chưa giải quyết. Bỏ qua giải phóng Escrow.`,
                        );
                        continue;
                    }

                    const session = await mongoose.startSession();
                    session.startTransaction();

                    try {
                        const { Order } = await import("../modules/orders/order.model.js");
                        const orderAgg = await Order.aggregate([
                            { $match: { eventId: event._id, status: "completed" } },
                            { $group: { 
                                _id: null, 
                                totalGross: {
                                    $sum: {
                                        $cond: [
                                            { $eq: ["$isSystemVoucher", true] },
                                            "$totalAmount",
                                            "$finalAmount"
                                        ]
                                    }
                                },
                                totalFee: { $sum: "$platformFee" } 
                            } }
                        ]);
                        
                        const totalGross = orderAgg[0]?.totalGross || 0;
                        const platformFee = orderAgg[0]?.totalFee || 0;
                        const netRevenue = totalGross - platformFee;
                        const totalEscrow = event.escrowBalance; // Keep for logging purposes

                        event.escrowBalance = 0;
                        event.status = "completed";
                        await event.save({ session });

                        const depositToRefund = event.depositAmount || 0;

                        await Organization.findByIdAndUpdate(
                            event.orgId,
                            { $inc: { walletBalance: netRevenue + depositToRefund } },
                            { session },
                        );

                        const txs = [
                            {
                                orgId: event.orgId,
                                eventId: event._id,
                                amount: netRevenue,
                                type: "escrow_release",
                                status: "success",
                                description: `Giải phóng tiền bán vé sau sự kiện (Đã trừ ${platformFee.toLocaleString()}đ phí nền tảng)`,
                                referenceId: event._id,
                            },
                        ];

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

                        await AuditLog.create(
                            [
                                {
                                    actor_id: null,
                                    action: "platform_fee_collected",
                                    target_type: "Event",
                                    target_id: event._id,
                                    reason: "Hệ thống tự động thu phí nền tảng sau sự kiện",
                                    severity: "info",
                                    details: { platformFee, netRevenue, totalEscrow },
                                },
                            ],
                            { session },
                        );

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
        },
        12 * 60 * 60 * 1000,
    ); // 12 tiếng chạy 1 lần
};
