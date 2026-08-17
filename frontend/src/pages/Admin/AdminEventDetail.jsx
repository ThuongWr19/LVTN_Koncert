import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
    ArrowLeft,
    DollarSign,
    Ticket,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Lock,
    Unlock,
    Ban,
    FileText,
    ExternalLink,
    Calendar,
    Users,
    Search,
    Eye,
    Copy,
    X,
} from "lucide-react";
import DOMPurify from "dompurify";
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
    Cell,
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

    const [rejectEventModalOpen, setRejectEventModalOpen] = useState(false);
    const [rejectEventReason, setRejectEventReason] = useState("");

    const [toggleResaleModalOpen, setToggleResaleModalOpen] = useState(false);

    const [rejectCancelModalOpen, setRejectCancelModalOpen] = useState(false);
    const [rejectCancelReason, setRejectCancelReason] = useState("");

    const [actionLoading, setActionLoading] = useState(false);

    const [activeTab, setActiveTab] = useState("overview");

    const [orders, setOrders] = useState([]);
    const [totalOrders, setTotalOrders] = useState(0);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [orderPage, setOrderPage] = useState(1);
    const [orderTotalPages, setOrderTotalPages] = useState(1);
    const [orderSearch, setOrderSearch] = useState("");
    const [orderStatusFilter, setOrderStatusFilter] = useState("all");

    const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    const [tickets, setTickets] = useState([]);
    const [totalTickets, setTotalTickets] = useState(0);
    const [ticketsLoading, setTicketsLoading] = useState(false);
    const [ticketPage, setTicketPage] = useState(1);
    const [ticketTotalPages, setTicketTotalPages] = useState(1);
    const [ticketSearch, setTicketSearch] = useState("");
    const [ticketStatusFilter, setTicketStatusFilter] = useState("all");

    const [selectedTicketDetails, setSelectedTicketDetails] = useState(null);
    const [ticketHistory, setTicketHistory] = useState([]);
    const [ticketDetailsLoading, setTicketDetailsLoading] = useState(false);
    const [ticketModalOpen, setTicketModalOpen] = useState(false);

    const [cancelOrderModalOpen, setCancelOrderModalOpen] = useState(false);
    const [orderToCancel, setOrderToCancel] = useState(null);
    const [cancelOrderReason, setCancelOrderReason] = useState("");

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

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    useEffect(() => {
        if (data?.event?.status === "pending_cancellation") {
            fetchCancellationRequest();
        }
    }, [data?.event?.status, fetchCancellationRequest]);

    const fetchEventOrders = useCallback(async () => {
        try {
            setOrdersLoading(true);
            const res = await adminService.getEventOrders(id, {
                page: orderPage,
                limit: 10,
                search: orderSearch,
                status: orderStatusFilter !== "all" ? orderStatusFilter : "",
            });
            if (res.success) {
                setOrders(res.data.orders);
                setTotalOrders(res.data.total);
                setOrderTotalPages(res.data.totalPages);
            }
        } catch (error) {
            toast.error("Lỗi tải danh sách đơn hàng");
        } finally {
            setOrdersLoading(false);
        }
    }, [id, orderPage, orderSearch, orderStatusFilter]);

    const fetchTickets = useCallback(async () => {
        try {
            setTicketsLoading(true);
            const res = await adminService.getEventTickets(id, {
                page: ticketPage,
                limit: 10,
                search: ticketSearch,
                status: ticketStatusFilter !== "all" ? ticketStatusFilter : ""
            });
            if (res.success) {
                setTickets(res.data.tickets);
                setTotalTickets(res.data.total);
                setTicketTotalPages(res.data.totalPages);
            }
        } catch (error) {
            toast.error("Lỗi tải danh sách vé");
        } finally {
            setTicketsLoading(false);
        }
    }, [id, ticketPage, ticketSearch, ticketStatusFilter]);

    useEffect(() => {
        if (activeTab === "orders") {
            fetchEventOrders();
        } else if (activeTab === "tickets") {
            fetchTickets();
        }
    }, [activeTab, fetchEventOrders, fetchTickets]);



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
                fetchDetails(); 
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi hủy sự kiện");
        } finally {
            setActionLoading(false);
        }
    };

    const handleApproveEvent = async (approved) => {
        if (!approved) {
            setRejectEventReason("");
            setRejectEventModalOpen(true);
            return;
        }
        submitApproveEvent(true, "");
    };

    const submitApproveEvent = async (approved, reason) => {
        try {
            setActionLoading(true);
            const res = await adminService.approveEvent(id, approved, reason || "");
            if (res.success) {
                toast.success(res.message);
                setRejectEventModalOpen(false);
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

    const handleToggleResale = () => {
        setToggleResaleModalOpen(true);
    };

    const submitToggleResale = async () => {
        try {
            setActionLoading(true);
            const res = await adminService.toggleEventResale(id, !data.event.isResaleAllowed);
            if (res.success) {
                toast.success(res.message);
                setToggleResaleModalOpen(false);
                fetchDetails();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi thay đổi trạng thái resale");
        } finally {
            setActionLoading(false);
        }
    };

    const handleApproveCancellation = async (actionType) => {
        if (actionType === "reject") {
            setRejectCancelReason("");
            setRejectCancelModalOpen(true);
            return;
        }
        submitApproveCancellation("approve", "");
    };

    const submitApproveCancellation = async (actionType, reason) => {
        try {
            setActionLoading(true);
            let res;
            if (actionType === "reject") {
                if (!reason.trim()) {
                    toast.error("Vui lòng nhập lý do từ chối");
                    return;
                }
                res = await adminService.rejectEventCancellation(id, reason);
            } else {
                res = await adminService.approveEventCancellation(id);
            }

            if (res.success) {
                toast.success(res.message);
                setCancellationModalOpen(false);
                setRejectCancelModalOpen(false);
                fetchDetails();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi phản hồi yêu cầu hủy");
        } finally {
            setActionLoading(false);
        }
    };

    const handleCancelOrder = async () => {
        if (!cancelOrderReason.trim() || !orderToCancel) return;
        setActionLoading(true);
        try {
            await adminService.cancelOrder(id, orderToCancel._id, cancelOrderReason);
            toast.success("Hủy đơn hàng & hoàn tiền thành công!");
            setCancelOrderModalOpen(false);
            setCancelOrderReason("");
            setOrderToCancel(null);
            fetchEventOrders(); 
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi hủy đơn hàng");
        } finally {
            setActionLoading(false);
        }
    };

    const handleViewDetails = (orderId) => {
        const order = orders.find((o) => o._id === orderId);
        if (order) setSelectedOrderDetails(order);
    };

    const handleViewTicket = async (ticketId) => {
        try {
            setTicketDetailsLoading(true);
            setTicketModalOpen(true);
            const res = await adminService.getEventTicketDetails(id, ticketId);
            if (res.success) {
                setSelectedTicketDetails(res.data.ticket);
                setTicketHistory(res.data.history);
            }
        } catch (error) {
            toast.error("Lỗi khi tải chi tiết vé");
            setTicketModalOpen(false);
        } finally {
            setTicketDetailsLoading(false);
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
                            <span
                                className={`px-3 py-1 rounded-full text-sm font-medium border whitespace-nowrap ${statusColors[event.status]}`}
                            >
                                {statusLabels[event.status] || event.status}
                            </span>
                        </div>
                        <p className="text-gray-500 text-sm mt-2">
                            Mã sự kiện: {event._id} • Tạo bởi: {event.createdBy?.full_name || "Chủ tổ chức"}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0 pt-1 md:pt-0">
                    <a
                        href={`/events/${event._id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-xl shadow-sm hover:bg-gray-50 transition-all font-medium text-sm"
                    >
                        <ExternalLink className="w-4 h-4" /> Xem trên trang khách hàng
                    </a>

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
                                onClick={handleToggleResale}
                                disabled={actionLoading}
                                className={`flex items-center gap-2 px-5 py-2.5 border rounded-xl shadow-sm transition-all font-medium text-sm disabled:opacity-50 ${
                                    event.isResaleAllowed
                                        ? "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
                                        : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                                }`}
                            >
                                <Ticket className="w-4 h-4" />
                                {event.isResaleAllowed ? "Khóa Resale" : "Mở Resale"}
                            </button>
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

            {data.openDisputes?.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center gap-4 shadow-sm">
                    <AlertTriangle className="w-6 h-6 text-red-600 shrink-0" />
                    <div className="flex-1">
                        <h3 className="text-red-800 font-bold text-sm">Cảnh báo: Có khiếu nại đang mở</h3>
                        <p className="text-red-700 text-sm mt-1">
                            Sự kiện này đang có {data.openDisputes.length} khiếu nại chưa được giải quyết. Không thể
                            giải ngân nếu còn khiếu nại đang mở.
                        </p>
                        <div className="mt-2 text-xs text-red-600 font-medium space-y-1">
                            {data.openDisputes.slice(0, 3).map((d) => (
                                <div key={d._id}>
                                    • {d.reason} (Người dùng: {d.userId?.email})
                                </div>
                            ))}
                            {data.openDisputes.length > 3 && (
                                <div>• Và {data.openDisputes.length - 3} khiếu nại khác...</div>
                            )}
                        </div>
                    </div>
                    <Link
                        to="/admin/disputes"
                        className="whitespace-nowrap px-4 py-2 bg-white border border-red-200 text-red-700 rounded-lg text-sm font-bold hover:bg-red-100 transition-colors shadow-sm"
                    >
                        Xử lý khiếu nại
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-500 font-medium">Doanh thu gộp</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-2">{formatCurrency(metrics.grossRevenue)}</h3>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-500 font-medium">Phí nền tảng thu được</p>
                    <h3 className="text-2xl font-bold text-primary-600 mt-2">
                        {formatCurrency(metrics.adminNetRevenue)}
                    </h3>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-500 font-medium">Thực nhận BTC</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-2">{formatCurrency(metrics.netRevenue)}</h3>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-500 font-medium">Vé đã bán</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-2">
                        {metrics.totalTicketsSold}{" "}
                        <span className="text-sm text-gray-400 font-normal">/ {metrics.totalTicketsIssued}</span>
                    </h3>
                </div>
            </div>

            <div className="flex border-b border-gray-200">
                <button
                    onClick={() => setActiveTab("overview")}
                    className={`pb-4 px-4 text-sm font-medium transition-colors border-b-2 ${activeTab === "overview" ? "border-primary-600 text-primary-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                >
                    Tổng quan
                </button>
                <button
                    onClick={() => setActiveTab("content")}
                    className={`pb-4 px-4 text-sm font-medium transition-colors border-b-2 ${activeTab === "content" ? "border-primary-600 text-primary-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                >
                    Nội dung sự kiện
                </button>
                <button
                    onClick={() => setActiveTab("orders")}
                    className={`pb-4 px-4 text-sm font-medium transition-colors border-b-2 ${activeTab === "orders" ? "border-primary-600 text-primary-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                >
                    Tra cứu đơn hàng
                </button>
                <button
                    onClick={() => setActiveTab("tickets")}
                    className={`pb-4 px-4 text-sm font-medium transition-colors border-b-2 ${activeTab === "tickets" ? "border-primary-600 text-primary-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                >
                    Danh sách vé
                </button>
            </div>

            {activeTab === "overview" && (
                <>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-6">Tốc độ bán vé (30 ngày qua)</h3>
                            <div className="h-75">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={salesVelocity}>
                                        <defs>
                                            <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.8} />
                                                <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                        <XAxis
                                            dataKey="date"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: "#6b7280", fontSize: 12 }}
                                            dy={10}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: "#6b7280", fontSize: 12 }}
                                            tickFormatter={(value) => value.toLocaleString("vi-VN")}
                                            width={80}
                                        />
                                        <Tooltip
                                            formatter={(value) => formatCurrency(value)}
                                            contentStyle={{
                                                borderRadius: "12px",
                                                border: "none",
                                                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                            }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="revenue"
                                            name="Doanh thu"
                                            stroke="#14b8a6"
                                            strokeWidth={2}
                                            fillOpacity={1}
                                            fill="url(#colorRevenue)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-6">Phân bổ hạng vé</h3>
                            <div className="h-75">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={ticketClassDistribution}
                                        layout="vertical"
                                        margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                                        <XAxis type="number" hide />
                                        <YAxis
                                            dataKey="name"
                                            type="category"
                                            axisLine={false}
                                            tickLine={false}
                                            width={80}
                                            tick={{ fill: "#4b5563", fontSize: 12 }}
                                        />
                                        <Tooltip
                                            cursor={{ fill: "#f3f4f6" }}
                                            formatter={(value, name, props) => [
                                                `${value} / ${props.payload.totalQuantity} vé`,
                                                "Đã bán",
                                            ]}
                                            contentStyle={{
                                                borderRadius: "12px",
                                                border: "none",
                                                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                            }}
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

                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Thông tin chung</h3>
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
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                <span className="text-gray-500 block mb-1">Thời gian bắt đầu:</span>
                                <span className="font-medium text-gray-900">{formatDate(event.startDate)}</span>
                            </div>
                            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                <span className="text-gray-500 block mb-1">Thời gian kết thúc:</span>
                                <span className="font-medium text-gray-900">{formatDate(event.endDate)}</span>
                            </div>
                            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                <span className="text-gray-500 block mb-1">Địa điểm:</span>
                                <span className="font-medium text-gray-900">
                                    {event.location?.name || event.venueId?.name || "Chưa cập nhật"}
                                </span>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {activeTab === "content" && (
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Banner sự kiện</h3>
                        <img
                            src={event.imageUrl}
                            alt={event.name}
                            className="w-full max-h-96 object-cover rounded-xl"
                        />
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Mô tả sự kiện</h3>
                        <div>
                            <div
                                className="prose max-w-none text-gray-700 text-sm event-description"
                                dangerouslySetInnerHTML={{
                                    __html: DOMPurify.sanitize((event.description || "Không có mô tả").replace(/&nbsp;/g, ' ')),
                                }}
                            />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">
                            Nghệ sĩ tham gia ({data.artists?.length || 0})
                        </h3>
                        {data.artists?.length > 0 ? (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {data.artists.map((artist) => (
                                    <div
                                        key={artist._id}
                                        className="flex flex-col items-center p-4 border border-gray-100 rounded-xl bg-gray-50 text-center"
                                    >
                                        <img
                                            src={artist.avatar}
                                            alt={artist.name}
                                            className="w-16 h-16 rounded-full object-cover mb-3"
                                        />
                                        <h4 className="font-medium text-gray-900 text-sm">{artist.name}</h4>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-500 text-sm">Chưa có nghệ sĩ nào.</p>
                        )}
                    </div>
                </div>
            )}

            {activeTab === "orders" && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
                        <h3 className="text-lg font-bold text-gray-900">Tra cứu đơn hàng</h3>
                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <select
                                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-primary-600 bg-white"
                                value={orderStatusFilter}
                                onChange={(e) => {
                                    setOrderStatusFilter(e.target.value);
                                    setOrderPage(1);
                                }}
                            >
                                <option value="all">Tất cả trạng thái</option>
                                <option value="pending">Chờ thanh toán</option>
                                <option value="processing">Đang xử lý</option>
                                <option value="completed">Thành công</option>
                                <option value="failed">Thất bại</option>
                                <option value="cancelled">Đã hủy</option>
                            </select>

                            <div className="relative flex-1 md:w-72">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Search className="text-gray-400 w-4 h-4" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Tìm mã đơn, ND CK, email, tên..."
                                    className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-primary-600"
                                    value={orderSearch}
                                    onChange={(e) => {
                                        setOrderSearch(e.target.value);
                                        setOrderPage(1);
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    {ordersLoading ? (
                        <div className="py-8 text-center text-gray-500">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                        </div>
                    ) : orders.length > 0 ? (
                        <>
                            <div className="flex items-center justify-between mb-4">
                                <p className="text-sm text-gray-500">
                                    Hiển thị {orders.length} trong tổng số{" "}
                                    <span className="font-medium text-gray-900">{totalOrders}</span> đơn hàng
                                </p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-gray-200 bg-gray-50">
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Mã đơn hàng</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">
                                                Nội dung chuyển khoản
                                            </th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Người mua</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Số lượng vé</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Tổng tiền</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Trạng thái</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Ngày đặt</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500 text-right">
                                                Hành động
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orders.map((order) => (
                                            <tr
                                                key={order._id}
                                                className="border-b border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer"
                                                onClick={() => handleViewDetails(order._id)}
                                            >
                                                <td className="py-3 px-4 text-sm">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono text-gray-600" title={order._id}>
                                                            {order._id.substring(0, 8)}...
                                                        </span>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                navigator.clipboard.writeText(order._id);
                                                                toast.success("Đã copy Mã đơn hàng");
                                                            }}
                                                            className="text-gray-400 hover:text-primary-600 transition-colors"
                                                            title="Copy Mã đơn hàng"
                                                        >
                                                            <Copy className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-medium text-gray-900 text-sm">
                                                    {order.paymentCode}
                                                </td>
                                                <td className="py-3 px-4 text-sm">
                                                    <div>{order.userId?.full_name}</div>
                                                    <div className="text-gray-500 text-xs">{order.userId?.email}</div>
                                                </td>
                                                <td className="py-3 px-4 text-sm">{order.ticketCount || 0}</td>
                                                <td className="py-3 px-4 text-sm font-medium">
                                                    {formatCurrency(order.grossAmount || order.finalAmount)}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span
                                                        className={`px-2.5 py-1 text-xs font-medium rounded-full 
                                                        ${
                                                            order.status === "completed"
                                                                ? "bg-green-100 text-green-700"
                                                                : order.status === "pending"
                                                                  ? "bg-yellow-100 text-yellow-700"
                                                                  : order.status === "processing"
                                                                    ? "bg-blue-100 text-blue-700"
                                                                    : order.status === "failed"
                                                                      ? "bg-red-100 text-red-700"
                                                                      : "bg-gray-100 text-gray-700"
                                                        }`}
                                                    >
                                                        {order.status === "completed"
                                                            ? "Thành công"
                                                            : order.status === "pending"
                                                              ? "Chờ thanh toán"
                                                              : order.status === "processing"
                                                                ? "Đang xử lý"
                                                                : order.status === "failed"
                                                                  ? "Thất bại"
                                                                  : "Đã hủy"}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-sm text-gray-500">
                                                    {formatDate(order.createdAt)}
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    {order.status === "completed" && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOrderToCancel(order);
                                                                setCancelOrderModalOpen(true);
                                                            }}
                                                            className="text-xs font-medium px-3 py-1.5 bg-white border border-red-200 text-red-600 rounded hover:bg-red-50 transition-colors"
                                                        >
                                                            Hủy & Hoàn tiền
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {orderTotalPages > 1 && (
                                <div className="flex items-center justify-between mt-6">
                                    <span className="text-sm text-gray-500">
                                        Trang {orderPage} / {orderTotalPages}
                                    </span>
                                    <div className="flex gap-2">
                                        <button
                                            disabled={orderPage === 1}
                                            onClick={() => setOrderPage((p) => p - 1)}
                                            className="px-3 py-1 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50"
                                        >
                                            Trước
                                        </button>
                                        <button
                                            disabled={orderPage === orderTotalPages}
                                            onClick={() => setOrderPage((p) => p + 1)}
                                            className="px-3 py-1 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50"
                                        >
                                            Sau
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="py-12 text-center text-gray-500">Không tìm thấy đơn hàng nào.</div>
                    )}
                </div>
            )}

            {activeTab === "tickets" && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
                        <h3 className="text-lg font-bold text-gray-900">Danh sách vé</h3>
                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <select
                                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-primary-600 bg-white"
                                value={ticketStatusFilter}
                                onChange={(e) => {
                                    setTicketStatusFilter(e.target.value);
                                    setTicketPage(1);
                                }}
                            >
                                <option value="all">Tất cả trạng thái</option>
                                <option value="active">Hiệu lực</option>
                                <option value="checked_in">Đã check-in</option>
                                <option value="cancelled">Đã hủy</option>
                            </select>

                            <div className="relative flex-1 md:w-72">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Search className="text-gray-400 w-4 h-4" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Tìm mã vé..."
                                    className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-primary-600"
                                    value={ticketSearch}
                                    onChange={(e) => {
                                        setTicketSearch(e.target.value);
                                        setTicketPage(1);
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    {ticketsLoading ? (
                        <div className="py-8 text-center text-gray-500">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                        </div>
                    ) : tickets.length > 0 ? (
                        <>
                            <div className="flex items-center justify-between mb-4">
                                <p className="text-sm text-gray-500">
                                    Hiển thị {tickets.length} trong tổng số{" "}
                                    <span className="font-medium text-gray-900">{totalTickets}</span> vé
                                </p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-gray-200 bg-gray-50">
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Mã vé</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Người mua</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Loại vé</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Giá vé</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Trạng thái</th>
                                            <th className="py-3 px-4 font-medium text-sm text-gray-500">Ngày cấp</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tickets.map((ticket) => (
                                            <tr
                                                key={ticket._id}
                                                className="border-b border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer"
                                                onClick={() => handleViewTicket(ticket._id)}
                                            >
                                                <td className="py-3 px-4 text-sm">
                                                    <span className="font-mono font-medium text-gray-800">{ticket.ticketCode}</span>
                                                </td>
                                                <td className="py-3 px-4 text-sm">
                                                    <div>{ticket.userId?.full_name}</div>
                                                    <div className="text-xs text-gray-500">{ticket.userId?.email}</div>
                                                </td>
                                                <td className="py-3 px-4 text-sm text-gray-600">
                                                    {ticket.ticketTypeId?.name}
                                                </td>
                                                <td className="py-3 px-4 text-sm font-medium">
                                                    {formatCurrency(ticket.ticketTypeId?.price || ticket.price || ticket.purchasePrice)}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span
                                                        className={`px-2.5 py-1 text-xs font-medium rounded-full 
                                                        ${
                                                            ticket.status === "active"
                                                                ? "bg-green-100 text-green-700"
                                                                : ticket.status === "checked_in"
                                                                  ? "bg-blue-100 text-blue-700"
                                                                  : "bg-gray-100 text-gray-700"
                                                        }`}
                                                    >
                                                        {ticket.status === "active"
                                                            ? "Hiệu lực"
                                                            : ticket.status === "checked_in"
                                                              ? "Đã check-in"
                                                              : "Đã hủy"}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-sm text-gray-500">
                                                    {formatDate(ticket.issuedAt || ticket.createdAt)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {ticketTotalPages > 1 && (
                                <div className="flex items-center justify-between mt-6">
                                    <span className="text-sm text-gray-500">
                                        Trang {ticketPage} / {ticketTotalPages}
                                    </span>
                                    <div className="flex gap-2">
                                        <button
                                            disabled={ticketPage === 1}
                                            onClick={() => setTicketPage((p) => p - 1)}
                                            className="px-3 py-1 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50"
                                        >
                                            Trước
                                        </button>
                                        <button
                                            disabled={ticketPage === ticketTotalPages}
                                            onClick={() => setTicketPage((p) => p + 1)}
                                            className="px-3 py-1 border border-gray-200 rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50"
                                        >
                                            Sau
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="py-12 text-center text-gray-500">Không tìm thấy vé nào.</div>
                    )}
                </div>
            )}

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
                            Hành động này sẽ <strong>đóng băng sự kiện</strong> và bắt đầu tiến trình{" "}
                            <strong>hoàn tiền vé tự động</strong> cho khách hàng. Vui lòng nhập lý do cụ thể để gửi cho
                            Ban tổ chức.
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
                                {actionLoading ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : null}
                                Xác nhận Hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}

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
                                {actionLoading ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : null}
                                Xác nhận Đình chỉ
                            </button>
                        </div>
                    </div>
                </div>
            )}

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
                                                <a
                                                    key={idx}
                                                    href={img}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="block relative group"
                                                >
                                                    <img
                                                        src={img}
                                                        alt="proof"
                                                        className="w-full h-24 object-cover rounded-lg border border-gray-200"
                                                    />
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
                                {actionLoading ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : null}
                                Đồng ý cho Hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {cancelOrderModalOpen && orderToCancel && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <div className="flex items-center gap-3 text-red-600 mb-4">
                            <div className="p-2 bg-red-100 rounded-full">
                                <AlertTriangle className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold">Hủy & Hoàn tiền đơn hàng</h3>
                        </div>

                        <p className="text-gray-600 text-sm mb-4">
                            Bạn đang thực hiện hủy đơn hàng{" "}
                            <span className="font-mono font-bold text-gray-800">
                                {orderToCancel._id.substring(0, 8).toUpperCase()}
                            </span>
                            . Số tiền{" "}
                            <span className="font-bold text-red-600">{formatCurrency(orderToCancel.finalAmount)}</span>{" "}
                            sẽ được trừ khỏi sự kiện và hoàn lại vào ví nội bộ của người mua.
                        </p>

                        <textarea
                            className="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm outline-none mb-6 resize-none h-24"
                            placeholder="Nhập lý do hủy đơn (VD: Khách hàng khiếu nại)..."
                            value={cancelOrderReason}
                            onChange={(e) => setCancelOrderReason(e.target.value)}
                        />

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setCancelOrderModalOpen(false);
                                    setCancelOrderReason("");
                                    setOrderToCancel(null);
                                }}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={handleCancelOrder}
                                disabled={actionLoading || !cancelOrderReason.trim()}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {actionLoading ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : null}
                                Xác nhận Hủy đơn
                            </button>
                        </div>
                    </div>
                </div>
            )}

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
                                            className={`px-3 py-1 rounded-full text-xs font-semibold border inline-block ${
                                                selectedOrderDetails.status === "completed"
                                                    ? "bg-green-100 text-green-700 border-green-200"
                                                    : selectedOrderDetails.status === "pending"
                                                      ? "bg-yellow-100 text-yellow-700 border-yellow-200"
                                                      : selectedOrderDetails.status === "processing"
                                                        ? "bg-blue-100 text-blue-700 border-blue-200"
                                                        : selectedOrderDetails.status === "failed"
                                                          ? "bg-red-100 text-red-700 border-red-200"
                                                          : "bg-gray-100 text-gray-700 border-gray-200"
                                            }`}
                                        >
                                            {selectedOrderDetails.status === "completed"
                                                ? "Thành công"
                                                : selectedOrderDetails.status === "pending"
                                                  ? "Chờ thanh toán"
                                                  : selectedOrderDetails.status === "processing"
                                                    ? "Đang xử lý"
                                                    : selectedOrderDetails.status === "failed"
                                                      ? "Thất bại"
                                                      : "Đã hủy"}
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

                            {selectedOrderDetails.orderItems && (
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

                            <div className="border-t border-gray-100 pt-4 mt-6 flex justify-between items-center">
                                <span className="text-gray-600 font-medium">Tổng thanh toán:</span>
                                <span className="text-2xl font-black text-emerald-600">
                                    {formatCurrency(selectedOrderDetails.finalAmount)}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {ticketModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setTicketModalOpen(false)}
                    ></div>
                    <div className="relative bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
                        <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex items-center justify-between z-10">
                            <h2 className="text-xl font-bold text-gray-900">Chi tiết vé</h2>
                            <button
                                onClick={() => setTicketModalOpen(false)}
                                className="p-2 bg-gray-100 text-gray-500 hover:bg-gray-200 rounded-full transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6">
                            {ticketDetailsLoading ? (
                                <div className="py-12 flex justify-center">
                                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
                                </div>
                            ) : selectedTicketDetails ? (
                                <div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                        <div className="space-y-4">
                                            <div>
                                                <div className="text-sm text-gray-500 mb-1">Mã vé</div>
                                                <div className="font-mono font-bold text-xl text-primary-600">
                                                    {selectedTicketDetails.ticketCode}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-sm text-gray-500 mb-1">Loại vé</div>
                                                <div className="font-medium text-gray-900">
                                                    {selectedTicketDetails.ticketTypeId?.name}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-sm text-gray-500 mb-1">Giá vé</div>
                                                <div className="font-medium text-gray-900">
                                                    {formatCurrency(
                                                        selectedTicketDetails.ticketTypeId?.price ||
                                                            selectedTicketDetails.purchasePrice ||
                                                            selectedTicketDetails.price,
                                                    )}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-sm text-gray-500 mb-1">Trạng thái</div>
                                                <span
                                                    className={`px-3 py-1 text-xs font-medium rounded-full 
                                                    ${
                                                        selectedTicketDetails.status === "active"
                                                            ? "bg-green-100 text-green-700"
                                                            : selectedTicketDetails.status === "checked_in"
                                                              ? "bg-blue-100 text-blue-700"
                                                              : "bg-gray-100 text-gray-700"
                                                    }`}
                                                >
                                                    {selectedTicketDetails.status === "active"
                                                        ? "Hiệu lực"
                                                        : selectedTicketDetails.status === "checked_in"
                                                          ? "Đã check-in"
                                                          : "Đã hủy"}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <div>
                                                <div className="text-sm text-gray-500 mb-1">Người mua / Sở hữu</div>
                                                <div className="font-medium text-gray-900">
                                                    {selectedTicketDetails.userId?.full_name}
                                                </div>
                                                <div className="text-sm text-gray-600">
                                                    {selectedTicketDetails.userId?.email}
                                                </div>
                                                <div className="text-sm text-gray-600">
                                                    {selectedTicketDetails.userId?.phone}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-sm text-gray-500 mb-1">Ngày cấp</div>
                                                <div className="font-medium text-gray-900">
                                                    {formatDate(selectedTicketDetails.issuedAt || selectedTicketDetails.createdAt)}
                                                </div>
                                            </div>
                                            {selectedTicketDetails.checkedInAt && (
                                                <div>
                                                    <div className="text-sm text-gray-500 mb-1">Thời gian check-in</div>
                                                    <div className="font-medium text-gray-900">
                                                        {formatDate(selectedTicketDetails.checkedInAt)}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {ticketHistory.length > 0 && (
                                        <div>
                                            <h3 className="text-lg font-bold text-gray-900 mb-4">Lịch sử vé</h3>
                                            <div className="relative border-l-2 border-gray-100 ml-3 space-y-6">
                                                {ticketHistory.map((history, idx) => (
                                                    <div key={idx} className="relative pl-6">
                                                        <div className="absolute -left-2.25 top-1.5 w-4 h-4 rounded-full bg-white border-2 border-primary-500"></div>
                                                        <div className="mb-1 text-sm font-medium text-gray-900 flex items-center gap-2">
                                                            <span>
                                                                {history.action === "issued" && "Vé được phát hành"}
                                                                {history.action === "checked_in" && "Check-in thành công"}
                                                                {history.action === "transferred" && "Chuyển nhượng vé"}
                                                                {history.action === "cancelled" && "Vé bị hủy"}
                                                                {history.action === "locked" && "Khóa vé"}
                                                                {history.action === "listed" && "Đăng bán lại"}
                                                            </span>
                                                            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                                                                {formatDate(history.createdAt)}
                                                            </span>
                                                        </div>
                                                        {history.performedBy && (
                                                            <div className="text-sm text-gray-600">
                                                                Thực hiện bởi:{" "}
                                                                <span className="font-medium">
                                                                    {history.performedBy.full_name}
                                                                </span>{" "}
                                                                ({history.performedBy.email})
                                                            </div>
                                                        )}
                                                        {history.reason && (
                                                            <div className="text-sm text-gray-500 italic mt-1">
                                                                Lý do: {history.reason}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-center py-10 text-gray-500">Không tìm thấy thông tin vé</div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {rejectEventModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <div className="flex items-center gap-3 text-red-600 mb-4">
                            <h3 className="text-xl font-bold">Từ chối sự kiện</h3>
                        </div>
                        <p className="text-gray-600 text-sm mb-4">Vui lòng nhập lý do từ chối sự kiện này:</p>
                        <textarea
                            className="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm outline-none mb-6 resize-none h-24"
                            placeholder="Nhập lý do từ chối..."
                            value={rejectEventReason}
                            onChange={(e) => setRejectEventReason(e.target.value)}
                        />
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setRejectEventModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={() => submitApproveEvent(false, rejectEventReason)}
                                disabled={actionLoading || !rejectEventReason.trim()}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {actionLoading ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : null}
                                Xác nhận từ chối
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {toggleResaleModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <div className="flex items-center gap-3 text-yellow-600 mb-4">
                            <h3 className="text-xl font-bold">Xác nhận thay đổi</h3>
                        </div>
                        <p className="text-gray-600 text-sm mb-6">
                            {data?.event?.isResaleAllowed 
                                ? "Bạn có chắc chắn muốn khóa tính năng chuyển nhượng vé cho sự kiện này? Các giao dịch đang rao bán sẽ bị huỷ." 
                                : "Bạn muốn mở lại tính năng chuyển nhượng vé cho sự kiện này?"}
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setToggleResaleModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={submitToggleResale}
                                disabled={actionLoading}
                                className="px-4 py-2 bg-yellow-600 text-white rounded-lg font-medium hover:bg-yellow-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {actionLoading ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : null}
                                Xác nhận
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {rejectCancelModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <div className="flex items-center gap-3 text-red-600 mb-4">
                            <h3 className="text-xl font-bold">Từ chối yêu cầu hủy</h3>
                        </div>
                        <p className="text-gray-600 text-sm mb-4">Vui lòng nhập lý do từ chối yêu cầu hủy này:</p>
                        <textarea
                            className="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm outline-none mb-6 resize-none h-24"
                            placeholder="Nhập lý do từ chối..."
                            value={rejectCancelReason}
                            onChange={(e) => setRejectCancelReason(e.target.value)}
                        />
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setRejectCancelModalOpen(false)}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={() => submitApproveCancellation("reject", rejectCancelReason)}
                                disabled={actionLoading || !rejectCancelReason.trim()}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {actionLoading ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : null}
                                Xác nhận từ chối
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
