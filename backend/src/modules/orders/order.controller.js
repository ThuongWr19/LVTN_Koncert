import mongoose from "mongoose";
import { Order, ResaleOrder } from "./order.model.js";
import { OrderItem } from "./orderItem.model.js";
import { TicketType, Event, PromoCode } from "../events/event.model.js";
import { User } from "../users/user.model.js";
import { OrganizerMember } from "../organizers/organizer.model.js";
import { PlatformFee } from "../admin/admin.model.js";
import { SystemVoucher } from "../vouchers/voucher.model.js";
import { generateInvoicePdf } from "../../services/pdfService.js";

// [POST] /api/orders/create
export const createOrder = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { eventId, items, paymentMethod, promoCode } = req.body;
        const userId = req.userId;

        if (!eventId || !items || !paymentMethod || items.length === 0) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Thiếu thông tin đơn hàng" });
        }

        if (req.user?.role === "admin") {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(403)
                .json({ success: false, message: "Tài khoản quản trị (Admin) không được phép mua vé." });
        }

        const event = await Event.findById(eventId).session(session);
        if (!event) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy sự kiện." });
        }

        const isOrgMember = await OrganizerMember.findOne({
            userId: req.userId,
            orgId: event.orgId,
            status: "active",
        }).session(session);
        if (isOrgMember) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(403)
                .json({
                    success: false,
                    message: "Ban tổ chức không được phép mua vé của chính sự kiện mình quản lý.",
                });
        }

        const now = new Date();
        const ticketTypeChecks = new Map();
        let computedTotalAmount = 0;

        for (const item of items) {
            if (!item.quantity || !Number.isInteger(item.quantity) || item.quantity <= 0) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({ success: false, message: "Số lượng vé không hợp lệ (phải là số nguyên dương)." });
            }

            const ticketType = await TicketType.findById(item.ticketTypeId).session(session);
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

            const currentCount = ticketTypeChecks.get(ticketType._id.toString()) || 0;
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

            const itemPrice = ticketType.price;
            computedTotalAmount += itemPrice * item.quantity;

            const updatedTicketType = await TicketType.findOneAndUpdate(
                { _id: item.ticketTypeId, quantity: { $gte: item.quantity } },
                { $inc: { quantity: -item.quantity } },
                { session, new: true },
            );

            if (!updatedTicketType) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({
                        success: false,
                        message: `Vé ${ticketType.name} đã hết hoặc không đủ số lượng yêu cầu do có người khác vừa đặt.`,
                    });
            }

            item.unitPrice = itemPrice;
        }
        let platformFeeValue = 0;

        let feeConfig = await PlatformFee.findOne({ targetType: "event", eventId: eventId }).session(session);

        if (!feeConfig && event && event.orgId) {
            feeConfig = await PlatformFee.findOne({ targetType: "organization", orgId: event.orgId }).session(session);
        }

        if (!feeConfig) {
            feeConfig = await PlatformFee.findOne({ targetType: "all" }).session(session);
        }

        if (feeConfig) {
            if (feeConfig.type === "percentage") {
                platformFeeValue = (computedTotalAmount * feeConfig.value) / 100;
            } else if (feeConfig.type === "fixed") {
                platformFeeValue = feeConfig.value;
            }
        }

        let discountAmount = 0;
        let appliedPromo = null;
        let isSystemVoucher = false;
        let totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

        if (promoCode) {
            appliedPromo = await PromoCode.findOne({ code: promoCode.trim().toUpperCase(), eventId }).session(session);

            if (!appliedPromo) {
                appliedPromo = await SystemVoucher.findOne({
                    code: promoCode.trim().toUpperCase(),
                    target: "user",
                }).session(session);
                if (appliedPromo) isSystemVoucher = true;
            }

            if (!appliedPromo) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Mã giảm giá không tồn tại." });
            }
            if (isSystemVoucher && appliedPromo.status !== "active") {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Mã giảm giá hệ thống không hoạt động." });
            }
            if (!isSystemVoucher && !appliedPromo.isActive) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Mã giảm giá đã bị ngưng sử dụng." });
            }
            if (now < new Date(appliedPromo.validFrom) || now > new Date(appliedPromo.validUntil)) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Mã giảm giá không trong thời gian sử dụng." });
            }
            if (!isSystemVoucher && appliedPromo.usedCount >= appliedPromo.maxUses) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Mã giảm giá đã hết lượt sử dụng." });
            }
            if (isSystemVoucher && appliedPromo.usageLimit > 0 && appliedPromo.usedCount >= appliedPromo.usageLimit) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Mã giảm giá hệ thống đã hết lượt sử dụng." });
            }
            if (computedTotalAmount < appliedPromo.minOrderValue) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({
                        success: false,
                        message: `Đơn hàng phải từ ${appliedPromo.minOrderValue}đ để áp dụng mã.`,
                    });
            }
            if (!isSystemVoucher) {
                if (totalQuantity < appliedPromo.minTicketQuantity) {
                    await session.abortTransaction();
                    session.endSession();
                    return res
                        .status(400)
                        .json({ success: false, message: `Cần mua ít nhất ${appliedPromo.minTicketQuantity} vé.` });
                }
                const userUsageCount = appliedPromo.usedBy.filter(
                    (u) => u.userId.toString() === userId.toString(),
                ).length;
                if (userUsageCount >= appliedPromo.maxUsesPerUser) {
                    await session.abortTransaction();
                    session.endSession();
                    return res.status(400).json({ success: false, message: "Bạn đã hết lượt dùng mã này." });
                }
            }
            if (
                !isSystemVoucher &&
                appliedPromo.applicableTicketTypes &&
                appliedPromo.applicableTicketTypes.length > 0
            ) {
                const promoTicketTypeIds = appliedPromo.applicableTicketTypes.map((id) => id.toString());
                const hasValid = items.some((item) => promoTicketTypeIds.includes(item.ticketTypeId.toString()));
                if (!hasValid) {
                    await session.abortTransaction();
                    session.endSession();
                    return res.status(400).json({ success: false, message: "Mã không áp dụng cho hạng vé trong đơn." });
                }
            }

            if (appliedPromo.discountType === "fixed") {
                discountAmount = appliedPromo.discountValue;
            } else if (appliedPromo.discountType === "percentage") {
                discountAmount = (computedTotalAmount * appliedPromo.discountValue) / 100;
                if (appliedPromo.maxDiscountAmount && discountAmount > appliedPromo.maxDiscountAmount) {
                    discountAmount = appliedPromo.maxDiscountAmount;
                }
            }

            if (discountAmount > computedTotalAmount) discountAmount = computedTotalAmount;
        }

        const finalAmount = computedTotalAmount - discountAmount;

        const order = new Order({
            userId,
            eventId,
            totalAmount: computedTotalAmount,
            discountAmount,
            platformFee: platformFeeValue,
            finalAmount,
            promoCodeId: appliedPromo && !isSystemVoucher ? appliedPromo._id : null,
            systemVoucherId: appliedPromo && isSystemVoucher ? appliedPromo._id : null,
            promoCode: appliedPromo ? promoCode.trim().toUpperCase() : null,
            paymentMethod,
            status: paymentMethod === "wallet" ? "completed" : "pending",
            isSystemVoucher,
        });
        await order.save({ session });

        if (appliedPromo) {
            appliedPromo.usedCount += 1;
            if (!isSystemVoucher) {
                appliedPromo.usedBy.push({ userId, orderId: order._id, usedAt: new Date() });
            }
            await appliedPromo.save({ session });
        }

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
                const unavailableSeat = seats.find((s) => {
                    if (s.status === "available") return false;
                    if (s.status === "held" && s.heldBy && s.heldBy.toString() === userId.toString()) return false;
                    return true;
                });
                if (unavailableSeat) {
                    throw new Error(`Ghế ${unavailableSeat.label} đang được người khác giữ hoặc không khả dụng.`);
                }

                await Seat.updateMany(
                    { _id: { $in: item.seatIds } },
                    { $set: { status: "locked", lockedByOrder: order._id } },
                    { session },
                );
                const rowIds = [...new Set(seats.map((s) => s.rowId.toString()))];
                for (const rId of rowIds) {
                    const rowSeats = await Seat.find({ rowId: rId }).session(session);
                    rowSeats.sort((a, b) => {
                        const getNum = (label) => {
                            const match = (label || "").match(/\d+$/);
                            return match ? parseInt(match[0], 10) : NaN;
                        };
                        const numA = getNum(a.label);
                        const numB = getNum(b.label);
                        if (!isNaN(numA) && !isNaN(numB) && numA !== numB) return numA - numB;
                        return (a.label || "").localeCompare(b.label || "");
                    });

                    let rowString = "";
                    for (const s of rowSeats) {
                        const isBeingPurchased = item.seatIds.includes(s._id.toString());
                        const seatStatus = s.status || "available";
                        const isOccupied =
                            isBeingPurchased ||
                            seatStatus === "sold" ||
                            seatStatus === "reserved" ||
                            seatStatus === "unavailable" ||
                            (seatStatus === "held" && !isBeingPurchased);

                        rowString += isOccupied ? "1" : "0";
                    }

                    if (rowString.includes("101") || rowString.startsWith("01") || rowString.endsWith("10")) {
                        throw new Error(
                            `Vị trí ghế bạn chọn tạo ra 1 ghế trống lẻ loi. Vui lòng không để trống 1 ghế.`,
                        );
                    }
                }

                await Seat.updateMany({ _id: { $in: item.seatIds } }, { $set: { status: "held" } }, { session });
            }
        }

        if (paymentMethod === "wallet") {
            const userWallet = await User.findOneAndUpdate(
                { _id: userId, walletBalance: { $gte: finalAmount } },
                { $inc: { walletBalance: -finalAmount } },
                { session, new: true },
            );

            if (!userWallet) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({ success: false, message: "Số dư ví không đủ để thanh toán. Vui lòng nạp thêm tiền." });
            }

            const { WalletTransaction } = await import("../users/user.model.js");
            await WalletTransaction.create(
                [
                    {
                        userId,
                        eventId,
                        amount: finalAmount,
                        type: "ticket_purchase",
                        status: "success",
                        referenceId: order._id,
                        description: `Thanh toán mua vé bằng ví`,
                    },
                ],
                { session },
            );

            if (eventId) {
                const { Event } = await import("../events/event.model.js");
                const incrementAmount = isSystemVoucher ? computedTotalAmount : finalAmount;
                await Event.findByIdAndUpdate(eventId, { $inc: { escrowBalance: incrementAmount } }, { session });
            }
        }

        await session.commitTransaction();
        session.endSession();

        if (paymentMethod === "wallet") {
            const { generateTicketsForOrder } = await import("../payments/payment.controller.js");
            await generateTicketsForOrder(order);

            return res
                .status(201)
                .json({ success: true, message: "Thanh toán bằng ví thành công", data: { orderId: order._id } });
        }

        if (paymentMethod === "sepay") {
            const bankAccount = process.env.SEPAY_BANK_ACCOUNT;
            const bankName = process.env.SEPAY_BANK_NAME;
            const desPrefix = bankName === "VietinBank" ? "SEVQR" : "";
            const qrUrl = `https://qr.sepay.vn/img?acc=${bankAccount}&bank=${bankName}&amount=${order.finalAmount}&des=${desPrefix}${order.paymentCode}`;

            const { SystemSetting } = await import("../admin/admin.model.js");
            const settings = await SystemSetting.findOne({});
            const paymentTime = settings?.paymentTime || 15;

            return res
                .status(201)
                .json({
                    success: true,
                    data: {
                        orderId: order._id,
                        qrCodeUrl: qrUrl,
                        paymentCode: order.paymentCode,
                        amount: order.finalAmount,
                        subTotal: order.totalAmount,
                        platformFee: order.platformFee,
                        bankAccount,
                        bankName,
                        createdAt: order.createdAt,
                        paymentTime,
                    },
                });
        }
        return res.status(201).json({ success: true, data: { orderId: order._id } });
    } catch (error) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }
        session.endSession();

        const fs = await import("fs");
        fs.appendFileSync("checkout_error.log", new Date().toISOString() + ": " + error.stack + "\n");

        return res.status(400).json({ success: false, message: error.message });
    }
};

