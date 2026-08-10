import mongoose from "mongoose";
import { Event } from "../modules/events/event.model.js";
import { EventCancellationRequest } from "../modules/events/eventCancellationRequest.model.js";
import { Ticket, TicketTransfer } from "../modules/tickets/ticket.model.js";
import { User, WalletTransaction } from "../modules/users/user.model.js";
import { sendRefundNotificationEmail } from "../utils/utils.js";
import { Notification } from "../modules/notifications/notification.model.js";
import { Organization, OrgWalletTransaction } from "../modules/organizers/organizer.model.js";
import { Order } from "../modules/orders/order.model.js";
import { OrderItem } from "../modules/orders/orderItem.model.js";

class SimpleQueue {
    constructor() {
        this.jobs = [];
        this.isProcessing = false;
    }

    async add(name, data) {
        this.jobs.push({ name, data });
        if (!this.isProcessing) {
            this.process();
        }
    }

    async process() {
        this.isProcessing = true;
        while (this.jobs.length > 0) {
            const job = this.jobs.shift();
            if (job.name === "refundEvent") {
                await this.handleRefundEvent(job.data);
            }
        }
        this.isProcessing = false;
    }

    async handleRefundEvent({ eventId, requestId }) {
        try {
            console.log(`[REFUND JOB] Bắt đầu hoàn tiền sự kiện ${eventId}`);
            const event = await Event.findById(eventId);
            if (!event || event.status !== "cancelled_pending_refund") {
                console.log(`[REFUND JOB] Sự kiện không hợp lệ để hoàn tiền.`);
                return;
            }

            const request = await EventCancellationRequest.findById(requestId);

            // Kiểm tra xem sự kiện đã giải ngân chưa
            const escrowTx = await OrgWalletTransaction.findOne({ eventId, type: "escrow_release", status: "success" });
            const isEscrowReleased = !!escrowTx;
            console.log(`[REFUND JOB] Trạng thái giải ngân Escrow: ${isEscrowReleased}`);

            let hasMore = true;
            const batchSize = 20; // Xử lý theo lô đơn hàng
            let processedCount = 0;

            while (hasMore) {
                // Lấy danh sách đơn hàng đã hoàn tất
                const orders = await Order.find({ eventId, status: "completed" }).limit(batchSize);

                if (orders.length === 0) {
                    hasMore = false;
                    break;
                }

                const session = await mongoose.startSession();
                session.startTransaction();

                try {
                    for (const order of orders) {
                        const refundAmount = order.finalAmount || 0;
                        const incrementAmount = order.isSystemVoucher ? (order.totalAmount || 0) : refundAmount;

                        // 1. Thu hồi từ Escrow hoặc Wallet của BTC
                        if (isEscrowReleased) {
                            const netOrganizerAmount = incrementAmount - (order.platformFee || 0);
                            await Organization.findByIdAndUpdate(
                                event.orgId,
                                { $inc: { walletBalance: -netOrganizerAmount } },
                                { session }
                            );

                            await OrgWalletTransaction.insertMany([{
                                orgId: event.orgId,
                                eventId: event._id,
                                amount: -netOrganizerAmount,
                                type: "refund_event_cancelled",
                                status: "success",
                                referenceId: order._id,
                                description: `Thu hồi tiền đơn hàng ${order._id.toString().substring(0, 8).toUpperCase()} do sự kiện bị hủy`
                            }], { session });
                        } else {
                            await Event.findByIdAndUpdate(eventId, { $inc: { escrowBalance: -incrementAmount } }, { session });
                        }

                        // 2. Hoàn tiền cho User
                        const user = await User.findByIdAndUpdate(order.userId, { $inc: { walletBalance: refundAmount } }, { new: true, session });

                        // 3. Thông báo và ghi nhận giao dịch User
                        await Notification.insertMany([{
                            userId: order.userId,
                            title: "Hoàn tiền sự kiện bị hủy",
                            content: `Sự kiện "${event.name}" đã bị hủy. Hệ thống hoàn lại ${new Intl.NumberFormat("vi-VN").format(refundAmount)} VNĐ vào ví của bạn.`,
                            type: "system"
                        }], { session });

                        if (user && user.email) {
                            sendRefundNotificationEmail(user.email, user.full_name, event.name, refundAmount).catch(e => console.error("Lỗi gửi email:", e));
                        }

                        await WalletTransaction.insertMany([{
                            userId: order.userId,
                            eventId: eventId,
                            amount: refundAmount,
                            type: "refund_event_cancelled",
                            status: "success",
                            description: `Hoàn tiền đơn hàng ${order._id.toString().substring(0, 8).toUpperCase()} do sự kiện bị hủy`
                        }], { session });

                        // 4. Hủy vé và TicketTransfer
                        const orderItems = await OrderItem.find({ orderId: order._id }).session(session);
                        const orderItemIds = orderItems.map(item => item._id);
                        const tickets = await Ticket.find({ orderItemId: { $in: orderItemIds }, status: { $in: ["active", "checked_in"] } }).session(session);
                        for (const ticket of tickets) {
                            ticket.status = "cancelled";
                            ticket.cancellationReason = "Sự kiện bị hủy";
                            await ticket.save({ session });
                            
                            await TicketTransfer.updateMany({ ticketId: ticket._id, status: "pending" }, { status: "cancelled" }, { session });
                        }

                        // 5. Cập nhật trạng thái Order
                        order.status = "cancelled";
                        await order.save({ session });
                    }

                    await session.commitTransaction();
                    session.endSession();
                    processedCount += orders.length;
                    console.log(`[REFUND JOB] Đã hoàn tiền ${processedCount} đơn hàng...`);
                } catch (err) {
                    await session.abortTransaction();
                    session.endSession();
                    console.error("[REFUND JOB] Lỗi trong lúc hoàn tiền 1 lô đơn hàng:", err);
                    throw err;
                }
            }

            event.status = "cancelled";
            await event.save();

            if (request) {
                request.status = "completed";
                await request.save();
            }

            console.log(`[REFUND JOB] Đã hoàn thành hoàn tiền cho toàn bộ ${processedCount} đơn hàng của sự kiện ${eventId}`);

        } catch (error) {
            console.error(`[REFUND JOB] Lỗi chí mạng khi hoàn tiền sự kiện ${eventId}:`, error);
        }
    }
}

export const refundQueue = new SimpleQueue();
