import mongoose from "mongoose";
import { Order, ResaleOrder } from "../../orders/order.model.js";
import { WithdrawalRequest } from "../../payments/payment.model.js";
import { PlatformFee, AuditLog } from "../admin.model.js";
import { User, WalletTransaction } from "../../users/user.model.js";
import { Organization, OrgWalletTransaction } from "../../organizers/organizer.model.js";

// [GET] /api/admin/finances/stats
export const getFinanceStats = async (req, res) => {
    try {
        const orderAgg = await Order.aggregate([
            { $match: { status: "completed" } },
            { $group: { 
                _id: null, 
                gmv: { 
                    $sum: {
                        $cond: [
                            { $eq: ["$isSystemVoucher", true] },
                            "$totalAmount",
                            "$finalAmount"
                        ]
                    }
                }, 
                fee: { 
                    $sum: {
                        $subtract: [
                            "$platformFee",
                            { $cond: [{ $eq: ["$isSystemVoucher", true] }, "$discountAmount", 0] }
                        ]
                    } 
                } 
            } },
        ]);
        const resaleAgg = await ResaleOrder.aggregate([
            { $match: { status: "completed" } },
            { $group: { _id: null, gmv: { $sum: "$amount" }, fee: { $sum: "$platformFee" } } },
        ]);

        const { AdvertisementOrder } = await import("../../organizers/advertisement.model.js");
        const adsAgg = await AdvertisementOrder.aggregate([
            { $match: { status: "paid" } },
            { $group: { _id: null, revenue: { $sum: "$amount" } } },
        ]);

        const totalGmv = (orderAgg[0]?.gmv || 0) + (resaleAgg[0]?.gmv || 0) + (adsAgg[0]?.revenue || 0);
        const totalNetRevenue = (orderAgg[0]?.fee || 0) + (resaleAgg[0]?.fee || 0) + (adsAgg[0]?.revenue || 0);

        const pendingWithdrawals = await WithdrawalRequest.aggregate([
            { $match: { status: "pending" } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
        ]);

        const approvedWithdrawals = await WithdrawalRequest.aggregate([
            { $match: { status: "approved" } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
        ]);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    totalGmv,
                    totalNetRevenue,
                    pending: {
                        totalAmount: pendingWithdrawals[0]?.total || 0,
                        count: pendingWithdrawals[0]?.count || 0,
                    },
                    approved: {
                        totalAmount: approvedWithdrawals[0]?.total || 0,
                        count: approvedWithdrawals[0]?.count || 0,
                    },
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi máy chủ", error: error.message });
    }
}

// [PUT] /api/admin/platform/fees
export const updatePlatformFee = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { type, value, applyTo = "all" } = req.body;
        if (!["percentage", "fixed"].includes(type) || typeof value !== "number" || value < 0) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Loại phí hoặc giá trị không hợp lệ." });
        }

        if (type === "percentage" && value > 100) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Phí phần trăm không được vượt quá 100%." });
        }
        let targetType = "all";
        let targetOrgId = null;
        let targetEventId = null;

        if (typeof applyTo === "object") {
            if (applyTo.orgId) {
                targetType = "organization";
                targetOrgId = applyTo.orgId;
            } else if (applyTo.eventId) {
                targetType = "event";
                targetEventId = applyTo.eventId;
            } else {
                throw new Error("applyTo object thiếu orgId hoặc eventId");
            }
        } else if (applyTo === "all") {
            targetType = "all";
        } else if (applyTo === "resale") {
            targetType = "resale";
        } else {
            throw new Error("Trường applyTo không hợp lệ.");
        }

        const query = { targetType };
        if (targetOrgId) query.orgId = targetOrgId;
        if (targetEventId) query.eventId = targetEventId;

        let feeConfig = await PlatformFee.findOne(query).session(session);
        const oldDetails = feeConfig ? { type: feeConfig.type, value: feeConfig.value } : null;

        if (!feeConfig) {
            feeConfig = new PlatformFee({ targetType, orgId: targetOrgId, eventId: targetEventId });
        }

        feeConfig.type = type;
        feeConfig.value = value;
        await feeConfig.save({ session });
        await AuditLog.create(
            [
                {
                    actor_id: req.user.userId,
                    action: "update_platform_fee",
                    target_type: "PlatformFee",
                    target_id: feeConfig._id,
                    reason: `Cấu hình phí hoa hồng cho đối tượng: ${targetType}`,
                    severity: "critical",
                    details: { old: oldDetails, new: { type, value, applyTo } },
                },
            ],
            { session },
        );

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({ success: true, message: "Đã cập nhật cấu hình phí", data: feeConfig });
    } catch (error) {
        if (session.inTransaction()) await session.abortTransaction();
        session.endSession();

        const statusCode = error.message.includes("INVALID_VALUE") ? 400 : 500;
        return res
            .status(statusCode)
            .json({
                success: false,
                message: statusCode === 400 ? error.message : "Lỗi server:",
                error: error.message,
            });
    }
}

