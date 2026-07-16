import { Order } from "../modules/orders/order.model.js";
import { OrderItem } from "../modules/orders/orderItem.model.js";
import { Seat, TicketType } from "../modules/events/event.model.js";
import { SystemSetting } from "../modules/admin/admin.model.js";

export const startOrderCronJob = () => {
    setInterval(async () => {
        try {
            const settings = await SystemSetting.findOne({});
            const ticketHoldTime = settings?.ticketHoldTime || 10;

            const expireThreshold = new Date(Date.now() - ticketHoldTime * 60 * 1000);

            const expiredOrders = await Order.find({ status: "pending", createdAt: { $lt: expireThreshold } });

            if (expiredOrders.length > 0) {
                console.log(`[CronJob] Tìm thấy ${expiredOrders.length} đơn hàng quá hạn. Đang tiến hành huỷ...`);

                for (const order of expiredOrders) {
                    order.status = "cancelled";
                    await order.save();

                    const items = await OrderItem.find({ orderId: order._id });
                    let seatIdsToRelease = [];

                    for (const item of items) {
                        if (item.seatIds && item.seatIds.length > 0) {
                            seatIdsToRelease = seatIdsToRelease.concat(item.seatIds);
                        }

                        await TicketType.findByIdAndUpdate(item.ticketTypeId, { $inc: { quantity: item.quantity } });
                    }

                    if (seatIdsToRelease.length > 0) {
                        await Seat.updateMany({ _id: { $in: seatIdsToRelease } }, { $set: { status: "available" } });

                        if (global.io) {
                            global.io.emit("force_refresh_seats", { eventId: order.eventId });
                        }
                        console.log(`[CronJob] Đã giải phóng ${seatIdsToRelease.length} ghế của đơn hàng ${order._id}`);
                    }
                }
            }

            const expiredHeldSeats = await Seat.find({ status: "held", heldExpiresAt: { $lt: new Date() } });

            if (expiredHeldSeats.length > 0) {
                const expiredSeatIds = expiredHeldSeats.map((s) => s._id);
                const rowIds = [...new Set(expiredHeldSeats.map((s) => s.rowId))];
                const { Row, Section, SeatingChart } = await import("../modules/events/event.model.js");

                const rows = await Row.find({ _id: { $in: rowIds } });
                const sectionIds = [...new Set(rows.map((r) => r.sectionId))];

                const sections = await Section.find({ _id: { $in: sectionIds } });
                const chartIds = [...new Set(sections.map((s) => s.chartId))];

                const charts = await SeatingChart.find({ _id: { $in: chartIds } });
                const affectedEventIds = [...new Set(charts.map((c) => c.eventId?.toString()).filter(Boolean))];

                await Seat.updateMany(
                    { _id: { $in: expiredSeatIds } },
                    { $set: { status: "available", heldExpiresAt: null, heldBy: null } },
                );

                console.log(`[CronJob] Đã dọn dẹp ${expiredSeatIds.length} ghế bị 'treo' quá hạn chưa thanh toán.`);

                if (global.io) {
                    for (const eId of affectedEventIds) {
                        global.io.emit("force_refresh_seats", { eventId: eId });
                    }
                }
            }

            // Ticket transfer expiry check (48 hours)
            const transferExpireThreshold = new Date(Date.now() - 48 * 60 * 60 * 1000);
            const { TicketTransfer, Ticket, TicketHistory } = await import("../modules/tickets/ticket.model.js");
            const { User } = await import("../modules/users/user.model.js");
            const { sendTicketGiftResultEmail } = await import("../utils/utils.js");

            const expiredTransfers = await TicketTransfer.find({ status: "pending", createdAt: { $lt: transferExpireThreshold } });

            if (expiredTransfers.length > 0) {
                console.log(`[CronJob] Tìm thấy ${expiredTransfers.length} yêu cầu tặng vé quá hạn 48h. Đang hoàn lại...`);
                for (const transfer of expiredTransfers) {
                    transfer.status = "expired";
                    await transfer.save();

                    const ticket = await Ticket.findById(transfer.ticketId).populate("eventId", "name");
                    if (ticket) {
                        ticket.status = "active";
                        await ticket.save();

                        await TicketHistory.create({
                            ticketId: ticket._id,
                            action: "expired",
                            performedBy: transfer.fromUserId,
                            reason: `Lời mời tặng vé tự động hết hạn (48h) và được hoàn lại.`,
                        });

                        const fromUser = await User.findById(transfer.fromUserId);
                        const toUser = await User.findById(transfer.toUserId);

                        if (fromUser && toUser) {
                            await sendTicketGiftResultEmail(fromUser.email, toUser.email, fromUser.full_name, toUser.full_name, ticket.eventId?.name || "Sự kiện", "expired");
                        }
                    }
                }
            }
        } catch (error) {
            console.error("[CronJob] Lỗi khi xử lý đơn hàng quá hạn:", error);
        }
    }, 20 * 1000);
};
