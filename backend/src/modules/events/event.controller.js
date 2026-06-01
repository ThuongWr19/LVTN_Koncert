import { Event, TicketType, SeatingChart, PromoCode, GuestList } from "./event.model.js";
import { Ticket } from "../tickets/ticket.model.js";
import { EventAssignment } from "./event.model.js";

//[GET] /organizer/events/
export const getOrgEvent = async (req, res) => {
	try {
		const { orgId, role } = req.organizer;
		const page = parseInt(req.query.page) || 1;
		const limit = parseInt(req.query.limit) || 10;
		const skip = (page - 1) * limit;

		let query = { orgId };
		if (role === "manager") {
			const assigned = await EventAssignment.find({ managerId: req.userId }).select("eventId");
			const eventIds = assigned.map((a) => a.eventId);
			query._id = { $in: eventIds };
		}
		if (req.query.status) query.status = req.query.status;
		const events = await Event.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit);
		const total = await Event.countDocuments(query);
		return res.status(200).json({ success: true, data: { events, total, page, limit } });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi lấy danh sách sự kiện.", error: error.message });
	}
};

//[POST] /organizer/events/
export const createEvent = async (req, res) => {
	try {
		const { orgId, role } = req.organizer;
		const { name, description, categoryId, venueId, eventType, isHybrid, startDate, endDate, imageUrl, visibility } = req.body;

		if (!name || !startDate || !endDate) return res.status(400).json({ success: false, message: "Tên và ngày bắt đầu/kết thúc là bắt buộc." });

		if (new Date(startDate) >= new Date(endDate)) return res.status(400).json({ success: false, message: "Ngày kết thúc phải sau ngày bắt đầu." });

		const event = await Event.create({
			orgId,
			name,
			description,
			categoryId,
			venueId,
			eventType: eventType || "single",
			isHybrid: isHybrid || false,
			startDate,
			endDate,
			imageUrl,
			visibility: visibility || "public",
			status: "draft",
			createdBy: req.userId,
		});

		return res.status(201).json({ success: true, data: { eventId: event._id } });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi khởi tạo sự kiện.", error: error.message });
	}
};
