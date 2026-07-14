import { Ticket, TicketHistory, TicketTransfer } from "./ticket.model.js";
import { User } from "../users/user.model.js";
import { Event, RefundRequest, TicketType } from "../events/event.model.js";
import { Notification } from "../notifications/notification.model.js";
import { sendTicketGiftInvitation, sendTicketGiftConfirmation, sendTicketGiftResultEmail } from "../../utils/utils.js";
import mongoose from "mongoose";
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

			filter.$or = [{ ticketCode: searchRegex }, { seat: searchRegex }, { eventId: { $in: eventIds } }, { ticketTypeId: { $in: ticketTypeIds } }];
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
					select: "name startDate venueId orgId",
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
			event: {
				name: t.eventId?.name,
				startDate: t.eventId.startDate,
				venue: t.eventId?.venueId?.name || "Chưa cập nhật địa điểm",
				orgName: t.eventId?.orgId?.name || "Koncert Event",
				orgLogo: t.eventId?.orgId?.logoUrl || "https://ui-avatars.com/api/?name=K&background=1F7A54&color=fff",
			},
		}));

		return res.status(200).json({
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
		return res.status(200).json({
			success: true,
			data: {
				ticketId: ticket._id,
				ticketCode: ticket.ticketCode,
				qrCodeUrl: ticket.qrCodeUrl || "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=" + ticket.ticketCode,
				status: ticket.status,
				seat: ticket.seat,
				ticketType: ticket.ticketTypeId,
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

		if (ticket.status !== "active") return res.status(400).json({ success: false, message: "Vé không trong trạng thái hợp lệ để hủy." });

		const existingRequest = await RefundRequest.findOne({ ticketId, status: "pending" });
		if (existingRequest) return res.status(400).json({ success: false, message: "Bạn đã gửi yêu cầu hủy vé này rồi." });

		const refundRequest = await RefundRequest.create({
			ticketId: ticket._id,
			userId,
			refundAmount: ticket.ticketTypeId?.price || 0,
			status: "pending",
		});

		ticket.status = "cancelled";
		await ticket.save();

		await TicketHistory.create({ ticketId: ticket._id, action: "cancelled", performedBy: userId, reason: "Khách gửi yêu cầu hoàn vé" });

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

		const fromUser = await User.findById(fromUserId);
		if (!fromUser) {
			return res.status(404).json({ success: false, message: "Không tìm thấy thông tin người dùng hiện tại." });
		}
		const toUser = await User.findOne({ email: toEmail.trim().toLowerCase() });
		if (!toUser) {
			return res.status(404).json({ success: false, message: "Email người nhận chưa đăng ký tài khoản trên hệ thống." });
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
			reason: `Chờ tặng vé cho user ${toUser.email}`,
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

		return res.status(200).json({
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
		if (!transfer) return res.status(404).json({ success: false, message: "Không tìm thấy lời mời tặng vé hoặc lời mời đã hết hạn/được xử lý." });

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
			{ $set: { "metadata.status": "accepted" } }
		);

		const toUser = await User.findById(userId);
		await ticket.populate("eventId", "name");
		await sendTicketGiftResultEmail(fromUser.email, toUser.email, fromUser.full_name, toUser.full_name, ticket.eventId?.name || "Sự kiện", "accepted");

		return res.status(200).json({ success: true, message: "Đã nhận vé thành công. Bạn có thể kiểm tra trong Danh sách vé." });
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
		if (!transfer) return res.status(404).json({ success: false, message: "Không tìm thấy lời mời tặng vé hoặc lời mời đã hết hạn/được xử lý." });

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
			{ $set: { "metadata.status": "rejected" } }
		);

		const fromUser = await User.findById(transfer.fromUserId);
		await ticket.populate("eventId", "name");
		await sendTicketGiftResultEmail(fromUser.email, toUser.email, fromUser.full_name, toUser.full_name, ticket.eventId?.name || "Sự kiện", "rejected");

		return res.status(200).json({ success: true, message: "Đã từ chối lời mời nhận vé." });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi hệ thống", error: error.message });
	}
};

