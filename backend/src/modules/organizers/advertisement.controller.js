import mongoose from "mongoose";
import { AdvertisementPackage, AdvertisementOrder } from "./advertisement.model.js";
import { OrganizerMember, Organization, OrgWalletTransaction } from "./organizer.model.js";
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
        const { eventId, packageId, voucherCode, paymentMethod = "sepay" } = req.body;

        const session = await mongoose.startSession();
        session.startTransaction();
        try {

        const member = await OrganizerMember.findOne({ userId: req.user.userId }).session(session);
        if (!member) {
            await session.abortTransaction();
            session.endSession();
            return res.status(403).json({ success: false, message: "Bạn không thuộc Ban tổ chức nào" });
        }

        const org = await Organization.findById(member.orgId).session(session);
        if (!org) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy Ban tổ chức" });
        }

        const promoPackage = await AdvertisementPackage.findById(packageId).session(session);
        if (!promoPackage || promoPackage.status !== "active") {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Gói quảng cáo không tồn tại hoặc đã ngừng cung cấp" });
        }

        const { Event } = await import("../events/event.model.js");
        const event = await Event.findOne({ _id: eventId, orgId: member.orgId }).session(session);
        if (!event) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Sự kiện không tồn tại hoặc không thuộc quyền quản lý của bạn" });
        }
        
        if (event.endDate < new Date() || event.status === "completed") {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Sự kiện đã kết thúc, không thể mua gói quảng cáo" });
        }

        let amountToPay = promoPackage.price;
        let discountAmount = 0;
        let appliedVoucher = null;

        if (voucherCode) {
            appliedVoucher = await SystemVoucher.findOne({
                code: voucherCode.toUpperCase(),
                target: "organizer",
                status: "active"
            }).session(session);

            if (!appliedVoucher) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Mã giảm giá không hợp lệ" });
            }

            const now = new Date();
            if (now < appliedVoucher.validFrom || now > appliedVoucher.validUntil) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Mã giảm giá chưa có hiệu lực hoặc đã hết hạn" });
            }
            if (appliedVoucher.usageLimit > 0 && appliedVoucher.usedCount >= appliedVoucher.usageLimit) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Mã giảm giá đã hết lượt sử dụng" });
            }
            if (appliedVoucher.minOrderValue > 0 && amountToPay < appliedVoucher.minOrderValue) {
                await session.abortTransaction();
                session.endSession();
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

        if (paymentMethod === "wallet") {
            if (org.walletBalance < amountToPay) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Số dư khả dụng trong ví không đủ để thanh toán" });
            }
            org.walletBalance -= amountToPay;
            await org.save({ session });
        }

        const paymentCode = `KNCPRM${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 1000)}`;
        
        let orderStatus = paymentMethod === "wallet" ? "paid" : "pending";
        let validFrom = null;
        let validUntil = null;

        if (orderStatus === "paid") {
            const duration = promoPackage.durationInDays + (promoPackage.bonusDays || 0);
            const now = new Date();
            let startFrom = now;
            
            if (event.isFeatured && event.featuredUntil && event.featuredUntil > now) {
                startFrom = event.featuredUntil;
            }
            
            validFrom = startFrom;
            validUntil = new Date(startFrom.getTime() + duration * 24 * 60 * 60 * 1000);
        }

        const newOrder = await AdvertisementOrder.create([{
            orgId: member.orgId,
            eventId,
            packageId,
            amount: amountToPay,
            paymentCode,
            paymentMethod,
            status: orderStatus,
            voucherCode: voucherCode ? voucherCode.toUpperCase() : null,
            discountAmount,
            validFrom,
            validUntil
        }], { session });

        if (orderStatus === "paid") {
            const { Event } = await import("../events/event.model.js");
            const event = await Event.findById(eventId).session(session);
            
            let startFrom = new Date();
            if (event.isFeatured && event.featuredUntil && event.featuredUntil > startFrom) {
                startFrom = event.featuredUntil;
            }
            
            const newValidFrom = startFrom;
            const newValidUntil = new Date(startFrom.getTime() + (promoPackage.durationInDays + promoPackage.bonusDays) * 24 * 60 * 60 * 1000);
            
            newOrder[0].validFrom = newValidFrom;
            newOrder[0].validUntil = newValidUntil;
            await newOrder[0].save({ session });

            event.isFeatured = true;
            event.featuredUntil = newValidUntil;
            await event.save({ session });
        }

        if (paymentMethod === "wallet") {
            await OrgWalletTransaction.create([{
                orgId: member.orgId,
                amount: amountToPay,
                type: "ads_payment",
                status: "success",
                description: `Thanh toán gói quảng cáo ${promoPackage.name}`,
                referenceId: newOrder[0]._id
            }], { session });

            event.isFeatured = true;
            event.featuredUntil = validUntil;
            await event.save({ session });
        }

        if (appliedVoucher) {
            appliedVoucher.usedCount += 1;
            await appliedVoucher.save({ session });
        }

        await session.commitTransaction();
        session.endSession();

        const systemSetting = await SystemSetting.findOne();
        const paymentTime = systemSetting?.paymentTime || 15;

        return res.status(201).json({
            success: true,
            message: "Tạo đơn hàng quảng cáo thành công",
            data: newOrder[0],
            sepayAccount: process.env.SEPAY_BANK_ACCOUNT,
            sepayBank: process.env.SEPAY_BANK_NAME,
            paymentTime
        });

        } catch (error) {
            await session.abortTransaction();
            session.endSession();
            throw error;
        }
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