// [GET] /api/orders/:orderId/status
export const getOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        let order = await Order.findById(orderId).select("status finalAmount paymentCode userId");
        if (!order) {
            const resaleOrder = await ResaleOrder.findById(orderId).select("status amount paymentCode buyerId");
            if (resaleOrder)
                order = {
                    _id: resaleOrder._id,
                    status: resaleOrder.status,
                    finalAmount: resaleOrder.amount,
                    paymentCode: resaleOrder.paymentCode,
                    userId: resaleOrder.buyerId,
                };
        }
        if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });

        if (!order.userId) {
            return res.status(403).json({ success: false, message: "Đơn hàng không có thông tin người dùng" });
        }
        if (order.userId.toString() !== req.userId)
            return res.status(403).json({ success: false, message: "Không có quyền truy cập" });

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

        if (order) {
            if (order.userId._id.toString() !== req.userId)
                return res.status(403).json({ success: false, message: "Không có quyền truy cập" });

            const items = await OrderItem.find({ orderId: order._id }).populate("ticketTypeId", "name price");

            let paymentInfo = null;
            if (order.paymentMethod === "sepay" && order.status === "pending") {
                const bankAccount = process.env.SEPAY_BANK_ACCOUNT;
                const bankName = process.env.SEPAY_BANK_NAME;
                const desPrefix = bankName === "VietinBank" ? "SEVQR" : "";
                const qrUrl = `https://qr.sepay.vn/img?acc=${bankAccount}&bank=${bankName}&amount=${order.finalAmount}&des=${desPrefix}${order.paymentCode}`;

                const { SystemSetting } = await import("../admin/admin.model.js");
                const settings = await SystemSetting.findOne({});
                const paymentTime = settings?.paymentTime || 15;

                paymentInfo = { qrCodeUrl: qrUrl, bankAccount, bankName, paymentTime };
            }

            return res
                .status(200)
                .json({
                    success: true,
                    data: { order: { ...order.toObject(), orderType: "primary" }, items, paymentInfo },
                });
        }

        const resaleOrder = await ResaleOrder.findById(orderId).populate("buyerId", "full_name email");

        if (resaleOrder) {
            if (resaleOrder.buyerId._id.toString() !== req.userId)
                return res.status(403).json({ success: false, message: "Không có quyền truy cập" });

            const { TicketTransfer } = await import("../tickets/ticket.model.js");
            const transfer = await TicketTransfer.findById(resaleOrder.ticketTransferId).populate({
                path: "ticketId",
                populate: { path: "eventId", select: "name startDate venueId imageUrl" },
            });

            const formattedResaleOrder = {
                ...resaleOrder.toObject(),
                orderType: "resale",
                finalAmount: resaleOrder.amount,
                userId: resaleOrder.buyerId,
                eventId: transfer?.ticketId?.eventId,
            };

            let paymentInfo = null;
            if (resaleOrder.paymentMethod === "sepay" && resaleOrder.status === "pending") {
                const bankAccount = process.env.SEPAY_BANK_ACCOUNT;
                const bankName = process.env.SEPAY_BANK_NAME;
                const desPrefix = bankName === "VietinBank" ? "SEVQR" : "";
                const qrUrl = `https://qr.sepay.vn/img?acc=${bankAccount}&bank=${bankName}&amount=${resaleOrder.amount}&des=${desPrefix}${resaleOrder.paymentCode}`;

                const { SystemSetting } = await import("../admin/admin.model.js");
                const settings = await SystemSetting.findOne({});
                const paymentTime = settings?.paymentTime || 15;

                paymentInfo = { qrCodeUrl: qrUrl, bankAccount, bankName, paymentTime };
            }
            return res
                .status(200)
                .json({ success: true, data: { order: formattedResaleOrder, items: [], paymentInfo } });
        }
        return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy chi tiết đơn hàng" });
    }
};

