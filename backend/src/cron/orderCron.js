import { Order } from "../modules/orders/order.model.js";
import { OrderItem } from "../modules/orders/orderItem.model.js";
import { Seat } from "../modules/events/event.model.js";
import { SystemSetting } from "../modules/admin/admin.model.js";

export const startOrderCronJob = () => {
    // Chạy mỗi 1 phút
    setInterval(async () => {
        try {
            // Lấy thời gian giữ vé từ cài đặt (mặc định 10 phút)
            const settings = await SystemSetting.findOne({});
            const ticketHoldTime = settings?.ticketHoldTime || 10;
            
            const expireThreshold = new Date(Date.now() - ticketHoldTime * 60 * 1000);

            // Tìm các đơn hàng pending đã quá hạn
            const expiredOrders = await Order.find({
                status: "pending",
                createdAt: { $lt: expireThreshold }
            });

            if (expiredOrders.length === 0) return;

            console.log(`[CronJob] Tìm thấy ${expiredOrders.length} đơn hàng quá hạn. Đang tiến hành huỷ...`);

            for (const order of expiredOrders) {
                // Đổi trạng thái đơn hàng thành cancelled
                order.status = "cancelled";
                await order.save();

                // Tìm các chi tiết đơn hàng
                const items = await OrderItem.find({ orderId: order._id });
                let seatIdsToRelease = [];

                for (const item of items) {
                    if (item.seatIds && item.seatIds.length > 0) {
                        seatIdsToRelease = seatIdsToRelease.concat(item.seatIds);
                    }
                }

                // Giải phóng ghế
                if (seatIdsToRelease.length > 0) {
                    await Seat.updateMany(
                        { _id: { $in: seatIdsToRelease } },
                        { $set: { status: "available" } }
                    );
                    console.log(`[CronJob] Đã giải phóng ${seatIdsToRelease.length} ghế của đơn hàng ${order._id}`);
                }
            }
        } catch (error) {
            console.error("[CronJob] Lỗi khi xử lý đơn hàng quá hạn:", error);
        }
    }, 60 * 1000);
};
