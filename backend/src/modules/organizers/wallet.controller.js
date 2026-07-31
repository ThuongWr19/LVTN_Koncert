import { Organization, OrgWalletTransaction } from "./organizer.model.js";
import { WithdrawalRequest } from "../payments/payment.model.js";

// Lấy thông tin ví và lịch sử giao dịch của BTC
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

        // Calculate pending withdrawal amount
        const pendingWithdrawals = await WithdrawalRequest.find({
            orgId,
            status: "pending"
        });
        const pendingAmount = pendingWithdrawals.reduce((sum, req) => sum + req.amount, 0);

        // Calculate total withdrawn amount
        const approvedWithdrawals = await WithdrawalRequest.find({
            orgId,
            status: "approved"
        });
        const totalWithdrawn = approvedWithdrawals.reduce((sum, req) => sum + req.amount, 0);

        return res.status(200).json({
            success: true,
            data: {
                walletBalance: org.walletBalance || 0,
                pendingAmount,
                totalWithdrawn,
                bankAccountInfo: org.bankAccountInfo || null,
                transactions,
                pagination: {
                    page,
                    limit,
                    totalPages,
                    totalTransactions,
                }
            }
        });
    } catch (error) {
        console.error("Error in getWalletInfo:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

// Tạo yêu cầu rút tiền
export const createWithdrawalRequest = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const { amount } = req.body;

        if (!amount || isNaN(amount) || amount <= 0) {
            return res.status(400).json({ success: false, message: "Số tiền không hợp lệ" });
        }

        const org = await Organization.findById(orgId);
        if (!org) {
            return res.status(404).json({ success: false, message: "Organization not found" });
        }

        // Check if bank info exists
        if (!org.bankAccountInfo || !org.bankAccountInfo.bankName || !org.bankAccountInfo.accountNumber) {
            return res.status(400).json({ success: false, message: "Vui lòng cập nhật thông tin ngân hàng trước khi rút tiền" });
        }

        // Check sufficient balance
        if ((org.walletBalance || 0) < amount) {
            return res.status(400).json({ success: false, message: "Số dư khả dụng không đủ" });
        }

        // 1. Deduct balance first (Pending hold)
        await Organization.findByIdAndUpdate(
            orgId,
            { $inc: { walletBalance: -amount } }
        );

        // 2. Create withdrawal request
        const withdrawal = await WithdrawalRequest.create({
            orgId,
            amount,
            bankName: org.bankAccountInfo.bankName,
            accountNumber: org.bankAccountInfo.accountNumber,
            accountName: org.bankAccountInfo.accountHolder || org.name,
            status: "pending",
        });

        // 3. Create wallet transaction log
        await OrgWalletTransaction.create({
            orgId,
            amount: -amount,
            type: "withdrawal",
            status: "pending",
            referenceId: withdrawal._id,
            description: "Yêu cầu rút tiền",
        });

        return res.status(201).json({
            success: true,
            message: "Yêu cầu rút tiền đã được tạo thành công",
            data: withdrawal
        });
    } catch (error) {
        console.error("Error in createWithdrawalRequest:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

// Cập nhật thông tin ngân hàng
export const updateBankInfo = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const { bankName, accountNumber, accountHolder } = req.body;

        if (!bankName || !accountNumber || !accountHolder) {
            return res.status(400).json({ success: false, message: "Vui lòng điền đầy đủ thông tin ngân hàng" });
        }

        const org = await Organization.findByIdAndUpdate(
            orgId,
            {
                $set: {
                    bankAccountInfo: { bankName, accountNumber, accountHolder, encrypted: false }
                }
            },
            { new: true }
        ).select("bankAccountInfo");

        return res.status(200).json({
            success: true,
            message: "Cập nhật thông tin ngân hàng thành công",
            data: org.bankAccountInfo
        });
    } catch (error) {
        console.error("Error in updateBankInfo:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};

// Lấy danh sách yêu cầu rút tiền của Tổ chức
export const getWithdrawalRequests = async (req, res) => {
    try {
        const orgId = req.organizer.orgId;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const requests = await WithdrawalRequest.find({ orgId })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const total = await WithdrawalRequest.countDocuments({ orgId });

        return res.status(200).json({
            success: true,
            data: {
                requests,
                pagination: {
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit),
                    total,
                }
            }
        });
    } catch (error) {
        console.error("Error in getWithdrawalRequests:", error);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ" });
    }
};