// [GET] /api/admin/platform/fees
export const getPlatformFees = async (req, res) => {
    try {
        const fees = await PlatformFee.find()
            .populate("orgId", "name")
            .populate("eventId", "name")
            .sort({ targetType: 1, createdAt: -1 });

        return res.status(200).json({ success: true, data: fees });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [DELETE] /api/admin/platform/fees/:id
export const deletePlatformFee = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { id } = req.params;
        const feeConfig = await PlatformFee.findById(id).session(session);

        if (!feeConfig) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy cấu hình phí này." });
        }

        if (feeConfig.targetType === "all") {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({ success: false, message: "Không thể xóa cấu hình phí mặc định của hệ thống." });
        }

        await PlatformFee.findByIdAndDelete(id, { session });

        await AuditLog.create(
            [
                {
                    actor_id: req.user.userId,
                    action: "delete_platform_fee",
                    target_type: "PlatformFee",
                    target_id: feeConfig._id,
                    reason: "Admin xóa quy tắc thu phí ngoại lệ",
                    severity: "warning",
                    details: { deleted_config: feeConfig },
                },
            ],
            { session },
        );

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({ success: true, message: "Đã xóa quy tắc thu phí ngoại lệ." });
    } catch (error) {
        if (session.inTransaction()) await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
}

// [GET] /api/admin/finances/withdrawals
export const getWithdrawals = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const status = req.query.status || "all";

        const query = {};
        if (status !== "all") query.status = status;

        const withdrawals = await WithdrawalRequest.find(query)
            .populate("userId", "fullname email")
            .populate("orgId", "name email")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const total = await WithdrawalRequest.countDocuments(query);

        return res
            .status(200)
            .json({
                success: true,
                data: { withdrawals, pagination: { page, limit, totalPages: Math.ceil(total / limit), total } },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi máy chủ", error: error.message });
    }
}

// [PUT] /api/admin/finances/withdrawals/:id/approve
export const approveWithdrawal = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { id } = req.params;
        const { adminNote } = req.body;
        const proofImageUrl = req.file?.path;

        if (!proofImageUrl) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({ success: false, message: "Vui lòng tải lên ảnh chụp biên lai chuyển khoản thành công" });
        }

        const withdrawal = await WithdrawalRequest.findById(id).session(session);
        if (!withdrawal) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu rút tiền" });
        }
        if (withdrawal.status !== "pending") {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Yêu cầu đã được xử lý trước đó" });
        }

        withdrawal.status = "approved";
        withdrawal.adminNote = adminNote;
        withdrawal.proofImageUrl = proofImageUrl;
        await withdrawal.save({ session });

        if (withdrawal.orgId) {
            await OrgWalletTransaction.findOneAndUpdate(
                { referenceId: withdrawal._id, type: "withdrawal" },
                { status: "success", description: "Lệnh rút tiền đã được duyệt và chuyển khoản" },
                { session },
            );
        } else if (withdrawal.userId) {
            await WalletTransaction.findOneAndUpdate(
                { referenceId: withdrawal._id, type: "withdrawal" },
                { status: "success", description: "Lệnh rút tiền đã được duyệt và chuyển khoản" },
                { session },
            );
        }

        await AuditLog.create(
            [
                {
                    actor_id: req.user.userId,
                    action: "approve_withdrawal",
                    target_type: "WithdrawalRequest",
                    target_id: withdrawal._id,
                    severity: "info",
                    reason: adminNote || "Đã chuyển khoản thành công",
                },
            ],
            { session },
        );

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({ success: true, message: "Đã duyệt và lưu biên lai chuyển khoản" });
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi máy chủ", error: error.message });
    }
}

