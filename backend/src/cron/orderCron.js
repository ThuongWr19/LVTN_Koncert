import { Order } from "../modules/orders/order.model.js";
import { OrderItem } from "../modules/orders/orderItem.model.js";
import { Seat, TicketType } from "../modules/events/event.model.js";
import { SystemSetting } from "../modules/admin/admin.model.js";

export const startOrderCronJob = () => {
    setInterval(async () => {
        try {
            const settings = await SystemSetting.findOne({});
            const paymentTime = settings?.paymentTime || 15;

            const expireThreshold = new Date(Date.now() - paymentTime * 60 * 1000);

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
                        await Seat.updateMany(
                            { _id: { $in: seatIdsToRelease }, lockedByOrder: order._id },
                            { $set: { status: "available", heldBy: null, lockedByOrder: null } }
                        );

                        if (global.io) {
                            global.io.emit("force_refresh_seats", { eventId: order.eventId });
                        }
                        console.log(`[CronJob] Đã giải phóng ${seatIdsToRelease.length} ghế của đơn hàng ${order._id}`);
                    }
                }
            }
        } catch (error) {
            console.error("[CronJob - Order] Lỗi khi xử lý đơn hàng quá hạn:", error);
        }
    }, 20 * 1000);
};
