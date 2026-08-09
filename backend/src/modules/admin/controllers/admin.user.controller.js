import mongoose from "mongoose";
import { User, WalletTransaction } from "../../users/user.model.js";
import { Order, ResaleOrder } from "../../orders/order.model.js";
import { AuditLog } from "../admin.model.js";
import { Organization, OrganizerMember } from "../../organizers/organizer.model.js";
import { Event } from "../../events/event.model.js";


// [GET] /api/admin/users/:userId/details
export const getUserDetails = async (req, res) => {
    try {
        const { userId } = req.params;

        const user = await User.findById(userId).select("-password_hash");
        if (!user) {
            return res.status(404).json({ success: false, message: "Người dùng không tồn tại" });
        }

        let stats = {
            totalEvents: 0,
            totalTicketsSold: 0,
            totalTicketsBought: 0,
            totalSpent: 0,
            totalCommissionFromOrganizer: 0,
            totalResaleTicketsSold: 0,
            totalCommissionFromResale: 0,
        };

        if (user.role === "organizer") {
            const member = await OrganizerMember.findOne({ userId: userId });
            if (member) {
                const org = await Organization.findById(member.orgId);
                if (org) {
                    const events = await Event.find({ orgId: org._id });
                    stats.totalEvents = events.length;

                    const eventIds = events.map((e) => e._id);
                    const completedOrders = await Order.find({ eventId: { $in: eventIds }, status: "completed" });

                    if (completedOrders.length > 0) {
                        const orderIds = completedOrders.map((o) => o._id);
                        const itemsAgg = await mongoose
                            .model("OrderItem")
                            .aggregate([
                                { $match: { orderId: { $in: orderIds } } },
                                { $group: { _id: null, totalTickets: { $sum: "$quantity" } } },
                            ]);
                        stats.totalTicketsSold = itemsAgg.length > 0 ? itemsAgg[0].totalTickets : 0;
                        stats.totalCommissionFromOrganizer = completedOrders.reduce(
                            (sum, o) => sum + (o.platformFee || 0),
                            0,
                        );
                    }
                }
            }
        } else if (user.role === "customer") {
            const purchasesAgg = await Order.find({ userId: new mongoose.Types.ObjectId(userId), status: "completed" });

            if (purchasesAgg.length > 0) {
                const purchaseOrderIds = purchasesAgg.map((o) => o._id);
                const pItemsAgg = await mongoose
                    .model("OrderItem")
                    .aggregate([
                        { $match: { orderId: { $in: purchaseOrderIds } } },
                        { $group: { _id: null, totalTickets: { $sum: "$quantity" } } },
                    ]);
                stats.totalTicketsBought = pItemsAgg.length > 0 ? pItemsAgg[0].totalTickets : 0;
                stats.totalSpent = purchasesAgg.reduce((sum, o) => sum + (o.finalAmount || 0), 0);
            }

            const completedTransfers = await mongoose
                .model("TicketTransfer")
                .find({ fromUserId: userId, transferType: "resale", status: "completed" });
            if (completedTransfers.length > 0) {
                const transferIds = completedTransfers.map((t) => t._id);
                const resaleAgg = await ResaleOrder.aggregate([
                    { $match: { ticketTransferId: { $in: transferIds }, status: "completed" } },
                    { $group: { _id: null, totalTickets: { $sum: 1 }, totalCommission: { $sum: "$sellerAmount" } } },
                ]);
                if (resaleAgg.length > 0) {
                    stats.totalResaleTicketsSold = resaleAgg[0].totalTickets;
                    stats.totalCommissionFromResale = resaleAgg[0].totalCommission;
                }
            }
        }
        const recentActivities = await AuditLog.find({ actor_id: userId }).sort({ created_at: -1 }).limit(5).lean();

        return res.status(200).json({ success: true, data: { user, stats, recentActivities } });
    } catch (error) {
        console.error("Error fetching user details:", error);
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

//[GET] /api/admin/users
export const getAllUsers = async (req, res) => {
    try {
        const { status, role, page = 1, limit = 10 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;
        const query = {};
        if (status) {
            query.status = status;
        }
        if (role) {
            query.role = role;
        }
        const users = await User.find(query).sort({ createdAt: -1 }).skip(skip).limit(parsedLimit);

        const totalUsers = await User.countDocuments(query);
        const formattedUsers = users.map((user) => ({
            userId: user._id,
            email: user.email,
            fullName: user.full_name,
            role: user.role,
            status: user.status,
            createdAt: user.createdAt,
            avatarUrl: user.avatarUrl,
            phone: user.phone,
        }));

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    users: formattedUsers,
                    pagination: { total: totalUsers, page: parsedPage, limit: parsedLimit },
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [PUT] /api/admin/users/:userId/lock
export const toggleLockUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { lock, reason } = req.body;
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "Không tìm thấy người dùng này trong hệ thống." });
        }
        if (lock && !reason) {
            return res.status(400).json({ success: false, message: "Vui lòng cung cấp lý do khóa tài khoản." });
        }
        if (user.role === "admin") {
            return res.status(400).json({ success: false, message: "Không thể khóa tài khoản Admin." });
        }
        user.status = lock ? "locked" : "active";
        await user.save();
        await AuditLog.create({
            actor_id: req.user.userId,
            action: lock ? "lock_user" : "unlock_user",
            target_type: "User",
            target_id: user._id,

            reason: reason || (lock ? "Khóa tài khoản User" : "Mở khóa User"),
            severity: "warning",
            details: { lock_status: lock },
        });
        return res.status(200).json({ success: true, message: "Đã cập nhật trạng thái tài khoản" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [POST] /api/admin/users/:userId/topup
export const adminTopupUser = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { userId } = req.params;
        const { amount, reason } = req.body;
        
        if (!amount || amount <= 0) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Số tiền nạp không hợp lệ." });
        }
        
        if (!reason || reason.trim() === "") {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Vui lòng cung cấp lý do nạp tiền." });
        }

        const user = await User.findById(userId).session(session);
        if (!user) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy người dùng." });
        }

        user.walletBalance = (user.walletBalance || 0) + Number(amount);
        await user.save({ session });

        await WalletTransaction.create([{
            userId: user._id,
            amount: Number(amount),
            type: "topup",
            status: "success",
            description: reason
        }], { session });

        await AuditLog.create([{
            actor_id: req.user.userId,
            action: "admin_topup_user",
            target_type: "User",
            target_id: user._id,
            reason: reason,
            severity: "warning",
            details: { amount: Number(amount) },
        }], { session });

        await session.commitTransaction();
        session.endSession();
        return res.status(200).json({ success: true, message: "Đã cộng tiền vào ví người dùng thành công." });
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

export const getUserTickets = async (req, res) => {
    try {
        const { userId } = req.params;
        const { page = 1, limit = 10, status } = req.query;
        
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        let query = { userId: new mongoose.Types.ObjectId(userId) };
        if (status && status !== "All") query.status = status;

        const Ticket = mongoose.model("Ticket");
        const tickets = await Ticket.find(query)
            .populate("eventId", "name startDate")
            .populate("ticketTypeId", "name price")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit)
            .lean();

        const totalTickets = await Ticket.countDocuments(query);

        return res.status(200).json({
            success: true,
            data: {
                tickets,
                pagination: {
                    total: totalTickets,
                    page: parsedPage,
                    limit: parsedLimit,
                    totalPages: Math.ceil(totalTickets / parsedLimit),
                },
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

export const getUserWalletTransactions = async (req, res) => {
    try {
        const { userId } = req.params;
        const { page = 1, limit = 10 } = req.query;

        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const transactions = await WalletTransaction.find({ userId: new mongoose.Types.ObjectId(userId) })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit)
            .lean();

        const total = await WalletTransaction.countDocuments({ userId: new mongoose.Types.ObjectId(userId) });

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
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};
