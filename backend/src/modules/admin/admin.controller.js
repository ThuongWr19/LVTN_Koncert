import mongoose from "mongoose";
import { User } from "../users/user.model.js";
import { Organization, OrganizerMember, OrganizerRequest } from "../organizers/organizer.model.js";
import { AuditLog, Venue, SystemSetting, Category, PlatformFee } from "./admin.model.js";
import { transporter } from "../../utils/utils.js";
import { Event, EventArtist } from "../events/event.model.js";
import { FollowArtist } from "../artists/artist.model.js";
import { createNotification } from "../notifications/notification.controller.js";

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
            reason: reason || "",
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
            return res
                .status(400)
                .json({ success: false, message: "Tài khoản này đã được duyệt làm ban tổ chức từ trước." });
        }

        if (request.taxCode) {
            const existingOrg = await Organization.findOne({ taxCode: request.taxCode });
            if (existingOrg) {
                return res.status(400).json({ success: false, message: "Mã số thuế hoặc CMND/CCCD này đã tồn tại trên hệ thống." });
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

        await createNotification(
            request.userId._id,
            "Yêu cầu đăng ký Ban tổ chức được phê duyệt",
            `Chúc mừng! Yêu cầu trở thành Ban tổ chức cho "${request.orgName}" đã được Admin phê duyệt. Bạn có thể tạo sự kiện ngay bây giờ.`,
            "organizer",
            { orgId: organization._id, requestId: request._id },
        );

        const mailOptions = {
            from: `"Koncert" <${process.env.EMAIL_USER}>`,
            to: request.userId.email,
            subject: "Yêu cầu đăng ký Ban tổ chức của bạn đã được phê duyệt - Koncert",
            html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: #1F7A54; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${request.userId.full_name},</h3>
					<p>Yêu cầu thiết lập Ban tổ chức cho <strong>${request.orgName}</strong> của bạn đã được Admin phê duyệt thành công.</p>
					<p>Hiện tại bạn đã trở thành <strong>Chủ sở hữu (Owner)</strong> của tổ chức này trên hệ thống Koncert và có quyền kiến tạo sự kiện, quản lý nhân sự.</p>
					<p>Vui lòng đăng nhập lại tài khoản của bạn để trải nghiệm các tính năng dành riêng cho Ban tổ chức.</p>
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
				</div>
			`,
        };

        transporter.sendMail(mailOptions).catch((err) => {
            console.error("Lỗi khi gửi email phê duyệt tổ chức:", err);
        });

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
            return res
                .status(400)
                .json({ success: false, message: "Tài khoản này đã được duyệt làm ban tổ chức từ trước." });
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

        const mailOptions = {
            from: `"Koncert" <${process.env.EMAIL_USER}>`,
            to: request.userId.email,
            subject: "Thông báo kết quả đăng ký thiết lập Ban tổ chức - Koncert",
            html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
					<h2 style="color: #DC2626; text-align: center;">KONCERT</h2>
					<h3>Xin chào ${request.userId.full_name},</h3>
					<p>Chúng tôi rất tiếc phải thông báo yêu cầu đăng ký Ban tổ chức cho đơn vị <strong>${request.orgName}</strong> của bạn không được phê duyệt thành công.</p>
					<p style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; color: #991b1b;">
						<strong>Lý do từ chối:</strong> ${reason}
					</p>
					<p>Nếu bạn có bất kỳ thắc mắc nào hoặc muốn cập nhật lại thông tin hồ sơ pháp lý, vui lòng liên hệ với bộ phận CSKH để được hỗ trợ.</p>
					<hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
					<p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
				</div>
			`,
        };

        transporter.sendMail(mailOptions).catch((err) => {
            console.error("Lỗi khi gửi email từ chối tổ chức:", err);
        });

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
                : {
                      $set: { status: "published" },
                      $unset: { lockedBy: "", lockedReason: "" },
                  },
            { session }
        );
        const affectedEventsCount = updateResult.modifiedCount;
        await AuditLog.create(
            [
                {
                    actor_id: req.user.userId,
                    action: lock ? "lock_organization" : "unlock_organization",
                    target_type: "Organization",
                    target_id: organization._id,
                    reason: reason || "",
                    severity: lock ? "critical" : "warning",
                    details: { lock_status: lock, old_status: oldStatus, affected_events_count: affectedEventsCount },
                },
            ],
            { session },
        );
        await session.commitTransaction();
        session.endSession();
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
                    reason: reason || "",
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
                            { eventId: event._id }
                        )
                    );
                    await Promise.all(notifyPromises);

                    const followers = await User.find({ _id: { $in: uniqueUserIds } }).select("email full_name");
                    const emailPromises = followers.map((user) => {
                        return transporter.sendMail({
                            from: `"Koncert" <${process.env.EMAIL_USER}>`,
                            to: user.email,
                            subject: `[Koncert] Nghệ sĩ bạn yêu thích vừa có sự kiện mới!`,
                            html: `
                                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
                                    <h2 style="color: #059669; text-align: center;">KONCERT</h2>
                                    <h3>Xin chào ${user.full_name},</h3>
                                    <p>Nghệ sĩ bạn đang theo dõi vừa tham gia sự kiện mới : <strong>${event.name}</strong>.</p>
                                    <p>Sự kiện đã chính thức được mở bán trên nền tảng Koncert. Đừng bỏ lỡ cơ hội gặp gỡ thần tượng của bạn!</p>
                                    <div style="text-align: center; margin: 30px 0;">
                                        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/events/${event._id}" style="background-color: #2EB87E; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Xem ngay</a>
                                    </div>
                                    <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
                                    <p style="color: #6b7280; font-size: 12px; text-align: center;">Bạn nhận được email này vì bạn đang theo dõi nghệ sĩ trên nền tảng Koncert.</p>
                                </div>
                            `
                        });
                    });
                    await Promise.allSettled(emailPromises);
                }
            } catch (err) {
                console.error("Lỗi khi gửi thông báo cho follower:", err);
            }
        }

        if (event.createdBy?.email) {
            const subject = approved
                ? `[Koncert] Chúc mừng! Sự kiện "${event.name}" đã được phê duyệt`
                : `[Koncert] Yêu cầu duyệt sự kiện "${event.name}" bị từ chối`;

            const htmlContent = approved
                ? `<p>Sự kiện <strong>${event.name}</strong> của bạn đã được Admin kiểm duyệt thành công và hiện đang hiển thị (published) trên hệ thống.</p>
                   <p>Chúc sự kiện của bạn diễn ra thành công tốt đẹp!</p>`
                : `<p>Yêu cầu kiểm duyệt nội dung cho sự kiện <strong>${event.name}</strong> của bạn không được Admin thông qua.</p>
                   <p style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; color: #991b1b;">
                       <strong>Lý do từ chối:</strong> ${reason}
                   </p>
                   <p>Vui lòng đăng nhập vào hệ thống quản lý Ban tổ chức để cập nhật lại thông tin sự kiện và gửi lại yêu cầu phê duyệt mới.</p>`;

            const mailOptions = {
                from: `"Koncert" <${process.env.EMAIL_USER}>`,
                to: event.createdBy.email,
                subject,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
                        <h2 style="color: ${approved ? "#059669" : "#DC2626"}; text-align: center;">KONCERT</h2>
                        <h3>Xin chào ${event.createdBy.full_name},</h3>
                        ${htmlContent}
                        <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
                        <p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
                    </div>
                `,
            };
            transporter.sendMail(mailOptions).catch((err) => console.error("Lỗi gửi mail kiểm duyệt sự kiện:", err));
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
                    reason: reason || "",
                    severity: "warning",
                    details: { lock_status: lock, old_status: oldStatus, target_status: targetStatus },
                },
            ],
            { session },
        );

        await session.commitTransaction();
        session.endSession();
        if (event.createdBy?.email) {
            const subject = lock
                ? `[Koncert] CẢNH BÁO: Sự kiện "${event.name}" đã bị đình chỉ hoạt động`
                : `[Koncert] THÔNG BÁO: Sự kiện "${event.name}" đã được mở khóa`;

            const htmlContent = lock
                ? `<p>Rất tiếc phải thông báo rằng sự kiện <strong>${event.name}</strong> của bạn đã bị Admin hệ thống đình chỉ hoạt động.</p>
                   <p style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 10px; color: #991b1b;">
                       <strong>Lý do đình chỉ:</strong> ${reason}
                   </p>
                   <p>Khán giả sẽ không thể tiếp tục đặt vé cho sự kiện này. Vui lòng liên hệ với bộ phận hỗ trợ của Koncert để được giải quyết.</p>`
                : `<p>Sự kiện <strong>${event.name}</strong> của bạn đã được Admin gỡ bỏ lệnh đình chỉ.</p>
                   <p>Sự kiện hiện đã hoạt động bình thường trở lại trên nền tảng (published) và khán giả có thể tiếp tục mua vé.</p>`;

            const mailOptions = {
                from: `"Koncert" <${process.env.EMAIL_USER}>`,
                to: event.createdBy.email,
                subject,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px;">
                        <h2 style="color: ${lock ? "#DC2626" : "#059669"}; text-align: center;">KONCERT</h2>
                        <h3>Xin chào ${event.createdBy.full_name},</h3>
                        ${htmlContent}
                        <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
                        <p style="color: #666; font-size: 12px; text-align: center;">Koncert - Nền tảng kiến tạo sự kiện trực tuyến</p>
                    </div>
                `,
            };
            transporter.sendMail(mailOptions).catch((err) => console.error("Lỗi gửi mail lock sự kiện:", err));
        }
        return res.status(200).json({ success: true, message: lock ? "Đã đình chỉ sự kiện" : "Đã mở khóa sự kiện" });
    } catch (error) {
        if (session.inTransaction()) await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi server:", error: error.message });
    }
};

