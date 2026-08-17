import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import {
    Ticket,
    Search,
    RefreshCw,
    XCircle,
    CheckCircle2,
    Clock,
    DollarSign,
    Percent,
    Save,
    Settings,
    X,
    Eye,
    ShoppingCart
} from "lucide-react";
import { adminService } from "../../services/adminService";
import { formatCurrency, formatDate } from "../../utils/formatters";
import ConfirmModal from "../../components/common/ConfirmModal";

export default function ResaleManagementPage() {
    const [mainTab, setMainTab] = useState("transfers"); // 'transfers' or 'orders'

    const [transfers, setTransfers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [totalTransfers, setTotalTransfers] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [statusFilter, setStatusFilter] = useState("pending");
    
    const [orders, setOrders] = useState([]);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [ordersPage, setOrdersPage] = useState(1);
    const [totalOrdersPages, setTotalOrdersPages] = useState(1);
    
    // Fee config
    const [resaleFee, setResaleFee] = useState(null);
    const [feeValue, setFeeValue] = useState("");
    const [feeType, setFeeType] = useState("percentage");
    const [savingFee, setSavingFee] = useState(false);

    // Modals
    const [selectedTransfer, setSelectedTransfer] = useState(null);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState("");

    const fetchTransfers = useCallback(async () => {
        try {
            setLoading(true);
            const res = await adminService.getResaleTransfers({
                page,
                limit: 10,
                status: statusFilter !== "all" ? statusFilter : "",
            });
            if (res.success) {
                setTransfers(res.data);
                setTotalTransfers(res.pagination.total);
                setTotalPages(res.pagination.totalPages);
            }
        } catch (error) {
            toast.error("Lỗi tải danh sách giao dịch");
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter]);

    const fetchOrders = useCallback(async () => {
        try {
            setOrdersLoading(true);
            const res = await adminService.getResaleOrders({
                page: ordersPage,
                limit: 10,
            });
            if (res.success) {
                setOrders(res.data);
                setTotalOrdersPages(res.pagination.totalPages);
            }
        } catch (error) {
            toast.error("Lỗi tải danh sách đơn hàng");
        } finally {
            setOrdersLoading(false);
        }
    }, [ordersPage]);

    const fetchFeeConfig = useCallback(async () => {
        try {
            const res = await adminService.getPlatformFees();
            if (res && res.success && res.data) {
                const resaleRule = res.data.find(r => r.targetType === "resale");
                if (resaleRule) {
                    setResaleFee(resaleRule);
                    setFeeValue(resaleRule.value);
                    setFeeType(resaleRule.type);
                }
            }
        } catch (error) {
            console.error("Lỗi tải cấu hình phí", error);
        }
    }, []);

    useEffect(() => {
        if (mainTab === "transfers") {
            fetchTransfers();
        } else {
            fetchOrders();
        }
        fetchFeeConfig();
    }, [mainTab, fetchTransfers, fetchOrders, fetchFeeConfig]);

    const handleConfirmCancel = async () => {
        if (!cancelReason.trim()) {
            toast.error("Vui lòng nhập lý do.");
            return;
        }

        try {
            const res = await adminService.cancelResaleTransfer(selectedTransfer._id, cancelReason);
            if (res.success) {
                toast.success(res.message);
                setCancelModalOpen(false);
                setSelectedTransfer(null);
                setCancelReason("");
                fetchTransfers();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi gỡ vé");
        }
    };

    const handleSaveFee = async () => {
        if (!feeValue || isNaN(feeValue) || feeValue < 0) {
            toast.error("Giá trị phí không hợp lệ");
            return;
        }
        try {
            setSavingFee(true);
            const payload = {
                type: feeType.toLowerCase(),
                value: Number(feeValue),
                applyTo: "resale"
            };
            const res = await adminService.updatePlatformFee(payload);
            if (res.success) {
                toast.success("Đã cập nhật phí sàn chuyển nhượng");
                fetchFeeConfig();
            }
        } catch (error) {
            toast.error("Lỗi cập nhật cấu hình phí");
        } finally {
            setSavingFee(false);
        }
    };

    return (
        <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6 pb-24">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <Ticket className="w-8 h-8 text-emerald-600" />
                        Quản lý Sàn Chuyển Nhượng
                    </h1>
                    <p className="text-gray-500 mt-1">
                        Quản lý các giao dịch mua bán lại vé giữa những người dùng
                    </p>
                </div>
            </div>

            {/* Config Panel */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Settings className="w-5 h-5 text-gray-400" />
                    <h2 className="text-lg font-semibold text-gray-900">Cấu hình phí chuyển nhượng</h2>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 items-end">
                    <div className="w-full sm:w-48">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Loại phí</label>
                        <select
                            value={feeType}
                            onChange={(e) => setFeeType(e.target.value)}
                            className="w-full border-gray-200 rounded-xl focus:ring-emerald-500 focus:border-emerald-500"
                        >
                            <option value="percentage">Phần trăm (%)</option>
                            <option value="fixed">Số tiền cố định (VNĐ)</option>
                        </select>
                    </div>
                    <div className="w-full sm:w-48">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Giá trị</label>
                        <div className="relative">
                            <input
                                type="number"
                                value={feeValue}
                                onChange={(e) => setFeeValue(e.target.value)}
                                className="w-full pl-10 border-gray-200 rounded-xl focus:ring-emerald-500 focus:border-emerald-500"
                                placeholder="0"
                            />
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                {feeType === "percentage" ? (
                                    <Percent className="h-4 w-4 text-gray-400" />
                                ) : (
                                    <DollarSign className="h-4 w-4 text-gray-400" />
                                )}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={handleSaveFee}
                        disabled={savingFee}
                        className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                        <Save className="w-4 h-4" />
                        Lưu cấu hình
                    </button>
                </div>
            </div>

            {/* Main Tabs */}
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-2xl w-max">
                <button
                    onClick={() => setMainTab("transfers")}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        mainTab === "transfers"
                            ? "bg-white text-emerald-600 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                    }`}
                >
                    <Ticket className="w-4 h-4" />
                    Danh sách rao bán
                </button>
                <button
                    onClick={() => setMainTab("orders")}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        mainTab === "orders"
                            ? "bg-white text-emerald-600 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                    }`}
                >
                    <ShoppingCart className="w-4 h-4" />
                    Đơn hàng chuyển nhượng
                </button>
            </div>

            {/* Transfers View */}
            {mainTab === "transfers" && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="flex space-x-1 bg-gray-100 p-1 rounded-xl">
                            {["pending", "completed", "cancelled", "all"].map((status) => (
                                <button
                                    key={status}
                                    onClick={() => {
                                        setStatusFilter(status);
                                        setPage(1);
                                    }}
                                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                                        statusFilter === status
                                            ? "bg-white text-emerald-700 shadow-sm"
                                            : "text-gray-500 hover:text-gray-700"
                                    }`}
                                >
                                    {status === "pending" && "Đang bán"}
                                    {status === "completed" && "Thành công"}
                                    {status === "cancelled" && "Đã huỷ"}
                                    {status === "all" && "Tất cả"}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-50/50">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Sự kiện / Vé</th>
                                    <th className="px-6 py-4 font-semibold">Người bán</th>
                                    <th className="px-6 py-4 font-semibold">Người mua</th>
                                    <th className="px-6 py-4 font-semibold">Giá / Thời gian</th>
                                    <th className="px-6 py-4 font-semibold">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                                            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-500" />
                                            Đang tải dữ liệu...
                                        </td>
                                    </tr>
                                ) : transfers.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                                            Không tìm thấy giao dịch nào.
                                        </td>
                                    </tr>
                                ) : (
                                    transfers.map((transfer) => (
                                        <tr 
                                            key={transfer._id} 
                                            className="hover:bg-gray-50/50 transition-colors cursor-pointer"
                                            onClick={() => setSelectedTransfer(transfer)}
                                        >
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-gray-900 line-clamp-1">
                                                    {transfer.ticketId?.eventId?.name || "Sự kiện đã bị xoá"}
                                                </div>
                                                <div className="text-gray-500 text-xs mt-1">
                                                    {transfer.ticketId?.ticketTypeId?.name} - MÃ: <span className="font-mono bg-gray-100 px-1 rounded">{transfer._id.substring(transfer._id.length - 6).toUpperCase()}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-gray-900">{transfer.fromUserId?.fullName || "Người dùng ẩn"}</div>
                                                <div className="text-gray-500 text-xs">{transfer.fromUserId?.email}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {transfer.status === "completed" ? (
                                                    <>
                                                        <div className="font-medium text-gray-900">{transfer.toUserId?.fullName || "Người mua ẩn"}</div>
                                                        <div className="text-gray-500 text-xs">{transfer.toUserId?.email}</div>
                                                    </>
                                                ) : (
                                                    <span className="text-gray-400 italic">Chưa có người mua</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-semibold text-emerald-600">
                                                    {formatCurrency(transfer.salePrice)}
                                                </div>
                                                <div className="text-gray-500 text-xs mt-1">
                                                    {formatDate(transfer.createdAt)}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                                                        transfer.status === "pending"
                                                            ? "bg-amber-100 text-amber-700"
                                                            : transfer.status === "completed"
                                                            ? "bg-emerald-100 text-emerald-700"
                                                            : "bg-rose-100 text-rose-700"
                                                    }`}
                                                >
                                                    {transfer.status === "pending" && <Clock className="w-3.5 h-3.5" />}
                                                    {transfer.status === "completed" && <CheckCircle2 className="w-3.5 h-3.5" />}
                                                    {(transfer.status === "cancelled" || transfer.status === "expired") && <XCircle className="w-3.5 h-3.5" />}
                                                    {transfer.status === "pending" ? "Đang rao bán" : transfer.status === "completed" ? "Thành công" : transfer.status === "expired" ? "Hết hạn" : "Đã huỷ"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    
                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                            <span className="text-sm text-gray-500">
                                Trang {page} / {totalPages}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Trước
                                </button>
                                <button
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Sau
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Orders View */}
            {mainTab === "orders" && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-50/50">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Mã đơn</th>
                                    <th className="px-6 py-4 font-semibold">Người mua</th>
                                    <th className="px-6 py-4 font-semibold">Người bán</th>
                                    <th className="px-6 py-4 font-semibold">Sự kiện</th>
                                    <th className="px-6 py-4 font-semibold">Thanh toán</th>
                                    <th className="px-6 py-4 font-semibold">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {ordersLoading ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                                            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-500" />
                                            Đang tải dữ liệu...
                                        </td>
                                    </tr>
                                ) : orders.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                                            Chưa có đơn hàng nào.
                                        </td>
                                    </tr>
                                ) : (
                                    orders.map((order) => (
                                        <tr key={order._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <span className="font-mono bg-gray-100 px-2 py-1 rounded text-xs">{order.paymentCode || order._id.substring(order._id.length - 8).toUpperCase()}</span>
                                                <div className="text-gray-500 text-xs mt-1">{formatDate(order.createdAt)}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-gray-900">{order.buyerId?.fullName}</div>
                                                <div className="text-gray-500 text-xs">{order.buyerId?.email}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-gray-900">{order.ticketTransferId?.fromUserId?.fullName}</div>
                                                <div className="text-gray-500 text-xs">{order.ticketTransferId?.fromUserId?.email}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-gray-900 line-clamp-1">{order.ticketTransferId?.ticketId?.eventId?.name}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-gray-900">{formatCurrency(order.amount)}</div>
                                                <div className="text-xs text-emerald-600 mt-1">Phí sàn: {formatCurrency(order.platformFee)}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                                                        order.status === "completed"
                                                            ? "bg-emerald-100 text-emerald-700"
                                                            : order.status === "pending"
                                                            ? "bg-amber-100 text-amber-700"
                                                            : "bg-rose-100 text-rose-700"
                                                    }`}
                                                >
                                                    {order.status === "completed" ? "Thành công" : order.status === "pending" ? "Chờ xử lý" : "Thất bại"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    {totalOrdersPages > 1 && (
                        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                            <span className="text-sm text-gray-500">
                                Trang {ordersPage} / {totalOrdersPages}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}
                                    disabled={ordersPage === 1}
                                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Trước
                                </button>
                                <button
                                    onClick={() => setOrdersPage((p) => Math.min(totalOrdersPages, p + 1))}
                                    disabled={ordersPage === totalOrdersPages}
                                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Sau
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Transfer Detail Modal */}
            {selectedTransfer && !cancelModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100">
                            <h3 className="text-xl font-bold text-gray-900">Chi tiết rao bán</h3>
                            <button
                                onClick={() => setSelectedTransfer(null)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Sự kiện</p>
                                    <p className="font-semibold text-gray-900">{selectedTransfer.ticketId?.eventId?.name}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Loại vé</p>
                                        <p className="font-medium text-gray-900">{selectedTransfer.ticketId?.ticketTypeId?.name}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Mã rao bán</p>
                                        <p className="font-mono text-sm bg-gray-100 px-2 py-1 rounded w-max">{selectedTransfer._id.substring(selectedTransfer._id.length - 8).toUpperCase()}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Người bán</p>
                                        <p className="font-medium text-gray-900">{selectedTransfer.fromUserId?.fullName}</p>
                                        <p className="text-xs text-gray-500">{selectedTransfer.fromUserId?.email}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Ngày rao bán</p>
                                        <p className="font-medium text-gray-900">{formatDate(selectedTransfer.createdAt)}</p>
                                    </div>
                                </div>
                                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                                    <p className="text-sm text-emerald-800 mb-1">Giá rao bán</p>
                                    <p className="text-xl font-bold text-emerald-600">{formatCurrency(selectedTransfer.salePrice)}</p>
                                </div>
                            </div>
                        </div>
                        <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50">
                            <button
                                onClick={() => setSelectedTransfer(null)}
                                className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
                            >
                                Đóng
                            </button>
                            {selectedTransfer.status === "pending" && (
                                <button
                                    onClick={() => setCancelModalOpen(true)}
                                    className="px-5 py-2.5 bg-rose-600 text-white rounded-xl font-medium hover:bg-rose-700 transition-colors flex items-center gap-2"
                                >
                                    <XCircle className="w-4 h-4" />
                                    Gỡ vé khỏi sàn
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Cancel Confirm Modal */}
            {cancelModalOpen && selectedTransfer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="p-6 text-center space-y-4">
                            <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <XCircle className="w-8 h-8 text-rose-600" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900">Gỡ vé khỏi sàn?</h3>
                            <p className="text-gray-500 text-sm">
                                Hành động này sẽ lập tức huỷ bỏ rao bán và hoàn vé lại cho người bán. Vui lòng cung cấp lý do để thông báo cho người bán.
                            </p>
                            <textarea
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                placeholder="Nhập lý do gỡ vé..."
                                className="w-full mt-4 p-3 border border-gray-200 rounded-xl focus:ring-emerald-500 focus:border-emerald-500 text-sm min-h-[100px]"
                            />
                        </div>
                        <div className="flex gap-2 p-4 bg-gray-50 border-t border-gray-100">
                            <button
                                onClick={() => setCancelModalOpen(false)}
                                className="flex-1 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                onClick={handleConfirmCancel}
                                className="flex-1 px-4 py-2 bg-rose-600 text-white rounded-xl font-medium hover:bg-rose-700 transition-colors"
                            >
                                Xác nhận gỡ
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