// [GET] /api/orders/my-orders
export const getMyOrders = async (req, res) => {
    try {
        const userId = req.userId;
        const primaryOrders = await Order.find({ userId }).populate("eventId", "name startDate").lean();

        const resaleOrdersRaw = await ResaleOrder.find({ buyerId: userId })
            .populate({
                path: "ticketTransferId",
                populate: { path: "ticketId", populate: { path: "eventId", select: "name startDate" } },
            })
            .lean();

        const formattedResaleOrders = resaleOrdersRaw.map((ro) => {
            const eventId = ro.ticketTransferId?.ticketId?.eventId;
            return {
                _id: ro._id,
                userId: ro.buyerId,
                status: ro.status,
                paymentMethod: ro.paymentMethod,
                paymentCode: ro.paymentCode,
                finalAmount: ro.amount,
                createdAt: ro.createdAt,
                updatedAt: ro.updatedAt,
                eventId: eventId,
                isResale: true,
            };
        });

        let allOrders = [...primaryOrders, ...formattedResaleOrders];
        allOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        return res.status(200).json({ success: true, data: allOrders });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy lịch sử giao dịch", error: error.message });
    }
};

// [POST] /api/orders/:orderId/cancel
export const cancelOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const userId = req.userId;

        let order = await Order.findById(orderId);
        let isResale = false;

        if (!order) {
            order = await ResaleOrder.findById(orderId);
            if (order) isResale = true;
        }

        if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });

        const ownerId = isResale ? order.buyerId.toString() : order.userId.toString();

        if (ownerId !== userId) {
            return res.status(403).json({ success: false, message: "Không có quyền thực hiện" });
        }

        if (order.status !== "pending") {
            return res.status(400).json({ success: false, message: "Chỉ có thể huỷ đơn hàng đang chờ thanh toán" });
        }

        order.status = "cancelled";
        await order.save();

        if (isResale) {
            const { TicketTransfer } = await import("../tickets/ticket.model.js");
            await TicketTransfer.findByIdAndUpdate(order.ticketTransferId, {
                lockedUntil: null,
                lockedByOrderId: null,
                status: "pending",
            });
            return res.status(200).json({ success: true, message: "Đã huỷ đơn mua vé bán lại và nhả vé thành công" });
        }

        const { PromoCode, Seat } = await import("../events/event.model.js");
        const promo = await PromoCode.findOne({ "usedBy.orderId": order._id });
        if (promo) {
            promo.usedCount = Math.max(0, promo.usedCount - 1);
            promo.usedBy = promo.usedBy.filter((u) => u.orderId.toString() !== order._id.toString());
            await promo.save();
        }

        if (order.isSystemVoucher && order.systemVoucherId) {
            const { SystemVoucher } = await import("../vouchers/voucher.model.js");
            await SystemVoucher.findByIdAndUpdate(order.systemVoucherId, { $inc: { usedCount: -1 } });
        }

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
                { $set: { status: "available", heldBy: null, lockedByOrder: null } },
            );

            if (global.io) {
                global.io.emit("force_refresh_seats", { eventId: order.eventId });
            }
        }

        return res.status(200).json({ success: true, message: "Đã huỷ đơn hàng và nhả vé thành công" });
    } catch (error) {
        console.error("Lỗi trong cancelOrder:", error);
        return res.status(500).json({ success: false, message: "Lỗi khi huỷ đơn hàng" });
    }
};

