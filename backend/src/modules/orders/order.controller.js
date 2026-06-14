import mongoose from "mongoose";
import { Order } from "./order.model.js";
import { OrderItem } from "./orderItem.model.js";
import { TicketType } from "../events/event.model.js";
import { User } from "../users/user.model.js";

// [POST] /api/orders/create
export const createOrder = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { eventId, items, totalAmount, paymentMethod } = req.body;
        const userId = req.userId;

        // if (!eventId || !items || !totalAmount || !paymentMethod) {
        //     await session.abortTransaction();
        //     session.endSession();
        //     return res.status(400).json({ success: false, message: "Thiếu thông tin đơn hàng" });
        // }
        const now = new Date();
        const ticketTypeChecks = new Map();

        for (const item of items) {
            const ticketType = await TicketType.findById(item.ticketTypeId);
            if (!ticketType) return res.status(400).json({ success: false, message: `Hạng vé không tồn tại` });

            if (ticketType.saleStart && new Date(ticketType.saleStart) > now) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({
                        success: false,
                        message: `Hạng vé "${ticketType.name}" chưa đến thời gian mở bán (bắt đầu từ ${new Date(ticketType.saleStart).toLocaleString("vi-VN")})`,
                    });
            }

            if (ticketType.saleEnd && new Date(ticketType.saleEnd) < now) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({
                        success: false,
                        message: `Hạng vé "${ticketType.name}" đã kết thúc thời gian bán (hết hạn lúc ${new Date(ticketType.saleEnd).toLocaleString("vi-VN")})`,
                    });
            }
            if (ticketType.quantity < item.quantity) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({
                        success: false,
                        message: `Vé ${ticketType.name} không đủ số lượng (còn ${ticketType.quantity}, yêu cầu ${item.quantity})`,
                    });
            }

            const currentCount = ticketTypeChecks.get(ticketType._id.toString() || 0);
            const newCount = currentCount + item.quantity;
            if (ticketType.maxPerOrder && newCount > ticketType.maxPerOrder) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({
                        success: false,
                        message: `Với hạng vé "${ticketType.name}", mỗi đơn hàng chỉ được mua tối đa ${ticketType.maxPerOrder} vé`,
                    });
            }

            ticketTypeChecks.set(ticketType._id.toString(), newCount);

            if (ticketType.minPerOrder && item.quantity < ticketType.minPerOrder) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({
                        success: false,
                        message: `Hạng vé "${ticketType.name}" yêu cầu mua tối thiểu ${ticketType.minPerOrder} vé mỗi đơn hàng`,
                    });
            }
        }

        const finalAmount = totalAmount;

        const order = new Order({ userId, eventId, totalAmount, finalAmount, paymentMethod, status: "pending" });
        await order.save({ session });

        for (const item of items) {
            const orderItem = new OrderItem({
                orderId: order._id,
                ticketTypeId: item.ticketTypeId,
                seatIds: item.seatIds || [],
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                subTotal: item.quantity * item.unitPrice,
            });
            await orderItem.save({ session });
            
            if (item.seatIds && item.seatIds.length > 0) {
                const { Seat } = await import("../events/event.model.js");
                const seats = await Seat.find({ _id: { $in: item.seatIds } }).session(session);
                const unavailableSeat = seats.find((s) => s.status !== "available");
                if (unavailableSeat) {
                    throw new Error(`Ghế ${unavailableSeat.label} đã có người đặt hoặc đang được giữ.`);
                }
                
                await Seat.updateMany(
                    { _id: { $in: item.seatIds } },
                    { $set: { status: "held" } },
                    { session }
                );
            }
        }

        await session.commitTransaction();
        session.endSession();

        if (paymentMethod === "sepay") {
            const bankAccount = process.env.SEPAY_BANK_ACCOUNT;
            const bankName = process.env.SEPAY_BANK_NAME;
            const qrUrl = `https://qr.sepay.vn/img?acc=${bankAccount}&bank=${bankName}&amount=${order.totalAmount}&des=${order.paymentCode}`;
            
            const { SystemSetting } = await import("../admin/admin.model.js");
            const settings = await SystemSetting.findOne({});
            const ticketHoldTime = settings?.ticketHoldTime || 10;
            
            return res
                .status(201)
                .json({
                    success: true,
                    data: {
                        orderId: order._id,
                        qrCodeUrl: qrUrl,
                        paymentCode: order.paymentCode,
                        amount: order.totalAmount,
                        bankAccount,
                        bankName,
                        createdAt: order.createdAt,
                        ticketHoldTime
                    },
                });
        }
        return res.status(201).json({ success: true, data: { orderId: order._id } });
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        console.error(error);
        return res.status(500).json({ success: false, message: "Lỗi tạo đơn hàng", error: error.message });
    }
};

// [GET] /api/orders/:orderId/status
export const getOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const order = await Order.findById(orderId).select("status finalAmount paymentCode userId");
        if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });

        if (!order.userId) {
            return res.status(403).json({ success: false, message: "Đơn hàng không có thông tin người dùng" });
        }
        if (order.userId.toString() !== req.userId)
            return res.status(403).json({ success: false, message: "Không có quyền truy cập" });
        console.log("req.userId:", req.userId);
        console.log("order.userId:", order.userId);
        return res
            .status(200)
            .json({
                success: true,
                data: { status: order.status, finalAmount: order.finalAmount, paymentCode: order.paymentCode },
            });
    } catch (error) {
        console.error("Lỗi trong getOrderStatus:", error);
        return res.status(500).json({ success: false, message: "Lỗi lấy trạng thái đơn hàng" });
    }
};

// [GET] /api/orders/:orderId
export const getOrderDetail = async (req, res) => {
    try {
        const { orderId } = req.params;
        const order = await Order.findById(orderId)
            .populate("eventId", "name startDate venueId imageUrl")
            .populate("userId", "full_name email");

        if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });

        if (order.userId.toString() !== req.userId)
            return res.status(403).json({ success: false, message: "Không có quyền truy cập" });

        const items = await OrderItem.find({ orderId: order._id }).populate("ticketTypeId", "name price");

        return res.status(200).json({ success: true, data: { order, items } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy chi tiết đơn hàng" });
    }
};
