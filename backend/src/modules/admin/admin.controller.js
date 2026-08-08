import mongoose from "mongoose";
import { User } from "../users/user.model.js";
import {
    Organization,
    OrganizerMember,
    OrganizerRequest,
    OrgWalletTransaction,
} from "../organizers/organizer.model.js";
import { AuditLog, Venue, SystemSetting, Category, PlatformFee } from "./admin.model.js";
import {
    sendOrganizerApprovalEmail,
    sendOrganizerRejectionEmail,
    sendOrganizerLockStatusEmail,
    sendFollowerNewEventEmail,
    sendEventApprovalStatusEmail,
    sendEventLockStatusEmail,
    sendEventCancellationStatusEmail,
} from "../../utils/utils.js";
import { Event, EventArtist, TicketType, SeatingChart } from "../events/event.model.js";
import { FollowArtist } from "../artists/artist.model.js";
import { createNotification } from "../notifications/notification.controller.js";
import { Order, ResaleOrder } from "../orders/order.model.js";
import { WithdrawalRequest } from "../payments/payment.model.js";
import { WalletTransaction } from "../users/user.model.js";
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

// [GET] /api/admin/audit-logs
export const getAuditLogs = async (req, res) => {
    try {
        const { targetType, actorId, severity, from, page = 1, limit = 20 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const query = {};
        if (targetType) query.target_type = targetType;
        if (actorId) query.actor_id = actorId;
        if (severity) query.severity = severity;
        if (from) query.created_at = { $gte: new Date(from) };

        const logs = await AuditLog.find(query)
            .populate("actor_id", "full_name email role avatarUrl")
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(parsedLimit);

        const total = await AuditLog.countDocuments(query);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    logs,
                    pagination: {
                        total,
                        page: parsedPage,
                        limit: parsedLimit,
                        totalPages: Math.ceil(total / parsedLimit),
                    },
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [GET] /api/admin/dashboard/stats - Lấy số liệu thống kê tổng quan
export const getDashboardStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const customersCount = await User.countDocuments({ role: "customer" });
        const organizersCount = await User.countDocuments({ role: "organizer" });

        const totalEvents = await Event.countDocuments();
        const pendingEvents = await Event.countDocuments({ status: "pending" });
        const publishedEvents = await Event.countDocuments({ status: "published" });
        const lockedEvents = await Event.countDocuments({ status: "locked" });

        const totalOrganizations = await Organization.countDocuments({ status: "approved" });
        const pendingOrganizerRequests = await OrganizerRequest.countDocuments({ status: "pending" });

        const totalVenues = await Venue.countDocuments();

        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
        sixMonthsAgo.setDate(1);
        sixMonthsAgo.setHours(0, 0, 0, 0);

        const revenueStats = await Order.aggregate([
            { $match: { status: "completed", createdAt: { $gte: sixMonthsAgo } } },
            { $lookup: { from: "orderitems", localField: "_id", foreignField: "orderId", as: "orderItems" } },
            {
                $group: {
                    _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
                    gmv: { $sum: "$finalAmount" },
                    revenue: { $sum: "$platformFee" },
                    tickets: { $sum: { $sum: "$orderItems.quantity" } },
                },
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
        ]);

        const orderAgg = await Order.aggregate([
            { $match: { status: "completed" } },
            { $group: { _id: null, gmv: { $sum: "$finalAmount" }, fee: { $sum: "$platformFee" } } },
        ]);
        const resaleAgg = await ResaleOrder.aggregate([
            { $match: { status: "completed" } },
            { $group: { _id: null, gmv: { $sum: "$amount" }, fee: { $sum: "$platformFee" } } },
        ]);

        const totalGmv = (orderAgg[0]?.gmv || 0) + (resaleAgg[0]?.gmv || 0);
        const totalNetRevenue = (orderAgg[0]?.fee || 0) + (resaleAgg[0]?.fee || 0);
        const pendingPayout = totalGmv - totalNetRevenue;

        const last6Months = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            last6Months.push({ month: d.getMonth() + 1, year: d.getFullYear() });
        }

        const formattedRevenue = last6Months.map((m) => {
            const stat = revenueStats.find((s) => s._id.month === m.month && s._id.year === m.year);
            return {
                name: `Tháng ${m.month}`,
                gmv: stat ? stat.gmv : 0,
                revenue: stat ? stat.revenue : 0,
                tickets: stat ? stat.tickets : 0,
            };
        });

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    users: { total: totalUsers, customers: customersCount, organizers: organizersCount },
                    events: {
                        total: totalEvents,
                        pending: pendingEvents,
                        published: publishedEvents,
                        locked: lockedEvents,
                    },
                    organizations: { totalApproved: totalOrganizations, pendingRequests: pendingOrganizerRequests },
                    venues: { total: totalVenues },
                    revenueByMonth: formattedRevenue,
                    revenue: { gmv: totalGmv, net: totalNetRevenue, payout: pendingPayout },
                },
            });
    } catch (error) {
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

// [GET] /api/admin/organizer/requests
export const getOrganizerRequests = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;
        const query = {};
        if (status) {
            query.status = status === "approved" ? "approve" : status;
        }
        const requests = await OrganizerRequest.find(query)
            .populate("userId", "full_name email phone avatarUrl role status")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit);
        const totalRequests = await OrganizerRequest.countDocuments(query);
        return res
            .status(200)
            .json({
                success: true,
                data: {
                    requests,
                    pagination: {
                        total: totalRequests,
                        page: parsedPage,
                        limit: parsedLimit,
                        totalPages: Math.ceil(totalRequests / parsedLimit),
                    },
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [POST] /api/admin/organizer/requests/:requestId/approve
export const approveOrganizerRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const request = await OrganizerRequest.findById(requestId).populate("userId");
        if (!request) {
            return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu." });
        }
        if (request.status !== "pending") {
            return res.status(400).json({ success: false, message: "Yêu cầu đã được xử lý trước đó." });
        }

        if (request.taxCode) {
            const existingOrg = await Organization.findOne({ taxCode: request.taxCode });
            if (existingOrg) {
                return res
                    .status(409)
                    .json({ success: false, message: "CCCD hoặc Mã số thuế đã được đăng ký bởi Tổ chức khác" });
            }
        }

        const organization = await Organization.create({
            name: request.orgName,
            taxCode: request.taxCode,
            address: request.address || "",
            status: "approved",
        });

        await OrganizerMember.create({
            orgId: organization._id,
            userId: request.userId._id,
            role: "owner",
            status: "active",
            joinedAt: new Date(),
        });

        await User.findByIdAndUpdate(request.userId._id, { role: "organizer" });
        request.status = "approve";
        request.approvedBy = req.user.userId;
        request.approvedAt = new Date();
        request.orgId = organization._id;
        await request.save();

        await AuditLog.create({
            actor_id: req.user.userId,
            action: "approve_organizer_request",
            target_type: "OrganizerRequest",
            target_id: request._id,
            reason: "Duyệt tổ chức",
            severity: "info",
        });

        await createNotification(
            request.userId._id,
            "Yêu cầu đăng ký Ban tổ chức được phê duyệt",
            `Chúc mừng! Yêu cầu trở thành Ban tổ chức cho "${request.orgName}" đã được Admin phê duyệt. Bạn có thể tạo sự kiện ngay bây giờ.`,
            "organizer",
            { orgId: organization._id, requestId: request._id },
        );

        sendOrganizerApprovalEmail(request.userId.email, request.userId.full_name, request.orgName);

        return res.status(200).json({ success: true, data: { orgId: organization._id } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [POST] /api/admin/organizer/requests/:requestId/reject
export const rejectOrganizerRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { reason } = req.body;
        if (!reason || reason.trim() === "") {
            return res.status(400).json({ success: false, message: "Không được để trống lý do từ chối." });
        }
        const request = await OrganizerRequest.findById(requestId).populate("userId");
        if (!request) {
            return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu." });
        }
        if (request.status !== "pending") {
            return res.status(400).json({ success: false, message: "Yêu cầu đã được xử lý trước đó." });
        }

        request.status = "rejected";
        request.rejectionReason = reason;
        await request.save();

        await AuditLog.create({
            actor_id: req.user.userId,
            action: "reject_organizer_request",
            target_type: "OrganizerRequest",
            target_id: request._id,
            reason: reason,
            severity: "warning",
        });

        await createNotification(
            request.userId._id,
            "Yêu cầu đăng ký Ban tổ chức đã bị từ chối",
            `Yêu cầu trở thành ban tổ chức "${request.orgName}" đã được Admin từ chối.`,
            "organizer",
            { requestId: request._id },
        );

        sendOrganizerRejectionEmail(request.userId.email, request.userId.full_name, request.orgName, reason);

        return res.status(200).json({ success: true, message: "Đã từ chối yêu cầu" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [GET] /api/admin/organizers
export const getAllOrganizations = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;

        const parsedPage = Math.max(1, parseInt(page) || 1);
        const parsedLimit = Math.max(1, parseInt(limit) || 10);
        const skip = (parsedPage - 1) * parsedLimit;

        const query = {};
        if (status) query.status = status;

        const orgs = await Organization.find(query).sort({ createdAt: -1 }).skip(skip).limit(parsedLimit).lean();

        const totalOrgs = await Organization.countDocuments(query);

        if (orgs.length === 0) {
            return res
                .status(200)
                .json({
                    success: true,
                    data: {
                        organizers: [],
                        pagination: { total: 0, page: parsedPage, limit: parsedLimit, totalPages: 0 },
                    },
                });
        }

        const orgIds = orgs.map((org) => org._id);

        const owners = await OrganizerMember.find({ orgId: { $in: orgIds }, role: "owner" })
            .populate("userId", "full_name email")
            .lean();

        const ownerMap = owners.reduce((acc, curr) => {
            acc[curr.orgId.toString()] = curr.userId;
            return acc;
        }, {});

        const eventCounts = await Event.aggregate([
            { $match: { orgId: { $in: orgIds } } },
            { $group: { _id: "$orgId", count: { $sum: 1 } } },
        ]);

        const eventCountMap = eventCounts.reduce((acc, curr) => {
            acc[curr._id.toString()] = curr.count;
            return acc;
        }, {});
        const formattedOrgs = orgs.map((org) => {
            const owner = ownerMap[org._id.toString()];
            return {
                id: org._id,
                name: org.name,
                taxCode: org.taxCode,
                representative: owner?.full_name || "Không xác định",
                email: owner?.email || "N/A",
                eventsCount: eventCountMap[org._id.toString()] || 0,
                status: org.status,
            };
        });

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    organizers: formattedOrgs,
                    pagination: {
                        total: totalOrgs,
                        page: parsedPage,
                        limit: parsedLimit,
                        totalPages: Math.ceil(totalOrgs / parsedLimit),
                    },
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};
// [PUT] /api/admin/organizers/:orgId/lock
export const toggleLockOrganization = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { orgId } = req.params;
        const { lock, reason } = req.body;

        if (typeof lock !== "boolean") {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({ success: false, message: "Trường 'lock' bắt buộc phải là kiểu dữ liệu true hoặc false." });
        }

        if (lock && !reason) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Vui lòng nhập lý do đình chỉ tổ chức." });
        }

        const organization = await Organization.findById(orgId).session(session);
        if (!organization) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy tổ chức này trong hệ thống." });
        }

        const oldStatus = organization.status;
        const targetStatus = lock ? "locked" : "approved";

        organization.status = targetStatus;
        await organization.save({ session });

        const updateResult = await Event.updateMany(
            {
                orgId: organization._id,
                status: lock ? "published" : "locked",
                ...(lock ? {} : { lockedReason: { $regex: /^Tổ chức bị khóa:/ } }),
            },
            lock
                ? {
                    $set: {
                        status: "locked",
                        lockedBy: req.user.userId,
                        lockedReason: `Tổ chức bị khóa: ${reason || "Vi phạm chính sách hệ thống"}`,
                    },
                }
                : { $set: { status: "published" }, $unset: { lockedBy: "", lockedReason: "" } },
            { session },
        );
        const affectedEventsCount = updateResult.modifiedCount;
        await AuditLog.create(
            [
                {
                    actor_id: req.user.userId,
                    action: lock ? "lock_organization" : "unlock_organization",
                    target_type: "Organization",
                    target_id: organization._id,
                    reason: reason || (lock ? "Khóa tổ chức" : "Mở khóa tổ chức"),
                    severity: lock ? "critical" : "warning",
                    details: { lock_status: lock, old_status: oldStatus, affected_events_count: affectedEventsCount },
                },
            ],
            { session },
        );

        const ownerMember = await OrganizerMember.findOne({ orgId: organization._id, role: "owner" })
            .populate("userId", "full_name email")
            .session(session);

        await session.commitTransaction();
        session.endSession();

        if (ownerMember && ownerMember.userId && ownerMember.userId.email) {
            sendOrganizerLockStatusEmail(
                ownerMember.userId.email,
                ownerMember.userId.full_name,
                organization.name,
                lock,
                reason,
            );
        }

        return res
            .status(200)
            .json({
                success: true,
                message: "Đã cập nhật trạng thái tổ chức thành công.",
                data: { orgId: organization._id, status: organization.status, affectedEvents: affectedEventsCount },
            });
    } catch (error) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [GET] /api/admin/events
export const getAllEvents = async (req, res) => {
    try {
        const { status, orgId, page = 1, limit = 10 } = req.query;

        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const query = {};
        if (status) query.status = status;
        if (orgId) query.orgId = orgId;

        const events = await Event.find(query)
            .populate("orgId", "name logoUrl")
            .populate("createdBy", "full_name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit);

        const totalEvents = await Event.countDocuments(query);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    events,
                    pagination: {
                        total: totalEvents,
                        page: parsedPage,
                        limit: parsedLimit,
                        totalPages: Math.ceil(totalEvents / parsedLimit),
                    },
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [POST] /api/admin/events/:eventId/approve
export const approveEvent = async (req, res) => {
    const { eventId } = req.params;
    const { approved, reason } = req.body;

    if (typeof approved !== "boolean") {
        return res
            .status(400)
            .json({ success: false, message: "Trường 'approved' bắt buộc phải là kiểu dữ liệu true hoặc false." });
    }

    if (!approved && (!reason || reason.trim() === "")) {
        return res.status(400).json({ success: false, message: "Vui lòng cung cấp lý do từ chối sự kiện này." });
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const event = await Event.findById(eventId).populate("createdBy").session(session);
        if (!event) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy sự kiện này." });
        }

        if (event.status !== "pending") {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({ success: false, message: "Sự kiện không ở trạng thái chờ duyệt, không thể thao tác." });
        }

        if (approved) {
            const ticketTypes = await TicketType.find({ eventId: event._id }).session(session);
            if (!ticketTypes || ticketTypes.length === 0) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({
                        success: false,
                        message:
                            "Sự kiện chưa được thiết lập Hạng vé. Vui lòng yêu cầu Ban tổ chức thiết lập ít nhất 1 hạng vé trước khi duyệt xuất bản.",
                    });
            }

            const seatingChart = await SeatingChart.findOne({ eventId: event._id }).session(session);
            const hasSeatedTicket = ticketTypes.some((t) => t.type === "seated");
            if (hasSeatedTicket && !seatingChart) {
                await session.abortTransaction();
                session.endSession();
                return res
                    .status(400)
                    .json({
                        success: false,
                        message:
                            "Sự kiện có hạng vé ngồi (seated) nhưng chưa thiết lập Sơ đồ ghế. Vui lòng hoàn thiện sơ đồ ghế trước khi duyệt xuất bản.",
                    });
            }
        }

        const oldStatus = event.status;
        const targetStatus = approved ? "published" : "draft";
        if (!approved) {
            event.cancellationReason = reason;
        }
        event.status = targetStatus;
        await event.save({ session });

        await AuditLog.create(
            [
                {
                    actor_id: req.user.userId,
                    action: approved ? "approve_event" : "reject_event",
                    target_type: "Event",
                    target_id: event._id,
                    reason: reason || (approved ? "Duyệt sự kiện" : "Từ chối sự kiện"),
                    severity: approved ? "info" : "warning",
                    details: { approved, old_status: oldStatus, target_status: targetStatus },
                },
            ],
            { session },
        );

        await session.commitTransaction();
        session.endSession();

        if (approved) {
            try {
                const eventArtists = await EventArtist.find({ eventId: event._id });
                const artistIds = eventArtists.map((ea) => ea.artistId);

                if (artistIds.length > 0) {
                    const follows = await FollowArtist.find({ artistId: { $in: artistIds } });
                    const uniqueUserIds = [...new Set(follows.map((f) => f.userId.toString()))];

                    const notifyPromises = uniqueUserIds.map((userId) =>
                        createNotification(
                            userId,
                            "Sự kiện mới từ nghệ sĩ bạn yêu thích!",
                            `Sự kiện "${event.name}" vừa được mở bán. Hãy nhanh tay đặt vé nhé!`,
                            "system",
                            { eventId: event._id },
                        ),
                    );
                    await Promise.all(notifyPromises);

                    const followers = await User.find({ _id: { $in: uniqueUserIds } }).select("email full_name");
                    const emailPromises = followers.map((user) =>
                        sendFollowerNewEventEmail(user.email, user.full_name, event.name, event._id),
                    );
                    await Promise.allSettled(emailPromises);
                }
            } catch (err) {
                console.error("Lỗi khi gửi thông báo cho follower:", err);
            }
        }

        if (event.createdBy?.email) {
            sendEventApprovalStatusEmail(
                event.createdBy.email,
                event.createdBy.full_name,
                event.name,
                approved,
                reason,
            );
        }

        return res
            .status(200)
            .json({ success: true, message: approved ? "Đã duyệt sự kiện thành công" : "Đã từ chối sự kiện" });
    } catch (error) {
        if (session.inTransaction()) await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [PUT] /api/admin/events/:eventId/lock
export const toggleLockEvent = async (req, res) => {
    const { eventId } = req.params;
    const { lock, reason } = req.body;
    if (typeof lock !== "boolean") {
        return res
            .status(400)
            .json({ success: false, message: "Trường 'lock' bắt buộc phải là kiểu dữ liệu true hoặc false." });
    }

    if (lock && (!reason || reason.trim() === "")) {
        return res.status(400).json({ success: false, message: "Vui lòng cung cấp lý do khi đình chỉ sự kiện này." });
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const event = await Event.findById(eventId).populate("createdBy").session(session);
        if (!event) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Không tìm thấy sự kiện này." });
        }

        if (lock && event.status === "locked") {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Sự kiện này đã bị đình chỉ từ trước." });
        }
        if (!lock && event.status !== "locked") {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Sự kiện này hiện không bị đình chỉ." });
        }

        const oldStatus = event.status;
        const targetStatus = lock ? "locked" : "published";
        event.status = targetStatus;

        if (lock) {
            event.lockedBy = req.user.userId;
            event.lockedReason = reason;
        } else {
            event.lockedBy = undefined;
            event.lockedReason = undefined;
        }

        await event.save({ session });

        await AuditLog.create(
            [
                {
                    actor_id: req.user.userId,
                    action: lock ? "lock_event" : "unlock_event",
                    target_type: "Event",
                    target_id: event._id,
                    reason: reason || (lock ? "Khóa sự kiện" : "Mở khóa sự kiện"),
                    severity: "warning",
                    details: { lock_status: lock, old_status: oldStatus, target_status: targetStatus },
                },
            ],
            { session },
        );

        await session.commitTransaction();
        session.endSession();
        if (event.createdBy?.email) {
            sendEventLockStatusEmail(event.createdBy.email, event.createdBy.full_name, event.name, lock, reason);
        }
        return res
            .status(200)
            .json({ success: true, message: lock ? "Đã đình chỉ sự kiện" : "Mở khóa sự kiện thành công" });
    } catch (error) {
        if (session.inTransaction()) await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};


// ================= FINANCES =================

// [GET] /api/admin/categories
export const getCategories = async (req, res) => {
    try {
        const categories = await Category.find().sort({ createdAt: -1 });
        return res.status(200).json({ success: true, data: categories });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [POST] /api/admin/categories
export const createCategory = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) return res.status(400).json({ success: false, message: "Vui lòng nhập tên loại địa điểm." });

        const category = await Category.create({ name });
        return res.status(201).json({ success: true, data: category });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [PUT] /api/admin/categories/:id
export const updateCategory = async (req, res) => {
    try {
        const { name } = req.body;
        const category = await Category.findByIdAndUpdate(req.params.id, { name }, { returnDocument: "after" });
        if (!category) {
            return res.status(404).json({ success: false, message: "Không tìm thấy danh mục." });
        }

        return res.status(200).json({ success: true, message: "Cập nhật thành công", data: category });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [DELETE] /api/admin/categories/:id
export const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const venueInUse = await Venue.findOne({ category: id });
        if (venueInUse) {
            return res
                .status(400)
                .json({ success: false, message: "Không thể xóa! Đang có địa điểm sử dụng danh mục này." });
        }

        const eventInUse = await Event.findOne({ categoryId: id });
        if (eventInUse) {
            return res
                .status(400)
                .json({ success: false, message: "Không thể xóa! Đang có sự kiện sử dụng danh mục này." });
        }

        await Category.findByIdAndDelete(id);
        return res.status(200).json({ success: true, message: "Xóa thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

const isValidCoordinate = (lat, lon) => {
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lon);
    if (isNaN(latitude) || isNaN(longitude)) return false;
    if (latitude < -90 || latitude > 90) return false;
    if (longitude < -180 || longitude > 180) return false;
    return true;
};

// [GET] /api/admin/venues
export const getVenues = async (req, res) => {
    try {
        const { keyword, page = 1, limit = 10 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;
        const query = {};
        if (keyword) {
            query.$or = [
                { name: { $regex: keyword, $options: "i" } },
                { address: { $regex: keyword, $options: "i" } },
                { city: { $regex: keyword, $options: "i" } },
            ];
        }

        const venues = await Venue.find(query)
            .populate("category", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit);
        const total = await Venue.countDocuments(query);

        return res.status(200).json({ success: true, data: { venues, total } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [POST] /api/admin/venues
export const createVenue = async (req, res) => {
    try {
        const { name, category, address, city, latitude, longitude, capacity, facilities } = req.body;
        if (!name || !address || !city) {
            return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ thông tin." });
        }

        if (latitude || longitude) {
            if (!latitude || !longitude || !isValidCoordinate(latitude, longitude)) {
                return res.status(400).json({ success: false, message: "Tọa độ không hợp lệ." });
            }
        }
        const imageUrl = req.file ? req.file.path : req.body.imageUrl || "";

        let parsedFacilities = null;
        if (facilities) {
            try {
                parsedFacilities = typeof facilities === "string" ? JSON.parse(facilities) : facilities;
            } catch (error) {
                return res.status(400).json({ success: false, message: "Facilities phải là định dạng JSON hợp lệ." });
            }
        }

        const venue = await Venue.create({
            name,
            category,
            address,
            city,
            latitude: latitude ? parseFloat(latitude) : undefined,
            longitude: longitude ? parseFloat(longitude) : undefined,
            capacity: capacity ? parseInt(capacity) : undefined,
            facilities: parsedFacilities,
            imageUrl,
        });

        return res.status(201).json({ success: true, data: { venueId: venue._id } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [GET] /api/admin/venues/:id
export const getVenueById = async (req, res) => {
    try {
        const { id } = req.params;
        const venue = await Venue.findById(id).populate("category", "name");
        if (!venue) {
            return res.status(404).json({ success: false, message: "VENUE_NOT_FOUND" });
        }
        return res.status(200).json({ success: true, data: venue });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [PUT] /api/admin/venues/:id
export const updateVenue = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, category, address, city, latitude, longitude, capacity, facilities, imageUrl, seatingLayout } =
            req.body;

        const venue = await Venue.findById(id);
        if (!venue) {
            return res.status(404).json({ success: false, message: "VENUE_NOT_FOUND" });
        }

        if (latitude !== undefined || longitude !== undefined) {
            const latToCheck = latitude !== undefined ? latitude : venue.latitude;
            const lonToCheck = longitude !== undefined ? longitude : venue.longitude;

            if (latToCheck !== undefined && lonToCheck !== undefined && !isValidCoordinate(latToCheck, lonToCheck)) {
                return res.status(400).json({ success: false, message: "INVALID_COORDINATES" });
            }
            if (latitude !== undefined) venue.latitude = parseFloat(latitude);
            if (longitude !== undefined) venue.longitude = parseFloat(longitude);
        }

        if (name) venue.name = name;
        if (category !== undefined) venue.category = category;
        if (address) venue.address = address;
        if (city) venue.city = city;
        if (capacity !== undefined) venue.capacity = parseInt(capacity);

        if (facilities !== undefined) {
            try {
                venue.facilities = typeof facilities === "string" ? JSON.parse(facilities) : facilities;
            } catch (e) {
                return res.status(400).json({ success: false, message: "Facilities phải là định dạng JSON hợp lệ." });
            }
        }

        if (req.file && req.file.path) {
            venue.imageUrl = req.file.path;
        } else if (imageUrl !== undefined) {
            venue.imageUrl = imageUrl;
        }

        if (seatingLayout !== undefined) {
            venue.seatingLayout = seatingLayout;
        }

        await venue.save();

        return res.status(200).json({ success: true, message: "Đã lưu sơ đồ sân khấu thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

export const deleteVenue = async (req, res) => {
    try {
        const { id } = req.params;

        const venue = await Venue.findById(id);
        if (!venue) {
            return res.status(404).json({ success: false, message: "VENUE_NOT_FOUND" });
        }
        const eventInUse = await Event.findOne({ venueId: id });
        if (eventInUse) {
            return res.status(400).json({ success: false, message: "VENUE_IN_USE" });
        }

        await Venue.findByIdAndDelete(id);

        return res.status(200).json({ success: true, message: "Đã xóa địa điểm" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [GET] /api/system/settings
export const getSettings = async (req, res) => {
    try {
        let settings = await SystemSetting.findOne();
        if (!settings) settings = await SystemSetting.create({});
        return res.status(200).json({ success: true, data: settings });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [PUT] /api/system/settings
export const updateSettings = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { ticketHoldTime, paymentTime, maintenanceMode, minWithdrawalAmount, eventDepositFee, supportEmail, hotline } = req.body;

        if (ticketHoldTime !== undefined && (ticketHoldTime < 5 || ticketHoldTime > 30)) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({ success: false, message: "Thời gian giữ vé chỉ được cài đặt từ 5 đến 30 phút" });
        }

        if (paymentTime !== undefined && (paymentTime < 5 || paymentTime > 30)) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({ success: false, message: "Thời gian chờ thanh toán chỉ được cài đặt từ 5 đến 30 phút" });
        }

        let settings = await SystemSetting.findOne().session(session);
        if (!settings) settings = new SystemSetting({});

        const changes = {};
        const trackChange = (key, val) => {
            if (val !== undefined && settings[key] !== val) {
                changes[key] = { old: settings[key], new: val };
                settings[key] = val;
            }
        };

        trackChange("ticketHoldTime", ticketHoldTime);
        trackChange("paymentTime", paymentTime);
        trackChange("maintenanceMode", maintenanceMode);
        trackChange("minWithdrawalAmount", minWithdrawalAmount);
        trackChange("eventDepositFee", eventDepositFee);

        trackChange("supportEmail", supportEmail);
        trackChange("hotline", hotline);

        await settings.save({ session });

        if (Object.keys(changes).length > 0) {
            await AuditLog.create(
                [
                    {
                        actor_id: req.user.userId,
                        action: "update_system_settings",
                        target_type: "SystemSetting",
                        target_id: settings._id,
                        reason: "Admin cập nhật cấu hình hệ thống",
                        severity: "warning",
                        details: changes,
                    },
                ],
                { session },
            );
        }

        await session.commitTransaction();
        session.endSession();
        return res.status(200).json({ success: true, message: "Đã cập nhật cấu hình hệ thống", data: settings });
    } catch (error) {
        if (session.inTransaction()) await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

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
};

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
};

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
};

// [GET] /api/admin/finances/stats
export const getFinanceStats = async (req, res) => {
    try {
        const orderAgg = await Order.aggregate([
            { $match: { status: "completed" } },
            { $group: { _id: null, gmv: { $sum: "$finalAmount" }, fee: { $sum: "$platformFee" } } },
        ]);
        const resaleAgg = await ResaleOrder.aggregate([
            { $match: { status: "completed" } },
            { $group: { _id: null, gmv: { $sum: "$amount" }, fee: { $sum: "$platformFee" } } },
        ]);

        const totalGmv = (orderAgg[0]?.gmv || 0) + (resaleAgg[0]?.gmv || 0);
        const totalNetRevenue = (orderAgg[0]?.fee || 0) + (resaleAgg[0]?.fee || 0);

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
};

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
};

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
};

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
};

// [GET] /api/admin/events/cancellations
export const getEventCancellationRequests = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const query = {};
        if (status) query.status = status;

        const { EventCancellationRequest } = await import("../events/eventCancellationRequest.model.js");

        const requests = await EventCancellationRequest.find(query)
            .populate({
                path: "eventId",
                select: "name orgId escrowBalance startDate imageUrl",
                populate: { path: "orgId", select: "name taxCode" }
            })
            .populate("requestedBy", "full_name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit);

        const total = await EventCancellationRequest.countDocuments(query);

        return res.status(200).json({
            success: true,
            data: {
                requests,
                pagination: { total, page: parsedPage, limit: parsedLimit, totalPages: Math.ceil(total / parsedLimit) }
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi máy chủ", error: error.message });
    }
};

// [POST] /api/admin/events/:eventId/cancellation/approve
export const approveEventCancellation = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { EventCancellationRequest } = await import("../events/eventCancellationRequest.model.js");

        const request = await EventCancellationRequest.findOne({ eventId, status: "pending" });
        if (!request) return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu hủy đang chờ duyệt." });

        const event = await Event.findById(eventId).populate("createdBy");
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });

        event.status = "cancelled_pending_refund";
        await event.save();

        request.status = "processing_refund";
        request.processedBy = req.user.userId;
        request.processedAt = Date.now();
        await request.save();

        await AuditLog.create({
            actor_id: req.user.userId,
            action: "approve_event_cancellation",
            target_type: "EventCancellationRequest",
            target_id: request._id,
            reason: "Admin duyệt hủy sự kiện, chuẩn bị hoàn tiền",
            severity: "critical",
        });

        const { refundQueue } = await import("../../jobs/refundJob.js");
        await refundQueue.add("refundEvent", { eventId: event._id, requestId: request._id });

        if (event.createdBy) {
            const { Notification } = await import("../notifications/notification.model.js");
            await Notification.create({
                userId: event.createdBy._id,
                title: "Yêu cầu hủy sự kiện được duyệt",
                content: `Yêu cầu hủy sự kiện "${event.name}" của bạn đã được duyệt. Hệ thống đang tiến hành hoàn tiền.`,
                type: "event",
            });
            const { sendEventCancellationStatusEmail } = await import("../../utils/utils.js");
            await sendEventCancellationStatusEmail(event.createdBy.email, event.createdBy.full_name, event.name, true, "");
        }

        return res.status(200).json({ success: true, message: "Đã duyệt hủy sự kiện. Tiến trình hoàn tiền đang chạy ngầm." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/admin/events/:eventId/cancellation/reject
export const rejectEventCancellation = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { reason } = req.body;
        if (!reason) return res.status(400).json({ success: false, message: "Vui lòng nhập lý do từ chối." });

        const { EventCancellationRequest } = await import("../events/eventCancellationRequest.model.js");

        const request = await EventCancellationRequest.findOne({ eventId, status: "pending" });
        
        const event = await Event.findById(eventId).populate("createdBy");
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });

        if (!request) {
            if (event.status === "pending_cancellation") {
                event.status = "published";
                await event.save();
                return res.status(200).json({ success: true, message: "Đã phục hồi trạng thái sự kiện (không tìm thấy yêu cầu hủy)." });
            }
            return res.status(404).json({ success: false, message: "Không tìm thấy yêu cầu hủy đang chờ duyệt." });
        }

        event.status = "published";
        await event.save();

        request.status = "rejected";
        request.rejectionReason = reason;
        request.processedBy = req.user.userId;
        request.processedAt = Date.now();
        await request.save();

        await AuditLog.create({
            actor_id: req.user.userId,
            action: "reject_event_cancellation",
            target_type: "EventCancellationRequest",
            target_id: request._id,
            reason: reason,
            severity: "warning",
        });

        if (event.createdBy) {
            const { Notification } = await import("../notifications/notification.model.js");
            await Notification.create({
                userId: event.createdBy._id,
                title: "Yêu cầu hủy sự kiện bị từ chối",
                content: `Yêu cầu hủy sự kiện "${event.name}" của bạn bị từ chối với lý do: ${reason}`,
                type: "event",
            });
            const { sendEventCancellationStatusEmail } = await import("../../utils/utils.js");
            await sendEventCancellationStatusEmail(event.createdBy.email, event.createdBy.full_name, event.name, false, reason);
        }

        return res.status(200).json({ success: true, message: "Đã từ chối yêu cầu hủy sự kiện." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};



// ================= ADVERTISEMENT (B2B) =================

// [GET] /api/admin/advertisements/packages
export const getAdvertisementPackages = async (req, res) => {
    try {
        const { AdvertisementPackage } = await import("./admin.model.js");
        const filter = req.query.all === "true" ? {} : { status: "active" };
        const packages = await AdvertisementPackage.find(filter).sort({ price: 1 });
        return res.status(200).json({ success: true, data: packages });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/admin/advertisements/packages
export const createAdvertisementPackage = async (req, res) => {
    try {
        const { name, durationInDays, price, status } = req.body;
        const { AdvertisementPackage } = await import("./admin.model.js");
        const newPackage = await AdvertisementPackage.create({ name, durationInDays, price, status });
        return res.status(201).json({ success: true, message: "Tạo gói quảng cáo thành công", data: newPackage });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [PUT] /api/admin/advertisements/packages/:id
export const updateAdvertisementPackage = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, durationInDays, price, status } = req.body;
        const { AdvertisementPackage } = await import("./admin.model.js");
        
        const updatedPackage = await AdvertisementPackage.findByIdAndUpdate(
            id,
            { name, durationInDays, price, status },
            { new: true, runValidators: true }
        );

        if (!updatedPackage) {
            return res.status(404).json({ success: false, message: "Không tìm thấy gói quảng cáo" });
        }

        return res.status(200).json({ success: true, message: "Cập nhật thành công", data: updatedPackage });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/admin/advertisements/orders
export const createAdvertisementOrder = async (req, res) => {
    try {
        const { eventId, packageId } = req.body;
        const { AdvertisementPackage, AdvertisementOrder } = await import("./admin.model.js");
        const { OrganizerMember } = await import("../organizers/organizer.model.js");
        const { Event } = await import("../events/event.model.js");

        const member = await OrganizerMember.findOne({ userId: req.user.userId });
        if (!member) return res.status(403).json({ success: false, message: "Bạn không phải Ban tổ chức" });

        const promoPackage = await AdvertisementPackage.findById(packageId);
        if (!promoPackage || promoPackage.status !== "active") {
            return res.status(400).json({ success: false, message: "Gói quảng cáo không hợp lệ hoặc đã ẩn" });
        }

        const event = await Event.findOne({ _id: eventId, orgId: member.orgId });
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại hoặc không thuộc quyền của bạn" });

        const paymentCode = `KNCPRM${Date.now().toString().slice(-6)}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

        const order = await AdvertisementOrder.create({
            orgId: member.orgId,
            eventId,
            packageId,
            amount: promoPackage.price,
            paymentCode,
            status: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Tạo đơn hàng thành công",
            data: {
                order,
                sepayAccount: process.env.SEPAY_BANK_ACCOUNT,
                sepayBank: process.env.SEPAY_BANK_NAME
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [GET] /api/admin/advertisements/orders/:eventId
export const getEventAdvertisementOrders = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { AdvertisementOrder } = await import("./admin.model.js");
        const { OrganizerMember } = await import("../organizers/organizer.model.js");

        const member = await OrganizerMember.findOne({ userId: req.user.userId });
        if (!member) return res.status(403).json({ success: false, message: "Bạn không phải Ban tổ chức" });

        const orders = await AdvertisementOrder.find({ eventId, orgId: member.orgId })
            .populate("packageId", "name durationInDays price")
            .sort({ createdAt: -1 });

        return res.status(200).json({ 
            success: true, 
            data: orders,
            sepayAccount: process.env.SEPAY_BANK_ACCOUNT,
            sepayBank: process.env.SEPAY_BANK_NAME
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/admin/advertisements/orders/:orderId/cancel
export const cancelAdvertisementOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { AdvertisementOrder } = await import("./admin.model.js");
        const { OrganizerMember } = await import("../organizers/organizer.model.js");

        const member = await OrganizerMember.findOne({ userId: req.user.userId });
        if (!member) return res.status(403).json({ success: false, message: "Bạn không phải Ban tổ chức" });

        const order = await AdvertisementOrder.findOne({ _id: orderId, orgId: member.orgId });
        if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });

        if (order.status !== "pending") return res.status(400).json({ success: false, message: "Chỉ có thể hủy đơn hàng đang chờ thanh toán" });

        order.status = "cancelled";
        await order.save();

        return res.status(200).json({ success: true, message: "Đã hủy đơn hàng thành công" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// ================= EVENT DETAILS & CANCELLATION =================
export const getEventDetails = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { Event, TicketType } = await import("../events/event.model.js");
        const { Order } = await import("../orders/order.model.js");
        const mongoose = (await import("mongoose")).default;

        const event = await Event.findById(eventId)
            .populate("orgId", "name logoUrl email phone")
            .populate("createdBy", "full_name email phone")
            .lean();

        if (!event) {
            return res.status(404).json({ success: false, message: "Sự kiện không tồn tại" });
        }

        const ticketTypes = await TicketType.find({ eventId });

        const orderStats = await Order.aggregate([
            { $match: { eventId: new mongoose.Types.ObjectId(eventId), status: "completed" } },
            {
                $group: {
                    _id: null,
                    totalGross: { $sum: "$finalAmount" },
                    totalPlatformFee: { $sum: "$platformFee" },
                },
            },
        ]);

        const grossRevenue = orderStats[0]?.totalGross || 0;
        const platformFee = orderStats[0]?.totalPlatformFee || 0;
        const netRevenue = grossRevenue - platformFee;

        const totalTicketsIssued = ticketTypes.reduce((acc, t) => acc + (t.quantity || 0), 0);

        const { Ticket } = await import("../tickets/ticket.model.js");
        const ticketStatsRaw = await Ticket.aggregate([
            { $match: { eventId: new mongoose.Types.ObjectId(eventId), status: { $in: ["active", "checked_in"] } } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ]);

        let totalTicketsSold = 0;
        let checkedInTicketsCount = 0;
        ticketStatsRaw.forEach((s) => {
            if (s._id === "active") totalTicketsSold += s.count;
            if (s._id === "checked_in") {
                totalTicketsSold += s.count;
                checkedInTicketsCount += s.count;
            }
        });

        const ticketClassStats = await Ticket.aggregate([
            { $match: { eventId: new mongoose.Types.ObjectId(eventId), status: { $in: ["active", "checked_in"] } } },
            { $group: { _id: "$ticketTypeId", count: { $sum: 1 } } }
        ]);

        const ticketTypesWithStats = ticketTypes.map((t) => {
            const stat = ticketClassStats.find((s) => s._id?.toString() === t._id.toString());
            return {
                ...t.toObject(),
                sold: stat ? stat.count : 0,
            };
        });

        const metrics = {
            grossRevenue,
            platformFee,
            netRevenue,
            totalTicketsIssued,
            totalTicketsSold,
            checkedInTicketsCount,
            ticketTypesWithStats
        };

        return res.status(200).json({ success: true, data: { event, metrics } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

export const forceCancelEvent = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { reason } = req.body;
        const { Event } = await import("../events/event.model.js");
        const { refundQueue } = await import("../../jobs/refundJob.js");

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ success: false, message: "Sự kiện không tồn tại" });

        event.status = "cancelled_pending_refund";
        await event.save();

        if (refundQueue) {
            refundQueue.add({ eventId, reason, adminId: req.user.userId });
        }

        return res.status(200).json({ success: true, message: "Đã hủy sự kiện khẩn cấp" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};
