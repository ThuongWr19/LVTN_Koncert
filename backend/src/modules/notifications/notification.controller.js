import { Notification } from "./notification.model.js";

//[GET] /api/notifications
export const getUserNotifications = async (req, res) => {
	try {
		const { page = 1, limit = 20, unreadOnly = false } = req.query;
		const skip = (parseInt(page) - 1) * parseInt(limit);
		const filter = { userId: req.userId };

		if (unreadOnly && unreadOnly !== "false") filter.isRead = false;

		const notifications = await Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));

		const total = await Notification.countDocuments(filter);
		const unreadCount = await Notification.countDocuments({ userId: req.userId, isRead: false });
		return res.status(200).json({
			success: true,
			data: { notifications, total, page: parseInt(page), limit: parseInt(limit), unreadCount },
		});
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
	}
};

//[PUT] /api/notifications/:id/read
export const markAsRead = async (req, res) => {
	try {
		const notification = await Notification.findOne({ _id: req.params.id, userId: req.userId });
		if (!notification) return res.status(404).json({ success: false, message: "Không tìm thấy thông báo" });

		notification.isRead = true;
		await notification.save();

		return res.status(200).json({ success: true, message: "Đã đánh dấu đã đọc" });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
	}
};

// [PUT] /api/notifications/read-all
export const markAllAsRead = async (req, res) => {
	try {
		await Notification.updateMany({ userId: req.userId, isRead: false }, { isRead: true });
		return res.status(200).json({ success: true, message: "Đã đánh dấu tất cả là đã đọc" });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
	}
};

// [POST] /api/notifications/
export const createNotification = async (userId, title, content, type = "system", metadata = {}) => {
	try {
		await Notification.create({ userId, title, content, type, metadata });
	} catch (error) {
		console.error("Lỗi tạo thông báo:", error);
	}
};

// [POST] /api/notifications/test - Chỉ dành cho test
export const testNotification = async (req, res) => {
	try {
		const userId = req.userId;
		const { title, content, type = "system" } = req.body;

		const notification = await Notification.create({
			userId,
			title: title || "Thông báo kiểm tra",
			content: content || "Đây là thông báo test từ hệ thống Koncert.",
			type,
			isRead: false,
			metadata: { test: true, timestamp: new Date() },
		});

		return res.status(201).json({
			success: true,
			message: "Đã tạo thông báo test thành công",
			data: notification,
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Lỗi tạo thông báo test",
			error: error.message,
		});
	}
};

// [DELETE] /api/notifications/:id
export const deleteNotification = async (req, res) => {
	try {
		const notification = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.userId });
		if (!notification) return res.status(404).json({ success: false, message: "Không tìm thấy thông báo" });
		
		return res.status(200).json({ success: true, message: "Đã xoá thông báo" });
	} catch (error) {
		return res.status(500).json({ success: false, message: "Lỗi server", error: error.message });
	}
};
