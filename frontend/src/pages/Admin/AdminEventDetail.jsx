import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
    ArrowLeft, 
    DollarSign, 
    Ticket, 
    AlertTriangle, 
    CheckCircle2, 
    XCircle,
    Lock,
    Unlock,
    Star,
    Ban,
    FileText
} from "lucide-react";
import { 
    AreaChart, 
    Area, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    ResponsiveContainer,
    BarChart,
    Bar,
    Cell
} from "recharts";
import toast from "react-hot-toast";
import { adminService } from "../../services/adminService";
import { formatCurrency, formatDate } from "../../utils/formatters";

export default function AdminEventDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [forceCancelModalOpen, setForceCancelModalOpen] = useState(false);
    const [forceCancelReason, setForceCancelReason] = useState("");
    
    const [suspendModalOpen, setSuspendModalOpen] = useState(false);
    const [suspendReason, setSuspendReason] = useState("");
    
    const [cancellationModalOpen, setCancellationModalOpen] = useState(false);
    const [cancellationRequestInfo, setCancellationRequestInfo] = useState(null);

    const [actionLoading, setActionLoading] = useState(false);
    
    const [mainTab, setMainTab] = useState("overview"); // 'overview', 'orders'
    const [orders, setOrders] = useState([]);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [orderPagination, setOrderPagination] = useState({ page: 1, limit: 10, totalPages: 1, total: 0 });

    const fetchDetails = useCallback(async () => {
        try {
            setLoading(true);
            const res = await adminService.getEventDetails(id);
            if (res.success) {
                setData(res.data);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi lấy chi tiết sự kiện");
        } finally {
            setLoading(false);
        }
    }, [id]);
    
    const fetchCancellationRequest = useCallback(async () => {
        try {
            const res = await adminService.getCancellationRequest(id);
            if (res.success) {
                setCancellationRequestInfo(res.data);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi tải thông tin yêu cầu hủy");
        }
    }, [id]);

    const fetchOrders = useCallback(async (page = 1) => {
        try {
            setOrdersLoading(true);
            const res = await adminService.getEventOrders(id, { page, limit: orderPagination.limit });
            if (res.success) {
                setOrders(res.data.orders);
                setOrderPagination(prev => ({
                    ...prev,
                    page: res.data.pagination.page,
                    totalPages: res.data.pagination.totalPages,
                    total: res.data.pagination.total
                }));
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi lấy danh sách đơn hàng");
        } finally {
            setOrdersLoading(false);
        }
    }, [id, orderPagination.limit]);

    useEffect(() => {
        fetchDetails();
        // We can fetch cancellation request if status is pending_cancellation
    }, [id, fetchDetails]);

    useEffect(() => {
        if (data?.event?.status === "pending_cancellation") {
            fetchCancellationRequest();
        }
    }, [data?.event?.status, fetchCancellationRequest]);

    useEffect(() => {
        if (mainTab === "orders") {
            fetchOrders(orderPagination.page);
        }
    }, [mainTab, orderPagination.page, id, fetchOrders]);

    const handleForceCancel = async () => {
        if (!forceCancelReason.trim()) {
            toast.error("Vui lòng nhập lý do hủy khẩn cấp");
            return;
        }
        try {
            setActionLoading(true);
            const res = await adminService.forceCancelEvent(id, forceCancelReason);
            if (res.success) {
                toast.success(res.message);
                setForceCancelModalOpen(false);
                fetchDetails(); // Reload
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi hủy sự kiện");
        } finally {
            setActionLoading(false);
        }
    };

    const handleApproveEvent = async (approved) => {
        try {
            setActionLoading(true);
            const reason = approved ? "" : prompt("Nhập lý do từ chối:");
            if (!approved && reason === null) return; // User cancelled prompt

            const res = await adminService.approveEvent(id, approved, reason || "");
            if (res.success) {
                toast.success(res.message);
                fetchDetails();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi xử lý sự kiện");
        } finally {
            setActionLoading(false);
        }
    };

    const handleSuspendEvent = async () => {
        if (!suspendReason.trim()) {
            toast.error("Vui lòng nhập lý do đình chỉ");
            return;
        }
        try {
            setActionLoading(true);
            const res = await adminService.toggleLockEvent(id, true, suspendReason);
            if (res.success) {
                toast.success(res.message);
                setSuspendModalOpen(false);
                fetchDetails();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi đình chỉ sự kiện");
        } finally {
            setActionLoading(false);
        }
    };

    const handleUnlockEvent = async () => {
        try {
            setActionLoading(true);
            const res = await adminService.toggleLockEvent(id, false);
            if (res.success) {
                toast.success(res.message);
                fetchDetails();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi mở khóa sự kiện");
        } finally {
            setActionLoading(false);
        }
    };

    const handleApproveCancellation = async (actionType) => {
        try {
            setActionLoading(true);
            let res;
            if (actionType === "reject") {
                const rejectReason = prompt("Vui lòng nhập lý do từ chối yêu cầu hủy:");
                if (!rejectReason) return;
                res = await adminService.rejectEventCancellation(id, rejectReason);
            } else {
                res = await adminService.approveEventCancellation(id);
            }
            
            if (res.success) {
                toast.success(res.message);
                setCancellationModalOpen(false);
                fetchDetails();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi xử lý yêu cầu hủy");
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    if (!data) return <div className="text-center mt-10 text-gray-500">Sự kiện không tồn tại</div>;

    const { event, metrics, salesVelocity = [] } = data;
    const ticketClassDistribution = metrics?.ticketTypesWithStats || [];

    const statusColors = {
        pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
        published: "bg-green-100 text-green-800 border-green-200",
        locked: "bg-red-100 text-red-800 border-red-200",
        cancelled: "bg-gray-100 text-gray-800 border-gray-200",
        cancelled_pending_refund: "bg-orange-100 text-orange-800 border-orange-200",
        completed: "bg-blue-100 text-blue-800 border-blue-200",
    };

    const statusLabels = {
        pending: "Chờ duyệt",
        published: "Đang diễn ra",
        locked: "Bị khóa",
        cancelled: "Đã hủy",
        cancelled_pending_refund: "Đang hoàn tiền",
        completed: "Đã kết thúc",
    };

    const COLORS = ["#14b8a6", "#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b"];

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1">
                    <button 
                        onClick={() => navigate("/admin/events")}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors mt-1 shrink-0"
                    >
                        <ArrowLeft className="w-6 h-6 text-gray-600" />
                    </button>
                    <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-bold text-gray-900 leading-tight">{event.name}</h1>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium border whitespace-nowrap ${statusColors[event.status]}`}>
                                {statusLabels[event.status] || event.status}
                            </span>
                        </div>
                        <p className="text-gray-500 text-sm mt-2">
                            Mã sự kiện: {event._id} • Tạo bởi: {event.createdBy?.full_name || "Chủ tổ chức"}
                        </p>
                    </div>
                </div>
                
                {/* Actions */}
                <div className="flex flex-wrap items-center gap-3 shrink-0 pt-1 md:pt-0">
                    {event.status === "pending" && (
                        <>
                            <button
                                onClick={() => handleApproveEvent(true)}
                                disabled={actionLoading}
                                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl shadow-sm hover:bg-emerald-100 transition-all font-medium text-sm disabled:opacity-50"
                            >
                                <CheckCircle2 className="w-4 h-4" /> Duyệt
                            </button>
                            <button
                                onClick={() => handleApproveEvent(false)}
                                disabled={actionLoading}
                                className="flex items-center gap-2 px-5 py-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl shadow-sm hover:bg-rose-100 transition-all font-medium text-sm disabled:opacity-50"
                            >
                                <XCircle className="w-4 h-4" /> Từ chối
                            </button>
                        </>
                    )}

                    {event.status === "pending_cancellation" && (
                        <button
                            onClick={() => setCancellationModalOpen(true)}
                            disabled={actionLoading}
                            className="flex items-center gap-2 px-5 py-2.5 bg-orange-50 border border-orange-200 text-orange-700 rounded-xl shadow-sm hover:bg-orange-100 transition-all font-medium text-sm disabled:opacity-50"
                        >
                            <FileText className="w-4 h-4" /> Xử lý hủy
                        </button>
                    )}

                    {(event.status === "published" || event.status === "locked") && (
                        <button
                            onClick={() => setForceCancelModalOpen(true)}
                            className="flex items-center gap-2 px-5 py-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl shadow-sm hover:bg-red-100 transition-all font-medium text-sm"
                        >
                            <AlertTriangle className="w-4 h-4" /> Hủy khẩn cấp
                        </button>
                    )}

                    {event.status === "published" && (
                        <>
                            <button
                                onClick={() => setSuspendModalOpen(true)}
                                disabled={actionLoading}
                                className="flex items-center gap-2 px-5 py-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl shadow-sm hover:bg-rose-100 transition-all font-medium text-sm disabled:opacity-50"
                            >
                                <Ban className="w-4 h-4" /> Đình chỉ
                            </button>
                        </>
                    )}

                    {event.status === "locked" && (
                        <button
                            onClick={handleUnlockEvent}
                            disabled={actionLoading}
                            className="flex items-center gap-2 px-5 py-2.5 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl shadow-sm hover:bg-blue-100 transition-all font-medium text-sm disabled:opacity-50"
                        >
                            <Unlock className="w-4 h-4" /> Mở khóa
                        </button>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-2 flex gap-2">
                <button
                    onClick={() => setMainTab("overview")}
                    className={`px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors ${mainTab === "overview" ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-50"}`}
                >
                    Tổng quan
                </button>
                <button
                    onClick={() => setMainTab("orders")}
                    className={`px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors ${mainTab === "orders" ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-50"}`}
                >
                    Đơn hàng
                </button>
            </div>

            {mainTab === "overview" && (
                <>
                    {/* Metrics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-500 font-medium">Doanh thu gộp</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-2">{formatCurrency(metrics.grossRevenue)}</h3>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-500 font-medium">Phí nền tảng thu được</p>
                    <h3 className="text-2xl font-bold text-primary-600 mt-2">{formatCurrency(metrics.platformFee)}</h3>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-500 font-medium">Thực nhận BTC</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-2">{formatCurrency(metrics.netRevenue)}</h3>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-500 font-medium">Vé đã bán</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-2">{metrics.totalTicketsSold} <span className="text-sm text-gray-400 font-normal">/ {metrics.totalTicketsIssued}</span></h3>
                </div>
            </div>

            {/* Charts & Details */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-6">Tốc độ bán vé (30 ngày qua)</h3>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={salesVelocity}>
                                <defs>
                                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} tickFormatter={(value) => value.toLocaleString('vi-VN')} width={80} />
                                <Tooltip 
                                    formatter={(value) => formatCurrency(value)}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Area type="monotone" dataKey="revenue" name="Doanh thu" stroke="#14b8a6" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-6">Phân bổ hạng vé</h3>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={ticketClassDistribution} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={80} tick={{fill: '#4b5563', fontSize: 12}} />
                                <Tooltip
                                    cursor={{fill: '#f3f4f6'}}
                                    formatter={(value, name, props) => [`${value} / ${props.payload.total} vé`, 'Đã bán']}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar dataKey="sold" radius={[0, 4, 4, 0]} barSize={20}>
                                    {ticketClassDistribution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Event Details Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mt-6 mb-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Chi tiết Sự kiện</h3>
                {event.coverImage && (
                    <div className="mb-6">
                        <img src={event.coverImage} alt="Cover" className="w-full max-h-100 object-cover rounded-xl shadow-sm" />
                    </div>
                )}
                <div className="prose max-w-none text-gray-600 text-sm">
                    {event.description ? (
                        <div dangerouslySetInnerHTML={{ __html: event.description }} />
                    ) : (
                        <p className="italic text-gray-400">Không có mô tả cho sự kiện này.</p>
                    )}
                </div>
            </div>

            {/* Info Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Thông tin Ban tổ chức</h3>
                <div className="flex items-center gap-4 mb-6">
                    {event.orgId?.logoUrl ? (
                        <img src={event.orgId.logoUrl} alt="" className="w-16 h-16 rounded-lg object-cover" />
                    ) : (
                        <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 font-bold text-xl">
                            {event.orgId?.name?.charAt(0)}
                        </div>
                    )}
                    <div>
                        <p className="font-bold text-gray-900 text-lg">{event.orgId?.name}</p>
                        <p className="text-gray-500">{event.orgId?.email}</p>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="p-4 bg-gray-50 rounded-xl">
                        <span className="text-gray-500 block mb-1">Thời gian bắt đầu:</span>
                        <span className="font-medium text-gray-900">{formatDate(event.startDate)}</span>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl">
                        <span className="text-gray-500 block mb-1">Địa điểm:</span>
                        <span className="font-medium text-gray-900">{event.location?.name || event.venueId?.name || "Chưa cập nhật"}</span>
                    </div>
                </div>
            </div>
            </>
            )}

            {mainTab === "orders" && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                        <h3 className="text-lg font-bold text-gray-900">Danh sách đơn hàng</h3>
                        <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-semibold">
                            Tổng cộng: {orderPagination.total} đơn
                        </span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-100">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Mã đơn</th>
                                    <th className="px-6 py-4 font-semibold">Ngày tạo</th>
                                    <th className="px-6 py-4 font-semibold">Khách hàng</th>
                                    <th className="px-6 py-4 font-semibold text-right">Tổng tiền</th>
                                    <th className="px-6 py-4 font-semibold">PTTT</th>
                                    <th className="px-6 py-4 font-semibold">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {ordersLoading ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center">
                                            <div className="flex items-center justify-center">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1F7A54]"></div>
                                            </div>
                                        </td>
                                    </tr>
                                ) : orders.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                                            Chưa có đơn hàng nào cho sự kiện này.
                                        </td>
                                    </tr>
                                ) : (
                                    orders.map((order) => (
                                        <tr key={order._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 font-mono font-medium text-gray-900">
                                                {order.orderCode}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                                                {formatDate(order.createdAt)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="font-semibold text-gray-900">{order.userId?.full_name || "Khách"}</span>
                                                    <span className="text-xs text-gray-500">{order.userId?.email}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right font-bold text-[#1F7A54]">
                                                {formatCurrency(order.finalAmount)}
                                            </td>
                                            <td className="px-6 py-4 uppercase text-xs font-semibold text-gray-500">
                                                {order.paymentMethod === 'wallet' ? 'Ví hệ thống' : order.paymentMethod === 'zalopay' ? 'ZaloPay' : order.paymentMethod}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                                    order.status === "completed" ? "bg-green-100 text-green-700" :
                                                    order.status === "pending" ? "bg-yellow-100 text-yellow-700" :
                                                    "bg-red-100 text-red-700"
                                                }`}>
                                                    {order.status === "completed" ? "Thành công" : order.status === "pending" ? "Chờ thanh toán" : "Thất bại"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    {orderPagination.totalPages > 1 && (
                        <div className="p-4 border-t border-gray-100 flex justify-center">
                            <div className="flex gap-2">
                                {Array.from({ length: orderPagination.totalPages }).map((_, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setOrderPagination(prev => ({ ...prev, page: idx + 1 }))}
                                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${orderPagination.page === idx + 1 ? "bg-[#1F7A54] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
                                    >
                                        {idx + 1}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Force Cancel Modal */}
            {forceCancelModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <div className="flex items-center gap-3 text-red-600 mb-4">
                            <div className="p-2 bg-red-100 rounded-full">
                                <AlertTriangle className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold">Hủy sự kiện khẩn cấp</h3>
                        </div>
                        
                        <p className="text-gray-600 text-sm mb-4">
                            Hành động này sẽ <strong>đóng băng sự kiện</strong> và bắt đầu tiến trình <strong>hoàn tiền vé tự động</strong> cho khách hàng. Vui lòng nhập lý do cụ thể để gửi cho Ban tổ chức. 
                        </p>

                        <textarea
                            className="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm outline-none mb-6 resize-none h-24"
                            placeholder="Nhập lý do hủy (VD: Sự kiện có dấu hiệu lừa đảo...)"
                            value={forceCancelReason}
                            onChange={(e) => setForceCancelReason(e.target.value)}
                        />

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setForceCancelModalOpen(false);
                                    setForceCancelReason("");
                                }}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={handleForceCancel}
                                disabled={actionLoading || !forceCancelReason.trim()}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {actionLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : null}
                                Xác nhận Hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Suspend Modal */}
            {suspendModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <div className="flex items-center gap-3 text-red-600 mb-4">
                            <div className="p-2 bg-red-100 rounded-full">
                                <Ban className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold">Đình chỉ sự kiện</h3>
                        </div>
                        
                        <p className="text-gray-600 text-sm mb-4">
                            Sự kiện sẽ bị khóa và Ban tổ chức không thể thực hiện các hành động trên sự kiện này.
                        </p>

                        <textarea
                            className="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm outline-none mb-6 resize-none h-24"
                            placeholder="Nhập lý do đình chỉ..."
                            value={suspendReason}
                            onChange={(e) => setSuspendReason(e.target.value)}
                        />

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setSuspendModalOpen(false);
                                    setSuspendReason("");
                                }}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={handleSuspendEvent}
                                disabled={actionLoading || !suspendReason.trim()}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {actionLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : null}
                                Xác nhận Đình chỉ
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Cancellation Request Modal */}
            {cancellationModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center gap-3 text-orange-600 mb-4">
                            <div className="p-2 bg-orange-100 rounded-full">
                                <FileText className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold">Yêu cầu hủy sự kiện từ BTC</h3>
                        </div>
                        
                        {cancellationRequestInfo ? (
                            <div className="mb-6 space-y-4">
                                <div className="bg-gray-50 p-4 rounded-xl text-sm border border-gray-100">
                                    <p className="text-gray-500 mb-1">Lý do hủy từ BTC:</p>
                                    <p className="font-medium text-gray-900">{cancellationRequestInfo.reason}</p>
                                </div>
                                {cancellationRequestInfo.proofImages?.length > 0 && (
                                    <div>
                                        <p className="text-sm text-gray-500 mb-2">Minh chứng đính kèm:</p>
                                        <div className="grid grid-cols-2 gap-2">
                                            {cancellationRequestInfo.proofImages.map((img, idx) => (
                                                <a key={idx} href={img} target="_blank" rel="noreferrer" className="block relative group">
                                                    <img src={img} alt="proof" className="w-full h-24 object-cover rounded-lg border border-gray-200" />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                                                        <span className="text-white text-xs font-medium">Xem ảnh</span>
                                                    </div>
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="py-8 flex justify-center">
                                <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                        )}

                        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100">
                            <button
                                onClick={() => setCancellationModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={() => handleApproveCancellation("reject")}
                                disabled={actionLoading || !cancellationRequestInfo}
                                className="px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg font-medium hover:bg-red-50 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                Từ chối hủy
                            </button>
                            <button
                                onClick={() => handleApproveCancellation("approve")}
                                disabled={actionLoading || !cancellationRequestInfo}
                                className="px-4 py-2 bg-orange-600 text-white rounded-lg font-medium hover:bg-orange-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {actionLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : null}
                                Đồng ý cho Hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
