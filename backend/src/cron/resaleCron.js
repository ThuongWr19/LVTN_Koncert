import { ResaleOrder } from "../modules/orders/order.model.js";
import { TicketTransfer, Ticket, TicketHistory } from "../modules/tickets/ticket.model.js";

export const startResaleCronJob = () => {
    setInterval(async () => {
        try {
            const orderExpireThreshold = new Date(Date.now() - 15 * 60 * 1000);
            const expiredOrders = await ResaleOrder.find({ status: "pending", createdAt: { $lt: orderExpireThreshold } });

            if (expiredOrders.length > 0) {
                console.log(`[CronJob - Resale] Tìm thấy ${expiredOrders.length} đơn mua vé chợ đen quá hạn 15 phút. Đang huỷ...`);
                for (const order of expiredOrders) {
                    order.status = "cancelled";
                    await order.save();
                    const transfer = await TicketTransfer.findById(order.ticketTransferId);
                    if (transfer && transfer.status === "pending") {
                        console.log(`[CronJob - Resale] Đã nhả lại tin đăng bán vé: ${transfer._id}`);
                    }
                }
            }
        } catch (error) {
            console.error("[CronJob - Resale] Lỗi khi dọn dẹp đơn treo chợ đen:", error);
        }
    }, 30 * 1000);

    setInterval(async () => {
        try {
            const transferExpireThreshold = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const expiredTransfers = await TicketTransfer.find({
                transferType: "resale",
                status: "pending",
                createdAt: { $lt: transferExpireThreshold }
            });

            if (expiredTransfers.length > 0) {
                console.log(`[CronJob - Resale] Tìm thấy ${expiredTransfers.length} tin đăng bán vé quá 7 ngày. Đang gỡ xuống...`);
                for (const transfer of expiredTransfers) {
                    transfer.status = "expired";
                    transfer.completedAt = new Date();
                    await transfer.save();

                    const ticket = await Ticket.findById(transfer.ticketId);
                    if (ticket) {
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
            console.error("[CronJob - Resale] Lỗi khi dọn dẹp tin bán vé ế:", error);
        }
    }, 60 * 60 * 1000);
};
