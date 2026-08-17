import { useState, useEffect, useCallback } from "react";
import { Search, Ban, CheckCircle, RefreshCcw, Ticket, Megaphone, Eye, X } from "lucide-react";
import adminService from "../../services/adminService";
import { formatCurrency, formatDate } from "../../utils/formatters";
import toast from "react-hot-toast";

const ORDER_STATUS_MAP = {
    pending: "Chờ thanh toán",
    paid: "Đã thành toán",
    processing: "Đang xử lý",
    completed: "Hoàn tất",
    failed: "Thất bại",
    cancelled: "Đã hủy",
};

const ORDER_STATUS_COLOR = {
    pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
    processing: "bg-blue-100 text-blue-700 border-blue-200",
    completed: "bg-green-100 text-green-700 border-green-200",
    failed: "bg-red-100 text-red-700 border-red-200",
    cancelled: "bg-gray-100 text-gray-700 border-gray-200",
    paid: "bg-green-100 text-green-700 border-green-200",
};

const OrderManagement = () => {
    const [activeTab, setActiveTab] = useState("ticket");
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("");
    const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [cancelModalData, setCancelModalData] = useState({ open: false, orderId: null, status: null, reason: "" });
    const limit = 10;

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            const res = await adminService.getAllOrders({ type: activeTab, page, limit, search, status: filterStatus });
            if (res.success) {
                setOrders(res.data.orders);
                setTotal(res.data.total);
            }
        } catch (error) {
            toast.error("Lỗi lấy danh sách đơn hàng");
        } finally {
            setLoading(false);
        }
    }, [activeTab, page, limit, search, filterStatus]);

    useEffect(() => {
        fetchOrders();
    }, [activeTab, page, filterStatus, fetchOrders]);

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchOrders();
    };

    const handleCancelOrder = (orderId, orderStatus) => {
        if (orderStatus === "completed") {
            setCancelModalData({ open: true, orderId, status: orderStatus, reason: "" });
        } else {
            if (!window.confirm("Bạn có chắc chắn muốn hủy đơn hàng này?")) return;
            executeCancel(orderId, orderStatus, "Admin hủy đơn hàng");
        }
    };

    const executeCancel = async (orderId, orderStatus, reason) => {
        try {
            const res = await adminService.cancelGlobalOrder(orderId, { type: activeTab, reason });
            if (res.success) {
                toast.success("Hủy đơn hàng thành công");
                fetchOrders();
                setCancelModalData({ open: false, orderId: null, status: null, reason: "" });
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi hủy đơn hàng");
        }
    };

    const submitCancelReason = () => {
        if (!cancelModalData.reason.trim()) {
            toast.error("Vui lòng nhập lý do hủy đơn hàng");
            return;
        }
        executeCancel(cancelModalData.orderId, cancelModalData.status, cancelModalData.reason);
    };

    const handleViewDetails = async (orderId) => {
        try {
            setLoadingDetails(true);
            const res = await adminService.getOrderDetails(orderId, activeTab);
            if (res.success) {
                setSelectedOrderDetails(res.data);
            }
        } catch (error) {
            toast.error("Lỗi lấy chi tiết đơn hàng");
        } finally {
            setLoadingDetails(false);
        }
    };

    const totalPages = Math.ceil(total / limit);

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Quản lý Đơn hàng</h1>
                    <p className="text-sm text-gray-500 mt-1">Tra cứu và quản lý tất cả đơn hàng trên hệ thống</p>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex border-b border-gray-100">
                    <button
                        className={`flex-1 py-4 px-6 text-sm font-semibold flex justify-center items-center gap-2 transition-colors ${
                            activeTab === "ticket"
                                ? "border-b-2 border-emerald-500 text-emerald-600 bg-emerald-50/30"
                                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                        }`}
                        onClick={() => {
                            setActiveTab("ticket");
                            setPage(1);
                            setSearch("");
                            setFilterStatus("");
                        }}
                    >
                        <Ticket className="w-4 h-4" /> Bán Vé
                    </button>
                    <button
                        className={`flex-1 py-4 px-6 text-sm font-semibold flex justify-center items-center gap-2 transition-colors ${
                            activeTab === "ads"
                                ? "border-b-2 border-emerald-500 text-emerald-600 bg-emerald-50/30"
                                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                        }`}
                        onClick={() => {
                            setActiveTab("ads");
                            setPage(1);
                            setSearch("");
                            setFilterStatus("");
                        }}
                    >
                        <Megaphone className="w-4 h-4" /> Quảng Cáo
                    </button>
                </div>

                <div className="p-6">
                    <div className="flex flex-col md:flex-row gap-4 mb-6">
                        <form onSubmit={handleSearch} className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Tìm theo Mã đơn hàng..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </form>
                        <select
                            value={filterStatus}
                            onChange={(e) => {
                                setFilterStatus(e.target.value);
                                setPage(1);
                            }}
                            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                        >
                            <option value="">Tất cả trạng thái</option>
                            <option value="pending">Chờ thanh toán</option>
                            <option value="completed">Hoàn tất</option>
                            <option value="paid">Đã thanh toán (Ads)</option>
                            <option value="cancelled">Đã hủy</option>
                        </select>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-50 font-semibold border-b border-gray-100">
                                <tr>
                                    <th className="px-6 py-4">Mã Đơn Hàng</th>
                                    <th className="px-6 py-4">Khách Hàng / Đối Tác</th>
                                    <th className="px-6 py-4">Sự Kiện</th>
                                    <th className="px-6 py-4 text-right">Tổng Tiền</th>
                                    <th className="px-6 py-4">Trạng Thái</th>
                                    <th className="px-6 py-4">Ngày Tạo</th>
                                    <th className="px-6 py-4 text-center">Hành Động</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-10 text-center">
                                            <RefreshCcw className="w-6 h-6 animate-spin text-emerald-500 mx-auto" />
                                        </td>
                                    </tr>
                                ) : orders.length > 0 ? (
                                    orders.map((order) => (
                                        <tr key={order._id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="font-mono font-medium text-gray-700">
                                                    {order.paymentCode}
                                                </div>
                                                <div className="mt-1">
                                                    {order.paymentMethod === "wallet" ? (
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                                                            Ví hệ thống
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                                            Chuyển khoản
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {activeTab === "ticket" ? (
                                                    <div>
                                                        <div className="font-semibold text-gray-800">
                                                            {order.userId?.full_name || "N/A"}
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            {order.userId?.email || "N/A"}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div>
                                                        <div className="font-semibold text-gray-800">
                                                            {order.orgId?.name || "N/A"}
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            {order.orgId?.email || "N/A"}
                                                        </div>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-gray-700 font-medium">
                                                {order.eventId?.name || "N/A"}
                                            </td>
                                            <td className="px-6 py-4 text-right font-bold text-emerald-600">
                                                {formatCurrency(
                                                    activeTab === "ticket" ? order.finalAmount : order.amount,
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${ORDER_STATUS_COLOR[order.status] || "bg-gray-100 text-gray-700"}`}
                                                >
                                                    {ORDER_STATUS_MAP[order.status] || order.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-gray-500 text-xs">
                                                {formatDate(order.createdAt)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        onClick={() => handleViewDetails(order._id)}
                                                        className="p-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors tooltip"
                                                        title="Xem chi tiết"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    {(order.status === "pending" ||
                                                        order.status === "processing" ||
                                                        (activeTab === "ticket" &&
                                                            order.status === "completed" &&
                                                            order.eventId?.status !== "completed")) && (
                                                        <button
                                                            onClick={() => handleCancelOrder(order._id, order.status)}
                                                            className="p-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors tooltip"
                                                            title="Hủy đơn hàng"
                                                        >
                                                            <Ban className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-10 text-center text-gray-500">
                                            Không tìm thấy đơn hàng nào.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between p-4 border-t border-gray-100 bg-gray-50/50 mt-4 rounded-xl">
                            <span className="text-sm text-gray-600 font-medium">
                                Tổng cộng: <span className="font-bold text-gray-900">{total}</span> đơn hàng
                            </span>
                            <div className="flex gap-2">
                                <button
                                    disabled={page === 1}
                                    onClick={() => setPage(page - 1)}
                                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors shadow-sm"
                                >
                                    Trước
                                </button>
                                <div className="flex items-center px-4 font-semibold text-sm bg-white border border-gray-200 rounded-lg text-emerald-700 shadow-sm">
                                    {page} / {totalPages}
                                </div>
                                <button
                                    disabled={page === totalPages}
                                    onClick={() => setPage(page + 1)}
                                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors shadow-sm"
                                >
                                    Sau
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {selectedOrderDetails && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setSelectedOrderDetails(null)}
                    ></div>
                    <div className="relative bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
                        <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex items-center justify-between z-10">
                            <h2 className="text-xl font-bold text-gray-900">Chi tiết đơn hàng</h2>
                            <button
                                onClick={() => setSelectedOrderDetails(null)}
                                className="p-2 bg-gray-100 text-gray-500 hover:bg-gray-200 rounded-full transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                <div className="space-y-4">
                                    <div>
                                        <div className="text-sm text-gray-500 mb-1">Mã đơn hàng</div>
                                        <div className="font-mono font-medium text-gray-900">
                                            {selectedOrderDetails.paymentCode || selectedOrderDetails._id}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500 mb-1">Phương thức thanh toán</div>
                                        <div className="font-medium text-gray-900">
                                            {selectedOrderDetails.paymentMethod === "wallet"
                                                ? "Ví nội bộ"
                                                : "Chuyển khoản (Sepay)"}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500 mb-1">Trạng thái</div>
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-semibold border inline-block ${ORDER_STATUS_COLOR[selectedOrderDetails.status] || "bg-gray-100 text-gray-700"}`}
                                        >
                                            {ORDER_STATUS_MAP[selectedOrderDetails.status] ||
                                                selectedOrderDetails.status}
                                        </span>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <div className="text-sm text-gray-500 mb-1">Người mua / Đối tác</div>
                                        <div className="font-medium text-gray-900">
                                            {selectedOrderDetails.userId?.full_name ||
                                                selectedOrderDetails.orgId?.name ||
                                                "N/A"}
                                        </div>
                                        <div className="text-sm text-gray-600">
                                            {selectedOrderDetails.userId?.email ||
                                                selectedOrderDetails.orgId?.email ||
                                                ""}
                                        </div>
                                        <div className="text-sm text-gray-600">
                                            {selectedOrderDetails.userId?.phone ||
                                                selectedOrderDetails.orgId?.phone ||
                                                ""}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500 mb-1">Sự kiện</div>
                                        <div className="font-medium text-gray-900">
                                            {selectedOrderDetails.eventId?.name || "N/A"}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500 mb-1">Ngày tạo</div>
                                        <div className="font-medium text-gray-900">
                                            {formatDate(selectedOrderDetails.createdAt)}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {activeTab === "ticket" && selectedOrderDetails.orderItems && (
                                <div className="mb-6">
                                    <h3 className="text-lg font-bold text-gray-900 mb-4">Danh sách vé</h3>
                                    <div className="border border-gray-200 rounded-xl overflow-hidden">
                                        <table className="w-full text-sm text-left">
                                            <thead className="bg-gray-50 text-gray-600 font-medium">
                                                <tr>
                                                    <th className="px-4 py-3">Loại vé</th>
                                                    <th className="px-4 py-3 text-right">Số lượng</th>
                                                    <th className="px-4 py-3 text-right">Đơn giá</th>
                                                    <th className="px-4 py-3 text-right">Thành tiền</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {selectedOrderDetails.orderItems.map((item, idx) => (
                                                    <tr key={idx}>
                                                        <td className="px-4 py-3 font-medium text-gray-900">
                                                            {item.ticketTypeId?.name || "N/A"}
                                                        </td>
                                                        <td className="px-4 py-3 text-right">{item.quantity}</td>
                                                        <td className="px-4 py-3 text-right text-gray-600">
                                                            {formatCurrency(item.unitPrice)}
                                                        </td>
                                                        <td className="px-4 py-3 text-right font-medium text-emerald-600">
                                                            {formatCurrency(
                                                                item.subTotal || item.unitPrice * item.quantity,
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {activeTab === "ads" && selectedOrderDetails.packageId && (
                                <div className="mb-6">
                                    <h3 className="text-lg font-bold text-gray-900 mb-4">Gói Quảng Cáo</h3>
                                    <div className="p-4 border border-gray-200 rounded-xl bg-gray-50">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="font-medium text-gray-900">
                                                {selectedOrderDetails.packageId?.name}
                                            </span>
                                            <span className="font-bold text-emerald-600">
                                                {formatCurrency(selectedOrderDetails.packageId?.price)}
                                            </span>
                                        </div>
                                        <div className="text-sm text-gray-600">
                                            Thời gian chạy: {selectedOrderDetails.packageId?.durationInDays} ngày
                                        </div>
                                        {selectedOrderDetails.validFrom && (
                                            <div className="text-sm text-gray-600 mt-2">
                                                Hiệu lực: {formatDate(selectedOrderDetails.validFrom)} -{" "}
                                                {formatDate(selectedOrderDetails.validUntil)}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="border-t border-gray-100 pt-4 mt-6 flex justify-between items-center">
                                <span className="text-gray-600 font-medium">Tổng thanh toán:</span>
                                <span className="text-2xl font-black text-emerald-600">
                                    {formatCurrency(
                                        activeTab === "ticket"
                                            ? selectedOrderDetails.finalAmount
                                            : selectedOrderDetails.amount,
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {cancelModalData.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setCancelModalData({ ...cancelModalData, open: false })}
                    ></div>
                    <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold text-gray-900">Lý do hủy đơn hàng</h2>
                            <button
                                onClick={() => setCancelModalData({ ...cancelModalData, open: false })}
                                className="p-2 text-gray-400 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <p className="text-sm text-gray-600 mb-4">
                            Đơn hàng này đã thanh toán. Hủy đơn hàng sẽ hoàn lại tiền cho người mua. Vui lòng nhập lý do
                            chi tiết.
                        </p>
                        <textarea
                            className="w-full border border-gray-300 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-red-500 mb-4 resize-none h-24 text-sm"
                            placeholder="Nhập lý do hủy (VD: Gian lận thanh toán, Khách hàng yêu cầu hoàn lại do lỗi hệ thống...)"
                            value={cancelModalData.reason}
                            onChange={(e) => setCancelModalData({ ...cancelModalData, reason: e.target.value })}
                        ></textarea>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setCancelModalData({ ...cancelModalData, open: false })}
                                className="px-5 py-2.5 rounded-xl text-gray-700 font-medium hover:bg-gray-100 transition-colors"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                onClick={submitCancelReason}
                                className="px-5 py-2.5 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-colors flex items-center gap-2 shadow-sm shadow-red-200"
                            >
                                <Ban className="w-4 h-4" /> Xác nhận hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderManagement;
