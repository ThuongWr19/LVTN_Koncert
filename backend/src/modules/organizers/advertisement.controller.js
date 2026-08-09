import mongoose from "mongoose";
import { AdvertisementPackage, AdvertisementOrder } from "./advertisement.model.js";
import { OrganizerMember } from "./organizer.model.js";
import { SystemSetting } from "../admin/admin.model.js";
import { SystemVoucher } from "../vouchers/voucher.model.js";

// [GET] /api/organizers/advertisements/packages
export const getAvailableAdvertisementPackages = async (req, res) => {
    try {
        const packages = await AdvertisementPackage.find({ status: "active" }).sort({ price: 1 });
        return res.status(200).json({ success: true, data: packages });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
}

// [POST] /api/organizers/advertisements/orders
export const createAdvertisementOrder = async (req, res) => {
    try {
        const { eventId, packageId, voucherCode } = req.body;

        const member = await OrganizerMember.findOne({ userId: req.user.userId });
        if (!member) return res.status(403).json({ success: false, message: "Bạn không thuộc Ban tổ chức nào" });

        const promoPackage = await AdvertisementPackage.findById(packageId);
        if (!promoPackage || promoPackage.status !== "active") {
            return res.status(404).json({ success: false, message: "Gói quảng cáo không tồn tại hoặc đã ngừng cung cấp" });
        }

        let amountToPay = promoPackage.price;
        let discountAmount = 0;
        let appliedVoucher = null;

        if (voucherCode) {
            appliedVoucher = await SystemVoucher.findOne({
                code: voucherCode.toUpperCase(),
                target: "organizer",
                status: "active"
            });

            if (!appliedVoucher) {
                return res.status(400).json({ success: false, message: "Mã giảm giá không hợp lệ" });
            }

            const now = new Date();
            if (now < appliedVoucher.validFrom || now > appliedVoucher.validUntil) {
                return res.status(400).json({ success: false, message: "Mã giảm giá chưa có hiệu lực hoặc đã hết hạn" });
            }
            if (appliedVoucher.usageLimit > 0 && appliedVoucher.usedCount >= appliedVoucher.usageLimit) {
                return res.status(400).json({ success: false, message: "Mã giảm giá đã hết lượt sử dụng" });
            }
            if (appliedVoucher.minOrderValue > 0 && amountToPay < appliedVoucher.minOrderValue) {
                return res.status(400).json({ success: false, message: `Đơn hàng chưa đạt giá trị tối thiểu ${appliedVoucher.minOrderValue.toLocaleString()} VND` });
            }

            if (appliedVoucher.discountType === "fixed") {
                discountAmount = appliedVoucher.discountValue;
            } else if (appliedVoucher.discountType === "percentage") {
                discountAmount = (amountToPay * appliedVoucher.discountValue) / 100;
                if (appliedVoucher.maxDiscountAmount) {
                    discountAmount = Math.min(discountAmount, appliedVoucher.maxDiscountAmount);
                }
            }

            discountAmount = Math.min(discountAmount, amountToPay);
            amountToPay -= discountAmount;
        }

        const paymentCode = `KNCPRM${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 1000)}`;

        const newOrder = await AdvertisementOrder.create({
            orgId: member.orgId,
            eventId,
            packageId,
            amount: amountToPay,
            paymentCode,
            status: "pending",
            voucherCode: voucherCode ? voucherCode.toUpperCase() : null,
            discountAmount
        });

        if (appliedVoucher) {
            appliedVoucher.usedCount += 1;
            await appliedVoucher.save();
        }

        const systemSetting = await SystemSetting.findOne();
        const paymentTime = systemSetting?.paymentTime || 15;

        return res.status(201).json({
            success: true,
            message: "Tạo đơn hàng quảng cáo thành công",
            data: newOrder,
            sepayAccount: process.env.SEPAY_BANK_ACCOUNT,
            sepayBank: process.env.SEPAY_BANK_NAME,
            paymentTime
        });

    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
}

// [GET] /api/organizers/advertisements/orders/:eventId
export const getEventAdvertisementOrders = async (req, res) => {
    try {
        const { eventId } = req.params;

        const member = await OrganizerMember.findOne({ userId: req.user.userId });
        if (!member) return res.status(403).json({ success: false, message: "Bạn không thuộc Ban tổ chức nào" });

        const orders = await AdvertisementOrder.find({ eventId, orgId: member.orgId })
            .populate("packageId", "name durationInDays price bonusDays")
            .sort({ createdAt: -1 });

        const systemSetting = await SystemSetting.findOne();
        const paymentTime = systemSetting?.paymentTime || 15;

        return res.status(200).json({
            success: true,
            data: orders,
            sepayAccount: process.env.SEPAY_BANK_ACCOUNT,
            sepayBank: process.env.SEPAY_BANK_NAME,
            paymentTime
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
}

// [POST] /api/organizers/advertisements/orders/:orderId/cancel
export const cancelAdvertisementOrder = async (req, res) => {
    try {
        const { orderId } = req.params;

        const member = await OrganizerMember.findOne({ userId: req.user.userId });
        if (!member) return res.status(403).json({ success: false, message: "Bạn không phải Ban tổ chức" });

        const order = await AdvertisementOrder.findOne({ _id: orderId, orgId: member.orgId });
        if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });

        if (order.status !== "pending") return res.status(400).json({ success: false, message: "Chỉ có thể hủy đơn hàng đang chờ thanh toán" });

        order.status = "cancelled";
        await order.save();

        if (order.voucherCode) {
            const voucher = await SystemVoucher.findOne({ code: order.voucherCode });
            if (voucher && voucher.usedCount > 0) {
                voucher.usedCount -= 1;
                await voucher.save();
            }
        }

        return res.status(200).json({ success: true, message: "Đã hủy đơn hàng quảng cáo" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
}
