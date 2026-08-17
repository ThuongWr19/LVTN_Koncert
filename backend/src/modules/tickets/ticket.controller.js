import { Ticket, TicketHistory, TicketTransfer, CheckinLog } from "./ticket.model.js";
import { User } from "../users/user.model.js";
import { Event, RefundRequest, TicketType } from "../events/event.model.js";
import { Notification } from "../notifications/notification.model.js";
import { sendTicketGiftInvitation, sendTicketGiftConfirmation, sendTicketGiftResultEmail } from "../../utils/utils.js";
import { PlatformFee, SystemSetting, AuditLog } from "../admin/admin.model.js";
import { Order, ResaleOrder } from "../orders/order.model.js";
import { OrganizerMember } from "../organizers/organizer.model.js";
import mongoose from "mongoose";
import { authenticator } from "otplib";
import { generateTicketPdf } from "../../services/pdfService.js";

authenticator.options = { window: 1 };
// [GET] /api/tickets/my-tickets
export const getMyTickets = async (req, res) => {
    try {
        const userId = req.userId;
        const { search, status, page = 1, limit = 10 } = req.query;
        let filter = { userId: userId };

        if (status && status !== "all") filter.status = status;

        if (search) {
            const searchRegex = new RegExp(search, "i");

            const matchedEvent = await Event.find({ name: searchRegex }).select("_id");
            const eventIds = matchedEvent.map((e) => e._id);

            const matchedTicketTypes = await TicketType.find({ name: searchRegex }).select("_id");
            const ticketTypeIds = matchedTicketTypes.map((t) => t._id);

            filter.$or = [
                { ticketCode: searchRegex },
                { seat: searchRegex },
                { eventId: { $in: eventIds } },
                { ticketTypeId: { $in: ticketTypeIds } },
            ];
        }

        const pageNumber = parseInt(page, 10);
        const limitNumber = parseInt(limit, 10);
        const skip = (pageNumber - 1) * limitNumber;

        const [totalTickets, tickets] = await Promise.all([
            Ticket.countDocuments(filter),
            Ticket.find(filter)
                .skip(skip)
                .limit(limitNumber)
                .populate({
                    path: "eventId",
                    select: "name startDate endDate venueId orgId",
                    populate: [
                        { path: "venueId", select: "name address" },
                        { path: "orgId", select: "name logoUrl" },
                    ],
                })
                .populate("ticketTypeId", "name price")
                .sort({ issuedAt: -1 }),
        ]);

        const formattedTickets = tickets.map((t) => ({
            _id: t._id,
            ticketCode: t.ticketCode,
            status: t.status,
            seat: t.seat,
            ticketType: t.ticketTypeId,
            purchasePrice: t.purchasePrice,
            event: {
                _id: t.eventId?._id,
                name: t.eventId?.name,
                startDate: t.eventId?.startDate,
                endDate: t.eventId?.endDate,
                venue: t.eventId?.venueId?.name || "Chưa cập nhật địa điểm",
                orgName: t.eventId?.orgId?.name || "Koncert Event",
                orgLogo: t.eventId?.orgId?.logoUrl || "https://ui-avatars.com/api/?name=K&background=1F7A54&color=fff",
            },
        }));

        return res
            .status(200)
            .json({
                success: true,
                data: formattedTickets,
                pagination: {
                    total: totalTickets,
                    page: pageNumber,
                    limit: limitNumber,
                    totalPages: Math.ceil(totalTickets / limitNumber),
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi lấy danh sách vé", error: error.message });
    }
};

// [GET] /api/tickets/:ticketId
export const getTicketDetail = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const userId = req.userId;

        const ticket = await Ticket.findOne({ _id: ticketId, userId })
            .populate({
                path: "eventId",
                select: "name startDate endDate venueId orgId",
                populate: [{ path: "venueId", select: "name address" }],
            })
            .populate("ticketTypeId", "name price");

        if (!ticket) return res.status(404).json({ success: false, message: "Không tìm thấy vé." });
        return res
            .status(200)
            .json({
                success: true,
                data: {
                    ticketId: ticket._id,
                    ticketCode: ticket.ticketCode,
                    qrCodeUrl:
                        ticket.qrCodeUrl ||
                        "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=" + ticket.ticketCode,
                    totpSecret: ticket.totpSecret,
                    status: ticket.status,
                    seat: ticket.seat,
                    ticketType: ticket.ticketTypeId,
                    purchasePrice: ticket.purchasePrice,
                    event: ticket.eventId,
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/tickets/:ticketId/cancel-request
export const requestCancelTicket = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const { reason } = req.body;
        const userId = req.userId;

        const ticket = await Ticket.findOne({ _id: ticketId, userId }).populate("ticketTypeId", "price");

        if (!ticket) return res.status(404).json({ success: false, message: "Không tìm thấy vé." });

        if (ticket.status !== "active")
            return res.status(400).json({ success: false, message: "Vé không trong trạng thái hợp lệ để hủy." });

        const existingRequest = await RefundRequest.findOne({ ticketId, status: "pending" });
        if (existingRequest)
            return res.status(400).json({ success: false, message: "Bạn đã gửi yêu cầu hủy vé này rồi." });

        const refundRequest = await RefundRequest.create({
            ticketId: ticket._id,
            userId,
            refundAmount: ticket.ticketTypeId?.price || 0,
            status: "pending",
        });

        ticket.status = "pending_refund";
        await ticket.save();

        await TicketHistory.create({
            ticketId: ticket._id,
            action: "locked",
            performedBy: userId,
            reason: "Khách gửi yêu cầu hoàn vé",
        });

        return res.status(200).json({ success: true, message: "Đã gửi yêu cầu hủy vé. Vui lòng chờ phê duyệt." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/tickets/:ticketId/transfer/gift
export const giftTicket = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const { toEmail } = req.body;
        const fromUserId = req.userId;

        if (!toEmail) return res.status(400).json({ success: false, message: "Vui lòng nhập email người nhận." });

        const ticket = await Ticket.findOne({ _id: ticketId, userId: fromUserId }).populate("eventId", "name");
        if (!ticket) return res.status(404).json({ success: false, message: "Không tìm thấy vé." });

        if (ticket.status !== "active") {
            return res.status(400).json({ success: false, message: "Vé không ở trạng thái hợp lệ để tặng." });
        }

        if (ticket.ticketCode && ticket.ticketCode.startsWith("GUEST-")) {
            return res.status(400).json({ success: false, message: "Vé dành cho khách mời không được phép tặng." });
        }

        const fromUser = await User.findById(fromUserId);
        if (!fromUser) {
            return res.status(404).json({ success: false, message: "Không tìm thấy thông tin người dùng hiện tại." });
        }
        const toUser = await User.findOne({ email: toEmail.trim().toLowerCase() });
        if (!toUser) {
            return res
                .status(404)
                .json({ success: false, message: "Email người nhận chưa đăng ký tài khoản trên hệ thống." });
        }

        if (toUser._id.toString() === fromUserId) {
            return res.status(400).json({ success: false, message: "Bạn không thể tự tặng vé cho chính mình." });
        }

        const transfer = await TicketTransfer.create({
            ticketId: ticket._id,
            fromUserId,
            toUserId: toUser._id,
            transferType: "gift",
            status: "pending",
        });

        ticket.status = "transferred";
        await ticket.save();

        await TicketHistory.create({
            ticketId: ticket._id,
            action: "transferred",
            performedBy: fromUserId,
            reason: `Chủ tặng vé cho user ${toUser.email}`,
        });

        await AuditLog.create({
            actor_id: fromUserId,
            action: "gift_ticket",
            target_id: ticket._id,
            target_type: "Ticket",
            details: `Tặng vé cho ${toUser.email}`,
            reason: "Tặng vé",
        });

        const eventName = ticket.eventId?.name || "Koncert";

        await Notification.create({
            userId: toUser._id,
            title: "Lời mời nhận vé tặng",
            content: `${fromUser.full_name} muốn tặng cho bạn 1 vé tham gia sự kiện ${eventName}. Lời mời sẽ hết hạn sau 48 giờ.`,
            type: "ticket",
            metadata: { transferId: transfer._id, ticketId: ticket._id },
        });

        try {
            await sendTicketGiftInvitation(toUser.email, fromUser.full_name, eventName);
            await sendTicketGiftConfirmation(fromUser.email, fromUser.full_name, toUser.email, eventName);
        } catch (emailErr) {
            console.error("Gửi email tặng vé thất bại:", emailErr);
        }

        return res
            .status(200)
            .json({
                success: true,
                message: "Đã gửi lời mời tặng vé thành công. Vui lòng kiểm tra email xác nhận.",
                data: { transferId: transfer._id },
            });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/tickets/mock-buy
export const mockBuyTicket = async (req, res) => {
    try {
        const { eventId, ticketTypeId, seat } = req.body;
        const ticket = await Ticket.create({
            userId: req.userId,
            eventId,
            ticketTypeId,
            seat: seat || "Khu A",
            ticketCode: "KNC-" + Math.floor(10000000 + Math.random() * 90000000),
            status: "active",
        });
        return res.status(201).json({ success: true, message: "Mua vé thành công", data: ticket });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
};

// [POST] /api/tickets/transfers/:transferId/accept
export const acceptTransfer = async (req, res) => {
    try {
        const { transferId } = req.params;
        const userId = req.userId;

        const transfer = await TicketTransfer.findOne({ _id: transferId, toUserId: userId, status: "pending" });
        if (!transfer)
            return res
                .status(404)
                .json({
                    success: false,
                    message: "Không tìm thấy lời mời tặng vé hoặc lời mời đã hết hạn/được xử lý.",
                });

        const ticket = await Ticket.findById(transfer.ticketId);
        if (!ticket) return res.status(404).json({ success: false, message: "Không tìm thấy vé." });

        transfer.status = "accepted";
        await transfer.save();

        const fromUser = await User.findById(transfer.fromUserId);

        ticket.userId = userId;
        ticket.status = "active";
        await ticket.save();

        await TicketHistory.create({
            ticketId: ticket._id,
            action: "transferred",
            performedBy: userId,
            reason: `Đã nhận vé tặng từ user ${fromUser?.email || transfer.fromUserId}`,
        });

        await Notification.create({
            userId: transfer.fromUserId,
            title: "Vé tặng đã được nhận",
            content: `Lời mời tặng vé của bạn đã được chấp nhận.`,
            type: "ticket",
        });

        await Notification.updateMany(
            { userId, "metadata.transferId": transferId, title: "Lời mời nhận vé tặng" },
            { $set: { "metadata.status": "accepted" } },
        );

        const toUser = await User.findById(userId);
        await ticket.populate("eventId", "name");
        await sendTicketGiftResultEmail(
            fromUser.email,
            toUser.email,
            fromUser.full_name,
            toUser.full_name,
            ticket.eventId?.name || "Sự kiện",
            "accepted",
        );

        return res
            .status(200)
            .json({ success: true, message: "Đã nhận vé thành công. Bạn có thể kiểm tra trong Danh sách vé." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/tickets/transfers/:transferId/reject
export const rejectTransfer = async (req, res) => {
    try {
        const { transferId } = req.params;
        const userId = req.userId;

        const transfer = await TicketTransfer.findOne({ _id: transferId, toUserId: userId, status: "pending" });
        if (!transfer)
            return res
                .status(404)
                .json({
                    success: false,
                    message: "Không tìm thấy lời mời tặng vé hoặc lời mời đã hết hạn/được xử lý.",
                });

        const ticket = await Ticket.findById(transfer.ticketId);
        if (!ticket) return res.status(404).json({ success: false, message: "Không tìm thấy vé." });

        transfer.status = "rejected";
        await transfer.save();

        ticket.status = "active";
        await ticket.save();

        const toUser = await User.findById(userId);

        await TicketHistory.create({
            ticketId: ticket._id,
            action: "rejected",
            performedBy: userId,
            reason: `Từ chối nhận vé tặng từ user ${toUser?.email || userId}`,
        });

        await Notification.create({
            userId: transfer.fromUserId,
            title: "Vé tặng bị từ chối",
            content: `Lời mời tặng vé của bạn đã bị từ chối. Vé đã được hoàn lại vào danh sách của bạn.`,
            type: "ticket",
        });

        await Notification.updateMany(
            { userId, "metadata.transferId": transferId, title: "Lời mời nhận vé tặng" },
            { $set: { "metadata.status": "rejected" } },
        );

        const fromUser = await User.findById(transfer.fromUserId);
        await ticket.populate("eventId", "name");
        await sendTicketGiftResultEmail(
            fromUser.email,
            toUser.email,
            fromUser.full_name,
            toUser.full_name,
            ticket.eventId?.name || "Sự kiện",
            "rejected",
        );

        return res.status(200).json({ success: true, message: "Đã từ chối lời mời nhận vé." });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/tickets/check-in
export const checkinTicket = async (req, res) => {
    try {
        const { ticketCode, gateId, eventId } = req.body;
        const staffId = req.userId;

        if (!ticketCode || !eventId) {
            return res.status(400).json({ success: false, message: "Vui lòng cung cấp mã vé và mã sự kiện." });
        }

        const [actualTicketCode, totpCode] = ticketCode.split(":");

        const ticket = await Ticket.findOne({ ticketCode: actualTicketCode })
            .populate("ticketTypeId", "name")
            .populate("userId", "full_name email")
            .populate("eventId", "name orgId assignedStaff gates endDate");

        if (!ticket) {
            return res.status(404).json({ success: false, message: "Vé không tồn tại hoặc sai mã." });
        }

        if (ticket.totpSecret) {
            if (!totpCode) {
                return res.status(400).json({ success: false, message: "Mã vé không đúng định dạng bảo mật (Thiếu mã TOTP)." });
            }
            const isValid = authenticator.verify({ token: totpCode, secret: ticket.totpSecret });
            if (!isValid) {
                await CheckinLog.create({
                    ticketId: ticket._id,
                    eventId,
                    checkedBy: staffId,
                    gate: gateId || "Unknown",
                    result: "failed",
                    failReason: "Mã QR đã hết hạn hoặc không hợp lệ (Lỗi TOTP)",
                });
                return res.status(400).json({ success: false, message: "Mã QR đã hết hạn. Yêu cầu khách hàng mở lại ứng dụng để lấy mã mới." });
            }
        }

        if (ticket.eventId._id.toString() !== eventId) {
            await CheckinLog.create({
                ticketId: ticket._id,
                eventId,
                checkedBy: staffId,
                gate: gateId || "Unknown",
                result: "failed",
                failReason: "Vé không thuộc sự kiện này",
            });
            return res.status(400).json({ success: false, message: "Vé không thuộc sự kiện này." });
        }

        const event = ticket.eventId;

        if (event.endDate && new Date() > new Date(event.endDate)) {
            await CheckinLog.create({
                ticketId: ticket._id,
                eventId,
                checkedBy: staffId,
                gate: gateId || "Unknown",
                result: "failed",
                failReason: "Sự kiện đã kết thúc",
            });
            return res.status(400).json({ success: false, message: "Sự kiện đã kết thúc, không thể soát vé nữa." });
        }
        
        if (event.assignedStaff && event.assignedStaff.length > 0) {
            const isAssigned = event.assignedStaff.some(s => s.staffId.toString() === staffId && s.gate === gateId);
            const OrganizerMember = mongoose.model('OrganizerMember');
            const member = await OrganizerMember.findOne({ orgId: event.orgId, userId: staffId });
            
            if (!isAssigned && (!member || member.role !== 'owner')) {
                 return res.status(403).json({ success: false, message: "Bạn không được phân công soát vé tại cổng này." });
            }
        }

        if (ticket.status === "locked") {
             await CheckinLog.create({
                 ticketId: ticket._id,
                 eventId,
                 checkedBy: staffId,
                 gate: gateId || "Unknown",
                 result: "failed",
                 failReason: "Vé đã bị khoá",
             });
             return res.status(403).json({ success: false, message: "Vé này đã bị khóa bởi Ban tổ chức." });
        }

        if (ticket.status === "checked_in") {
            const previousLog = await CheckinLog.findOne({ ticketId: ticket._id, result: "success" }).sort({ createdAt: -1 });
            
            await CheckinLog.create({
                 ticketId: ticket._id,
                 eventId,
                 checkedBy: staffId,
                 gate: gateId || "Unknown",
                 result: "failed",
                 failReason: "Vé đã được check-in trước đó",
            });
            
            return res
                .status(409)
                .json({
                    success: false,
                    message: "Vé này đã được check-in trước đó.",
                    checkedInAt: previousLog ? previousLog.checkTime : null,
                });
        }

        if (ticket.status !== "active") {
             await CheckinLog.create({
                 ticketId: ticket._id,
                 eventId,
                 checkedBy: staffId,
                 gate: gateId || "Unknown",
                 result: "failed",
                 failReason: `Trạng thái không hợp lệ (${ticket.status})`,
             });
             return res.status(400).json({ success: false, message: `Trạng thái vé không hợp lệ (${ticket.status}).` });
        }

        ticket.status = "checked_in";
        ticket.checkedInAt = new Date();
        ticket.checkedInBy = staffId;
        ticket.checkInGate = gateId;
        await ticket.save();

        await CheckinLog.create({
            ticketId: ticket._id,
            eventId: ticket.eventId._id,
            checkedBy: staffId,
            gate: gateId || "Unknown",
            result: "success"
        });

        await TicketHistory.create({
            ticketId: ticket._id,
            action: "checked_in",
            performedBy: staffId,
            reason: `Check-in thành công tại ${gateId || "cổng mặc định"}`,
        });

        return res
            .status(200)
            .json({
                success: true,
                message: "Check-in thành công.",
                data: {
                    ticketCode: ticket.ticketCode,
                    seat: ticket.seat,
                    ticketType: ticket.ticketTypeId?.name || "Thường",
                    eventName: ticket.eventId?.name || "Sự kiện",
                    buyerName: ticket.userId?.full_name || "Unknown",
                    buyerEmail: ticket.userId?.email || "Unknown"
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/tickets/:ticketId/resale
export const listTicketForResale = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const { salePrice } = req.body;
        const userId = req.userId;

        if (!salePrice || isNaN(salePrice) || salePrice <= 0) {
            return res.status(400).json({ success: false, message: "Giá bán không hợp lệ." });
        }

        const ticket = await Ticket.findOne({ _id: ticketId, userId })
            .populate("ticketTypeId", "price")
            .populate("eventId", "startDate isResaleAllowed");

        if (!ticket) {
            return res.status(404).json({ success: false, message: "Không tìm thấy vé hoặc bạn không có quyền." });
        }

        if (ticket.eventId.isResaleAllowed === false) {
            return res.status(403).json({ success: false, message: "Sự kiện này không cho phép chuyển nhượng vé trên sàn." });
        }

        if (ticket.status !== "active") {
            return res
                .status(400)
                .json({
                    success: false,
                    message: "Vé không đủ điều kiện chuyển nhượng (đã sử dụng, đang xử lý, hoặc đã khóa).",
                });
        }

        if (ticket.ticketCode && ticket.ticketCode.startsWith("GUEST-")) {
            return res.status(400).json({ success: false, message: "Vé dành cho khách mời không được phép đăng bán." });
        }

        const purchasePrice = ticket.purchasePrice || ticket.ticketTypeId?.price || 0;
        const maxAllowedPrice = Math.floor(purchasePrice * 1.1);

        if (salePrice > maxAllowedPrice) {
            return res
                .status(400)
                .json({
                    success: false,
                    message: `Giá bán vượt mức cho phép. Giá bán tối đa là ${maxAllowedPrice.toLocaleString()}đ (Giá lúc mua + 10%).`,
                });
        }
        const sevenDaysLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const eventStartDate = new Date(ticket.eventId.startDate);
        const expirationDate = sevenDaysLater < eventStartDate ? sevenDaysLater : eventStartDate;

        if (new Date(ticket.eventId.startDate) < new Date()) {
            return res.status(400).json({ success: false, message: "Sự kiện đã diễn ra, không thể bán lại vé." });
        }

        const updatedTicket = await Ticket.findOneAndUpdate(
            { _id: ticket._id, status: "active" },
            { $set: { status: "listed" } },
            { new: true }
        );

        if (!updatedTicket) {
            return res.status(400).json({ success: false, message: "Vé đang được xử lý bởi một giao dịch khác hoặc không còn hợp lệ." });
        }

        const transfer = new TicketTransfer({
            ticketId: ticket._id,
            fromUserId: userId,
            toUserId: userId,
            transferType: "resale",
            salePrice: salePrice,
            status: "pending",
            expiresAt: expirationDate,
        });
        await transfer.save();

        await TicketHistory.create({
            ticketId: ticket._id,
            action: "listed",
            performedBy: userId,
            reason: `Đăng bán lại trên sàn giao dịch với giá ${salePrice.toLocaleString()}đ`,
        });

        await AuditLog.create({
            actor_id: userId,
            action: "resale_ticket",
            target_id: ticket._id,
            target_type: "Ticket",
            details: `Đăng bán lại vé với giá ${salePrice.toLocaleString()}đ`,
            reason: "Đăng bán lại vé",
        });

        return res.status(200).json({ success: true, message: "Đăng bán vé thành công.", data: transfer });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [GET] /api/tickets/resale/market
export const getResaleTickets = async (req, res) => {
    try {
        const { eventId, page = 1, limit = 12 } = req.query;
        const pageNumber = parseInt(page, 10);
        const limitNumber = parseInt(limit, 10);
        const skip = (pageNumber - 1) * limitNumber;

        const now = new Date();
        const query = {
            transferType: "resale",
            status: "pending",
            $or: [{ lockedUntil: { $exists: false } }, { lockedUntil: null }, { lockedUntil: { $lt: now } }],
        };

        const totalTransfers = await TicketTransfer.countDocuments(query);

        const transfers = await TicketTransfer.find(query)
            .skip(skip)
            .limit(limitNumber)
            .populate({
                path: "ticketId",
                select: "ticketCode seat status eventId ticketTypeId",
                populate: [
                    { path: "eventId", select: "name startDate imageUrl" },
                    { path: "ticketTypeId", select: "name price" },
                ],
            })
            .populate("fromUserId", "full_name avatarUrl")
            .sort({ requestedAt: -1 });

        let filteredTransfers = transfers.filter(
            (t) => t.ticketId && t.ticketId.eventId && new Date(t.ticketId.eventId.startDate) > now
        );
        if (eventId) {
            filteredTransfers = filteredTransfers.filter(
                (t) => t.ticketId.eventId._id.toString() === eventId,
            );
        }

        const formattedTransfers = filteredTransfers
            .map((t) => {
                if (!t.ticketId) return null;
                return {
                    transferId: t._id,
                    salePrice: t.salePrice,
                    originalPrice: t.ticketId.ticketTypeId?.price || 0,
                    seller: t.fromUserId,
                    ticket: {
                        id: t.ticketId._id,
                        seat: t.ticketId.seat,
                        ticketType: t.ticketId.ticketTypeId?.name,
                        event: t.ticketId.eventId,
                    },
                    requestedAt: t.requestedAt,
                };
            })
            .filter(Boolean);

        return res
            .status(200)
            .json({
                success: true,
                data: formattedTransfers,
                pagination: {
                    total: totalTransfers,
                    page: pageNumber,
                    limit: limitNumber,
                    totalPages: Math.ceil(totalTransfers / limitNumber),
                },
            });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

export const completeResaleTransfer = async (order, transfer, session) => {
    transfer.status = "accepted";
    transfer.toUserId = order.buyerId;
    transfer.completedAt = new Date();
    await transfer.save(session ? { session } : undefined);

    const { authenticator } = await import("otplib");
    const QRCode = await import("qrcode");
    const ticket = await Ticket.findById(transfer.ticketId).session(session ? session : null);
    
    const newTicketCode = `KNC-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`.toUpperCase();
    const totpSecret = authenticator.generateSecret();

    ticket.userId = order.buyerId;
    ticket.status = "active";
    ticket.qrCodeUrl = await QRCode.toDataURL(newTicketCode);
    ticket.ticketCode = newTicketCode;
    ticket.totpSecret = totpSecret;
    ticket.purchasePrice = order.amount;
    await ticket.save(session ? { session } : undefined);

    await TicketHistory.create([{
        ticketId: ticket._id,
        action: "transferred",
        performedBy: order.buyerId,
        reason: `Mua lại vé thành công qua sàn giao dịch.`,
    }], { session: session ? session : undefined });

    await User.findByIdAndUpdate(
        transfer.fromUserId,
        { $inc: { walletBalance: order.sellerAmount } },
        session ? { session } : undefined
    );

    const { WalletTransaction } = await import("../users/user.model.js");
    await WalletTransaction.create([{
        userId: transfer.fromUserId,
        amount: order.sellerAmount,
        type: "resale_sale",
        status: "success",
        description: `Tiền thu được từ việc bán lại vé ${ticket.ticketCode}`,
        referenceId: order._id,
    }], { session: session ? session : undefined });

    const notificationMsg = `Vé ${ticket.ticketCode} đã được mua qua sàn giao dịch. Tiền bán vé ${order.sellerAmount.toLocaleString()}đ đã được cộng vào số dư ví của bạn.`;
    
    await Notification.create([{
        userId: transfer.fromUserId,
        title: "Vé của bạn đã bán thành công!",
        content: notificationMsg,
        type: "ticket",
    }], { session: session ? session : undefined });

    await AuditLog.create([{
        actor_id: order.buyerId,
        action: "buy_ticket",
        target_type: "ResaleOrder",
        target_id: order._id,
        severity: "info",
        reason: `Mua vé sang tay thành công qua hệ thống`
    }], { session: session ? session : undefined });

    return { ticket, notificationMsg };
};

// [POST] /api/tickets/resale/:transferId/buy
export const buyResaleTicket = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const { transferId } = req.params;
        const buyerId = req.userId;
        const paymentMethod = req.body.paymentMethod || "sepay";

        const transfer = await TicketTransfer.findOne({
            _id: transferId,
            transferType: "resale",
            status: "pending",
        }).session(session);

        if (!transfer) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(404)
                .json({ success: false, message: "Tin đăng không tồn tại hoặc đã có người khác mua." });
        }

        const setting = await SystemSetting.findOne().session(session);
        const holdTime = setting?.ticketHoldTime || 10;

        const now = new Date();
        if (transfer.lockedUntil && new Date(transfer.lockedUntil) > now) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(400)
                .json({
                    success: false,
                    message: `Vé này đang được một khách hàng khác giữ để thanh toán. Vui lòng thử lại sau ${holdTime} phút!`,
                });
        }

        if (transfer.expiresAt && new Date(transfer.expiresAt) < now) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Tin đăng này đã hết hạn." });
        }

        if (transfer.fromUserId.toString() === buyerId.toString()) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Bạn không thể tự mua lại vé của chính mình." });
        }

        if (req.user?.role === "admin") {
            await session.abortTransaction();
            session.endSession();
            return res.status(403).json({ success: false, message: "Tài khoản quản trị (Admin) không được phép mua vé." });
        }

        const ticket = await Ticket.findOne({ _id: transfer.ticketId, status: "listed" }).populate("eventId").session(session);
        if (!ticket) {
            await session.abortTransaction();
            session.endSession();
            return res
                .status(404)
                .json({ success: false, message: "Vé này không khả dụng hoặc trạng thái không đúng." });
        }

        if (new Date(ticket.eventId.startDate) < new Date()) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: "Sự kiện đã bắt đầu hoặc kết thúc, không thể thanh toán." });
        }

        const isOrgMember = await OrganizerMember.findOne({ userId: req.userId, orgId: ticket.eventId.orgId, status: "active" }).session(session);
        if (isOrgMember) {
            await session.abortTransaction();
            session.endSession();
            return res.status(403).json({ success: false, message: "Ban tổ chức không được phép mua vé của chính sự kiện mình quản lý." });
        }

        let platformFeeConfig = await PlatformFee.findOne({ targetType: "resale" }).session(session);
        let platformFeeAmount = 0;
        if (platformFeeConfig) {
            if (platformFeeConfig.type === "percentage") {
                platformFeeAmount = (transfer.salePrice * platformFeeConfig.value) / 100;
            } else {
                platformFeeAmount = platformFeeConfig.value;
            }
        } else {
            platformFeeAmount = (transfer.salePrice * 5) / 100;
        }

        platformFeeAmount = Math.min(platformFeeAmount, transfer.salePrice);
        const sellerAmount = transfer.salePrice - platformFeeAmount;

        let resaleOrder;

        if (paymentMethod === "wallet") {
            const buyerWallet = await User.findOneAndUpdate(
                { _id: buyerId, walletBalance: { $gte: transfer.salePrice } },
                { $inc: { walletBalance: -transfer.salePrice } },
                { session, new: true }
            );

            if (!buyerWallet) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success: false, message: "Số dư ví không đủ để thanh toán. Vui lòng nạp thêm tiền." });
            }

            const { WalletTransaction } = await import("../users/user.model.js");
            await WalletTransaction.create([{
                userId: buyerId,
                amount: transfer.salePrice,
                type: "resale_purchase",
                status: "success",
                description: `Thanh toán mua vé sang tay trên sàn`,
            }], { session });

            resaleOrder = new ResaleOrder({
                buyerId,
                ticketTransferId: transfer._id,
                amount: transfer.salePrice,
                platformFee: platformFeeAmount,
                sellerAmount: sellerAmount,
                status: "completed",
                paymentMethod: "wallet",
            });
            await resaleOrder.save({ session });

            await WalletTransaction.findOneAndUpdate(
                { userId: buyerId, type: "resale_purchase", description: `Thanh toán mua vé sang tay trên sàn`, referenceId: { $exists: false } },
                { referenceId: resaleOrder._id },
                { session, sort: { createdAt: -1 } }
            );

            const { notificationMsg } = await completeResaleTransfer(resaleOrder, transfer, session);

            await session.commitTransaction();
            session.endSession();

            if (global.io) {
                global.io.to(transfer.fromUserId.toString()).emit("new_notification", {
                    title: "Vé của bạn đã bán thành công!",
                    message: notificationMsg,
                });
            }

            return res.status(201).json({
                success: true,
                message: "Thanh toán bằng ví thành công.",
                data: { orderId: resaleOrder._id, amount: resaleOrder.amount },
            });
        } else {
            resaleOrder = new ResaleOrder({
                buyerId,
                ticketTransferId: transfer._id,
                amount: transfer.salePrice,
                platformFee: platformFeeAmount,
                sellerAmount: sellerAmount,
                status: "pending",
                paymentMethod: "sepay",
            });
            await resaleOrder.save({ session });

            transfer.lockedUntil = new Date(Date.now() + holdTime * 60 * 1000);
            transfer.lockedByOrderId = resaleOrder._id;
            await transfer.save({ session });

            await session.commitTransaction();
            session.endSession();

            return res
                .status(200)
                .json({
                    success: true,
                    message: "Tạo đơn hàng chuyển nhượng thành công. Vui lòng thanh toán.",
                    data: { orderId: resaleOrder._id, paymentCode: resaleOrder.paymentCode, amount: resaleOrder.amount },
                });
        }
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        if (error.code === 112 || error.errorLabels?.includes("TransientTransactionError")) {
            return res.status(409).json({ success: false, message: "Vé đã được người khác mua hoặc có cập nhật mới, vui lòng thử vé khác." });
        }
        return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
    }
};

// [POST] /api/tickets/:ticketId/revoke-transfer
export const revokeTransfer = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const transfer = await TicketTransfer.findOne({ ticketId, fromUserId: req.userId, status: "pending" });
        if (!transfer)
            return res.status(404).json({ success: false, message: "Không tìm thấy giao dịch đang chờ của vé này." });

        if (transfer.lockedUntil && new Date(transfer.lockedUntil) > new Date())
            return res
                .status(400)
                .json({ success: false, message: "Vé đang có người giao dịch thanh toán, không thể thu hồi lúc này." });

        transfer.status = "cancelled";
        transfer.completedAt = new Date();
        await transfer.save();

        await Ticket.findByIdAndUpdate(ticketId, { status: "active" });

        await TicketHistory.create({
            ticketId,
            action: "cancelled",
            performedBy: req.userId,
            reason: transfer.transferType === "resale" ? "Chủ vé gỡ khỏi sàn giao dịch." : "Chủ vé huỷ lời mời tặng vé",
        });

        return res.status(200).json({ success: true, message: "Thu hồi vé thành công!" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// [POST] /api/tickets/resale/estimate-fee
export const estimateResaleFee = async (req, res) => {
    try {
        const { salePrice } = req.body;
        if (!salePrice || salePrice < 0)
            return res.status(400).json({ success: false, message: "Giá bán không hợp lệ" });

        const feeConfig = await PlatformFee.findOne({ targetType: "resale" });

        let platformFeeAmount = 0;
        let feePercent = 0;
        let feeType = "percentage";

        if (feeConfig) {
            feeType = feeConfig.type;
            if (feeConfig.type === "percentage") {
                feePercent = feeConfig.value;
                platformFeeAmount = Math.round((salePrice * feeConfig.value) / 100);
            } else if (feeConfig.type === "fixed") platformFeeAmount = feeConfig.value;
        } else {
            feePercent = 5;
            platformFeeAmount = Math.round((salePrice * feePercent) / 100);
        }

        const sellerAmount = salePrice - platformFeeAmount;

        return res
            .status(200)
            .json({ success: true, data: { salePrice, platformFeeAmount, sellerAmount, feePercent, feeType } });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
// [POST] /api/tickets/resale/market/:transferId
export const getResaleTicketDetail = async (req, res) => {
    try {
        const { transferId } = req.params;
        const transfer = await TicketTransfer.findById(transferId)
            .populate({
                path: "ticketId",
                populate: [
                    { path: "eventId", select: "name imageUrl venue venueId startDate endDate" },
                    { path: "ticketTypeId", select: "name price" },
                ],
            })
            .populate("fromUserId", "full_name avatarUrl");

        if (!transfer || transfer.transferType !== "resale" || transfer.status !== "pending")
            return res.status(404).json({ success: false, message: "Vé không tồn tại hoặc đã bị mua." });

        return res.status(200).json({ success: true, data: transfer });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// [GET] /api/tickets/:ticketId/export
export const exportTicketPdf = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const userId = req.userId;

        const ticket = await Ticket.findOne({ _id: ticketId, userId: userId })
            .populate('eventId', 'name')
            .populate('ticketTypeId', 'name')
            .populate('userId', 'full_name email');

        if (!ticket) {
            return res.status(404).json({ message: "Không tìm thấy vé hoặc bạn không có quyền truy cập" });
        }

        const pdfDoc = await generateTicketPdf(ticket);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="Ticket_${ticket.ticketCode || ticket._id}.pdf"`);

        pdfDoc.pipe(res);
        pdfDoc.end();
    } catch (error) {
        console.error("Lỗi xuất vé PDF:", error);
        res.status(500).json({ message: "Lỗi server khi xuất vé PDF", error: error.message });
    }
};

// [GET] /api/tickets/:ticketId/history
export const getTicketHistory = async (req, res) => {
    try {
        const { ticketId } = req.params;
        const history = await TicketHistory.find({ ticketId })
            .populate('performedBy', 'full_name email')
            .sort({ createdAt: 1 });
        return res.status(200).json({ success: true, data: history });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
    }
};

