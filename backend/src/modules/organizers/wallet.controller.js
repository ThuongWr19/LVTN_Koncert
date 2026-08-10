import { Organization, OrgWalletTransaction } from "./organizer.model.js";
import { WithdrawalRequest, TopupRequest } from "../payments/payment.model.js";
import { AuditLog } from "../admin/admin.model.js";
import { Event } from "../events/event.model.js";

export const getWalletInfo = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const org = await Organization.findById(orgId).select("walletBalance bankAccountInfo");
        if (!org) {
            return res.status(404).json({ success: false, message: "Organization not found" });
        }

        const transactions = await OrgWalletTransaction.find({ orgId })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const totalTransactions = await OrgWalletTransaction.countDocuments({ orgId });
        const totalPages = Math.ceil(totalTransactions / limit);

        const pendingWithdrawals = await WithdrawalRequest.find({ orgId, status: "pending" });
        const pendingAmount = pendingWithdrawals.reduce((sum, req) => sum + req.amount, 0);

        const approvedWithdrawals = await WithdrawalRequest.find({ orgId, status: "approved" });
        const totalWithdrawn = approvedWithdrawals.reduce((sum, req) => sum + req.amount, 0);

        const events = await Event.find({ orgId }).select("_id name startDate imageUrl escrowBalance status");

        const releaseTransactions = await OrgWalletTransaction.find({ orgId, type: "escrow_release" });
        const releaseMap = {};
        releaseTransactions.forEach(tx => {
            if (tx.eventId) {
                releaseMap[tx.eventId] = (releaseMap[tx.eventId] || 0) + tx.amount;
            }
        });

        const allWithdrawals = await WithdrawalRequest.find({ orgId, status: { $in: ["pending", "approved"] } });
        const withdrawalMap = {};
        allWithdrawals.forEach(wr => {
            if (wr.eventId) {
                withdrawalMap[wr.eventId] = (withdrawalMap[wr.eventId] || 0) + wr.amount;
            }
        });

        const eventRevenueList = events.map(event => {
            const released = releaseMap[event._id] || 0;
            const withdrawn = withdrawalMap[event._id] || 0;
            const escrow = event.escrowBalance || 0;
            const totalRevenue = escrow + released;
            
            if (totalRevenue > 0) {
                return {
                    event: {
                        _id: event._id,
                        name: event.name,
                        startDate: event.startDate,
                        imageUrl: event.imageUrl,
                    },
                    totalRevenue: totalRevenue,
                    releasedAmount: released,
                    withdrawnAmount: withdrawn,
                    availableToWithdraw: released - withdrawn
                };
            }
            return null;
        }).filter(e => e !== null);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    walletBalance: org.walletBalance || 0,
                    pendingAmount,
                    totalWithdrawn,
                    bankAccountInfo: org.bankAccountInfo || null,
                    transactions,
                    eventRevenues: eventRevenueList,
                    pagination: { page, limit, totalPages, totalTransactions },
                },
            });
    } catch (error) {
        console.error("Error in getWalletInfo:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

export const createWithdrawalRequest = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const { eventId } = req.body;

        if (!eventId) {
            return res.status(400).json({ success: false, message: "Vui lòng chọn sự kiện để rút tiền" });
        }

        const org = await Organization.findById(orgId);
        if (!org) {
            return res.status(404).json({ success: false, message: "Organization not found" });
        }

        if (!org.bankAccountInfo || !org.bankAccountInfo.bankName || !org.bankAccountInfo.accountNumber) {
            return res
                .status(400)
                .json({ success: false, message: "Vui lòng cập nhật thông tin ngân hàng trước khi rút tiền" });
        }

        const event = await Event.findOne({ _id: eventId, orgId });
        if (!event) {
            return res.status(404).json({ success: false, message: "Sự kiện không tồn tại hoặc không thuộc tổ chức của bạn" });
        }

        const releases = await OrgWalletTransaction.find({ orgId, eventId, type: "escrow_release" });
        const releasedAmount = releases.reduce((sum, tx) => sum + tx.amount, 0);

        const withdrawals = await WithdrawalRequest.find({ orgId, eventId, status: { $in: ["pending", "approved"] } });
        const withdrawnAmount = withdrawals.reduce((sum, w) => sum + w.amount, 0);

        const availableAmount = releasedAmount - withdrawnAmount;

        if (availableAmount <= 0) {
            return res.status(400).json({ success: false, message: "Sự kiện này không có số dư khả dụng để rút" });
        }

        if ((org.walletBalance || 0) < availableAmount) {
            return res.status(400).json({ success: false, message: "Số dư tổng của ví không đủ để rút" });
        }

        await Organization.findByIdAndUpdate(orgId, { $inc: { walletBalance: -availableAmount } });

        const newRequest = await WithdrawalRequest.create({
            orgId,
            eventId,
            amount: availableAmount,
            bankAccountInfo: {
                bankName: org.bankAccountInfo.bankName,
                accountNumber: org.bankAccountInfo.accountNumber,
                accountHolder: org.bankAccountInfo.accountHolder,
            },
            status: "pending",
        });

        await OrgWalletTransaction.create({
            orgId,
            eventId,
            amount: -availableAmount,
            type: "withdrawal",
            status: "pending",
            referenceId: newRequest._id,
            description: `Yêu cầu rút toàn bộ số dư của sự kiện: ${event.name}`,
        });

        return res.status(201).json({ success: true, message: "Yêu cầu rút tiền đã được gửi thành công" });
    } catch (error) {
        console.error("Error in createWithdrawalRequest:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

export const updateBankInfo = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const { bankName, accountNumber, accountHolder } = req.body;

        if (!bankName || !accountNumber || !accountHolder) {
            return res.status(400).json({ success: false, message: "Vui lòng điền đầy đủ thông tin ngân hàng" });
        }

        const org = await Organization.findByIdAndUpdate(
            orgId,
            { $set: { bankAccountInfo: { bankName, accountNumber, accountHolder, encrypted: false } } },
            { new: true },
        ).select("bankAccountInfo");

        await AuditLog.create({
            actor_id: req.user.userId,
            action: "update_bank_info",
            target_type: "Organization",
            target_id: orgId,
            reason: "Cập nhật thông tin tài khoản ngân hàng",
            severity: "info",
        });

        return res
            .status(200)
            .json({ success: true, message: "Cập nhật thông tin ngân hàng thành công", data: org.bankAccountInfo });
    } catch (error) {
        console.error("Error in updateBankInfo:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

export const getWithdrawalRequests = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const requests = await WithdrawalRequest.find({ orgId })
            .populate("eventId", "name")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const total = await WithdrawalRequest.countDocuments({ orgId });

        return res
            .status(200)
            .json({
                success: true,
                data: { requests, pagination: { page, limit, totalPages: Math.ceil(total / limit), total } },
            });
    } catch (error) {
        console.error("Error in getWithdrawalRequests:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

export const createTopupRequest = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const { amount } = req.body;

        if (!amount || isNaN(amount) || amount < 10000) {
            return res.status(400).json({ success: false, message: "Số tiền nạp không hợp lệ (tối thiểu 10,000đ)" });
        }

        const org = await Organization.findById(orgId);
        if (!org) {
            return res.status(404).json({ success: false, message: "Không tìm thấy tổ chức" });
        }

        const paymentCode = `KNCTUP${Date.now()}${Math.random().toString(36).substring(2, 6)}`.toUpperCase();

        const newTopup = await TopupRequest.create({
            orgId,
            amount,
            paymentCode,
            status: "pending"
        });

        const sepayAccount = process.env.SEPAY_BANK_ACCOUNT || "0396030103";
        const sepayBank = process.env.SEPAY_BANK_NAME || "MBBank";

        return res.status(200).json({ 
            success: true, 
            message: "Tạo yêu cầu nạp tiền thành công",
            data: {
                topupRequest: newTopup,
                sepayAccount,
                sepayBank
            }
        });
    } catch (error) {
        console.error("Error in createTopupRequest:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

export const getTopupStatus = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const { topupId } = req.params;

        const topupReq = await TopupRequest.findOne({ _id: topupId, orgId });
        if (!topupReq) {
            return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu nạp tiền" });
        }

        return res.status(200).json({ 
            success: true, 
            data: { status: topupReq.status } 
        });
    } catch (error) {
        console.error("Error in getTopupStatus:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

export const getWalletTransactions = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const { type } = req.query;

        const query = { orgId };
        if (type) {
            query.type = type;
        }

        const transactions = await OrgWalletTransaction.find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const totalTransactions = await OrgWalletTransaction.countDocuments(query);
        const totalPages = Math.ceil(totalTransactions / limit);

        return res.status(200).json({
            success: true,
            data: {
                transactions,
                pagination: { page, limit, totalPages, totalTransactions }
            }
        });
    } catch (error) {
        console.error("Error in getWalletTransactions:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};
