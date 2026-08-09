import { SystemVoucher } from "../../vouchers/voucher.model.js";

export const getSystemVouchers = async (req, res) => {
    try {
        const { target, status, code, page = 1, limit = 10 } = req.query;
        
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;
        
        const query = {};
        if (target) query.target = target;
        if (status) query.status = status;
        if (code) query.code = { $regex: code, $options: 'i' };
        
        const vouchers = await SystemVoucher.find(query).sort({ createdAt: -1 }).skip(skip).limit(parsedLimit);
        const total = await SystemVoucher.countDocuments(query);
        
        return res.status(200).json({ success: true, data: { vouchers, pagination: { total, page: parsedPage, limit: parsedLimit, totalPages: Math.ceil(total / parsedLimit) } } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

export const createSystemVoucher = async (req, res) => {
    try {
        const { code, target, discountType, discountValue, maxDiscountAmount, minOrderValue, usageLimit, validFrom, validUntil, status } = req.body;

        const existing = await SystemVoucher.findOne({ code: code.toUpperCase() });
        if (existing) return res.status(400).json({ success: false, message: "Mã giảm giá đã tồn tại" });
        
        const voucher = await SystemVoucher.create({
            code: code.toUpperCase(),
            target, discountType, discountValue, maxDiscountAmount, minOrderValue, usageLimit, validFrom, validUntil, status, createdBy: req.user.userId
        });
        
        return res.status(201).json({ success: true, message: "Tạo mã giảm giá thành công", data: voucher });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

export const updateSystemVoucher = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        if (updateData.code) {
            updateData.code = updateData.code.toUpperCase();
            const existing = await SystemVoucher.findOne({ code: updateData.code, _id: { $ne: id } });
            if (existing) return res.status(400).json({ success: false, message: "Mã giảm giá đã tồn tại" });
        }
        
        const voucher = await SystemVoucher.findByIdAndUpdate(id, updateData, { new: true });
        if (!voucher) return res.status(404).json({ success: false, message: "Không tìm thấy mã giảm giá" });
        
        return res.status(200).json({ success: true, message: "Cập nhật mã giảm giá thành công", data: voucher });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};


