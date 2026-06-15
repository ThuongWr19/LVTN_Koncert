import crypto from "crypto";
import { Order } from "../orders/order.model.js";
import { Payment } from "./payment.model.js";
import { OrderItem } from "../orders/orderItem.model.js";
import { Ticket } from "../tickets/ticket.model.js";
import { TicketType } from "../events/event.model.js";
import QRCode from "qrcode";

const SECRET_KEY = process.env.SEPAY_WEBHOOK_SECRET;

const verifySignature = (payload, signature) => {
    const computed = crypto.createHmac("sha256", SECRET_KEY).update(JSON.stringify(payload)).digest("hex");
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(computed));
};

const generateTicketsForOrder = async (order) => {
    const items = await OrderItem.find({ orderId: order._id });
    for (const item of items) {
        const ticketType = await TicketType.findById(item.ticketTypeId);
        for (let i = 0; i < item.quantity; i++) {
            let seatStr = "Tự do";
            const seatId = item.seatIds && item.seatIds.length > i ? item.seatIds[i].toString() : null;

            if (seatId) {
                const { Seat } = await import("../events/event.model.js");
                const seatDoc = await Seat.findById(seatId).populate({
                    path: "rowId",
                    populate: { path: "sectionId" }
                });

                if (seatDoc) {
                    const sectionName = seatDoc.rowId?.sectionId?.name || "";
                    const rowLabel = seatDoc.rowId?.label || "";
                    const seatLabel = seatDoc.label || "";

                    const parts = [];
                    if (sectionName) parts.push(sectionName);
                    if (rowLabel) parts.push(`Hàng ${rowLabel}`);
                    if (seatLabel) parts.push(`Ghế ${seatLabel}`);

                    seatStr = parts.length > 0 ? parts.join(" - ") : "Tự do";
                }
            }

            const ticketCode = `KNC-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`.toUpperCase();
            const qrDataUrl = await QRCode.toDataURL(ticketCode);
            const ticket = new Ticket({
                userId: order.userId,
                eventId: order.eventId,
                ticketTypeId: item.ticketTypeId,
                seat: seatStr,
                orderItemId: item._id,
                ticketCode,
                qrCodeUrl: qrDataUrl,
                status: "active",
                issuedAt: new Date(),
            });

            await ticket.save();

            if (seatId) {
                const { Seat } = await import("../events/event.model.js");
                await Seat.updateOne({ _id: seatId }, { status: "sold" }).exec();
            }
        }
    }

    if (global.io) {
        global.io.emit("force_refresh_seats", { eventId: order.eventId });
    }
};

export const sepayWebhook = async (req, res) => {
    if (process.env.NODE_ENV !== "development") {
        const signature = req.headers["x-signature"];
        if (!signature || !verifySignature(req.body, signature))
            return res.status(401).json({ success: false, message: "Invalid signature" });
    }

    const { id: transactionId, code, transferAmount, transferType } = req.body;
    if (transferType !== "in") return res.status(200).json({ success: true });

    // Nhiều ngân hàng tự động viết hoa toàn bộ nội dung chuyển khoản, 
    // dẫn đến SePay gửi mã 'code' in hoa toàn bộ. 
    // Cần tìm kiếm không phân biệt hoa/thường (case-insensitive).
    const order = await Order.findOne({ paymentCode: new RegExp(`^${code}$`, "i") });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    if (order.status !== "pending") {
        return res.status(400).json({ success: false, message: "Order is already processed or cancelled" });
    }

    if (order.finalAmount !== transferAmount) return res.status(400).json({ success: false, message: "Amount mismatch" });

    const existingPayment = await Payment.findOne({ transactionCode: transactionId });
    if (existingPayment) return res.status(200).json({ success: true, message: "Already processed" });

    order.status = "completed";
    await order.save();

    await Payment.create({
        orderId: order._id,
        paymentMethod: "sepay",
        transactionCode: transactionId,
        amount: order.finalAmount,
        gatewayResponse: req.body,
        status: "success",
        paidAt: new Date(),
    });

    await generateTicketsForOrder(order);

    return res.status(200).json({ success: true });
};
