import biService from "../../../services/biService.js";
import cacheService from "../../../services/cacheService.js";
import { ReportSnapshot } from "../reportSnapshot.model.js";

// [GET] /api/admin/bi/dashboard
export const getBiDashboard = async (req, res) => {
    try {
        // 1. Kiểm tra cache
        let stats = cacheService.get("bi_dashboard_stats");
        
        if (!stats) {
            // 2. Nếu không có trong cache, lấy snapshot mới nhất từ DB
            stats = await ReportSnapshot.findOne({ type: "all_time" }).sort({ generatedAt: -1 }).lean();
            
            // 3. Nếu DB cũng chưa có (vd: lần đầu chạy), tự động sinh mới
            if (!stats) {
                stats = await biService.generateDashboardStats();
            } else {
                // Đưa snapshot vào cache
                cacheService.set("bi_dashboard_stats", stats, 900); // 15 mins
            }
        }

        return res.status(200).json({ success: true, data: stats });
    } catch (error) {
        console.error("Lỗi lấy dữ liệu BI Dashboard:", error);
        return res.status(500).json({ success: false, message: "Lỗi khi lấy dữ liệu thống kê BI" });
    }
};

// [GET] /api/admin/bi/export
export const exportBiData = async (req, res) => {
    try {
        const stats = await ReportSnapshot.findOne({ type: "all_time" }).sort({ generatedAt: -1 }).lean();
        
        if (!stats) {
            return res.status(404).json({ success: false, message: "Chưa có dữ liệu thống kê" });
        }

        // Hiện tại xuất dưới dạng JSON, Frontend có thể dùng thư viện xlsx để tải về trực tiếp
        // Nếu cần xuất Excel trực tiếp từ Backend, ta có thể cài 'exceljs'
        return res.status(200).json({ success: true, data: stats });
    } catch (error) {
        console.error("Lỗi export dữ liệu BI:", error);
        return res.status(500).json({ success: false, message: "Lỗi xuất dữ liệu thống kê BI" });
    }
};
