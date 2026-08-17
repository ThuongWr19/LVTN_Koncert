import React, { useState, useEffect, useMemo } from "react";
import { Search, ChevronDown, ChevronUp, AlertCircle, Info, AlertTriangle, Activity, ShieldAlert, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { adminService } from "../../services/adminService";
import { formatDateTime } from "../../utils/formatters";

const actionTranslations = {
    // Rút tiền & Ví
    "create_withdrawal_request": "Tạo yêu cầu rút tiền",
    "reject_withdrawal": "Từ chối lệnh rút tiền",
    "approve_withdrawal": "Chấp nhận lệnh rút tiền",
    "update_bank_info": "Cập nhật thông tin ngân hàng",
    "admin_topup_user": "Admin nạp tiền nội bộ",
    "platform_fee_collected": "Thu phí nền tảng",
    "confiscate_event_deposit": "Tịch thu tiền cọc sự kiện",
    "release_escrow": "Giải ngân tiền sự kiện",

    // Hệ thống & Cấu hình
    "update_system_settings": "Cập nhật cài đặt hệ thống",
    "update_platform_fee": "Cập nhật phí nền tảng",
    "delete_platform_fee": "Xóa phí nền tảng",

    // Quản lý Người dùng & BTC
    "ban_organizer": "Khóa tài khoản BTC",
    "unban_organizer": "Mở khóa tài khoản BTC",
    "ban_user": "Khóa tài khoản Người dùng",
    "unban_user": "Mở khóa tài khoản Người dùng",
    "approve_organizer_request": "Duyệt yêu cầu tạo tài khoản BTC",
    "reject_organizer_request": "Từ chối yêu cầu tạo tài khoản BTC",

    // Sự kiện
    "create_event": "Tạo sự kiện",
    "update_event": "Cập nhật sự kiện",
    "delete_event": "Xóa sự kiện",
    "approve_event": "Duyệt sự kiện",
    "reject_event": "Từ chối sự kiện",
    "publish_event": "Xuất bản sự kiện",
    "revoke_publish_request": "Thu hồi yêu cầu xuất bản",
    "cancel_event": "Hủy sự kiện",
    "force_cancel_event": "Hủy khẩn cấp sự kiện",
    "toggle_lock_event": "Khóa / Mở khóa sự kiện",
    "approve_event_cancellation": "Duyệt yêu cầu hủy sự kiện",
    "reject_event_cancellation": "Từ chối yêu cầu hủy sự kiện",
    "reject_event_cancellation_timeout": "Tự động từ chối hủy sự kiện (quá hạn)",
    "auto_cancel_event": "Hệ thống tự động hủy sự kiện",
    "allow_resale": "Bật tính năng chuyển nhượng vé",
    "disable_resale": "Tắt tính năng chuyển nhượng vé",

    // Vé & Đơn hàng
    "buy_ticket": "Mua vé",
    "cancel_order": "Hủy đơn hàng",
    "refund_order": "Hoàn tiền đơn hàng",
    "force_cancel_order": "Hủy khẩn cấp đơn hàng",
    "update_ticket_type": "Cập nhật loại vé",
    "delete_ticket_type": "Xóa loại vé",
    "create_ticket_type": "Tạo loại vé",
    "unlock_ticket_type": "Mở khóa loại vé",
    "locked": "Khóa vé",
    "lock_ticket": "Khóa vé",
    "unlock_ticket": "Mở khóa vé",
    "transferred": "Chuyển nhượng vé",
    "gift_ticket": "Tặng vé",
    "rejected": "Từ chối vé / giao dịch",
    "checked_in": "Check-in vé thành công",
    "listed": "Đăng bán vé",
    "resale_ticket": "Đăng bán lại vé",
    "cancelled": "Hủy vé / Hủy giao dịch",
    "expired": "Hết hạn giao dịch / Đơn hàng",
    
    // Khác
    "resolve_dispute": "Giải quyết khiếu nại"
};

const AuditLogsPage = () => {
    const [logs, setLogs] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [severityFilter, setSeverityFilter] = useState("All");
    const [expandedLogId, setExpandedLogId] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const response = await adminService.getAuditLogs();
                if (response && response.success && response.data && Array.isArray(response.data.logs)) {
                    const mappedLogs = response.data.logs.map((log) => ({
                        id: log._id,
                        timestamp: formatDateTime(log.created_at),
                        actor: log.actor_id?.email || log.actor_id?.full_name || "Hệ thống",
                        actionName: actionTranslations[log.action] || log.action || "Hành động không xác định",
                        reason: log.reason,
                        rawAction: log.action,
                        severity:
                            log.severity === "info"
                                ? "Info"
                                : log.severity === "warning"
                                  ? "Warning"
                                  : log.severity === "critical"
                                    ? "Critical"
                                    : "Info",
                        details: log.details || {},
                    }));
                    setLogs(mappedLogs);
                } else {
                    setLogs([]);
                }
            } catch (error) {
                console.error("Failed to fetch audit logs", error);
                setLogs([]);
            }
        };
        fetchLogs();
    }, []);

    const filteredLogs = useMemo(() => {
        return logs.filter((log) => {
            const matchesSearch =
                log.actor.toLowerCase().includes(searchTerm.toLowerCase()) ||
                log.actionName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (log.reason && log.reason.toLowerCase().includes(searchTerm.toLowerCase()));
            const matchesSeverity = severityFilter === "All" || log.severity === severityFilter;
            return matchesSearch && matchesSeverity;
        });
    }, [logs, searchTerm, severityFilter]);

    const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
    const currentLogs = filteredLogs.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const stats = useMemo(() => {
        return {
            total: logs.length,
            warning: logs.filter(l => l.severity === "Warning").length,
            critical: logs.filter(l => l.severity === "Critical").length
        };
    }, [logs]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, severityFilter]);

    const toggleExpand = (id) => {
        if (expandedLogId === id) {
            setExpandedLogId(null);
        } else {
            setExpandedLogId(id);
        }
    };

    const getSeverityBadge = (severity) => {
        switch (severity) {
            case "Info":
                return "text-blue-700 bg-blue-50 border border-blue-200";
            case "Warning":
                return "text-orange-700 bg-orange-50 border border-orange-200";
            case "Critical":
                return "text-red-700 bg-red-50 border border-red-200";
            default:
                return "text-gray-700 bg-gray-50 border border-gray-200";
        }
    };

    const getSeverityIcon = (severity) => {
        switch (severity) {
            case "Info":
                return <Info className="w-3.5 h-3.5 mr-1.5" />;
            case "Warning":
                return <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />;
            case "Critical":
                return <AlertCircle className="w-3.5 h-3.5 mr-1.5" />;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">Nhật ký hệ thống (Audit Logs)</h2>
                <p className="text-sm text-gray-500 mt-1">
                    Truy vết và giám sát lịch sử thao tác của các quản trị viên trên hệ thống
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Tổng số Log</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{stats.total}</h3>
                    </div>

                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Cảnh báo (Warning)</p>
                        <h3 className="text-2xl font-black text-orange-600 mt-1">{stats.warning}</h3>
                    </div>

                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Nghiêm trọng (Critical)</p>
                        <h3 className="text-2xl font-black text-red-600 mt-1">{stats.critical}</h3>
                    </div>

                </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
                <div className="flex bg-gray-100/50 p-1 rounded-xl w-full md:w-auto overflow-x-auto">
                    {["All", "Info", "Warning", "Critical"].map((filter) => (
                        <button
                            key={filter}
                            onClick={() => setSeverityFilter(filter)}
                            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                                severityFilter === filter
                                    ? "bg-white text-[#1F7A54] shadow-sm"
                                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
                            }`}
                        >
                            {filter === "All" ? "Tất cả" : filter === "Info" ? "Thông tin" : filter === "Warning" ? "Cảnh báo" : "Nghiêm trọng"}
                        </button>
                    ))}
                </div>

                <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm hành động, admin..."
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50/50 text-gray-500 font-medium border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 w-48">Thời gian</th>
                                <th className="px-6 py-4">Người thực hiện</th>
                                <th className="px-6 py-4">Hành động</th>
                                <th className="px-6 py-4 text-center">Mức độ</th>
                                <th className="px-6 py-4 text-right">Chi tiết</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentLogs.map((log) => (
                                <React.Fragment key={log.id}>
                                    <tr className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                                                {log.timestamp}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-semibold text-gray-800">
                                            {log.actor}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-semibold text-gray-800">{log.actionName}</div>
                                            {log.reason && <div className="text-xs text-gray-500 mt-1">Lý do: {log.reason}</div>}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${getSeverityBadge(log.severity)}`}>
                                                {getSeverityIcon(log.severity)}
                                                {log.severity === "Info" ? "Thông tin" : log.severity === "Warning" ? "Cảnh báo" : log.severity === "Critical" ? "Nghiêm trọng" : log.severity}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => toggleExpand(log.id)}
                                                className="p-2 hover:bg-gray-200 rounded-lg transition-colors text-gray-500"
                                            >
                                                {expandedLogId === log.id ? (
                                                    <ChevronUp className="w-4 h-4" />
                                                ) : (
                                                    <ChevronDown className="w-4 h-4" />
                                                )}
                                            </button>
                                        </td>
                                    </tr>
                                    {expandedLogId === log.id && (
                                        <tr className="bg-[#0D1117] border-b border-gray-100">
                                            <td colSpan="5" className="p-0">
                                                <div className="p-6">
                                                    <div className="flex items-center gap-2 mb-3 text-gray-400">
                                                        <FileText className="w-4 h-4" />
                                                        <span className="text-xs font-bold uppercase tracking-wider">Payload Details</span>
                                                    </div>
                                                    <pre className="font-mono text-xs text-green-400 overflow-x-auto bg-black/50 p-4 rounded-xl border border-gray-800">
                                                        {JSON.stringify(log.details, null, 2)}
                                                    </pre>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))}
                            {currentLogs.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                                                <Search className="w-8 h-8 text-gray-300" />
                                            </div>
                                            <p className="text-gray-500 font-medium">Không tìm thấy nhật ký nào.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                
                {totalPages > 1 && (
                    <div className="px-6 py-4 border-t border-gray-100 bg-white flex items-center justify-between">
                        <span className="text-sm text-gray-500">
                            Hiển thị <span className="font-semibold text-gray-800">{(currentPage - 1) * itemsPerPage + 1}</span> - <span className="font-semibold text-gray-800">{Math.min(currentPage * itemsPerPage, filteredLogs.length)}</span> trong số <span className="font-semibold text-gray-800">{filteredLogs.length}</span> kết quả
                        </span>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-gray-600"
                            >
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            <div className="flex items-center px-4 font-medium text-sm text-gray-700 bg-gray-50 rounded-lg border border-gray-100">
                                Trang {currentPage} / {totalPages}
                            </div>
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-gray-600"
                            >
                                <ChevronRight className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AuditLogsPage;
