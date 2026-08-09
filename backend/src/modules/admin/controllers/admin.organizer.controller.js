import mongoose from "mongoose";
import { User } from "../../users/user.model.js";
import { Event } from "../../events/event.model.js";
import { AuditLog } from "../admin.model.js";
import { Organization, OrganizerMember, OrganizerRequest } from "../../organizers/organizer.model.js";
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

export const getOrganizerDetails = async (req, res) => {
    try {
        const { orgId } = req.params;
        const org = await Organization.findById(orgId).lean();
        
        if (!org) {
            return res.status(404).json({ success: false, message: "Không tìm thấy ban tổ chức." });
        }

        const ownerMember = await OrganizerMember.findOne({ orgId, role: "owner" })
            .populate("userId", "full_name email phone avatarUrl")
            .lean();

        const eventsCount = await Event.countDocuments({ orgId });
        
        const events = await Event.find({ orgId })
            .sort({ createdAt: -1 })
            .select("name status startDate")
            .lean();

        const auditLogs = await AuditLog.find({
            $or: [
                { target_id: org._id },
            ]
        })
        .populate("actor_id", "full_name")
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();

        return res.status(200).json({
            success: true,
            data: {
                organization: org,
                owner: ownerMember?.userId || null,
                stats: {
                    eventsCount
                },
                events,
                auditLogs
            }
        });

    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};
