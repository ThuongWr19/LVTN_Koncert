import React, { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { adminService } from "../../services/adminService";
import toast from "react-hot-toast";
import { 
    Banknote, CheckCircle, XCircle, Clock, Search, 
    ArrowUpRight, AlertCircle, RefreshCcw, Landmark 
} from "lucide-react";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import { exportToExcel } from '../../utils/excelUtils';

const TX_TYPE_MAP = {
    "deposit": "Nạp tiền",
    "withdrawal": "Rút tiền",
    "ticket_purchase": "Mua vé",
    "ticket_sale": "Bán vé",
    "resale_sale": "Bán lại vé",
    "refund": "Hoàn tiền",
    "refund_event_cancelled": "Hoàn tiền (sự kiện hủy)",
    "system_addition": "Cộng tiền hệ thống",
    "system_deduction": "Trừ tiền hệ thống",
    "platform_fee": "Phí nền tảng",
    "escrow_release": "Nhận tiền giữ chỗ",
    "event_deposit": "Cọc sự kiện",
    "deposit_refund": "Hoàn cọc sự kiện",
    "mock_topup": "Nạp tiền (Test)",
    "topup": "Nạp tiền"
};

const TX_STATUS_MAP = {
    "pending": "Chờ xử lý",
    "completed": "Hoàn thành",
    "success": "Hoàn thành",
    "failed": "Thất bại",
    "cancelled": "Đã hủy"
};

const getVietQRBankId = (bankName) => {
    if (!bankName) return "";
    const name = bankName.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (name.includes('vietcom') || name === 'vcb') return 'vcb';
    if (name.includes('techcom') || name === 'tcb') return 'tcb';
    if (name.includes('vietin') || name.includes('viettin') || name === 'ctg') return 'ctg';
    if (name.includes('bidv')) return 'bidv';
    if (name.includes('agri') || name === 'vba') return 'vba';
    if (name.includes('mb') && !name.includes('sacom')) return 'mbbank';
    if (name.includes('tp') || name === 'tpb') return 'tpbank';
    if (name.includes('vp') || name === 'vpb') return 'vpbank';
    if (name.includes('sacom') || name === 'stb') return 'stb';
    if (name.includes('acb')) return 'acb';
    if (name.includes('vib')) return 'vib';
    if (name.includes('hdbank') || name === 'hdb') return 'hdbank';
    if (name.includes('shb')) return 'shb';
    if (name.includes('dong') || name === 'dab') return 'dab';
    if (name.includes('exim') || name === 'eib') return 'eib';
    if (name.includes('mbbank')) return 'mbbank';
    if (name.includes('ocb')) return 'ocb';
    if (name.includes('scb')) return 'scb';
    if (name.includes('seabank') || name === 'seab') return 'seabank';
    if (name.includes('msb')) return 'msb';
    if (name.includes('lienvi') || name === 'lpbank' || name === 'lpb') return 'lpb';
    if (name.includes('nam') || name === 'nab') return 'nab';
    
    return bankName.replace(/\s+/g, '');
};

const FinanceManagement = () => {
    const [stats, setStats] = useState({ pending: { totalAmount: 0, count: 0 }, approved: { totalAmount: 0, count: 0 } });
    const [withdrawals, setWithdrawals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statsLoading, setStatsLoading] = useState(true);
    const [mainTab, setMainTab] = useState("withdrawals"); // 'withdrawals', 'user_transactions', 'org_transactions'
    const [activeTab, setActiveTab] = useState("pending");
    const [pagination, setPagination] = useState({ page: 1, limit: 10, totalPages: 1, total: 0 });
    const [userTransactions, setUserTransactions] = useState([]);
    const [orgTransactions, setOrgTransactions] = useState([]);
    
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [proofFile, setProofFile] = useState(null);
    const [approveNote, setApproveNote] = useState("");
    const [selectedPreviewImage, setSelectedPreviewImage] = useState(null);

    const [showRejectModal, setShowRejectModal] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [rejectReason, setRejectReason] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    
    const location = useLocation();

    useEffect(() => {
        if (location.state?.selectedWithdrawal) {
            setMainTab("withdrawals");
            setActiveTab(location.state.selectedWithdrawal.status);
            
            if (location.state.openApproveModal) {
                setSelectedRequest(location.state.selectedWithdrawal);
                setShowApproveModal(true);
            }
            // Clear the state so it doesn't reopen on refresh
            window.history.replaceState({}, document.title);
        }
    }, [location.state]);

    const fetchStats = useCallback(async () => {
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
    }, []);

    const fetchWithdrawals = useCallback(async (page = 1, status = "pending") => {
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
    }, [pagination.limit]);

    const fetchUserTransactions = useCallback(async (page = 1) => {
        try {
            setLoading(true);
            const res = await adminService.getUserTransactions({ page, limit: pagination.limit });
            if (res.success) {
                setUserTransactions(res.data.transactions);
                setPagination(prev => ({ 
                    ...prev, 
                    page: res.data.pagination.page, 
                    totalPages: res.data.pagination.totalPages, 
                    total: res.data.pagination.total 
                }));
            }
        } catch (error) {
            toast.error("Lỗi lấy giao dịch người dùng");
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, [pagination.limit]);

    const fetchOrgTransactions = useCallback(async (page = 1) => {
        try {
            setLoading(true);
            const res = await adminService.getOrgTransactions({ page, limit: pagination.limit });
            if (res.success) {
                setOrgTransactions(res.data.transactions);
                setPagination(prev => ({ 
                    ...prev, 
                    page: res.data.pagination.page, 
                    totalPages: res.data.pagination.totalPages, 
                    total: res.data.pagination.total 
                }));
            }
        } catch (error) {
            toast.error("Lỗi lấy giao dịch ban tổ chức");
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, [pagination.limit]);


    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    useEffect(() => {
        if (mainTab === "withdrawals") {
            fetchWithdrawals(pagination.page, activeTab);
        } else if (mainTab === "user_transactions") {
            fetchUserTransactions(pagination.page);
        } else if (mainTab === "org_transactions") {
            fetchOrgTransactions(pagination.page);
        }
    }, [pagination.page, activeTab, mainTab, fetchWithdrawals, fetchUserTransactions, fetchOrgTransactions]);

    const handleMainTabChange = (tab) => {
        setMainTab(tab);
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const handleExport = async () => {
        try {
            toast.loading("Đang chuẩn bị dữ liệu...", { id: "export" });
            const res = await adminService.getWithdrawals({ page: 1, limit: 10000, status: activeTab });
            if (res.success) {
                const allData = res.data.withdrawals;
                const dataToExport = allData.map((item, index) => ({
                    "STT": index + 1,
                    "Mã giao dịch": item._id,
                    "Ngày tạo": formatDate(item.createdAt),
                    "Tổ chức": item.organizerId?.name || "Không rõ",
                    "Số tiền (VND)": item.amount,
                    "Ngân hàng": item.bankAccount?.bankName,
                    "Số tài khoản": item.bankAccount?.accountNumber,
                    "Chủ tài khoản": item.bankAccount?.accountHolder,
                    "Trạng thái": item.status === "pending" ? "Chờ duyệt" : item.status === "approved" ? "Đã duyệt" : "Từ chối",
                    "Ghi chú (Admin)": item.adminNote || "",
                }));
                exportToExcel(dataToExport, `Lich_su_rut_tien_${activeTab}`);
                toast.success("Xuất file thành công", { id: "export" });
            }
        } catch (error) {
            toast.error("Lỗi khi xuất file", { id: "export" });
            console.error(error);
        }
    };

    const handleApproveClick = (req) => {
        setSelectedRequest(req);
        setProofFile(null);
        setApproveNote("");
        setShowApproveModal(true);
    };

    const confirmApprove = async () => {
        if (!proofFile) {
            return toast.warning("Vui lòng tải lên ảnh chụp biên lai chuyển khoản");
        }
        
        try {
            setIsProcessing(true);
            toast.loading("Đang xử lý...", { id: "approveProcess" });
            
            const formData = new FormData();
            formData.append("proofImage", proofFile);
            if (approveNote) {
                formData.append("adminNote", approveNote);
            }

            const res = await adminService.approveWithdrawal(selectedRequest._id, formData);
            if (res.success) {
                toast.success("Duyệt yêu cầu thành công!", { id: "approveProcess" });
                setShowApproveModal(false);
                fetchWithdrawals(pagination.page, activeTab);
                fetchStats();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi duyệt yêu cầu", { id: "approveProcess" });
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
            toast.loading("Đang xử lý...", { id: "rejectProcess" });
            const res = await adminService.rejectWithdrawal(selectedRequest._id, rejectReason);
            if (res.success) {
                toast.success("Đã từ chối và hoàn tiền thành công!", { id: "rejectProcess" });
                setShowRejectModal(false);
                fetchWithdrawals(pagination.page, activeTab);
                fetchStats();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi từ chối yêu cầu", { id: "rejectProcess" });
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
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
                        <Landmark className="w-8 h-8 text-[#1F7A54]" />
                        Quản lý Tài chính
                    </h1>
                    <p className="text-gray-500 mt-2">Duyệt yêu cầu rút tiền và quản lý dòng tiền của hệ thống.</p>
                </div>
                <button 
                    onClick={() => {
                        fetchStats();
                        if (mainTab === "withdrawals") fetchWithdrawals(pagination.page, activeTab);
                        if (mainTab === "user_transactions") fetchUserTransactions(pagination.page);
                        if (mainTab === "org_transactions") fetchOrgTransactions(pagination.page);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                >
                    <RefreshCcw className="w-4 h-4" /> Làm mới
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-amber-100 shadow-sm shadow-amber-500/5 relative overflow-hidden">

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

                <div className="bg-linear-to-br from-[#1F7A54]/10 to-emerald-50 rounded-2xl p-6 border border-[#1F7A54]/20">
                    <h4 className="font-bold text-[#1F7A54] flex items-center gap-2 mb-2">
                        Quy trình xử lý
                    </h4>
                    <p className="text-sm text-[#1F7A54]/80 leading-relaxed">
                        1. Kiểm tra yêu cầu rút tiền mới.<br/>
                        2. Sử dụng App ngân hàng để chuyển khoản thủ công cho tài khoản thụ hưởng tương ứng.<br/>
                        3. Sau khi chuyển khoản thành công, nhấn "Duyệt" và tải lên hóa đơn để hoàn tất quy trình.
                    </p>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
                <div className="border-b border-gray-100 flex flex-wrap gap-2 p-2">
                    {[
                        { id: "withdrawals", label: "Yêu cầu Rút tiền" },
                        { id: "user_transactions", label: "Giao dịch Người dùng" },
                        { id: "org_transactions", label: "Giao dịch Ban tổ chức" }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => handleMainTabChange(tab.id)}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                                mainTab === tab.id
                                ? "bg-[#1F7A54] text-white shadow-sm"
                                : "text-gray-600 hover:bg-gray-100"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {mainTab === "withdrawals" && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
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
                
                <div className="p-4 border-b border-gray-100 flex justify-end">
                    <button 
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors shadow-sm whitespace-nowrap"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        Xuất Excel
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Ngày tạo</th>
                                <th className="px-6 py-4 font-semibold">Người dùng</th>
                                <th className="px-6 py-4 font-semibold text-right">Số tiền</th>
                                <th className="px-6 py-4 font-semibold">Thông tin nhận tiền</th>
                                <th className="px-6 py-4 font-semibold text-center">Trạng thái</th>
                                {activeTab === "pending" && <th className="px-6 py-4 font-semibold text-right">Thao tác</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={activeTab === "pending" ? 6 : 5} className="px-6 py-12 text-center">
                                        <LoadingSpinner />
                                    </td>
                                </tr>
                            ) : withdrawals.length === 0 ? (
                                <tr>
                                    <td colSpan={activeTab === "pending" ? 6 : 5} className="px-6 py-12 text-center text-gray-500">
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
                                                <span className="font-semibold text-gray-900">
                                                    {req.orgId?.name || req.userId?.full_name || "N/A"}
                                                </span>
                                                <span className="text-xs text-gray-500">
                                                    {req.orgId?.email || req.userId?.email}
                                                </span>
                                                {req.orgId && (
                                                    <span className="mt-1 inline-flex w-fit items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-600">Ban tổ chức</span>
                                                )}
                                                {!req.orgId && req.userId && (
                                                    <span className="mt-1 inline-flex w-fit items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600">Người dùng</span>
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
                                            {req.status === "approved" && req.proofImageUrl && (
                                                <button 
                                                    onClick={() => setSelectedPreviewImage(req.proofImageUrl)}
                                                    className="block mt-2 mx-auto text-xs text-blue-600 hover:underline"
                                                >
                                                    Xem biên lai
                                                </button>
                                            )}
                                        </td>
                                        {activeTab === "pending" && (
                                            <td className="px-6 py-4 text-right">
                                                {req.status === "pending" && (
                                                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button 
                                                            disabled={isProcessing}
                                                            onClick={() => handleApproveClick(req)}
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
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                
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
            )}

            {mainTab === "user_transactions" && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-100">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Thời gian</th>
                                    <th className="px-6 py-4 font-semibold">Người dùng</th>
                                    <th className="px-6 py-4 font-semibold">Loại GD</th>
                                    <th className="px-6 py-4 font-semibold text-right">Số tiền</th>
                                    <th className="px-6 py-4 font-semibold">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center">
                                            <LoadingSpinner />
                                        </td>
                                    </tr>
                                ) : userTransactions.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                                            Không có giao dịch nào.
                                        </td>
                                    </tr>
                                ) : (
                                    userTransactions.map((tx) => (
                                        <tr key={tx._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                                                {formatDate(tx.createdAt)}
                                            </td>
                                            <td className="px-6 py-4 font-medium text-gray-900">
                                                {tx.userId?.full_name || "N/A"}
                                            </td>
                                            <td className="px-6 py-4">
                                                {TX_TYPE_MAP[tx.type] || tx.type}
                                            </td>
                                            <td className="px-6 py-4 text-right font-semibold text-[#1F7A54]">
                                                {formatCurrency(tx.amount)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                                    tx.status === "completed" || tx.status === "success" ? "bg-green-100 text-green-700" :
                                                    tx.status === "pending" ? "bg-yellow-100 text-yellow-700" :
                                                    "bg-red-100 text-red-700"
                                                }`}>
                                                    {TX_STATUS_MAP[tx.status] || tx.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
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
            )}

            {mainTab === "org_transactions" && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-100">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Thời gian</th>
                                    <th className="px-6 py-4 font-semibold">Ban tổ chức</th>
                                    <th className="px-6 py-4 font-semibold">Loại GD</th>
                                    <th className="px-6 py-4 font-semibold text-right">Số tiền</th>
                                    <th className="px-6 py-4 font-semibold">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center">
                                            <LoadingSpinner />
                                        </td>
                                    </tr>
                                ) : orgTransactions.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                                            Không có giao dịch nào.
                                        </td>
                                    </tr>
                                ) : (
                                    orgTransactions.map((tx) => (
                                        <tr key={tx._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                                                {formatDate(tx.createdAt)}
                                            </td>
                                            <td className="px-6 py-4 font-medium text-gray-900">
                                                {tx.orgId?.name || "N/A"}
                                            </td>
                                            <td className="px-6 py-4">
                                                {TX_TYPE_MAP[tx.type] || tx.type}
                                            </td>
                                            <td className="px-6 py-4 text-right font-semibold text-[#1F7A54]">
                                                {formatCurrency(tx.amount)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                                    tx.status === "completed" || tx.status === "success" ? "bg-green-100 text-green-700" :
                                                    tx.status === "pending" ? "bg-yellow-100 text-yellow-700" :
                                                    "bg-red-100 text-red-700"
                                                }`}>
                                                    {TX_STATUS_MAP[tx.status] || tx.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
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
            )}
            {showApproveModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scale-in">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-gray-900">Duyệt lệnh rút tiền</h3>
                            <button 
                                onClick={() => setShowApproveModal(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <XCircle className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg text-sm flex gap-2">
                                <AlertCircle className="w-5 h-5 shrink-0" />
                                <p>Vui lòng chuyển khoản số tiền <strong>{formatCurrency(selectedRequest?.amount)}</strong> đến tài khoản của người dùng trước khi duyệt.</p>
                            </div>
                            
                            {/* Thông tin ngân hàng & QR Code */}
                            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                <h4 className="font-semibold text-gray-800 mb-3 text-sm">Thông tin nhận tiền:</h4>
                                <div className="flex flex-col md:flex-row gap-6 items-center">
                                    <div className="flex-1 space-y-2 text-sm w-full">
                                        <div className="flex justify-between border-b border-gray-200 pb-2">
                                            <span className="text-gray-500">Ngân hàng:</span>
                                            <span className="font-medium text-gray-900">{selectedRequest?.bankName}</span>
                                        </div>
                                        <div className="flex justify-between border-b border-gray-200 pb-2">
                                            <span className="text-gray-500">Số tài khoản:</span>
                                            <span className="font-bold text-[#1F7A54]">{selectedRequest?.accountNumber}</span>
                                        </div>
                                        <div className="flex justify-between border-b border-gray-200 pb-2">
                                            <span className="text-gray-500">Chủ tài khoản:</span>
                                            <span className="font-medium text-gray-900 uppercase">{selectedRequest?.accountName}</span>
                                        </div>
                                        <div className="flex justify-between pb-1">
                                            <span className="text-gray-500">Số tiền:</span>
                                            <span className="font-bold text-red-600">{formatCurrency(selectedRequest?.amount)}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="shrink-0 bg-white p-2 rounded-lg border border-gray-200 shadow-sm flex flex-col items-center">
                                        {selectedRequest?.bankName && selectedRequest?.accountNumber ? (
                                            <>
                                                <img 
                                                    src={`https://img.vietqr.io/image/${getVietQRBankId(selectedRequest.bankName)}-${encodeURIComponent(selectedRequest.accountNumber.trim())}-compact2.png?amount=${selectedRequest.amount || 0}&addInfo=${encodeURIComponent(`Thanh toan rut tien ${selectedRequest._id || ""}`)}&accountName=${encodeURIComponent((selectedRequest.accountName || "").trim())}`}
                                                    alt="QR Code thanh toán"
                                                    className="w-36 h-36 object-contain"
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.style.display = 'none';
                                                        if (e.target.nextElementSibling) {
                                                            e.target.nextElementSibling.innerHTML = '<span class="text-red-500 font-medium">Ngân hàng không hợp lệ</span>';
                                                        }
                                                    }}
                                                />
                                                <p className="text-[10px] text-center text-gray-500 mt-1">Quét mã VietQR</p>
                                            </>
                                        ) : (
                                            <div className="w-36 h-36 flex items-center justify-center bg-gray-100 text-gray-400 text-xs text-center p-2 rounded">
                                                Không có thông tin tạo mã QR
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ảnh biên lai (Bắt buộc) *</label>
                                {!proofFile ? (
                                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg">
                                        <div className="space-y-1 text-center">
                                            <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                                                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                            <div className="flex text-sm text-gray-600 justify-center">
                                                <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-[#1F7A54] hover:text-[#186042] focus-within:outline-none">
                                                    <span>Tải ảnh lên</span>
                                                    <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="image/*" onChange={(e) => setProofFile(e.target.files[0])} />
                                                </label>
                                            </div>
                                            <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-2 flex flex-col items-center border border-gray-200 rounded-lg p-4 bg-gray-50 relative">
                                        <button 
                                            onClick={() => setProofFile(null)}
                                            className="absolute top-2 right-2 bg-white rounded-full p-1 shadow-sm text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                                            title="Xóa ảnh"
                                        >
                                            <XCircle className="w-5 h-5" />
                                        </button>
                                        <img src={URL.createObjectURL(proofFile)} alt="Preview" className="h-40 w-auto rounded object-contain shadow-sm bg-white" />
                                        <p className="mt-3 text-xs text-green-600 font-medium break-all max-w-full text-center">Đã chọn: {proofFile.name}</p>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú (Tuỳ chọn)</label>
                                <textarea 
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1F7A54] outline-none resize-none"
                                    rows="2"
                                    placeholder="Nội dung chuyển khoản..."
                                    value={approveNote}
                                    onChange={(e) => setApproveNote(e.target.value)}
                                ></textarea>
                            </div>
                        </div>
                        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 rounded-b-2xl">
                            <button 
                                onClick={() => setShowApproveModal(false)}
                                className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                            >
                                Hủy
                            </button>
                            <button 
                                onClick={confirmApprove}
                                disabled={isProcessing}
                                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium disabled:opacity-50"
                            >
                                {isProcessing ? "Đang xử lý..." : "Xác nhận đã chuyển khoản"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showRejectModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scale-in">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-gray-900">Từ chối lệnh rút tiền</h3>
                            <button 
                                onClick={() => setShowRejectModal(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <XCircle className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-6">
                            <div className="bg-red-50 text-red-800 p-3 rounded-lg text-sm mb-4">
                                Tiền sẽ được tự động hoàn lại vào ví của người dùng sau khi bạn từ chối.
                            </div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Lý do từ chối *</label>
                            <textarea 
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none resize-none transition-shadow"
                                rows="3"
                                placeholder="Ví dụ: Thông tin tài khoản không hợp lệ..."
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                autoFocus
                            ></textarea>
                        </div>
                        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 rounded-b-2xl">
                            <button 
                                onClick={() => setShowRejectModal(false)}
                                className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                            >
                                Hủy
                            </button>
                            <button 
                                onClick={confirmReject}
                                disabled={isProcessing}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50"
                            >
                                {isProcessing ? "Đang xử lý..." : "Xác nhận từ chối"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {selectedPreviewImage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in" onClick={() => setSelectedPreviewImage(null)}>
                    <div className="relative max-w-4xl max-h-[90vh] w-full flex justify-center" onClick={(e) => e.stopPropagation()}>
                        <button 
                            onClick={() => setSelectedPreviewImage(null)}
                            className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors bg-black/50 rounded-full p-1"
                        >
                            <XCircle className="w-8 h-8" />
                        </button>
                        <img 
                            src={selectedPreviewImage} 
                            alt="Biên lai chuyển khoản" 
                            className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default FinanceManagement;
