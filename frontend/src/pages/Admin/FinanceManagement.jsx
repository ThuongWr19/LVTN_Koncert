import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { adminService } from "../../services/adminService";
import toast from "react-hot-toast";
import { 
    Banknote, CheckCircle, XCircle, Clock, Search, 
    ArrowUpRight, AlertCircle, RefreshCcw, Landmark 
} from "lucide-react";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";

const FinanceManagement = () => {
    const [stats, setStats] = useState({ pending: { totalAmount: 0, count: 0 }, approved: { totalAmount: 0, count: 0 } });
    const [withdrawals, setWithdrawals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statsLoading, setStatsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("pending");
    const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, total: 0 });
    
    // Modal state for rejection
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [rejectReason, setRejectReason] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        fetchStats();
    }, []);

    useEffect(() => {
        fetchWithdrawals(pagination.page, activeTab);
    }, [pagination.page, activeTab]);

    const fetchStats = async () => {
        try {
            setStatsLoading(true);
            const res = await adminService.getFinanceStats();
            if (res.success) {
                setStats(res.data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setStatsLoading(false);
        }
    };

    const fetchWithdrawals = async (page = 1, status = "pending") => {
        try {
            setLoading(true);
            const res = await adminService.getWithdrawals({ page, limit: pagination.limit, status });
            if (res.success) {
                setWithdrawals(res.data.withdrawals);
                setPagination(prev => ({ 
                    ...prev, 
                    page: res.data.currentPage, 
                    totalPages: res.data.totalPages, 
                    total: res.data.total 
                }));
            }
        } catch (error) {
            toast.error("Lỗi lấy danh sách rút tiền");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setPagination(prev => ({ ...prev, page: 1 })); // reset page
    };

    const handleApprove = async (id) => {
        if (!window.confirm("Bạn đã chuyển khoản thành công cho người dùng này? Thao tác này sẽ duyệt yêu cầu.")) return;
        try {
            setIsProcessing(true);
            const res = await adminService.approveWithdrawal(id);
            if (res.success) {
                toast.success("Duyệt yêu cầu thành công!");
                fetchWithdrawals(pagination.page, activeTab);
                fetchStats();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi duyệt yêu cầu");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleRejectClick = (req) => {
        setSelectedRequest(req);
        setRejectReason("");
        setShowRejectModal(true);
    };

    const confirmReject = async () => {
        if (!rejectReason.trim()) {
            toast.warning("Vui lòng nhập lý do từ chối");
            return;
        }
        try {
            setIsProcessing(true);
            const res = await adminService.rejectWithdrawal(selectedRequest._id, rejectReason);
            if (res.success) {
                toast.success("Đã từ chối và hoàn tiền thành công!");
                setShowRejectModal(false);
                fetchWithdrawals(pagination.page, activeTab);
                fetchStats();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi từ chối yêu cầu");
        } finally {
            setIsProcessing(false);
        }
    };

    const renderStatusBadge = (status) => {
        switch (status) {
            case "pending":
                return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-600 border border-amber-200"><Clock className="w-3 h-3 mr-1" /> Chờ duyệt</span>;
            case "approved":
                return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-600 border border-emerald-200"><CheckCircle className="w-3 h-3 mr-1" /> Đã duyệt</span>;
            case "rejected":
                return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-600 border border-red-200"><XCircle className="w-3 h-3 mr-1" /> Đã từ chối</span>;
            default:
                return null;
        }
    };

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in pb-20">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
                        <Landmark className="w-8 h-8 text-[#1F7A54]" />
                        Quản lý Tài chính
                    </h1>
                    <p className="text-gray-500 mt-2">Duyệt yêu cầu rút tiền và quản lý dòng tiền của hệ thống.</p>
                </div>
                <button 
                    onClick={() => { fetchStats(); fetchWithdrawals(pagination.page, activeTab); }}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                >
                    <RefreshCcw className="w-4 h-4" /> Làm mới
                </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-amber-100 shadow-sm shadow-amber-500/5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Clock className="w-24 h-24 text-amber-500" />
                    </div>
                    <div className="relative z-10">
                        <h3 className="text-sm font-semibold text-amber-600 uppercase tracking-wider mb-2">Đang chờ duyệt</h3>
                        {statsLoading ? <div className="h-8 w-32 bg-gray-200 animate-pulse rounded"></div> : (
                            <>
                                <p className="text-3xl font-bold text-gray-900">{formatCurrency(stats.pending.totalAmount)}</p>
                                <p className="text-sm text-gray-500 mt-2 font-medium">{stats.pending.count} yêu cầu đang chờ</p>
                            </>
                        )}
                    </div>
                </div>
                
                <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm shadow-emerald-500/5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <CheckCircle className="w-24 h-24 text-emerald-500" />
                    </div>
                    <div className="relative z-10">
                        <h3 className="text-sm font-semibold text-emerald-600 uppercase tracking-wider mb-2">Đã thanh toán</h3>
                        {statsLoading ? <div className="h-8 w-32 bg-gray-200 animate-pulse rounded"></div> : (
                            <>
                                <p className="text-3xl font-bold text-gray-900">{formatCurrency(stats.approved.totalAmount)}</p>
                                <p className="text-sm text-gray-500 mt-2 font-medium">{stats.approved.count} yêu cầu đã duyệt</p>
                            </>
                        )}
                    </div>
                </div>

                <div className="bg-gradient-to-br from-[#1F7A54]/10 to-emerald-50 rounded-2xl p-6 border border-[#1F7A54]/20">
                    <h4 className="font-bold text-[#1F7A54] flex items-center gap-2 mb-2">
                        <AlertCircle className="w-5 h-5" /> Quy trình xử lý
                    </h4>
                    <p className="text-sm text-[#1F7A54]/80 leading-relaxed">
                        1. Kiểm tra yêu cầu rút tiền mới.<br/>
                        2. Sử dụng App ngân hàng để chuyển khoản thủ công cho tài khoản thụ hưởng tương ứng.<br/>
                        3. Sau khi chuyển khoản thành công, nhấn "Duyệt" để hoàn tất quy trình.
                    </p>
                </div>
            </div>

            {/* Main Content */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {/* Tabs */}
                <div className="border-b border-gray-100 flex overflow-x-auto no-scrollbar">
                    {["pending", "approved", "rejected"].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => handleTabChange(tab)}
                            className={`px-6 py-4 text-sm font-medium whitespace-nowrap transition-colors relative ${
                                activeTab === tab 
                                ? "text-[#1F7A54] bg-emerald-50/50" 
                                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                            }`}
                        >
                            {tab === "pending" && "Chờ duyệt"}
                            {tab === "approved" && "Đã duyệt"}
                            {tab === "rejected" && "Từ chối"}
                            {activeTab === tab && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1F7A54]" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Ngày tạo</th>
                                <th className="px-6 py-4 font-semibold">Người dùng</th>
                                <th className="px-6 py-4 font-semibold text-right">Số tiền</th>
                                <th className="px-6 py-4 font-semibold">Thông tin nhận tiền</th>
                                <th className="px-6 py-4 font-semibold text-center">Trạng thái</th>
                                <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-12 text-center">
                                        <LoadingSpinner />
                                    </td>
                                </tr>
                            ) : withdrawals.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                                        <div className="flex flex-col items-center justify-center space-y-3">
                                            <div className="p-4 bg-gray-50 rounded-full">
                                                <Banknote className="w-8 h-8 text-gray-400" />
                                            </div>
                                            <p>Không có dữ liệu.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                withdrawals.map((req) => (
                                    <tr key={req._id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                                            {formatDate(req.createdAt)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-gray-900">{req.userId?.full_name || "N/A"}</span>
                                                <span className="text-xs text-gray-500">{req.userId?.email}</span>
                                                {req.userId?.role === "organizer" && (
                                                    <span className="mt-1 inline-flex w-fit items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-600">Ban tổ chức</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="font-bold text-[#1F7A54] text-base">{formatCurrency(req.amount)}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col bg-gray-50 p-3 rounded-lg border border-gray-100">
                                                <span className="font-semibold text-gray-800 uppercase">{req.bankName}</span>
                                                <span className="text-gray-900 tracking-wider font-mono">{req.accountNumber}</span>
                                                <span className="text-gray-500 text-xs mt-0.5 uppercase">{req.accountName}</span>
                                            </div>
                                            {req.adminNote && (
                                                <p className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded border border-red-100">Lý do: {req.adminNote}</p>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {renderStatusBadge(req.status)}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {req.status === "pending" && (
                                                <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button 
                                                        disabled={isProcessing}
                                                        onClick={() => handleApprove(req._id)}
                                                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
                                                    >
                                                        Duyệt
                                                    </button>
                                                    <button 
                                                        disabled={isProcessing}
                                                        onClick={() => handleRejectClick(req)}
                                                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold rounded-lg transition-colors border border-red-200"
                                                    >
                                                        Từ chối
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                
                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="p-4 border-t border-gray-100">
                        <Pagination 
                            currentPage={pagination.page}
                            totalPages={pagination.totalPages}
                            onPageChange={(p) => setPagination(prev => ({ ...prev, page: p }))}
                        />
                    </div>
                )}
            </div>

            {/* Modal Từ chối */}
            {showRejectModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-gray-900">Từ chối rút tiền</h3>
                            <button onClick={() => setShowRejectModal(false)} className="text-gray-400 hover:text-gray-600">
                                <XCircle className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex gap-3">
                                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                                <div className="text-sm text-amber-800">
                                    <p className="font-semibold mb-1">Lưu ý quan trọng</p>
                                    Khi từ chối, số tiền <strong>{formatCurrency(selectedRequest?.amount)}</strong> sẽ được <strong>hoàn trả tự động</strong> vào số dư ví của tài khoản người dùng trên hệ thống.
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Lý do từ chối (bắt buộc)</label>
                                <textarea 
                                    className="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all resize-none h-24 text-sm"
                                    placeholder="Ví dụ: Sai thông tin tài khoản ngân hàng..."
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                ></textarea>
                            </div>
                        </div>
                        <div className="p-4 bg-gray-50 flex justify-end gap-3 border-t border-gray-100">
                            <button 
                                onClick={() => setShowRejectModal(false)}
                                className="px-4 py-2 font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                Hủy
                            </button>
                            <button 
                                onClick={confirmReject}
                                disabled={isProcessing || !rejectReason.trim()}
                                className="px-4 py-2 font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-sm disabled:opacity-50"
                            >
                                Xác nhận Từ chối
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FinanceManagement;
