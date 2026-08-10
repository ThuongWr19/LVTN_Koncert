import React, { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { DollarSign, CreditCard, Clock, CheckCircle, Upload, Plus, AlertCircle, FileText, X } from "lucide-react";
import organizerService from "../../services/organizerService";
import toast from "react-hot-toast";
import { formatCurrency, formatDate } from "../../utils/formatters";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import { exportToExcel } from "../../utils/excelUtils";
import Modal from "../../components/common/Modal";
import Button from "../../components/common/Button";

const getTransactionTypeLabel = (type) => {
    const labels = {
        ticket_sale: "Bán vé",
        withdrawal: "Rút tiền",
        refund: "Hoàn tiền vé",
        escrow_release: "Giải ngân",
        refund_event_cancelled: "Hoàn tiền huỷ sự kiện",
        platform_fee: "Phí nền tảng",
        event_deposit: "Cọc sự kiện",
        deposit_refund: "Hoàn cọc",
        topup: "Nạp tiền",
        mock_topup: "Nạp tiền (Test)",
    };
    return labels[type] || type;
};

const getTransactionAmountClass = (type) => {
    const positiveTypes = ["ticket_sale", "escrow_release", "topup", "mock_topup", "deposit_refund"];
    return positiveTypes.includes(type) ? "text-green-600" : "text-red-600";
};

const getTransactionAmountPrefix = (type) => {
    const positiveTypes = ["ticket_sale", "escrow_release", "topup", "mock_topup", "deposit_refund"];
    return positiveTypes.includes(type) ? "+" : "";
};

const FinancePage = () => {
    const { orgRole, isLoadingOrg } = useOutletContext();
    const [loading, setLoading] = useState(true);
    const [walletData, setWalletData] = useState(null);
    const [withdrawals, setWithdrawals] = useState([]);
    const [activeTab, setActiveTab] = useState("eventRevenues"); // 'eventRevenues', 'withdrawals', or 'transactions'

    const [transactions, setTransactions] = useState([]);
    const [txPage, setTxPage] = useState(1);
    const [txLimit, setTxLimit] = useState(10);
    const [txTypeFilter, setTxTypeFilter] = useState("");
    const [txTotalPages, setTxTotalPages] = useState(1);
    const [isLoadingTx, setIsLoadingTx] = useState(false);

    const [isBankModalOpen, setIsBankModalOpen] = useState(false);
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [isProofModalOpen, setIsProofModalOpen] = useState(false);
    const [proofImage, setProofImage] = useState("");

    const [bankForm, setBankForm] = useState({ bankName: "", accountNumber: "", accountHolder: "" });
    const [selectedEventWithdraw, setSelectedEventWithdraw] = useState(null);
    const [withdrawAmount, setWithdrawAmount] = useState("");

    const [isTopupModalOpen, setIsTopupModalOpen] = useState(false);
    const [topupAmount, setTopupAmount] = useState(500000);
    const [topupData, setTopupData] = useState(null);

    const fetchFinanceData = useCallback(async () => {
        try {
            setLoading(true);
            const [walletRes, withdrawalsRes] = await Promise.all([
                organizerService.getWalletInfo(),
                organizerService.getWithdrawalRequests(),
            ]);

            if (walletRes.data.success) {
                setWalletData(walletRes.data.data);
                if (walletRes.data.data.bankAccountInfo) {
                    setBankForm(walletRes.data.data.bankAccountInfo);
                }
            }
            if (withdrawalsRes.data.success) {
                setWithdrawals(withdrawalsRes.data.data.requests);
            }
        } catch (error) {
            console.error(error);
            toast.error("Không thể tải dữ liệu tài chính");
        } finally {
            setLoading(false);
        }
    }, []);

    const handleExport = async () => {
        try {
            if (activeTab === "eventRevenues") {
                if (!walletData?.eventRevenues || walletData.eventRevenues.length === 0) return toast.warning("Không có dữ liệu để xuất");
                const dataToExport = walletData.eventRevenues.map((item, index) => ({
                    "STT": index + 1,
                    "Tên sự kiện": item.eventName,
                    "Tổng doanh thu": item.totalRevenue,
                    "Đã rút": item.withdrawn,
                    "Có thể rút": item.availableToWithdraw
                }));
                exportToExcel(dataToExport, "Doanh_thu_su_kien");
                toast.success("Xuất file thành công");
            } else if (activeTab === "withdrawals") {
                if (!withdrawals || withdrawals.length === 0) return toast.warning("Không có dữ liệu để xuất");
                const dataToExport = withdrawals.map((item, index) => ({
                    "STT": index + 1,
                    "Thời gian": formatDate(item.createdAt),
                    "Sự kiện": item.eventId?.name || "Tất cả",
                    "Số tiền rút": item.amount,
                    "Ngân hàng nhận": item.bankAccount?.bankName,
                    "Số tài khoản": item.bankAccount?.accountNumber,
                    "Trạng thái": item.status === "pending" ? "Chờ xử lý" : item.status === "approved" ? "Thành công" : "Bị từ chối",
                    "Ghi chú (Admin)": item.adminNote || ""
                }));
                exportToExcel(dataToExport, "Lich_su_rut_tien");
                toast.success("Xuất file thành công");
            } else if (activeTab === "transactions") {
                toast.loading("Đang chuẩn bị dữ liệu...", { id: "export" });
                const res = await organizerService.getWalletTransactions({ page: 1, limit: 10000, type: txTypeFilter || undefined });
                if (res.data.success) {
                    const allTx = res.data.data.transactions;
                    const dataToExport = allTx.map((item, index) => ({
                        "STT": index + 1,
                        "Mã giao dịch": item._id,
                        "Ngày giờ": formatDate(item.createdAt),
                        "Loại giao dịch": getTransactionTypeLabel(item.type),
                        "Mô tả": item.description,
                        "Sự kiện": item.eventId?.name || "Không có",
                        "Biến động số dư": (getTransactionAmountPrefix(item.type) === "+" ? "+" : "-") + item.amount
                    }));
                    exportToExcel(dataToExport, "Lich_su_giao_dich");
                    toast.success("Xuất file thành công", { id: "export" });
                }
            }
        } catch (error) {
            toast.error("Lỗi khi xuất file", { id: "export" });
            console.error(error);
        }
    };

    useEffect(() => {
        if (!isLoadingOrg && orgRole === "owner") {
            fetchFinanceData();
        }
    }, [isLoadingOrg, orgRole, fetchFinanceData]);

    const fetchTransactions = useCallback(async (page, limit, type) => {
        try {
            setIsLoadingTx(true);
            const res = await organizerService.getWalletTransactions({ page, limit, type: type || undefined });
            if (res.data.success) {
                setTransactions(res.data.data.transactions);
                setTxTotalPages(res.data.data.pagination.totalPages);
            }
        } catch (error) {
            console.error("Error fetching transactions", error);
            toast.error("Không thể tải lịch sử giao dịch");
        } finally {
            setIsLoadingTx(false);
        }
    }, []);

    useEffect(() => {
        if (!isLoadingOrg && orgRole === "owner" && activeTab === "transactions") {
            fetchTransactions(txPage, txLimit, txTypeFilter);
        }
    }, [isLoadingOrg, orgRole, activeTab, txPage, txLimit, txTypeFilter, fetchTransactions]);

    const handleUpdateBank = async (e) => {
        e.preventDefault();
        try {
            const res = await organizerService.updateBankInfo(bankForm);
            if (res.data.success) {
                toast.success("Cập nhật thông tin ngân hàng thành công");
                setIsBankModalOpen(false);
                fetchFinanceData();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi cập nhật ngân hàng");
        }
    };

    const handleWithdraw = async (e) => {
        e.preventDefault();

        const amount = Number(withdrawAmount);
        if (isNaN(amount) || amount <= 0 || !Number.isInteger(amount)) {
            toast.error("Số tiền rút không hợp lệ (phải là số nguyên dương)");
            return;
        }

        if (amount < 100000) {
            toast.error("Số tiền rút tối thiểu là 100,000đ");
            return;
        }

        if (amount > (walletData?.walletBalance || 0)) {
            toast.error("Số tiền rút vượt quá số dư khả dụng");
            return;
        }

        try {
            const res = await organizerService.createWithdrawalRequest({ amount });
            if (res.data.success) {
                toast.success("Đã gửi yêu cầu rút tiền thành công");
                setIsWithdrawModalOpen(false);
                setWithdrawAmount("");
                fetchFinanceData();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi tạo yêu cầu rút tiền");
        }
    };

    const handleTopupSubmit = async (e) => {
        e.preventDefault();
        if (topupAmount < 10000) {
            toast.error("Số tiền nạp tối thiểu là 10,000đ");
            return;
        }
        try {
            const res = await organizerService.createTopupRequest(topupAmount);
            if (res.data.success) {
                setTopupData(res.data.data);
                toast.success(res.data.message);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi tạo yêu cầu nạp tiền");
        }
    };

    const handleCloseTopupModal = useCallback(() => {
        setIsTopupModalOpen(false);
        setTopupData(null);
        setTopupAmount(500000);
        fetchFinanceData();
    }, [fetchFinanceData]);

    useEffect(() => {
        let interval;
        if (isTopupModalOpen && topupData?.topupRequest?._id) {
            interval = setInterval(async () => {
                try {
                    const res = await organizerService.getTopupStatus(topupData.topupRequest._id);
                    if (res.data.success && res.data.data.status === "success") {
                        toast.success("Đã nạp tiền thành công!");
                        handleCloseTopupModal();
                    }
                } catch (error) {
                    console.error("Error checking topup status", error);
                }
            }, 3000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [isTopupModalOpen, topupData, handleCloseTopupModal]);

    const viewProof = (url) => {
        setProofImage(url);
        setIsProofModalOpen(true);
    };

    if (isLoadingOrg) return <LoadingSpinner />;

    if (orgRole !== "owner") {
        return (
            <div className="flex flex-col items-center justify-center h-full space-y-4 bg-gray-50">
                <AlertCircle className="w-16 h-16 text-red-500" />
                <h2 className="text-2xl font-bold text-gray-800">Không có quyền truy cập</h2>
                <p className="text-gray-500">Chỉ Chủ sở hữu (Owner) mới được phép truy cập trang Quản lý Tài chính.</p>
            </div>
        );
    }

    if (loading) return <LoadingSpinner />;

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 h-full overflow-y-auto">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Quản lý tài chính</h2>
                    <p className="text-gray-500 mt-1">Theo dõi doanh thu, số dư và yêu cầu rút tiền</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setIsTopupModalOpen(true)}
                        className="px-4 py-2 border border-blue-300 bg-blue-50 text-blue-700 rounded-lg font-medium hover:bg-blue-100 transition-colors flex items-center gap-2 shadow-sm"
                        title="Nạp tiền vào ví qua mã QR"
                    >
                        <DollarSign className="w-5 h-5" />
                        Nạp tiền vào ví
                    </button>
                    <button
                        onClick={() => setIsBankModalOpen(true)}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
                    >
                        <CreditCard className="w-5 h-5" />
                        Cấu hình ngân hàng
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-3 text-gray-500 mb-2">
                            <span className="font-medium">Số dư khả dụng</span>
                        </div>
                        <h3 className="text-3xl font-bold text-gray-900">
                            {formatCurrency(walletData?.walletBalance || 0)}
                        </h3>
                    </div>
                    <button
                        onClick={() => {
                            setWithdrawAmount("");
                            setIsWithdrawModalOpen(true);
                        }}
                        className="mt-4 px-4 py-2 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#186042] transition-colors w-fit shadow-sm"
                    >
                        Rút tiền mặt
                    </button>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-3 text-gray-500 mb-2">
                        <span className="font-medium">Đang chờ xử lý</span>
                    </div>
                    <h3 className="text-3xl font-bold text-gray-900">
                        {formatCurrency(walletData?.pendingAmount || 0)}
                    </h3>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-3 text-gray-500 mb-2">
                        <span className="font-medium">Đã rút thành công</span>
                    </div>
                    <h3 className="text-3xl font-bold text-gray-900">
                        {formatCurrency(walletData?.totalWithdrawn || 0)}
                    </h3>
                </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-12">
                <div className="border-b border-gray-200 flex">
                    <button
                        className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === "eventRevenues" ? "border-b-2 border-[#1F7A54] text-[#1F7A54]" : "text-gray-500 hover:text-gray-700"}`}
                        onClick={() => setActiveTab("eventRevenues")}
                    >
                        Doanh thu theo sự kiện
                    </button>
                    <button
                        className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === "withdrawals" ? "border-b-2 border-[#1F7A54] text-[#1F7A54]" : "text-gray-500 hover:text-gray-700"}`}
                        onClick={() => setActiveTab("withdrawals")}
                    >
                        Lịch sử rút tiền
                    </button>
                    <button
                        className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === "transactions" ? "border-b-2 border-[#1F7A54] text-[#1F7A54]" : "text-gray-500 hover:text-gray-700"}`}
                        onClick={() => setActiveTab("transactions")}
                    >
                        Lịch sử giao dịch
                    </button>
                    
                    <div className="ml-auto p-2">
                        <button 
                            onClick={handleExport}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors shadow-sm whitespace-nowrap"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Xuất Excel
                        </button>
                    </div>
                </div>

                <div className="p-0">
                    {activeTab === "eventRevenues" && (
                        <div className="overflow-x-auto">
                            <div className="p-4 bg-blue-50 border-b border-blue-100 flex items-start gap-3">
                                <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                                <div className="text-sm text-blue-800">
                                    <p className="font-semibold mb-1">Chính sách đối soát và rút tiền</p>
                                    <p>
                                        Doanh thu bán vé sẽ được hệ thống tạm giữ để đảm bảo an toàn.{" "}
                                        <strong>Sau 14 ngày kể từ khi sự kiện kết thúc thành công</strong> và không có
                                        khiếu nại, tiền mới được giải phóng thành "Có thể rút".
                                    </p>
                                </div>
                            </div>
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">Sự kiện</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">
                                            Tổng doanh thu
                                        </th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">
                                            Đang tạm giữ
                                        </th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">
                                            Đã giải ngân
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {walletData?.eventRevenues?.length > 0 ? (
                                        walletData.eventRevenues.map((ev) => (
                                            <tr
                                                key={ev.event._id}
                                                className="border-b border-gray-100 hover:bg-gray-50"
                                            >
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <img
                                                            src={ev.event.imageUrl}
                                                            alt={ev.event.name}
                                                            className="w-10 h-10 rounded-lg object-cover"
                                                        />
                                                        <div>
                                                            <div className="text-sm font-medium text-gray-900">
                                                                {ev.event.name}
                                                            </div>
                                                            <div className="text-xs text-gray-500">
                                                                {formatDate(ev.event.startDate)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm font-bold text-gray-900 text-right">
                                                    {formatCurrency(ev.totalRevenue)}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-600 text-right">
                                                    {formatCurrency(ev.escrowBalance)}
                                                </td>
                                                <td className="px-6 py-4 text-sm font-bold text-[#1F7A54] text-right">
                                                    {formatCurrency(ev.releasedAmount)}
                                                </td>
                                                
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                                Chưa có dữ liệu doanh thu sự kiện
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === "withdrawals" && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">Thời gian</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">
                                            Số tiền rút
                                        </th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                                            Ngân hàng nhận
                                        </th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">Trạng thái</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">
                                            Biên lai
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {withdrawals?.length > 0 ? (
                                        withdrawals.map((req) => (
                                            <tr key={req._id} className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-4 text-sm text-gray-600">
                                                    {formatDate(req.createdAt)}
                                                </td>
                                                <td className="px-6 py-4 text-sm font-bold text-gray-900 text-right">
                                                    {formatCurrency(req.amount)}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-700">
                                                    <div className="font-medium">{req.bankName}</div>
                                                    <div className="text-xs text-gray-500">
                                                        {req.accountNumber} - {req.accountName}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm">
                                                    {req.status === "approved" && (
                                                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                                                            Đã duyệt
                                                        </span>
                                                    )}
                                                    {req.status === "pending" && (
                                                        <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                                                            Đang xử lý
                                                        </span>
                                                    )}
                                                    {req.status === "rejected" && (
                                                        <div className="flex flex-col gap-1 w-fit">
                                                            <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                                                                Từ chối
                                                            </span>
                                                            <span
                                                                className="text-xs text-red-500"
                                                                title={req.adminNote}
                                                            >
                                                                Lý do: {req.adminNote}
                                                            </span>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-right">
                                                    {req.proofImageUrl ? (
                                                        <button
                                                            onClick={() => viewProof(req.proofImageUrl)}
                                                            className="text-[#1F7A54] hover:underline flex items-center justify-end gap-1 ml-auto"
                                                        >
                                                            <FileText className="w-4 h-4" /> Xem
                                                        </button>
                                                    ) : (
                                                        <span className="text-gray-400">-</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                                Chưa có yêu cầu rút tiền nào
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === "transactions" && (
                        <div className="overflow-x-auto flex flex-col min-h-100">
                            <div className="p-4 bg-white flex justify-between items-center border-b border-gray-200">
                                <h3 className="font-medium text-gray-800">Lịch sử giao dịch</h3>
                                <select
                                    className="px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:border-[#1F7A54]"
                                    value={txTypeFilter}
                                    onChange={(e) => {
                                        setTxTypeFilter(e.target.value);
                                        setTxPage(1);
                                    }}
                                >
                                    <option value="">Tất cả giao dịch</option>
                                    <option value="topup">Nạp tiền</option>
                                    <option value="withdrawal">Rút tiền</option>
                                    <option value="ticket_sale">Bán vé</option>
                                    <option value="escrow_release">Giải ngân</option>
                                    <option value="event_deposit">Cọc sự kiện</option>
                                </select>
                            </div>

                            {isLoadingTx ? (
                                <div className="flex-1 flex justify-center items-center py-12">
                                    <LoadingSpinner />
                                </div>
                            ) : (
                                <>
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-gray-50 border-b border-gray-200">
                                                <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                                                    Mã GD / Ngày
                                                </th>
                                                <th className="px-2 py-4 text-sm font-semibold text-gray-600">
                                                    Loại giao dịch
                                                </th>
                                                <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                                                    Số tiền
                                                </th>
                                                <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                                                    Trạng thái
                                                </th>
                                                <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                                                    Nội dung
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {transactions?.length > 0 ? (
                                                transactions.map((tx) => (
                                                    <tr
                                                        key={tx._id}
                                                        className="border-b border-gray-100 hover:bg-gray-50"
                                                    >
                                                        <td className="px-6 py-4">
                                                            <div
                                                                className="text-xs font-mono text-gray-500 mb-1"
                                                                title={tx._id}
                                                            >
                                                                #{tx._id.slice(-6).toUpperCase()}
                                                            </div>
                                                            <div className="text-sm text-gray-900">
                                                                {formatDate(tx.createdAt)}
                                                            </div>
                                                        </td>
                                                        <td className="px-2 py-4 text-sm font-medium text-gray-700">
                                                            {getTransactionTypeLabel(tx.type)}
                                                        </td>
                                                        <td
                                                            className={`px-6 py-4 text-sm font-bold ${getTransactionAmountClass(tx.type)}`}
                                                        >
                                                            {getTransactionAmountPrefix(tx.type)}
                                                            {formatCurrency(tx.amount)}
                                                        </td>
                                                        <td className="px-6 py-4 text-sm">
                                                            {tx.status === "success" && (
                                                                <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                                                                    Thành công
                                                                </span>
                                                            )}
                                                            {tx.status === "pending" && (
                                                                <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                                                                    Đang xử lý
                                                                </span>
                                                            )}
                                                            {tx.status === "failed" && (
                                                                <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                                                                    Thất bại
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td
                                                            className="px-6 py-4 text-sm text-gray-600 max-w-xs"
                                                            title={tx.description}
                                                        >
                                                            {tx.description || "-"}
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                                        Không tìm thấy giao dịch nào
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>

                                    {txTotalPages > 1 && (
                                        <div className="flex justify-between items-center px-6 py-4 border-t border-gray-200 mt-auto bg-gray-50">
                                            <button
                                                disabled={txPage === 1}
                                                onClick={() => setTxPage((p) => p - 1)}
                                                className="px-3 py-1.5 border border-gray-300 bg-white rounded text-sm disabled:opacity-50 hover:bg-gray-50 transition-colors"
                                            >
                                                Trang trước
                                            </button>
                                            <span className="text-sm text-gray-600">
                                                Trang {txPage} / {txTotalPages}
                                            </span>
                                            <button
                                                disabled={txPage >= txTotalPages}
                                                onClick={() => setTxPage((p) => p + 1)}
                                                className="px-3 py-1.5 border border-gray-300 bg-white rounded text-sm disabled:opacity-50 hover:bg-gray-50 transition-colors"
                                            >
                                                Trang sau
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <Modal
                isOpen={isBankModalOpen}
                onClose={() => setIsBankModalOpen(false)}
                title="Cấu hình tài khoản ngân hàng"
            >
                <form onSubmit={handleUpdateBank} className="space-y-4">
                    <div className="p-3 bg-blue-50 text-blue-700 rounded-lg text-sm flex gap-2">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        <p>
                            Thông tin này sẽ được sử dụng để Admin chuyển khoản khi bạn tạo yêu cầu rút tiền. Vui lòng
                            nhập chính xác.
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Tên ngân hàng (VD: Vietcombank)
                        </label>
                        <input
                            type="text"
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent outline-none"
                            value={bankForm.bankName || ""}
                            onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Số tài khoản</label>
                        <input
                            type="text"
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent outline-none"
                            value={bankForm.accountNumber || ""}
                            onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tên chủ tài khoản</label>
                        <input
                            type="text"
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent outline-none"
                            value={bankForm.accountHolder || ""}
                            onChange={(e) => setBankForm({ ...bankForm, accountHolder: e.target.value.toUpperCase() })}
                        />
                    </div>
                    <div className="flex justify-end gap-3 mt-6">
                        <button
                            type="button"
                            onClick={() => setIsBankModalOpen(false)}
                            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg hover:bg-[#186042]"
                        >
                            Lưu thông tin
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={isWithdrawModalOpen}
                onClose={() => setIsWithdrawModalOpen(false)}
                title="Tạo yêu cầu rút tiền"
            >
                {!walletData?.bankAccountInfo?.accountNumber ? (
                    <div className="text-center py-6">
                        <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-gray-900">Chưa cấu hình ngân hàng</h3>
                        <p className="text-gray-500 mt-2 mb-4">
                            Bạn cần cập nhật thông tin tài khoản ngân hàng trước khi có thể rút tiền.
                        </p>
                        <button
                            onClick={() => {
                                setIsWithdrawModalOpen(false);
                                setIsBankModalOpen(true);
                            }}
                            className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg hover:bg-[#186042]"
                        >
                            Cấu hình ngay
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleWithdraw} className="space-y-4">
                        <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex justify-between text-sm mb-4">
                                <span className="text-gray-500">Số dư khả dụng:</span>
                                <span className="font-bold text-[#1F7A54] text-xl">
                                    {formatCurrency(walletData?.walletBalance || 0)}
                                </span>
                            </div>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Số tiền cần rút (VNĐ)
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="number"
                                        required
                                        min="100000"
                                        step="1"
                                        value={withdrawAmount}
                                        onChange={(e) => setWithdrawAmount(e.target.value)}
                                        className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-[#1F7A54] focus:border-[#1F7A54]"
                                        placeholder="Tối thiểu 100,000đ"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setWithdrawAmount(walletData?.walletBalance || 0)}
                                        className="px-3 py-2 bg-blue-50 text-blue-600 text-sm font-medium border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
                                    >
                                        Rút tất cả
                                    </button>
                                </div>
                            </div>
                            <hr className="mb-4 border-gray-200" />
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Tài khoản nhận:</span>
                                <span className="font-medium text-gray-900 text-right">
                                    {walletData.bankAccountInfo.bankName}
                                    <br />
                                    {walletData.bankAccountInfo.accountNumber}
                                    <br />
                                    {walletData.bankAccountInfo.accountHolder}
                                </span>
                            </div>
                        </div>

                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 flex items-start gap-2">
                            <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                            <p className="text-sm text-yellow-700">
                                <span className="font-semibold">Khuyến nghị:</span> Nên rút từ 100.000đ trở lên để tối ưu thời gian xử lý giao dịch thủ công từ Ban quản trị. Lệnh rút của bạn sẽ được xử lý trong vòng 24-48h làm việc.
                            </p>
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                type="button"
                                onClick={() => setIsWithdrawModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg hover:bg-[#186042]"
                            >
                                Xác nhận rút
                            </button>
                        </div>
                    </form>
                )}
            </Modal>

            {isProofModalOpen && (
                <div className="fixed inset-0 z-99 bg-black bg-opacity-75 flex items-center justify-center p-4">
                    <div className="relative bg-white rounded-xl overflow-hidden max-w-3xl w-full">
                        <button
                            onClick={() => setIsProofModalOpen(false)}
                            className="absolute top-4 right-4 p-2 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70 transition-all z-10"
                        >
                            <X className="w-6 h-6" />
                        </button>
                        <div className="p-4 border-b border-gray-200">
                            <h3 className="font-bold text-lg">Biên lai chuyển khoản</h3>
                        </div>
                        <div className="p-4 flex justify-center bg-gray-100 min-h-100">
                            <img src={proofImage} alt="Proof" className="max-h-[70vh] object-contain" />
                        </div>
                    </div>
                </div>
            )}
            <Modal isOpen={isTopupModalOpen} onClose={handleCloseTopupModal} title="Nạp tiền vào ví">
                {!topupData ? (
                    <form onSubmit={handleTopupSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Số tiền cần nạp (VNĐ)
                            </label>
                            <input
                                type="number"
                                min="10000"
                                step="10000"
                                required
                                value={topupAmount}
                                onChange={(e) => setTopupAmount(Number(e.target.value))}
                                className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-[#1F7A54] focus:border-[#1F7A54]"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Tối thiểu 10,000đ. Hệ thống sẽ tạo mã QR để thanh toán.
                            </p>
                        </div>
                        <div className="flex justify-end gap-3 mt-6">
                            <Button type="button" variant="outline" onClick={handleCloseTopupModal}>
                                Hủy
                            </Button>
                            <Button type="submit" className="bg-[#1F7A54] hover:bg-[#186042] text-white">
                                Tạo mã QR nạp tiền
                            </Button>
                        </div>
                    </form>
                ) : (
                    <div className="flex flex-col items-center justify-center space-y-4">
                        <div className="text-center">
                            <h3 className="font-semibold text-lg text-gray-800">Quét mã QR để thanh toán</h3>
                            <p className="text-sm text-gray-500 mt-1">
                                Sử dụng ứng dụng ngân hàng hoặc ví điện tử để quét mã
                            </p>
                        </div>

                        <div className="p-4 bg-white border border-gray-200 rounded-xl shadow-sm">
                            <img
                                src={`https://qr.sepay.vn/img?acc=${topupData.sepayAccount}&bank=${topupData.sepayBank}&amount=${topupData.topupRequest.amount}&des=${topupData.sepayBank === 'VietinBank' ? 'SEVQR' : ''}${topupData.topupRequest.paymentCode}`}
                                alt="VietQR"
                                className="w-64 h-64 object-contain"
                            />
                        </div>

                        <div className="bg-blue-50 text-blue-800 p-4 rounded-lg text-sm w-full space-y-2 border border-blue-100">
                            <p>
                                <strong>Số tiền:</strong> {formatCurrency(topupData.topupRequest.amount)}
                            </p>
                            <p>
                                <strong>Nội dung CK:</strong>{" "}
                                <span className="font-mono bg-blue-100 px-1 py-0.5 rounded text-blue-900 font-bold">
                                    {topupData.topupRequest.paymentCode}
                                </span>
                            </p>
                            <p className="text-xs text-blue-600 mt-2 italic">
                                * Nếu bạn tự chuyển khoản thủ công, vui lòng nhập chính xác nội dung chuyển khoản ở trên
                                để hệ thống tự động nhận diện.
                            </p>
                        </div>

                        <Button
                            onClick={handleCloseTopupModal}
                            className="w-full mt-4 bg-[#1F7A54] hover:bg-[#186042] text-white"
                        >
                            Hủy / Đóng
                        </Button>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default FinancePage;
