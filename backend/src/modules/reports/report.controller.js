import Report from "./report.model.js";
import { Event } from "../events/event.model.js";

// Submit a new report (Customer)
export const submitReport = async (req, res) => {
    try {
        const { eventId, reason, details } = req.body;
        const reporterId = req.user.id;

        // Verify event exists
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ success: false, message: "Sự kiện không tồn tại." });
        }

        // Create report
        const report = new Report({
            eventId,
            reporterId,
            reason,
            details
        });

        await report.save();

        res.status(201).json({
            success: true,
            message: "Gửi báo cáo thành công. Ban quản trị sẽ xem xét sớm nhất.",
            data: report
        });
    } catch (error) {
        console.error("Error submitting report:", error);
        res.status(500).json({ success: false, message: "Lỗi máy chủ khi gửi báo cáo." });
    }
};

// Get all reports (Admin)
export const getAdminReports = async (req, res) => {
    try {
        const { status } = req.query; // optional filter by status
        const query = status ? { status } : {};

        const reports = await Report.find(query)
            .populate("eventId", "name status banner imageUrl")
            .populate("reporterId", "full_name email")
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            data: reports
        });
    } catch (error) {
        console.error("Error fetching admin reports:", error);
        res.status(500).json({ success: false, message: "Lỗi máy chủ khi lấy danh sách báo cáo." });
    }
};

// Update report status (Admin)
export const updateReportStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["pending", "resolved", "dismissed"].includes(status)) {
            return res.status(400).json({ success: false, message: "Trạng thái không hợp lệ." });
        }

        const report = await Report.findByIdAndUpdate(
            id,
            { status, updatedAt: Date.now() },
            { new: true }
        );

        if (!report) {
            return res.status(404).json({ success: false, message: "Không tìm thấy báo cáo." });
        }

        res.status(200).json({
            success: true,
            message: "Cập nhật trạng thái báo cáo thành công.",
            data: report
        });
    } catch (error) {
        console.error("Error updating report status:", error);
        res.status(500).json({ success: false, message: "Lỗi máy chủ khi cập nhật báo cáo." });
    }
};
