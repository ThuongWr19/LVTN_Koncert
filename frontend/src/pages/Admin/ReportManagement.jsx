import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Flag, Eye, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import { reportService } from "../../services/reportService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
const ReportManagement = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState("pending");

    const fetchReports = useCallback(async () => {
        try {
            setLoading(true);
            const res = await reportService.getAdminReports(statusFilter);
            if (res.success) {
                setReports(res.data);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi tải danh sách báo cáo");
        } finally {
            setLoading(false);
        }
    }, [statusFilter]);

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

    const handleUpdateStatus = async (id, status) => {
        try {
            const res = await reportService.updateReportStatus(id, status);
            if (res.success) {
                toast.success("Cập nhật trạng thái thành công");
                fetchReports();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi cập nhật trạng thái");
        }
    };

    const reasonLabels = {
        scam: "Lừa đảo",
        inappropriate: "Nội dung không phù hợp",
        fake_tickets: "Vé giả / Gian lận",
        other: "Khác",
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Quản lý Khiếu nại</h1>
                    <p className="text-gray-500 mt-1">Xem và xử lý các báo cáo vi phạm từ người dùng</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2 border-b border-gray-200">
                {[
                    { id: "pending", label: "Chờ xử lý" },
                    { id: "resolved", label: "Đã xử lý" },
                    { id: "dismissed", label: "Từ chối" },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setStatusFilter(tab.id)}
                        className={`px-4 py-3 font-medium text-sm transition-colors relative ${
                            statusFilter === tab.id ? "text-primary-600" : "text-gray-500 hover:text-gray-700"
                        }`}
                    >
                        {tab.label}
                        {statusFilter === tab.id && (
                            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 rounded-t-full" />
                        )}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="flex justify-center items-center py-20">
                    <LoadingSpinner />
                </div>
            ) : reports.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <Flag className="w-12 h-12 text-gray-300 mb-4" />
                    <h3 className="text-lg font-bold text-gray-900 mb-1">Không có báo cáo nào</h3>
                    <p className="text-gray-500">Hiện tại không có báo cáo nào ở trạng thái {statusFilter === "pending" ? "Chờ xử lý" : statusFilter === "resolved" ? "Đã xử lý" : "Từ chối"}.</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 text-sm">
                                    <th className="p-4 font-medium">Sự kiện</th>
                                    <th className="p-4 font-medium">Người báo cáo</th>
                                    <th className="p-4 font-medium">Lý do</th>
                                    <th className="p-4 font-medium">Chi tiết</th>
                                    <th className="p-4 font-medium">Ngày báo cáo</th>
                                    <th className="p-4 font-medium text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {reports.map((report) => (
                                    <tr key={report._id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="p-4 align-top">
                                            {report.eventId ? (
                                                <div className="flex items-center gap-3">
                                                    <img
                                                        src={report.eventId.imageUrl || "https://placehold.co/40"}
                                                        alt=""
                                                        className="w-10 h-10 rounded-lg object-cover"
                                                    />
                                                    <div>
                                                        <p className="font-medium text-gray-900 line-clamp-1">
                                                            {report.eventId.name}
                                                        </p>
                                                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full mt-1 inline-block">
                                                            {report.eventId.status === "pending" ? "Chờ duyệt" : report.eventId.status === "published" ? "Đang diễn ra" : report.eventId.status === "locked" ? "Bị khóa" : report.eventId.status === "cancelled" ? "Đã hủy" : report.eventId.status === "pending_cancellation" ? "Chờ hủy" : report.eventId.status === "draft" ? "Bản nháp" : report.eventId.status}
                                                        </span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400 italic">Sự kiện đã bị xóa</span>
                                            )}
                                        </td>
                                        <td className="p-4 align-top text-sm">
                                            {report.reporterId ? (
                                                <>
                                                    <p className="font-medium text-gray-900">
                                                        {report.reporterId.full_name}
                                                    </p>
                                                    <p className="text-gray-500">{report.reporterId.email}</p>
                                                </>
                                            ) : (
                                                <span className="text-gray-400 italic">User đã xóa</span>
                                            )}
                                        </td>
                                        <td className="p-4 align-top">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-100">
                                                <AlertTriangle className="w-3 h-3" />
                                                {reasonLabels[report.reason] || report.reason}
                                            </span>
                                        </td>
                                        <td className="p-4 align-top">
                                            <p className="text-sm text-gray-700 max-w-md line-clamp-3" title={report.details}>
                                                {report.details}
                                            </p>
                                        </td>
                                        <td className="p-4 align-top text-sm text-gray-500">
                                            {new Date(report.createdAt).toLocaleDateString("vi-VN")}
                                        </td>
                                        <td className="p-4 align-top text-right space-x-2">
                                            {report.eventId && (
                                                <Link
                                                    to={`/admin/events/${report.eventId._id}`}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                                                >
                                                    <Eye className="w-4 h-4" /> Kiểm tra
                                                </Link>
                                            )}
                                            {statusFilter === "pending" && (
                                                <>
                                                    <button
                                                        onClick={() => handleUpdateStatus(report._id, "resolved")}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm font-medium hover:bg-green-100 transition-colors"
                                                    >
                                                        <CheckCircle className="w-4 h-4" /> Đã xử lý
                                                    </button>
                                                    <button
                                                        onClick={() => handleUpdateStatus(report._id, "dismissed")}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 text-gray-600 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors"
                                                    >
                                                        <XCircle className="w-4 h-4" /> Bỏ qua
                                                    </button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportManagement;