// [PUT] /api/admin/events/:eventId/featured
export const toggleEventFeatured = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { isFeatured } = req.body;
        if (typeof isFeatured !== "boolean") {
            return res.status(400).json({ success: false, message: "isFeatured phải là boolean" });
        }
        const event = await Event.findByIdAndUpdate(eventId, { isFeatured }, { returnDocument: "after" });
        if (!event) return res.status(404).json({ success: false, message: "Không tìm thấy sự kiện" });
        await AuditLog.create({
            actor_id: req.user.userId,
            action: isFeatured ? "mark_event_featured" : "unmark_event_featured",
            target_type: "Event",
            target_id: eventId,
            severity: "info",
            details: { isFeatured },
        });
        return res
            .status(200)
            .json({ success: true, message: `Đã ${isFeatured ? "đánh dấu" : "bỏ đánh dấu"} sự kiện nổi bật` });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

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
            const { Ticket } = await import("../tickets/ticket.model.js");
            const eventsUsingVenue = await Event.find({ venueId: id }).select('_id');
            if (eventsUsingVenue.length > 0) {
                const eventIds = eventsUsingVenue.map(e => e._id);
                const ticketsSold = await Ticket.countDocuments({
                    eventId: { $in: eventIds },
                    status: { $in: ["active", "checked_in"] }
                });
                if (ticketsSold > 0) {
                    return res.status(403).json({ 
                        success: false, 
                        message: "Không thể thay đổi sơ đồ ghế của Địa điểm này vì đã có sự kiện đang phát hành vé. Việc này sẽ làm hỏng dữ liệu vé của khách." 
                    });
                }
            }
            venue.seatingLayout = seatingLayout;
        }

        await venue.save();

        return res.status(200).json({ success: true, message: "Đã cập nhật" });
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
        const { ticketHoldTime, maintenanceMode, minWithdrawalAmount, supportEmail, hotline } = req.body;

        if (ticketHoldTime !== undefined && (ticketHoldTime < 5 || ticketHoldTime > 30)) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({ success: false, message: "Thời gian giữ vé chỉ được cài đặt từ 5 đến 30 phút" });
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
        trackChange("maintenanceMode", maintenanceMode);
        trackChange("minWithdrawalAmount", minWithdrawalAmount);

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
