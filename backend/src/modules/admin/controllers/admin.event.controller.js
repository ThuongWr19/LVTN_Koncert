import mongoose from "mongoose";
import { Event, EventArtist, TicketType, SeatingChart } from "../../events/event.model.js";
import { FollowArtist } from "../../artists/artist.model.js";
import { User, WalletTransaction } from "../../users/user.model.js";
import { Organization } from "../../organizers/organizer.model.js";
import { Order } from "../../orders/order.model.js";
import { OrderItem } from "../../orders/orderItem.model.js";
import { Dispute } from "../../disputes/dispute.model.js";
import { AuditLog } from "../admin.model.js";
import { createNotification } from "../../notifications/notification.controller.js";
import { Ticket, TicketTransfer, TicketHistory } from "../../tickets/ticket.model.js";
import { refundQueue } from "../../../jobs/refundJob.js";
import { EventCancellationRequest } from "../../events/eventCancellationRequest.model.js";
import { Notification } from "../../notifications/notification.model.js";
import { 
    sendFollowerNewEventEmail, 
    sendEventApprovalStatusEmail, 
    sendEventLockStatusEmail, 
    sendEventCancellationStatusEmail,
    sendRefundNotificationEmail,
    sendOrganizerOrderCancelledEmail
} from "../../../utils/utils.js";

