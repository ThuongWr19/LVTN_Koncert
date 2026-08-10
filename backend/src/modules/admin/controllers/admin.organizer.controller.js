import mongoose from "mongoose";
import { User } from "../../users/user.model.js";
import { Event } from "../../events/event.model.js";
import { Order } from "../../orders/order.model.js";
import { OrderItem } from "../../orders/orderItem.model.js";
import { AuditLog, PlatformFee } from "../admin.model.js";
import { Organization, OrganizerMember, OrganizerRequest, OrgWalletTransaction } from "../../organizers/organizer.model.js";
import { WithdrawalRequest } from "../../payments/payment.model.js";
import { Dispute } from "../../disputes/dispute.model.js";
import { createNotification } from "../../notifications/notification.controller.js";
import { sendOrganizerApprovalEmail, sendOrganizerRejectionEmail, sendOrganizerLockStatusEmail } from "../../../utils/utils.js";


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
        const pendingCount = await OrganizerRequest.countDocuments({ status: "pending" });
        
        return res
            .status(200)
            .json({
                success: true,
                data: {
                    requests,
                    stats: {
                        pending: pendingCount
                    },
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
        const { status, page = 1, limit = 10, keyword, debt } = req.query;

        const parsedPage = Math.max(1, parseInt(page) || 1);
        const parsedLimit = Math.max(1, parseInt(limit) || 10);
        const skip = (parsedPage - 1) * parsedLimit;

        const query = {};
        if (status) query.status = status;
        if (keyword) {
            query.name = { $regex: keyword, $options: "i" };
        }
        if (debt === "true") {
            query.walletBalance = { $lt: 0 };
        }

        const orgs = await Organization.find(query).sort({ createdAt: -1 }).skip(skip).limit(parsedLimit).lean();

        const totalOrgs = await Organization.countDocuments(query);
        const activeCount = await Organization.countDocuments({ status: "approved" });
        const suspendedCount = await Organization.countDocuments({ status: "locked" });
        
        const debtAgg = await Organization.aggregate([
            { $match: { walletBalance: { $lt: 0 } } },
            { $group: { _id: null, count: { $sum: 1 }, totalDebt: { $sum: "$walletBalance" } } }
        ]);
        const debtCount = debtAgg[0]?.count || 0;
        const debtTotal = debtAgg[0]?.totalDebt || 0;

        if (orgs.length === 0) {
            return res
                .status(200)
                .json({
                    success: true,
                    data: {
                        organizers: [],
                        stats: {
                            total: totalOrgs,
                            active: activeCount,
                            suspended: suspendedCount,
                            debtCount,
                            debtTotal
                        },
                        pagination: {
                            total: totalOrgs,
                            page: parsedPage,
                            limit: parsedLimit,
                            totalPages: 0,
                        },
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
                    stats: {
                        total: totalOrgs,
                        active: activeCount,
                        suspended: suspendedCount,
                        debtCount,
                        debtTotal
                    },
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
        let affectedEventsCount = updateResult.modifiedCount;

        if (lock) {
            const pendingUpdateResult = await Event.updateMany(
                {
                    orgId: organization._id,
                    status: "pending",
                },
                {
                    $set: {
                        status: "cancelled",
                        cancellationReason: "Ban tổ chức đã bị khóa/vô hiệu hóa bởi hệ thống"
                    }
                },
                { session }
            );
            affectedEventsCount += pendingUpdateResult.modifiedCount;
        }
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

export const getOrganizerDetails = async (req, res) => {
    try {
        const { orgId } = req.params;
        const { eventPage = 1, withdrawalPage = 1, disputePage = 1, limit = 10 } = req.query;
        
        const parsedLimit = Math.max(1, parseInt(limit) || 10);
        const parsedEventPage = Math.max(1, parseInt(eventPage) || 1);
        const parsedWithdrawalPage = Math.max(1, parseInt(withdrawalPage) || 1);
        const parsedDisputePage = Math.max(1, parseInt(disputePage) || 1);

        const org = await Organization.findById(orgId).lean();
        
        if (!org) {
            return res.status(404).json({ success: false, message: "Không tìm thấy ban tổ chức." });
        }

        const members = await OrganizerMember.find({ orgId })
            .populate("userId", "full_name email phone avatarUrl")
            .lean();
        
        const ownerMember = members.find(m => m.role === "owner");

        const eventsCount = await Event.countDocuments({ orgId });
        
        const events = await Event.find({ orgId })
            .sort({ createdAt: -1 })
            .select("name status startDate")
            .skip((parsedEventPage - 1) * parsedLimit)
            .limit(parsedLimit)
            .lean();

        const withdrawalsCount = await WithdrawalRequest.countDocuments({ orgId });
        const withdrawals = await WithdrawalRequest.find({ orgId })
            .sort({ createdAt: -1 })
            .skip((parsedWithdrawalPage - 1) * parsedLimit)
            .limit(parsedLimit)
            .lean();

        const allEventIds = await Event.find({ orgId }).select("_id").lean();
        const eventIdsArray = allEventIds.map(e => e._id);
        
        const disputesCount = await Dispute.countDocuments({ eventId: { $in: eventIdsArray } });
        const openDisputesCount = await Dispute.countDocuments({ eventId: { $in: eventIdsArray }, status: "open" });

        const disputes = await Dispute.find({ eventId: { $in: eventIdsArray } })
            .sort({ createdAt: -1 })
            .skip((parsedDisputePage - 1) * parsedLimit)
            .limit(parsedLimit)
            .lean();

        const organizerRequest = await OrganizerRequest.findOne({ orgId: org._id }).lean();
        const requestTargetId = organizerRequest ? organizerRequest._id : null;

        const allWithdrawalIds = await WithdrawalRequest.find({ orgId: org._id }).select("_id").lean();
        const withdrawalTargetIds = allWithdrawalIds.map(w => w._id);

        const allPlatformFeeIds = await PlatformFee.find({ orgId: org._id }).select("_id").lean();
        const platformFeeTargetIds = allPlatformFeeIds.map(p => p._id);

        const customFee = await PlatformFee.findOne({ targetType: 'organization', orgId: org._id }).lean();

        const auditLogs = await AuditLog.find({
            $or: [
                { target_id: org._id },
                ...(requestTargetId ? [{ target_id: requestTargetId }] : []),
                ...(withdrawalTargetIds.length > 0 ? [{ target_id: { $in: withdrawalTargetIds } }] : []),
                ...(platformFeeTargetIds.length > 0 ? [{ target_id: { $in: platformFeeTargetIds } }] : [])
            ]
        })
        .populate("actor_id", "full_name")
        .sort({ created_at: -1, createdAt: -1 })
        .limit(20)
        .lean();

        const completedOrderIds = await Order.find({ eventId: { $in: eventIdsArray }, status: "completed" }).distinct("_id");
        
        const revenueStats = await Order.aggregate([
            { $match: { eventId: { $in: eventIdsArray }, status: "completed" } },
            { $group: {
                _id: null,
                totalGross: { $sum: { $cond: [{ $eq: ["$isSystemVoucher", true] }, "$totalAmount", "$finalAmount"] } },
                totalPlatformFee: { $sum: "$platformFee" },
                totalVoucherDiscount: { $sum: { $cond: [{ $eq: ["$isSystemVoucher", true] }, "$discountAmount", 0] } },
            }},
        ]);

        const ticketsSoldAgg = await OrderItem.aggregate([
            { $match: { orderId: { $in: completedOrderIds } } },
            { $group: { _id: null, total: { $sum: "$quantity" } } },
        ]);

        const escrowReleasedAgg = await OrgWalletTransaction.aggregate([
            { $match: { orgId: new mongoose.Types.ObjectId(orgId), type: "escrow_release" } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ]);

        const withdrawnAgg = await WithdrawalRequest.aggregate([
            { $match: { orgId: new mongoose.Types.ObjectId(orgId), status: "approved" } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ]);

        const eventsByStatusAgg = await Event.aggregate([
            { $match: { orgId: new mongoose.Types.ObjectId(orgId) } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ]);
        const eventsByStatus = eventsByStatusAgg.reduce((acc, curr) => {
            acc[curr._id] = curr.count;
            return acc;
        }, {});

        return res.status(200).json({
            success: true,
            data: {
                organization: org,
                owner: ownerMember?.userId || null,
                members,
                stats: {
                    eventsCount,
                    eventsByStatus,
                    totalGmv: revenueStats[0]?.totalGross || 0,
                    totalPlatformFee: revenueStats[0]?.totalPlatformFee || 0,
                    totalVoucherDiscount: revenueStats[0]?.totalVoucherDiscount || 0,
                    adminNetRevenue: (revenueStats[0]?.totalPlatformFee || 0) - (revenueStats[0]?.totalVoucherDiscount || 0),
                    totalTicketsSold: ticketsSoldAgg[0]?.total || 0,
                    totalEscrowReleased: escrowReleasedAgg[0]?.total || 0,
                    totalWithdrawn: withdrawnAgg[0]?.total || 0,
                    openDisputesCount
                },
                events,
                eventsPagination: { total: eventsCount, page: parsedEventPage, limit: parsedLimit },
                withdrawals,
                withdrawalsPagination: { total: withdrawalsCount, page: parsedWithdrawalPage, limit: parsedLimit },
                disputes,
                disputesPagination: { total: disputesCount, page: parsedDisputePage, limit: parsedLimit },
                auditLogs,
                customFee
            }
        });

    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};
