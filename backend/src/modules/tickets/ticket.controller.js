import { Ticket, TicketHistory } from "./ticket.model.js";
import { RefundRequest } from "../events/event.model.js";
import { sendTicketGiftInvitation, sendTicketGiftConfirmation } from "../../utils/utils.js";
// [GET] /api/tickets/my-tickets
export const getMyTickets = async (req, res) => {
	try {
		const userId = req.userId;
		const tickets = await Ticket.find({ userId })
			.populate({
				path: "eventId",
				select: "name startDate venueId orgId",
				populate: [
					{ path: "venueId", select: "name address" },
					{ path: "orgId", select: "name logoUrl" },
				],
			})
			.populate("ticketTypeId", "name price")
			.sort({ issuedAt: -1 });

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
			ticektId: ticket._id,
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
		sendTicketGiftInvitation(toUser.email, fromUser.full_name, eventName);
		sendTicketGiftConfirmation(fromUser.email, fromUser.full_name, toUser.email, eventName);

		return res.status(200).json({
			success: true,
			message: "Đã gửi lời mời tặng vé thành công. Vui lòng kiểm tra email xác nhận.",
			data: { transferId: transfer._id },
		});
	} catch (error) {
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