// [GET] /api/orders/:orderId/invoice
export const exportInvoicePdf = async (req, res) => {
    try {
        const { orderId } = req.params;
        const userId = req.userId;

        let order = await Order.findById(orderId)
            .populate("eventId", "name organizerId")
            .populate("userId", "full_name email phone");

        let isResale = false;

        if (!order) {
            order = await ResaleOrder.findById(orderId).populate("buyerId", "full_name email phone");

            if (order) {
                isResale = true;
                const { TicketTransfer, Ticket } = await import("../tickets/ticket.model.js");
                const { Event } = await import("../events/event.model.js");

                const transfer = await TicketTransfer.findById(order.ticketTransferId);
                const ticket = await Ticket.findById(transfer.ticketId);
                const event = await Event.findById(ticket.eventId).select("name organizerId");

                order = order.toObject();
                order.eventId = event;
                order.userId = order.buyerId;
            }
        }

        if (!order) {
            return res.status(404).json({ message: "Không tìm thấy đơn hàng" });
        }

        const customerId = isResale ? order.buyerId._id.toString() : order.userId._id.toString();
        const isCustomer = customerId === userId;
        const isOrganizer =
            order.eventId && order.eventId.organizerId && order.eventId.organizerId.toString() === userId;

        if (!isCustomer && !isOrganizer) {
            return res.status(403).json({ message: "Không có quyền truy cập" });
        }

        let items = [];
        if (!isResale) {
            items = await OrderItem.find({ orderId: order._id }).populate("ticketTypeId", "name price");
        } else {
            items = [
                {
                    ticketTypeId: { name: "Vé bán lại", price: order.amount },
                    quantity: 1,
                    price: order.amount,
                    subTotal: order.amount,
                },
            ];
        }

        const orderWithItems = isResale ? order : order.toObject();
        orderWithItems.orderItems = items;

        const pdfDoc = await generateInvoicePdf(orderWithItems);

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="Invoice_${order.orderId || order._id}.pdf"`);

        pdfDoc.pipe(res);
        pdfDoc.end();
    } catch (error) {
        console.error("Lỗi xuất hóa đơn PDF:", error);
        res.status(500).json({ message: "Lỗi server khi xuất hóa đơn PDF", error: error.message });
    }
};
