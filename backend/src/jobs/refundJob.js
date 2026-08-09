import mongoose from "mongoose";
import { Event } from "../modules/events/event.model.js";
import { EventCancellationRequest } from "../modules/events/eventCancellationRequest.model.js";
import { Ticket, TicketTransfer } from "../modules/tickets/ticket.model.js";
import { User, WalletTransaction } from "../modules/users/user.model.js";
import { sendEventCancellationStatusEmail, sendRefundNotificationEmail } from "../utils/utils.js";
import { Notification } from "../modules/notifications/notification.model.js";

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

            let hasMore = true;
            const batchSize = 50;
            let processedCount = 0;

            while (hasMore) {
                const tickets = await Ticket.find({ eventId, status: { $in: ["active", "checked_in"] } })
                    .limit(batchSize);

                if (tickets.length === 0) {
                    hasMore = false;
                    break;
                }

                const session = await mongoose.startSession();
                session.startTransaction();

                try {
                    for (const ticket of tickets) {
                        const refundAmount = ticket.purchasePrice || 0;

                        await Event.findByIdAndUpdate(eventId, { $inc: { escrowBalance: -refundAmount } }, { session });

                        const user = await User.findByIdAndUpdate(ticket.userId, { $inc: { walletBalance: refundAmount } }, { new: true, session });

                        await Notification.insertMany([{
                            userId: ticket.userId,
                            title: "Hoàn tiền sự kiện bị hủy",
                            content: `Sự kiện "${event.name}" đã bị hủy. Hệ thống hoàn lại ${new Intl.NumberFormat("vi-VN").format(refundAmount)} VNĐ vào ví của bạn.`,
                            type: "ticket"
                        }], { session });

                        if (user && user.email) {
                            sendRefundNotificationEmail(user.email, user.full_name, event.name, refundAmount).catch(e => console.error("Lỗi gửi email:", e));
                        }

                        await WalletTransaction.insertMany([{
                            userId: ticket.userId,
                            eventId: eventId,
                            amount: refundAmount,
                            type: "refund_event_cancelled",
                            status: "success",
                            description: `Hoàn tiền vé ${ticket.ticketCode} do sự kiện bị hủy`
                        }], { session });

                        ticket.status = "cancelled";
                        ticket.cancellationReason = "Sự kiện bị hủy";
                        await ticket.save({ session });

                        await TicketTransfer.updateMany({ ticketId: ticket._id, status: "pending" }, { status: "cancelled" }, { session });
                    }

                    await session.commitTransaction();
                    session.endSession();
                    processedCount += tickets.length;
                    console.log(`[REFUND JOB] Đã hoàn tiền ${processedCount} vé...`);
                } catch (err) {
                    await session.abortTransaction();
                    session.endSession();
                    console.error("[REFUND JOB] Lỗi trong lúc hoàn tiền 1 lô vé:", err);
                    throw err;
                }
            }

            event.status = "cancelled";
            await event.save();

            if (request) {
                request.status = "completed";
                await request.save();
            }

            console.log(`[REFUND JOB] Đã hoàn thành hoàn tiền cho toàn bộ ${processedCount} vé của sự kiện ${eventId}`);

        } catch (error) {
            console.error(`[REFUND JOB] Lỗi chí mạng khi hoàn tiền sự kiện ${eventId}:`, error);
        }
    }
}

export const refundQueue = new SimpleQueue();
