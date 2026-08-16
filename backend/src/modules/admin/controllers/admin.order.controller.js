import { Order } from "../../orders/order.model.js";
import { AdvertisementOrder } from "../../organizers/advertisement.model.js";
import { Ticket } from "../../tickets/ticket.model.js";
import { User } from "../../users/user.model.js";
import { Event } from "../../events/event.model.js";
import mongoose from "mongoose";
import { cancelAndRefundOrder as cancelEventOrder } from "./admin.event.controller.js";

// [GET] /api/admin/orders
export const getAllOrders = async (req, res) => {
    try {
        const { type = "ticket", page = 1, limit = 10, search = "", status = "" } = req.query;
        const skip = (Number(page) - 1) * Number(limit);

        if (type === "ticket") {
            const query = {};
            if (status) query.status = status;
            if (search) query.paymentCode = { $regex: search, $options: "i" };

            const orders = await Order.find(query)
                .populate("eventId", "name status")
                .populate("userId", "full_name email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Number(limit))
                .lean();

            const total = await Order.countDocuments(query);
            return res.status(200).json({ success: true, data: { orders, total } });
        } else if (type === "ads") {
            const query = {};
            if (status) query.status = status;
            if (search) query.paymentCode = { $regex: search, $options: "i" };

            const orders = await AdvertisementOrder.find(query)
                .populate("eventId", "name")
                .populate("orgId", "name email")
                .populate("packageId", "name price durationInDays")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Number(limit))
                .lean();

            const total = await AdvertisementOrder.countDocuments(query);
            return res.status(200).json({ success: true, data: { orders, total } });
        } else {
            return res.status(400).json({ success: false, message: "Loại đơn hàng không hợp lệ" });
        }
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/admin/orders/:id/cancel
export const cancelOrderGlobal = async (req, res) => {
    try {
        const { id } = req.params;
        const { type = "ticket" } = req.body; 
        
        if (type === "ticket") {
            const order = await Order.findById(id);
            if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });
            
            if (order.status === "pending" || order.status === "processing") {
                order.status = "cancelled";
                await order.save();
                return res.status(200).json({ success: true, message: "Hủy đơn hàng thành công" });
            }

            // We can just proxy to the existing cancelAndRefundOrder from admin.event.controller.js
            // But cancelAndRefundOrder expects req.params.eventId and req.params.orderId
            req.params.eventId = order.eventId.toString();
            req.params.orderId = order._id.toString();
            
            return cancelEventOrder(req, res);
        } else if (type === "ads") {
            const order = await AdvertisementOrder.findById(id);
            if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn quảng cáo" });
            
            // If Paid, maybe we cannot cancel easily without refund. Let's just allow cancelling pending orders for now
            if (order.status !== "pending") {
                return res.status(400).json({ success: false, message: `Chỉ có thể hủy đơn quảng cáo ở trạng thái chờ thanh toán.` });
            }
            
            order.status = "cancelled";
            await order.save();
            return res.status(200).json({ success: true, message: "Hủy đơn quảng cáo thành công" });
        }
        
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [GET] /api/admin/orders/:id
export const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;
        const { type = "ticket" } = req.query;

        if (type === "ticket") {
            const order = await Order.findById(id)
                .populate("eventId", "name")
                .populate("userId", "full_name email phone")
                .lean();

            if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });

            // Fetch order items if it's a ticket order
            const OrderItem = mongoose.model("OrderItem");
            const orderItems = await OrderItem.find({ orderId: id }).populate("ticketTypeId", "name price").lean();
            
            return res.status(200).json({ success: true, data: { ...order, orderItems } });
        } else if (type === "ads") {
            const order = await AdvertisementOrder.findById(id)
                .populate("eventId", "name")
                .populate("orgId", "name email phone")
                .populate("packageId", "name price durationInDays")
                .lean();

            if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn quảng cáo" });

            return res.status(200).json({ success: true, data: order });
        } else {
            return res.status(400).json({ success: false, message: "Loại đơn hàng không hợp lệ" });
        }
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};
