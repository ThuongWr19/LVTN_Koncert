import { Dispute } from "../../disputes/dispute.model.js";
import { Order } from "../../orders/order.model.js";
import { Ticket, TicketTransfer } from "../../tickets/ticket.model.js";
import { User, WalletTransaction } from "../../users/user.model.js";
import { Event } from "../../events/event.model.js";
import { Notification } from "../../notifications/notification.model.js";
import { AuditLog } from "../admin.model.js";
import { sendDisputeResolutionEmail } from "../../../utils/utils.js";
import mongoose from "mongoose";

// [GET] /api/admin/disputes
export const getAllDisputes = async (req, res) => {
    try {
        const { status = "all", page = 1, limit = 10 } = req.query;
        let query = {};
        if (status !== "all") query.status = status;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const [disputes, total] = await Promise.all([
            Dispute.find(query)
                .populate({ path: "eventId", select: "name orgId" })
                .populate({ path: "userId", select: "full_name email avatarUrl" })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Dispute.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            data: disputes,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [PUT] /api/admin/disputes/:id/resolve
export const resolveDispute = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { id } = req.params;
        const { resolution, isRefund } = req.body;
        
        if (!resolution || resolution.trim() === "") {
            return res.status(400).json({ success: false, message: "Vui lòng nhập nội dung giải quyết" });
        }

        const dispute = await Dispute.findById(id).session(session);
        if (!dispute) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy khiếu nại" });
        }

        if (dispute.status === "resolved") {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Khiếu nại này đã được giải quyết trước đó" });
        }

        const event = await Event.findById(dispute.eventId).session(session);
        const user = await User.findById(dispute.userId).session(session);

        let refundAmount = 0;

        if (isRefund) {
            // Find completed orders for this user and event
            const orders = await Order.find({ userId: dispute.userId, eventId: dispute.eventId, status: "completed" }).session(session);
            
            for (const order of orders) {
                const amount = order.finalAmount || 0;
                refundAmount += amount;

                const isEscrowReleased = event.status === "completed";
                const incrementAmount = order.isSystemVoucher ? (order.totalAmount || 0) : amount;

                if (isEscrowReleased) {
                    const netOrganizerAmount = incrementAmount - (order.platformFee || 0);
                    const { Organization, OrgWalletTransaction } = await import("../../organizers/organizer.model.js");
                    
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
                        description: `Hoàn tiền do khiếu nại (Admin giải quyết). Đơn hàng ${order._id.toString().substring(0, 8).toUpperCase()}`
                    }], { session });
                } else {
                    await Event.findByIdAndUpdate(dispute.eventId, { $inc: { escrowBalance: -incrementAmount } }, { session });
                }

                order.status = "cancelled";
                await order.save({ session });
            }

            if (refundAmount > 0) {
                await User.findByIdAndUpdate(dispute.userId, { $inc: { walletBalance: refundAmount } }, { session });

                await WalletTransaction.insertMany([{
                    userId: dispute.userId,
                    eventId: dispute.eventId,
                    amount: refundAmount,
                    type: "refund",
                    status: "success",
                    description: `Hoàn tiền do khiếu nại sự kiện "${event?.name || 'Sự kiện'}". Lý do: ${resolution}`
                }], { session });
            }

            // Cancel tickets
            const tickets = await Ticket.find({ userId: dispute.userId, eventId: dispute.eventId, status: { $in: ["active", "checked_in"] } }).session(session);
            for (const ticket of tickets) {
                ticket.status = "cancelled";
                ticket.cancellationReason = `Admin giải quyết khiếu nại: ${resolution}`;
                await ticket.save({ session });
                await TicketTransfer.updateMany({ ticketId: ticket._id, status: "pending" }, { status: "cancelled" }, { session });
            }
        }

        dispute.status = "resolved";
        dispute.resolution = resolution;
        await dispute.save({ session });

        await AuditLog.create({
            actor_id: req.user.userId,
            action: "resolve_dispute",
            target_type: "Dispute",
            target_id: dispute._id,
            reason: `Admin giải quyết khiếu nại. Có hoàn tiền: ${isRefund ? 'Có' : 'Không'}`,
        });

        // Notifications
        let notifContent = `Khiếu nại của bạn về sự kiện "${event?.name}" đã được Admin giải quyết. Nội dung: ${resolution}.`;
        if (isRefund && refundAmount > 0) {
            notifContent += ` Hệ thống đã hoàn lại ${new Intl.NumberFormat("vi-VN").format(refundAmount)} VNĐ vào ví của bạn.`;
        }

        await Notification.create({
            userId: dispute.userId,
            title: "Kết quả giải quyết khiếu nại",
            content: notifContent,
            type: "system"
        });

        // Try to send email
        try {
            if (sendDisputeResolutionEmail) {
                await sendDisputeResolutionEmail(user.email, user.full_name, event?.name, resolution, isRefund, refundAmount);
            }
        } catch (e) {
            console.error("Lỗi gửi email:", e);
        }

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({ success: true, message: "Giải quyết khiếu nại thành công!" });
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};
