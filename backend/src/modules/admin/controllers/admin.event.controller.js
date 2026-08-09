import mongoose from "mongoose";
import { Event, EventArtist, TicketType, SeatingChart } from "../../events/event.model.js";
import { FollowArtist } from "../../artists/artist.model.js";
import { User } from "../../users/user.model.js";
import { Order } from "../../orders/order.model.js";
import { AuditLog } from "../admin.model.js";
import { createNotification } from "../../notifications/notification.controller.js";
import { Ticket } from "../../tickets/ticket.model.js";
import { refundQueue } from "../../../jobs/refundJob.js";
import { EventCancellationRequest } from "../../events/eventCancellationRequest.model.js";
import { Notification } from "../../notifications/notification.model.js";
import { 
    sendFollowerNewEventEmail, 
    sendEventApprovalStatusEmail, 
    sendEventLockStatusEmail, 
    sendEventCancellationStatusEmail 
} from "../../../utils/utils.js";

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

// ================= EVENT DETAILS & CANCELLATION =================
// ================= EVENT DETAILS & CANCELLATION =================
export const getEventDetails = async (req, res) => {
    try {
        const { eventId } = req.params;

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

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const salesData = await Order.aggregate([
            {
                $match: {
                    eventId: new mongoose.Types.ObjectId(eventId),
                    status: "completed",
                    createdAt: { $gte: thirtyDaysAgo }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Ho_Chi_Minh" } },
                    revenue: { $sum: "$finalAmount" }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        const salesVelocity = salesData.map(d => ({
            date: d._id,
            revenue: d.revenue
        }));

        const metrics = {
            grossRevenue,
            platformFee,
            netRevenue,
            totalTicketsIssued,
            totalTicketsSold,
            checkedInTicketsCount,
            ticketTypesWithStats
        };

        return res.status(200).json({ success: true, data: { event, metrics, salesVelocity } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

export const getEventOrders = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { page = 1, limit = 10, search, status } = req.query;

        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        let query = { eventId: new mongoose.Types.ObjectId(eventId) };
        if (status && status !== "All") query.status = status;

        if (search) {
            query.orderCode = { $regex: search, $options: "i" };
        }

        const orders = await Order.find(query)
            .populate("userId", "full_name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit);

        const totalOrders = await Order.countDocuments(query);

        return res.status(200).json({
            success: true,
            data: {
                orders,
                pagination: {
                    total: totalOrders,
                    page: parsedPage,
                    limit: parsedLimit,
                    totalPages: Math.ceil(totalOrders / parsedLimit),
                },
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

export const forceCancelEvent = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { reason } = req.body;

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

// [POST] /api/admin/events/:eventId/approve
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

// [POST] /api/admin/events/:eventId/cancellation/approve
// [POST] /api/admin/events/:eventId/cancellation/approve
export const approveEventCancellation = async (req, res) => {
    try {
        const { eventId } = req.params;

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

        await refundQueue.add("refundEvent", { eventId: event._id, requestId: request._id });

        if (event.createdBy) {
            
            await Notification.create({
                userId: event.createdBy._id,
                title: "Yêu cầu hủy sự kiện được duyệt",
                content: `Yêu cầu hủy sự kiện "${event.name}" của bạn đã được duyệt. Hệ thống đang tiến hành hoàn tiền.`,
                type: "event",
            });
            
            await sendEventCancellationStatusEmail(event.createdBy.email, event.createdBy.full_name, event.name, true, "");
        }

        return res.status(200).json({ success: true, message: "Đã duyệt hủy sự kiện. Tiến trình hoàn tiền đang chạy ngầm." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/admin/events/:eventId/cancellation/reject
// [POST] /api/admin/events/:eventId/cancellation/reject
export const rejectEventCancellation = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { reason } = req.body;
        if (!reason) return res.status(400).json({ success: false, message: "Vui lòng nhập lý do từ chối." });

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
            
            await Notification.create({
                userId: event.createdBy._id,
                title: "Yêu cầu hủy sự kiện bị từ chối",
                content: `Yêu cầu hủy sự kiện "${event.name}" của bạn bị từ chối với lý do: ${reason}`,
                type: "event",
            });
            
            await sendEventCancellationStatusEmail(event.createdBy.email, event.createdBy.full_name, event.name, false, reason);
        }

        return res.status(200).json({ success: true, message: "Đã từ chối yêu cầu hủy sự kiện." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [GET] /api/admin/events/cancellations
// [GET] /api/admin/events/cancellations
export const getEventCancellationRequests = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const query = {};
        if (status) query.status = status;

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

