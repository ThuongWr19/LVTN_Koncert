import { ResaleOrder } from "../modules/orders/order.model.js";
import {
    TicketTransfer,
    Ticket,
    TicketHistory,
} from "../modules/tickets/ticket.model.js";

export const startResaleCronJob = () => {
    setInterval(async () => {
        try {
            const now = new Date();
            const expriredLocks = await TicketTransfer.find({
                transferType: "resale",
                status: "pending",
                lockedUntil: { $lt: now },
            });

            if (expriredLocks.length > 0) {
                console.log(
                    `[CronJob - Resale] Tìm thấy ${expriredLocks.length} đơn treo chợ đen quá hạn. Đang hủy...`,
                );
                for (const transfer of expriredLocks) {
                    if (transfer.lockedByOrderId) {
                        await ResaleOrder.findByIdAndUpdate(
                            transfer.lockedByOrderId,
                            { status: "cancelled" },
                        );
                    }
                    transfer.lockedUntil = null;
                    transfer.lockedByOrderId = null;
                    await transfer.save();
                }
            }
        } catch (error) {
            console.error(
                "[CronJob - Resale] Lỗi khi dọn dẹp đơn treo chợ đen:",
                error,
            );
        }
    }, 30 * 1000);

    setInterval(async () => {
        try {
            const now = new Date();
            const expiredTransfers = await TicketTransfer.find({
                transferType: "resale",
                status: "pending",
                expiresAt: { $lt: now },
            });
            if (expiredTransfers.length > 0) {
                console.log(
                    `[CronJob] Tìm thấy ${expiredTransfers.length} tin đăng bán vé quá hạn. Đang gỡ xuống...`,
                );
                for (const transfer of expiredTransfers) {
                    transfer.status = "expired";
                    transfer.completedAt = new Date();
                    transfer.lockedUntil = null;
                    await transfer.save();

                    const ticket = await Ticket.findById(transfer.ticketId);
                    if (ticket && ticket.status === "listed") {
                        ticket.status = "active";
                        await ticket.save();

                        await TicketHistory.create({
                            ticketId: ticket._id,
                            action: "expired",
                            performedBy: transfer.fromUserId,
                            reason: `Tin đăng bán tự động gỡ xuống do quá hạn 7 ngày.`,
                        });
                    }
                }
            }
        } catch (error) {
            console.error(
                "[CronJob - Resale] Lỗi khi dọn dẹp tin bán vé ế:",
                error,
            );
        }
    }, 30 * 1000);
};
