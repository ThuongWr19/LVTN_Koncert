import React, { useState, useEffect } from "react";
import { Search, ChevronDown, ChevronUp, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { adminService } from "../../services/adminService";
import { formatDateTime } from "../../utils/formatters";

const AuditLogsPage = () => {
    const [logs, setLogs] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [severityFilter, setSeverityFilter] = useState("All");
    const [expandedLogId, setExpandedLogId] = useState(null);

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const response = await adminService.getAuditLogs();
                if (response && response.success && response.data && Array.isArray(response.data.logs)) {
                    const mappedLogs = response.data.logs.map((log) => ({
                        id: log._id,
                        timestamp: formatDateTime(log.created_at),
                        actor: log.actor_id?.email || log.actor_id?.full_name || "Hệ thống",
                        action: log.reason || log.action || "Hành động không xác định",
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

    const filteredLogs = logs.filter((log) => {
        const matchesSearch =
            log.actor.toLowerCase().includes(searchTerm.toLowerCase()) ||
            log.action.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesSeverity = severityFilter === "All" || log.severity === severityFilter;
        return matchesSearch && matchesSeverity;
    });

    const toggleExpand = (id) => {
        if (expandedLogId === id) {
            setExpandedLogId(null);
        } else {
            setExpandedLogId(id);
        }
    };

    const getSeverityStyles = (severity) => {
        switch (severity) {
            case "Info":
                return "text-blue-600 bg-blue-50/30";
            case "Warning":
                return "text-orange-600 bg-orange-50/50";
            case "Critical":
                return "text-white bg-red-600 hover:bg-red-700"; // Đỏ chữ trắng
            default:
                return "text-gray-700";
        }
    };

    const getSeverityIcon = (severity) => {
        switch (severity) {
            case "Info":
                return <Info className="w-4 h-4 mr-2" />;
            case "Warning":
                return <AlertTriangle className="w-4 h-4 mr-2" />;
            case "Critical":
                return <AlertCircle className="w-4 h-4 mr-2" />;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">📜 Nhật ký hoạt động</h2>
                <p className="text-sm text-gray-500 mt-1">
                    Truy vết lịch sử thao tác của các quản trị viên trên hệ thống
                </p>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo người thực hiện, hành động..."
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-4">
                    <select
                        className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value)}
                    >
                        <option value="All">Tất cả mức độ</option>
                        <option value="Info">Thông tin (Info)</option>
                        <option value="Warning">Cảnh báo (Warning)</option>
                        <option value="Critical">Nghiêm trọng (Critical)</option>
                    </select>
                </div>
            </div>

            {/* Data Table */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4 w-48">Thời gian</th>
                                <th className="px-6 py-4">Người thực hiện</th>
                                <th className="px-6 py-4">Hành động</th>
                                <th className="px-6 py-4 w-32 text-center">Mức độ</th>
                                <th className="px-6 py-4 w-24 text-right">Chi tiết</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLogs.map((log) => (
                                <React.Fragment key={log.id}>
                                    <tr
                                        className={`border-b border-gray-100 transition-colors ${getSeverityStyles(log.severity)}`}
                                    >
                                        <td className="px-6 py-4 font-mono text-xs">{log.timestamp}</td>
                                        <td className="px-6 py-4 font-medium">{log.actor}</td>
                                        <td className="px-6 py-4">{log.action}</td>
                                        <td className="px-6 py-4 text-center">
                                            <div className="flex items-center justify-center font-semibold">
                                                {getSeverityIcon(log.severity)}
                                                {log.severity}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => toggleExpand(log.id)}
                                                className={`p-1.5 rounded-md transition-colors ${log.severity === "Critical" ? "hover:bg-red-800" : "hover:bg-gray-200"}`}
                                            >
                                                {expandedLogId === log.id ? (
                                                    <ChevronUp className="w-5 h-5" />
                                                ) : (
                                                    <ChevronDown className="w-5 h-5" />
                                                )}
                                            </button>
                                        </td>
                                    </tr>
                                    {/* Expanded Details Row */}
                                    {expandedLogId === log.id && (
                                        <tr className="bg-gray-50 border-b border-gray-200">
                                            <td colSpan="5" className="px-6 py-4">
                                                <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 overflow-x-auto">
                                                    <pre>{JSON.stringify(log.details, null, 2)}</pre>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))}
                            {filteredLogs.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                        Không tìm thấy nhật ký nào phù hợp.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AuditLogsPage;
