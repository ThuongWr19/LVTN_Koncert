import crypto from "crypto";
import mongoose from "mongoose";
import { Order, ResaleOrder } from "../orders/order.model.js";
import { Payment, TopupRequest } from "./payment.model.js";
import { OrderItem } from "../orders/orderItem.model.js";
import { Ticket, TicketTransfer, TicketHistory } from "../tickets/ticket.model.js";
import { TicketType, Event } from "../events/event.model.js";
import { User, WalletTransaction } from "../users/user.model.js";
import { Organization, OrgWalletTransaction, OrganizerMember } from "../organizers/organizer.model.js";
import { AuditLog } from "../admin/admin.model.js";
import { Notification } from "../notifications/notification.model.js";
import QRCode from "qrcode";
import { authenticator } from "otplib";
import { sendOrderConfirmationEmail } from "../../utils/utils.js";

const SECRET_KEY = process.env.SEPAY_WEBHOOK_SECRET;

const verifySignature = (rawBody, signature, timestamp) => {
    if (!signature || !timestamp) return false;
    const expected = "sha256=" + crypto.createHmac("sha256", SECRET_KEY).update(timestamp + "." + rawBody).digest("hex");
    return signature === expected;
};

export const generateTicketsForOrder = async (order) => {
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
                    populate: { path: "sectionId" },
                });

                if (seatDoc) {
                    const sectionName = seatDoc.rowId?.sectionId?.name || "";
                    const rowLabel = seatDoc.rowId?.label || "";
                    const seatLabel = seatDoc.label || "";

                    let formattedSeatLabel = seatLabel;
                    const partsLabel = seatLabel.split('_');
                    let useRowLabel = true;
                    if (partsLabel.length === 3) {
                        const r = parseInt(partsLabel[1], 10);
                        const c = parseInt(partsLabel[2], 10);
                        if (!isNaN(r) && !isNaN(c)) {
                            formattedSeatLabel = `${String.fromCharCode(65 + r)}${c + 1}`;
                            useRowLabel = false;
                        }
                    }

                    const parts = [];
                    if (sectionName) parts.push(sectionName);
                    if (useRowLabel && rowLabel) parts.push(`Hàng ${rowLabel}`);
                    if (formattedSeatLabel) parts.push(`Ghế ${formattedSeatLabel}`);

                    seatStr = parts.length > 0 ? parts.join(" - ") : "Tự do";
                }
            }

            const ticketCode = `KNC-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`.toUpperCase();
            const qrDataUrl = await QRCode.toDataURL(ticketCode);
            const totpSecret = authenticator.generateSecret();
            const ticket = new Ticket({
                userId: order.userId,
                eventId: order.eventId,
                ticketTypeId: item.ticketTypeId,
                seat: seatStr,
                orderItemId: item._id,
                ticketCode,
                qrCodeUrl: qrDataUrl,
                totpSecret: totpSecret,
                status: "active",
                purchasePrice: item.unitPrice,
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

    try {
        const user = await User.findById(order.userId);
        const event = await Event.findById(order.eventId);
        const orderItems = await OrderItem.find({ orderId: order._id });
        const tickets = await Ticket.find({ orderItemId: { $in: orderItems.map(i => i._id) } });
        if (user && event && tickets.length > 0) {
            await sendOrderConfirmationEmail(user.email, order, tickets, event);
        }
    } catch (err) {
        console.error("Lỗi gửi email xác nhận:", err);
    }
};

export const sepayWebhook = async (req, res) => {
    if (process.env.NODE_ENV !== "development") {
        const signature = req.headers["x-sepay-signature"] || "";
        const timestamp = req.headers["x-sepay-timestamp"] || "";

        if (!verifySignature(req.rawBody, signature, timestamp)) {
            console.warn("[SePay Webhook] Unauthorized attempt. Received signature:", signature);
            return res.status(401).json({
                success: false,
                message: "Unauthorized - Invalid signature",
                debug: { receivedSignature: signature, receivedTimestamp: timestamp }
            });
        }
    }

    const { id: transactionId, code: sepayCode, transferAmount, transferType, content } = req.body;
    if (String(transferType).toLowerCase() !== "in") return res.status(200).json({ success: true });

    let code = sepayCode;
    if (content) {
        const match = content.match(/(REKNC|KNCTUP|KNCPRM|KNC)[A-Z0-9]+/i);
        if (match) {
            code = match[0].toUpperCase();
        }
    }

    const isTopup = /^KNCTUP/i.test(code || "");
    const isPromo = /^KNCPRM/i.test(code || "");

    if (isPromo) {
        const { AdvertisementOrder, AdvertisementPackage } = await import("../organizers/advertisement.model.js");
        const order = await AdvertisementOrder.findOne({ paymentCode: code }).populate('packageId');
        
        if (!order) return res.status(200).json({ success: true, message: "Advertisement order not found - Ignored" });
        if (order.status !== "pending") return res.status(200).json({ success: true, message: "Advertisement order already processed" });
        if (Number(order.amount) !== Number(transferAmount)) return res.status(400).json({ success: false, message: "Amount mismatch for advertisement" });

        const { Event } = await import("../events/event.model.js");
        const event = await Event.findById(order.eventId);
        if (!event) return res.status(404).json({ success: false, message: "Event not found" });

        const now = new Date();
        const duration = (order.packageId?.durationInDays || 7) + (order.packageId?.bonusDays || 0);
        
        let startFrom = now;
        // Nếu sự kiện đang được quảng cáo và hạn cũ vẫn còn trong tương lai -> cộng dồn
        if (event.isFeatured && event.featuredUntil && event.featuredUntil > now) {
            startFrom = event.featuredUntil;
        }

        const validUntil = new Date(startFrom.getTime() + duration * 24 * 60 * 60 * 1000);

        order.status = "paid";
        order.validFrom = startFrom;
        order.validUntil = validUntil;
        await order.save();

        event.isFeatured = true;
        event.featuredUntil = validUntil;
        await event.save();

        const notifiableMembers = await OrganizerMember.find({ orgId: order.orgId, role: { $in: ["owner", "manager"] } });
        for (const member of notifiableMembers) {
            await Notification.create({
                userId: member.userId,
                title: "Đẩy top sự kiện thành công",
                content: `Sự kiện của bạn đã được đánh dấu nổi bật đến ngày ${validUntil.toLocaleDateString('vi-VN')}.`,
                type: "organizer",
                metadata: { orgId: order.orgId, eventId: order.eventId }
            });
        }
        return res.status(200).json({ success: true, message: "Advertisement order processed successfully" });
    }

    if (isTopup) {
        const session = await mongoose.startSession();
        try {
            session.startTransaction();

            const topupReq = await TopupRequest.findOne({ paymentCode: code }).session(session);
            if (!topupReq) {
                await session.abortTransaction();
                session.endSession();
                return res.status(200).json({ success: true, message: "Topup request not found - Ignored" });
            }
            if (topupReq.status !== "pending") {
                await session.abortTransaction();
                session.endSession();
                return res.status(200).json({ success: true, message: "Topup already processed" });
            }

            topupReq.status = "success";
            await topupReq.save({ session });

            let notifiableMembers = [];
            const notificationMsgOrg = `Giao dịch nạp ${transferAmount.toLocaleString()}đ vào ví tổ chức đã thành công (Mã: ${code}).`;
            const notificationMsgUser = `Giao dịch nạp ${transferAmount.toLocaleString()}đ vào ví đã thành công (Mã: ${code}).`;

            if (topupReq.orgId) {
                await Organization.findByIdAndUpdate(topupReq.orgId, { $inc: { walletBalance: transferAmount } }, { session });
                await OrgWalletTransaction.create([{
                    orgId: topupReq.orgId,
                    amount: transferAmount,
                    type: "topup",
                    status: "success",
                    referenceId: topupReq._id,
                    description: `Nạp tiền thật vào ví qua SePay (Mã: ${code})`,
                }], { session });

                notifiableMembers = await OrganizerMember.find({ orgId: topupReq.orgId, role: { $in: ["owner", "manager"] } }).session(session);
            } else if (topupReq.userId) {
                await User.findByIdAndUpdate(topupReq.userId, { $inc: { walletBalance: transferAmount } }, { session });
                await WalletTransaction.create([{
                    userId: topupReq.userId,
                    amount: transferAmount,
                    type: "topup",
                    status: "success",
                    referenceId: topupReq._id,
                    description: `Nạp tiền vào ví qua SePay (Mã: ${code})`,
                }], { session });
            }

            await session.commitTransaction();
            session.endSession();

            // Gửi Notifications ngoài Transaction để không bị block
            if (topupReq.orgId) {
                for (const member of notifiableMembers) {
                    await Notification.create({
                        userId: member.userId,
                        title: "Nạp tiền thành công",
                        content: notificationMsgOrg,
                        type: "organizer",
                        metadata: { orgId: topupReq.orgId }
                    });
                    if (global.io) {
                        global.io.to(member.userId.toString()).emit("new_notification", {
                            title: "Nạp tiền thành công",
                            message: notificationMsgOrg,
                            type: "organizer"
                        });
                    }
                }
            } else if (topupReq.userId) {
                await Notification.create({
                    userId: topupReq.userId,
                    title: "Nạp tiền thành công",
                    content: notificationMsgUser,
                    type: "system"
                });
                console.log(`[Webhook] Emitting new_notification to user ${topupReq.userId}`);
                if (global.io) {
                    global.io.to(topupReq.userId.toString()).emit("new_notification", {
                        title: "Nạp tiền thành công",
                        message: notificationMsgUser,
                        type: "system"
                    });
                    console.log(`[Webhook] Emission done`);
                } else {
                    console.log(`[Webhook] global.io is undefined!`);
                }
            }

            return res.status(200).json({ success: true, message: "Topup processed successfully" });
        } catch (error) {
            await session.abortTransaction();
            session.endSession();
            console.error("Topup processing error:", error);
            return res.status(500).json({ success: false, message: "Internal server error" });
        }
    }

    const isResale = /^REKNC/i.test(code || "");
    let order, orderType, expectedAmount;

    if (isResale) {
        order = await ResaleOrder.findOne({ paymentCode: new RegExp(`^${code}$`, "i") });
        orderType = "resale";
        expectedAmount = order ? order.amount : 0;
    } else {
        order = await Order.findOne({ paymentCode: new RegExp(`^${code}$`, "i") });
        orderType = "primary";
        expectedAmount = order ? order.finalAmount : 0;
    }

    if (!order) return res.status(200).json({ success: true, message: "Order not found - Ignored" });

    let event = null;
    if (orderType === "primary") {
        event = await Event.findById(order.eventId);
    }

    if (order.status !== "pending" || (orderType === "primary" && event && event.status !== "published")) {
        const targetUserId = order.userId || order.buyerId;
        await User.findByIdAndUpdate(targetUserId, { $inc: { walletBalance: transferAmount } });

        await WalletTransaction.create({
            userId: targetUserId,
            eventId: order.eventId,
            amount: transferAmount,
            type: "refund",
            status: "success",
            description: `Hoàn tiền do thanh toán chậm trễ hoặc sự kiện bị hủy (Mã: ${code})`,
            referenceId: order._id,
        });

        if (order.status === "pending") {
            order.status = "refunded";
            await order.save();
        }
        return res.status(200).json({ success: true, message: "Order invalid. Refunded to wallet." });
    }

    if (Number(expectedAmount) !== Number(transferAmount)) return res.status(400).json({ success: false, message: "Amount mismatch" });

    const existingPayment = await Payment.findOne({ transactionCode: transactionId });
    if (existingPayment) return res.status(200).json({ success: true, message: "Already processed" });

    order.status = "completed";
    await order.save();

    await Payment.create({
        orderId: orderType === "primary" ? order._id : undefined,
        resaleOrderId: orderType === "resale" ? order._id : undefined,
        paymentMethod: "sepay",
        transactionCode: transactionId,
        amount: expectedAmount,
        gatewayResponse: req.body,
        status: "success",
        paidAt: new Date(),
    });

    if (orderType === "resale") {
        const transfer = await TicketTransfer.findById(order.ticketTransferId);

        if (transfer.status !== "pending") {
            order.status = "failed";
            await order.save();

            await Payment.findOneAndUpdate(
                { transactionCode: transactionId },
                { status: "failed", note: "Thanh toán thành công nhưng vé đã được người khác mua hoặc thu hồi." },
            );
            return res.status(200).json({ success: true, message: "Processed but ticket was unavailable" });
        }

        transfer.status = "accepted";
        transfer.toUserId = order.buyerId;
        transfer.completedAt = new Date();
        await transfer.save();

        const ticket = await Ticket.findById(transfer.ticketId);
        const newTicketCode = `KNC-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`.toUpperCase();
        const totpSecret = authenticator.generateSecret();

        ticket.userId = order.buyerId;
        ticket.status = "active";
        ticket.qrCodeUrl = await QRCode.toDataURL(newTicketCode);
        ticket.ticketCode = newTicketCode;
        ticket.totpSecret = totpSecret;
        ticket.purchasePrice = order.amount;
        await ticket.save();

        await TicketHistory.create({
            ticketId: ticket._id,
            action: "transferred",
            performedBy: order.buyerId,
            reason: `Mua lại vé thành công qua sàn giao dịch.`,
        });

        await User.findByIdAndUpdate(transfer.fromUserId, { $inc: { walletBalance: order.sellerAmount } });

        await WalletTransaction.create({
            userId: transfer.fromUserId,
            amount: order.sellerAmount,
            type: "resale_sale",
            status: "success",
            description: `Tiền thu được từ việc bán lại vé ${ticket.ticketCode}`,
            referenceId: order._id,
        });

        const notificationMsg = `Vé ${ticket.ticketCode} đã được mua qua sàn giao dịch. Tiền bán vé ${order.sellerAmount.toLocaleString()}đ đã được cộng vào số dư ví của bạn.`;

        await Notification.create({
            userId: transfer.fromUserId,
            title: "Vé của bạn đã bán thành công!",
            content: notificationMsg,
            type: "ticket",
        });

        if (global.io) {
            global.io.to(transfer.fromUserId.toString()).emit("new_notification", {
                title: "Vé của bạn đã bán thành công!",
                message: notificationMsg,
            });
        }

        await AuditLog.create({
            actor_id: order.buyerId,
            action: "buy_ticket",
            target_type: "ResaleOrder",
            target_id: order._id,
            severity: "info",
            reason: `Mua vé sang tay thành công qua hệ thống`
        });
    } else {
        await generateTicketsForOrder(order);

        if (event && event.orgId) {
            let incrementAmount = expectedAmount;
            if (order.isSystemVoucher && order.discountAmount > 0) {
                incrementAmount += order.discountAmount;
            }
            await Event.findByIdAndUpdate(event._id, { $inc: { escrowBalance: incrementAmount } });
        }

        await AuditLog.create({
            actor_id: order.userId,
            action: "buy_ticket",
            target_type: "Order",
            target_id: order._id,
            severity: "info",
            reason: `Thanh toán thành công đơn mua vé mới`
        });
    }

    return res.status(200).json({ success: true });
};