// [GET] /api/admin/events
export const getAllEvents = async (req, res) => {
    try {
        const { search, status, timeFilter, page = 1, limit = 10 } = req.query;

        const parsedPage = parseInt(page);
        const parsedLimit = parseInt(limit);
        const skip = (parsedPage - 1) * parsedLimit;

        const query = { status: { $ne: "draft" } };
        
        if (search) {
            query.name = { $regex: search, $options: "i" };
        }
        
        if (status && status.toLowerCase() !== "all") {
            query.status = status.toLowerCase();
        }

        if (timeFilter && timeFilter !== "all") {
            const now = new Date();
            if (timeFilter === "this_month") {
                const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
                const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
                query.startDate = { $gte: firstDay, $lte: lastDay };
            } else if (timeFilter === "upcoming") {
                query.startDate = { $gt: now };
            } else if (timeFilter === "past") {
                query.endDate = { $lt: now };
            }
        }

        const events = await Event.find(query)
            .populate("orgId", "name logoUrl")
            .populate("createdBy", "full_name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit);

        const statsRaw = await Event.aggregate([
            { $match: { status: { $ne: "draft" } } },
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]);

        const stats = {
            total: 0,
            published: 0,
            pending: 0,
            locked: 0,
            cancelled: 0,
            cancelled_pending_refund: 0,
            completed: 0,
            pending_cancellation: 0,
            draft: 0
        };

        statsRaw.forEach((s) => {
            if (s._id) {
                stats[s._id] = s.count;
                stats.total += s.count;
            }
        });

        const totalEvents = await Event.countDocuments(query);

        return res
            .status(200)
            .json({
                success: true,
                data: {
                    stats,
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


export const getEventDetails = async (req, res) => {
    try {
        const { eventId } = req.params;

        const event = await Event.findById(eventId)
            .populate("orgId", "name logoUrl email phone")
            .populate("createdBy", "full_name email phone")
            .populate("venueId", "name address")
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
                    totalGross: { 
                        $sum: {
                            $cond: [
                                { $eq: ["$isSystemVoucher", true] },
                                "$totalAmount",
                                "$finalAmount"
                            ]
                        }
                    },
                    totalPlatformFee: { $sum: "$platformFee" },
                    totalSystemVoucherDiscount: {
                        $sum: {
                            $cond: [{ $eq: ["$isSystemVoucher", true] }, "$discountAmount", 0]
                        }
                    }
                },
            },
        ]);

        const grossRevenue = orderStats[0]?.totalGross || 0;
        const platformFee = orderStats[0]?.totalPlatformFee || 0;
        const systemVoucherDiscount = orderStats[0]?.totalSystemVoucherDiscount || 0;
        const netRevenue = grossRevenue - platformFee;
        const adminNetRevenue = platformFee - systemVoucherDiscount;

        const totalTicketsIssued = ticketTypes.reduce((acc, t) => acc + (t.totalQuantity || 0), 0);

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

        const salesByDayRaw = await Order.aggregate([
            {
                $match: {
                    eventId: new mongoose.Types.ObjectId(eventId),
                    status: "completed",
                    createdAt: { $gte: thirtyDaysAgo },
                },
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Ho_Chi_Minh" } },
                    revenue: { 
                        $sum: {
                            $cond: [
                                { $eq: ["$isSystemVoucher", true] },
                                "$totalAmount",
                                "$finalAmount"
                            ]
                        }
                    },
                    orders: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        const salesVelocity = [];
        for (let i = 29; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
            const stat = salesByDayRaw.find((r) => r._id === dateStr);
            salesVelocity.push({ date: dateStr, revenue: stat ? stat.revenue : 0, orders: stat ? stat.orders : 0 });
        }

        const metrics = {
            grossRevenue,
            platformFee,
            netRevenue,
            adminNetRevenue,
            totalTicketsIssued,
            totalTicketsSold,
            checkedInTicketsCount,
            ticketTypesWithStats
        };

        const eventArtists = await EventArtist.find({ eventId: event._id }).populate("artistId", "name avatar");
        event.artists = eventArtists.map((ea) => ea.artistId);

        const openDisputes = await Dispute.find({ eventId: event._id, status: "open" })
            .populate("userId", "full_name email")
            .lean();

        return res.status(200).json({ success: true, data: { event, metrics, salesVelocity, openDisputes } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};



export const forceCancelEvent = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { eventId } = req.params;
        const { reason } = req.body;

        if (!reason || reason.trim() === "") {
            return res.status(400).json({ success: false, message: "Vui lòng nhập lý do hủy khẩn cấp." });
        }

        const event = await Event.findById(eventId).populate("createdBy").session(session);
        if (!event) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Sự kiện không tồn tại" });
        }

        const oldStatus = event.status;
        event.status = "cancelled_pending_refund";
        await event.save({ session });

        await AuditLog.insertMany(
            [
                {
                    actor_id: req.user.userId,
                    action: "force_cancel_event",
                    target_type: "Event",
                    target_id: event._id,
                    reason,
                    severity: "critical",
                    details: { old_status: oldStatus, target_status: "cancelled_pending_refund", reason },
                },
            ],
            { session },
        );

        if (refundQueue) {
            refundQueue.add("refundEvent", { eventId });
        }

        await session.commitTransaction();
        session.endSession();

        if (event.createdBy?.email) {
            sendEventCancellationStatusEmail(
                event.createdBy.email,
                event.createdBy.full_name,
                event.name,
                false,
                reason,
            );
        }

        return res.status(200).json({ success: true, message: "Đã hủy sự kiện khẩn cấp và đưa vào tiến trình hoàn tiền" });
    } catch (error) {
        if (session.inTransaction()) await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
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
                title: "Yêu cầu hủy sự kiện đã được duyệt",
                content: `Yêu cầu hủy sự kiện "${event.name}" của bạn đã được duyệt. Hệ thống đang tiến hành hoàn tiền.`,
                type: "event",
            });

            const deposit = event.depositAmount || 0;
            if (deposit > 0) {
                await Notification.create({
                    userId: event.createdBy._id,
                    title: "Tịch thu tiền ký quỹ",
                    content: `Theo chính sách của nền tảng, số tiền ký quỹ ${new Intl.NumberFormat("vi-VN").format(deposit)} VNĐ của bạn đã bị tịch thu do vi phạm cam kết tổ chức sự kiện "${event.name}".`,
                    type: "system",
                });

                await AuditLog.create({
                    actor_id: req.user.userId,
                    action: "confiscate_event_deposit",
                    target_type: "Event",
                    target_id: event._id,
                    reason: `Tịch thu ký quỹ ${deposit} VNĐ do BTC yêu cầu hủy sự kiện`,
                    severity: "warning",
                });
            }
            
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


// [GET] /api/admin/events/:eventId/orders
export const getEventOrders = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { page = 1, limit = 10, search, status } = req.query;

        const query = { eventId: new mongoose.Types.ObjectId(eventId) };
        
        if (status && status !== "all") {
            query.status = status;
        }

        if (search) {
            const users = await User.find({
                $or: [
                    { email: { $regex: search, $options: "i" } },
                    { full_name: { $regex: search, $options: "i" } }
                ]
            }).select("_id").lean();
            const userIds = users.map(u => u._id);

            query.$or = [
                { paymentCode: { $regex: search, $options: "i" } },
                { userId: { $in: userIds } }
            ];

            if (mongoose.Types.ObjectId.isValid(search)) {
                query.$or.push({ _id: search });
            }
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const orders = await Order.find(query)
            .populate("userId", "full_name email phone")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .lean();

        for (const order of orders) {
            const orderItems = await OrderItem.find({ orderId: order._id }).lean();
            order.ticketCount = orderItems.reduce((acc, item) => acc + item.quantity, 0);
            order.grossAmount = order.isSystemVoucher ? order.totalAmount : order.finalAmount;
        }

        const totalOrders = await Order.countDocuments(query);

        return res.status(200).json({
            success: true,
            data: {
                orders,
                totalOrders,
                totalPages: Math.ceil(totalOrders / parseInt(limit)),
                currentPage: parseInt(page)
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/admin/events/:eventId/orders/:orderId/cancel
export const cancelAndRefundOrder = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { eventId, orderId } = req.params;
        const { reason } = req.body;

        if (!reason || reason.trim() === "") {
            return res.status(400).json({ success: false, message: "Vui lòng nhập lý do hủy đơn hàng." });
        }

        const order = await Order.findOne({ _id: orderId, eventId }).session(session);
        if (!order) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Đơn hàng không tồn tại." });
        }

        if (order.status !== "completed") {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Chỉ có thể hủy đơn hàng đã hoàn tất (completed)." });
        }

        const event = await Event.findById(eventId).session(session);
        if (!event) {
            await session.abortTransaction();
            session.endSession();
            return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });
        }
        
        const user = await User.findById(order.userId).session(session);

        const refundAmount = order.finalAmount || 0;

        const isEscrowReleased = event.status === "completed";
        if (isEscrowReleased) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Không thể hủy đơn hàng vì sự kiện đã kết thúc và tiền đã được giải ngân cho Ban tổ chức." });
        }

        const incrementAmount = order.isSystemVoucher ? (order.totalAmount || 0) : refundAmount;

        await Event.findByIdAndUpdate(eventId, { $inc: { escrowBalance: -incrementAmount } }, { session });

        await User.findByIdAndUpdate(order.userId, { $inc: { walletBalance: refundAmount } }, { session });

        await WalletTransaction.insertMany([{
            userId: order.userId,
            eventId: eventId,
            amount: refundAmount,
            type: "refund_event_cancelled",
            status: "success",
            description: `Hoàn tiền đơn hàng ${order._id.toString().substring(0, 8).toUpperCase()} do Admin hủy. Lý do: ${reason}`
        }], { session });

        const orderItems = await OrderItem.find({ orderId: order._id }).session(session);
        const orderItemIds = orderItems.map(item => item._id);
        const tickets = await Ticket.find({ orderItemId: { $in: orderItemIds }, status: { $in: ["active", "checked_in"] } }).session(session);
        for (const ticket of tickets) {
            ticket.status = "cancelled";
            ticket.cancellationReason = `Admin hủy đơn: ${reason}`;
            await ticket.save({ session });
            
            await TicketTransfer.updateMany({ ticketId: ticket._id, status: "pending" }, { status: "cancelled" }, { session });
        }

        order.status = "cancelled";
        await order.save({ session });

        const notifications = [
            {
                userId: order.userId,
                title: "Hoàn tiền đơn hàng",
                content: `Đơn hàng mua vé sự kiện "${event.name}" của bạn đã bị hủy bởi Quản trị viên. Lý do: ${reason}. Hệ thống hoàn lại ${new Intl.NumberFormat("vi-VN").format(refundAmount)} VNĐ vào ví của bạn.`,
                type: "system"
            }
        ];

        const organizer = await Organization.findById(event.orgId).session(session);
        if (organizer) {
            notifications.push({
                userId: event.createdBy,
                title: "Đơn hàng bị quản trị viên hủy",
                content: `Đơn hàng ${order._id.toString().substring(0, 8).toUpperCase()} thuộc sự kiện "${event.name}" đã bị hủy bởi hệ thống. Lý do: ${reason}. Doanh thu sự kiện đã bị trừ ${new Intl.NumberFormat("vi-VN").format(refundAmount)} VNĐ.`,
                type: "system"
            });
        }

        await Notification.insertMany(notifications, { session });

        if (user && user.email) {
            sendRefundNotificationEmail(user.email, user.full_name, event.name, refundAmount).catch(e => console.error("Lỗi gửi email hoàn tiền:", e));
        }

        if (organizer && organizer.email) {
            sendOrganizerOrderCancelledEmail(organizer.email, organizer.name, event.name, order._id.toString(), refundAmount, reason).catch(e => console.error("Lỗi gửi email cho BTC:", e));
        }

        await AuditLog.insertMany([{
            actor_id: req.user.userId,
            action: "force_cancel_order",
            target_type: "Order",
            target_id: order._id,
            reason: reason,
            severity: "warning",
            details: { refund_amount: refundAmount, ticket_count: tickets.length }
        }], { session });

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({ success: true, message: "Đã hủy đơn hàng và hoàn tiền vào ví nội bộ thành công." });
    } catch (error) {
        console.error("LỖI HỦY ĐƠN: ", error);
        if (session.inTransaction()) await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ success: false, message: "Lỗi hệ thống khi hủy đơn", error: error.message, stack: error.stack });
    }
};

// [GET] /api/admin/events/:eventId/tickets
export const getEventTickets = async (req, res) => {
    try {
        const { eventId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || "";
        const status = req.query.status || "";

        const query = { eventId };

        if (status && status !== "all") {
            query.status = status;
        }

        if (search) {
            query.ticketCode = { $regex: search, $options: "i" };
        }

        const skip = (page - 1) * limit;

        const tickets = await Ticket.find(query)
            .populate("userId", "full_name email")
            .populate("ticketTypeId", "name price")
            .sort({ issuedAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Ticket.countDocuments(query);

        return res.status(200).json({
            success: true,
            data: {
                tickets,
                total,
                page,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("Error fetching event tickets in admin:", error);
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

export const getEventTicketDetails = async (req, res) => {
    try {
        const { eventId, ticketId } = req.params;

        const ticket = await Ticket.findOne({ _id: ticketId, eventId })
            .populate("userId", "full_name email phone")
            .populate("ticketTypeId", "name price")
            .populate("orderItemId");

        if (!ticket) {
            return res.status(404).json({ success: false, message: "Không tìm thấy vé" });
        }

        const history = await TicketHistory.find({ ticketId })
            .populate("performedBy", "full_name email role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: {
                ticket,
                history,
            },
        });
    } catch (error) {
        console.error("Error fetching ticket details in admin:", error);
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

// [POST] /api/admin/events/:eventId/toggle-resale
export const toggleEventResale = async (req, res) => {
    try {
        const { eventId } = req.params;
        const { isResaleAllowed } = req.body;
        const adminId = req.userId;

        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ success: false, message: "Không tìm thấy sự kiện." });
        }

        event.isResaleAllowed = isResaleAllowed;
        await event.save();

        const audit = new AuditLog({
            action: isResaleAllowed ? "allow_resale" : "disable_resale",
            target_type: "Event",
            target_id: event._id,
            actor_id: adminId,
            details: { isResaleAllowed },
        });
        await audit.save();

        if (!isResaleAllowed) {
            const tickets = await Ticket.find({ eventId }).select("_id");
            const ticketIds = tickets.map(t => t._id);
            
            const pendingTransfers = await TicketTransfer.find({ ticketId: { $in: ticketIds }, transferType: "resale", status: "pending" });
            
            for (const transfer of pendingTransfers) {
                transfer.status = "cancelled";
                transfer.completedAt = new Date();
                await transfer.save();
                
                await Ticket.updateOne({ _id: transfer.ticketId }, { $set: { status: "active" } });
            }
        }

        return res.status(200).json({ 
            success: true, 
            message: `Đã ${isResaleAllowed ? 'bật' : 'tắt'} tính năng chuyển nhượng vé cho sự kiện này.`,
            isResaleAllowed: event.isResaleAllowed
        });
    } catch (error) {
        console.error("Lỗi toggleEventResale:", error);
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};