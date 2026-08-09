import { SystemVoucher } from "./voucher.model.js";

// [GET] /api/vouchers
export const getAvailableVouchers = async (req, res) => {
    try {
        const { target } = req.query;
        let query = { status: "active" };

        if (target) query.target = target;

        const currentDate = new Date();
        query.validFrom = { $lte: currentDate };
        query.validUntil = { $gte: currentDate };
        query.$expr = {
            $or: [
                { $eq: ["$usageLimit", 0] },
                { $lt: ["$usedCount", "$usageLimit"] }
            ]
        };

        const vouchers = await SystemVoucher.find(query).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: {
                vouchers,
                pagination: { total: vouchers.length }
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
}

// [POST] /api/vouchers/validate
export const validateSystemVoucher = async (req, res) => {
    try {
        const { code, target, orderAmount } = req.body;

        const voucher = await SystemVoucher.findOne({ code: code.toUpperCase(), target, status: "active" });

        if (!voucher) {
            return res.status(404).json({ success: false, message: "Mã giảm giá không hợp lệ" });
        }

        const now = new Date();
        if (now < voucher.validFrom || now > voucher.validUntil) {
            return res.status(400).json({ success: false, message: "Mã giảm giá đã hết hạn hoặc chưa có hiệu lực" });
        }

        if (voucher.usageLimit > 0 && voucher.usedCount >= voucher.usageLimit) {
            return res.status(400).json({ success: false, message: "Mã giảm giá đã hết lượt sử dụng" });
        }

        if (voucher.minOrderValue > 0 && orderAmount < voucher.minOrderValue) {
            return res.status(400).json({ success: false, message: `Đơn hàng chưa đạt giá trị tối thiểu ${voucher.minOrderValue.toLocaleString()} VND` });
        }

        let discountAmount = 0;
        if (voucher.discountType === "fixed") {
            discountAmount = voucher.discountValue;
        } else if (voucher.discountType === "percentage") {
            discountAmount = (orderAmount * voucher.discountValue) / 100;
            if (voucher.maxDiscountAmount) {
                discountAmount = Math.min(discountAmount, voucher.maxDiscountAmount);
            }
        }

        discountAmount = Math.min(discountAmount, orderAmount);
        return res.status(200).json({
            success: true,
            message: "Áp dụng mã thành công",
            data: { discountAmount, voucherCode: voucher.code }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
}