// [PUT] /api/admin/finances/withdrawals/:id/reject
export const rejectWithdrawal = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { id } = req.params;
        const { adminNote } = req.body;

        if (!adminNote) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Vui lòng nhập lý do từ chối" });
        }

        const withdrawal = await WithdrawalRequest.findById(id).session(session);
        if (!withdrawal) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu rút tiền" });
        }
        if (withdrawal.status !== "pending") {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Yêu cầu đã được xử lý trước đó" });
        }

        withdrawal.status = "rejected";
        withdrawal.adminNote = adminNote;
        await withdrawal.save({ session });

        if (withdrawal.orgId) {
            await Organization.findByIdAndUpdate(
                withdrawal.orgId,
                { $inc: { walletBalance: withdrawal.amount } },
                { session },
            );
            await OrgWalletTransaction.findOneAndUpdate(
                { referenceId: withdrawal._id, type: "withdrawal" },
                { status: "failed", description: `Bị từ chối: ${adminNote}` },
                { session },
            );
            await OrgWalletTransaction.create(
                [
                    {
                        orgId: withdrawal.orgId,
                        amount: withdrawal.amount,
                        type: "refund",
                        status: "success",
                        referenceId: withdrawal._id,
                        description: "Hoàn tiền do lệnh rút bị từ chối",
                    },
                ],
                { session },
            );
        } else if (withdrawal.userId) {
            await User.findByIdAndUpdate(
                withdrawal.userId,
                { $inc: { walletBalance: withdrawal.amount } },
                { session },
            );
            await WalletTransaction.findOneAndUpdate(
                { referenceId: withdrawal._id, type: "withdrawal" },
                { status: "failed", description: `Bị từ chối: ${adminNote}` },
                { session },
            );
            await WalletTransaction.create(
                [
                    {
                        userId: withdrawal.userId,
                        amount: withdrawal.amount,
                        type: "refund",
                        status: "success",
                        referenceId: withdrawal._id,
                        description: "Hoàn tiền do lệnh rút bị từ chối",
                    },
                ],
                { session },
            );
        }

        await AuditLog.create(
            [
                {
                    actor_id: req.user.userId,
                    action: "reject_withdrawal",
                    target_type: "WithdrawalRequest",
                    target_id: withdrawal._id,
                    severity: "warning",
                    reason: adminNote,
                },
            ],
            { session },
        );

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({ success: true, message: "Đã từ chối lệnh rút tiền và hoàn tiền vào ví" });
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi máy chủ", error: error.message });
    }
}

// [GET] /api/admin/finances/user-transactions
export const getUserTransactions = async (req, res) => {
    try {
        const { page = 1, limit = 10, type, status, search } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;
        
        let query = {};
        if (type && type !== "All") query.type = type;
        if (status && status !== "All") query.status = status;
        
        let userIds = [];
        if (search) {
            const users = await User.find({
                $or: [
                    { full_name: { $regex: search, $options: "i" } },
                    { email: { $regex: search, $options: "i" } }
                ]
            }).select('_id');
            userIds = users.map(u => u._id);
            query.userId = { $in: userIds };
        }

        const transactions = await WalletTransaction.find(query)
            .populate("userId", "full_name email avatarUrl")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit);

        const total = await WalletTransaction.countDocuments(query);

        return res.status(200).json({
            success: true,
            data: {
                transactions,
                pagination: {
                    total,
                    page: parsedPage,
                    limit: parsedLimit,
                    totalPages: Math.ceil(total / parsedLimit)
                }
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

// [GET] /api/admin/finances/org-transactions
export const getOrgTransactions = async (req, res) => {
    try {
        const { page = 1, limit = 10, type, status, search } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;
        
        let query = {};
        if (type && type !== "All") query.type = type;
        if (status && status !== "All") query.status = status;
        
        let orgIds = [];
        if (search) {
            const orgs = await Organization.find({
                name: { $regex: search, $options: "i" }
            }).select('_id');
            orgIds = orgs.map(o => o._id);
            query.orgId = { $in: orgIds };
        }

        const transactions = await OrgWalletTransaction.find(query)
            .populate("orgId", "name logoUrl email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit);

        const total = await OrgWalletTransaction.countDocuments(query);

        return res.status(200).json({
            success: true,
            data: {
                transactions,
                pagination: {
                    total,
                    page: parsedPage,
                    limit: parsedLimit,
                    totalPages: Math.ceil(total / parsedLimit)
                }
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};
