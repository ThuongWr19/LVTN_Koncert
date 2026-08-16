import { useState, useEffect } from "react";
import { Receipt, Calendar, CreditCard, Loader2Icon, CheckCircle2, Clock, XCircle, Info, Download } from "lucide-react";
import orderService from "../../../services/orderService";
import { formatCurrency, formatDateTime } from "../../../utils/formatters";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import Modal from "../../../components/common/Modal";

const TransactionContent = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cancelModal, setCancelModal] = useState({ isOpen: false, orderId: null });
    const [detailsModal, setDetailsModal] = useState({ isOpen: false, data: null, loading: false });
    const [isDownloading, setIsDownloading] = useState(false);
    const navigate = useNavigate();

    const handleDownloadInvoice = async (order) => {
        setIsDownloading(true);
        try {
            const res = await orderService.exportInvoicePdf(order._id);
            const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Invoice_${order.paymentCode || order._id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
            toast.success("Tải hóa đơn PDF thành công!");
        } catch (error) {
            console.error(error);
            toast.error("Không thể tải PDF. Vui lòng thử lại sau.");
        } finally {
            setIsDownloading(false);
        }
    };

    const handleViewDetails = async (orderId) => {
        setDetailsModal({ isOpen: true, data: null, loading: true });
        try {
            const response = await orderService.getOrderDetail(orderId);
            if (response.data.success) {
                setDetailsModal({ isOpen: true, data: response.data.data, loading: false });
            }
        } catch (error) {
            console.error("View detail error", error);
            toast.error("Không thể tải chi tiết đơn hàng");
            setDetailsModal({ isOpen: false, data: null, loading: false });
        }
    };

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const response = await orderService.getMyOrders();
                if (response.data.success) {
                    setOrders(response.data.data);
                }
            } catch (error) {
                console.error("Failed to load transactions", error);
                toast.error("Không thể tải lịch sử giao dịch");
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, []);

    const handleCancelOrder = (orderId) => {
        setCancelModal({ isOpen: true, orderId });
    };

    const confirmCancelOrder = async () => {
        const orderId = cancelModal.orderId;
        if (!orderId) return;
        
        try {
            const response = await orderService.cancelOrder(orderId);
            if (response.data.success) {
                toast.success(response.data.message || "Đã huỷ đơn hàng thành công");
                setOrders(prevOrders => 
                    prevOrders.map(order => 
                        order._id === orderId ? { ...order, status: "cancelled" } : order
                    )
                );
            }
        } catch (error) {
            console.error("Cancel order error", error);
            toast.error(error.response?.data?.message || "Không thể huỷ đơn hàng");
        } finally {
            setCancelModal({ isOpen: false, orderId: null });
        }
    };

    const getStatusInfo = (status) => {
        switch (status) {
            case "completed":
                return {
                    label: "Thành công",
                    style: "bg-emerald-100 text-emerald-700 border-emerald-200",
                    icon: <CheckCircle2 className="w-3.5 h-3.5" />
                };
            case "pending":
                return {
                    label: "Đang chờ thanh toán",
                    style: "bg-amber-100 text-amber-700 border-amber-200",
                    icon: <Clock className="w-3.5 h-3.5" />
                };
            case "cancelled":
                return {
                    label: "Đã hủy",
                    style: "bg-red-100 text-red-700 border-red-200",
                    icon: <XCircle className="w-3.5 h-3.5" />
                };
            default:
                return {
                    label: status,
                    style: "bg-gray-100 text-gray-700 border-gray-200",
                    icon: null
                };
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20">
                <Loader2Icon className="w-10 h-10 text-[#1F7A54] animate-spin" />
            </div>
        );
    }

    return (
        <div className="w-full">
            <div className="mb-6">
                <h2 className="text-lg uppercase font-black tracking-wider text-gray-800">Lịch sử giao dịch</h2>
                <p className="text-base text-gray-700 mt-1">Quản lý các hóa đơn và lịch sử mua vé của bạn</p>
            </div>

            {orders.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 flex flex-col items-center justify-center text-center shadow-sm min-h-75">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                        <Receipt className="w-8 h-8 text-gray-300" />
                    </div>
                    <h3 className="text-sm font-bold text-gray-900 mb-1">Chưa có giao dịch nào</h3>
                    <p className="text-xs text-gray-500 max-w-xs">Bạn chưa thực hiện bất kỳ giao dịch mua vé nào trên hệ thống.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {orders.map((order) => {
                        const statusInfo = getStatusInfo(order.status);
                        const dateTimeStr = formatDateTime(order.createdAt);
                        const day = dateTimeStr !== "N/A" ? dateTimeStr.split(" ")[0] : "N/A";
                        const time = dateTimeStr !== "N/A" ? dateTimeStr.split(" ")[1] : "";
                        
                        return (
                            <div key={order._id} className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                                {order.status === "pending" && (
                                    <div className="absolute top-0 right-0 w-16 h-16 bg-amber-100 translate-x-8 -translate-y-8 rotate-45 group-hover:scale-110 transition-transform"></div>
                                )}
                                
                                <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 relative z-10">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border flex items-center gap-1.5 ${statusInfo.style}`}>
                                                {statusInfo.icon} {statusInfo.label}
                                            </span>
                                            <span className="text-xs font-mono font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                                                #{order.paymentCode || order._id.toString().slice(-8).toUpperCase()}
                                            </span>
                                        </div>
                                        <h3 className="text-base font-bold text-gray-900 line-clamp-1">
                                            {order.eventId?.name || "Sự kiện không xác định"}
                                        </h3>
                                        <div className="flex items-center gap-4 mt-2 text-xs font-medium text-gray-500">
                                            <span className="flex items-center gap-1.5">
                                                <Calendar className="w-4 h-4 text-gray-400" />
                                                {day} lúc {time}
                                            </span>
                                            <span className="flex items-center gap-1.5">
                                                <CreditCard className="w-4 h-4 text-gray-400" />
                                                {order.paymentMethod === "sepay" ? "Chuyển khoản (SePay)" : (order.paymentMethod === "vnpay" ? "Ví VNPay" : order.paymentMethod)}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col md:items-end justify-between border-t md:border-t-0 pt-4 md:pt-0 border-gray-100">
                                        <div className="text-lg font-black text-[#1F7A54] mb-2">
                                            {formatCurrency(order.finalAmount)}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button 
                                                onClick={() => handleViewDetails(order._id)}
                                                className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 text-xs font-bold rounded-xl transition-colors shadow-sm"
                                            >
                                                Chi tiết
                                            </button>
                                            {order.status === "pending" ? (
                                                <div className="flex items-center gap-2">
                                                    <button 
                                                        onClick={() => handleCancelOrder(order._id)}
                                                        className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold rounded-xl transition-colors shadow-sm"
                                                    >
                                                        Hủy đơn hàng
                                                    </button>
                                                    <button 
                                                        onClick={() => navigate(`/checkout/payment/${order._id}`)}
                                                        className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-colors shadow-sm shadow-amber-500/20"
                                                    >
                                                        Thanh toán ngay
                                                    </button>
                                                </div>
                                            ) : order.status === "completed" ? (
                                                <div className="flex items-center gap-2">
                                                    <button 
                                                        onClick={() => handleDownloadInvoice(order)}
                                                        disabled={isDownloading}
                                                        className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#1F7A54] border border-emerald-200 text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center gap-1 disabled:opacity-70"
                                                    >
                                                        <Download className="w-3.5 h-3.5" /> PDF
                                                    </button>
                                                    <button 
                                                        onClick={() => navigate(`/account?tab=tickets`)}
                                                        className="px-4 py-2 bg-[#1F7A54] hover:bg-[#165a3d] text-white text-xs font-bold rounded-xl transition-colors shadow-sm shadow-[#1F7A54]/20"
                                                    >
                                                        Xem vé của bạn
                                                    </button>
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <Modal
                isOpen={cancelModal.isOpen}
                onClose={() => setCancelModal({ isOpen: false, orderId: null })}
                title="Xác nhận huỷ đơn hàng"
                icon={XCircle}
                iconColor="text-red-500"
                footer={
                    <>
                        <button
                            onClick={() => setCancelModal({ isOpen: false, orderId: null })}
                            className="px-4 py-2 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl font-medium transition-colors"
                        >
                            Đóng
                        </button>
                        <button
                            onClick={confirmCancelOrder}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors shadow-sm shadow-red-600/20"
                        >
                            Đồng ý huỷ
                        </button>
                    </>
                }
            >
                <p className="text-gray-600 text-sm">
                    Bạn có chắc chắn muốn huỷ đơn hàng này không? Quá trình này không thể hoàn tác và các vé trong đơn hàng sẽ được hệ thống trả lại.
                </p>
            </Modal>

            <Modal
                isOpen={detailsModal.isOpen}
                onClose={() => setDetailsModal({ isOpen: false, data: null, loading: false })}
                title="Chi tiết đơn hàng"
                icon={Info}
                iconColor="text-blue-500"
                footer={
                    <div className="flex gap-2 w-full">
                        {detailsModal.data?.order?.status === "completed" && (
                            <button
                                onClick={() => handleDownloadInvoice(detailsModal.data.order)}
                                disabled={isDownloading}
                                className="px-4 py-2 bg-[#1F7A54] hover:bg-[#165a3d] text-white rounded-xl font-bold transition-colors w-full disabled:opacity-70 flex justify-center items-center gap-2"
                            >
                                <Download className="w-4 h-4" />
                                {isDownloading ? "Đang tải..." : "Tải Hóa Đơn PDF"}
                            </button>
                        )}
                        <button
                            onClick={() => setDetailsModal({ isOpen: false, data: null, loading: false })}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold transition-colors w-full"
                        >
                            Đóng
                        </button>
                    </div>
                }
            >
                {detailsModal.loading ? (
                    <div className="flex justify-center p-8"><Loader2Icon className="w-8 h-8 animate-spin text-[#1F7A54]" /></div>
                ) : detailsModal.data ? (
                    <div className="space-y-4 text-sm text-gray-700">
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
                            <p><strong>Mã đơn:</strong> #{detailsModal.data.order.paymentCode || detailsModal.data.order._id.slice(-8).toUpperCase()}</p>
                            <p><strong>Ngày đặt:</strong> {formatDateTime(detailsModal.data.order.createdAt)}</p>
                            <p><strong>Trạng thái:</strong> <span className={getStatusInfo(detailsModal.data.order.status).style + " px-2 py-0.5 rounded-md inline-flex items-center gap-1 text-xs"}>{getStatusInfo(detailsModal.data.order.status).icon} {getStatusInfo(detailsModal.data.order.status).label}</span></p>
                        </div>
                        
                        <div>
                            <h4 className="font-bold text-gray-900 mb-2 border-b pb-2">Danh sách vé đã đặt</h4>
                            <div className="space-y-3">
                                {detailsModal.data.items.map((item, idx) => (
                                    <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-lg border shadow-sm">
                                        <div>
                                            <p className="font-bold text-gray-800">{item.ticketTypeId?.name || "Vé"}</p>
                                            <p className="text-xs text-gray-500">Số lượng: {item.quantity}</p>
                                        </div>
                                        <p className="font-bold text-[#1F7A54]">{formatCurrency(item.subTotal)}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                        <div className="flex justify-between items-center bg-[#1F7A54]/10 p-4 rounded-xl border border-[#1F7A54]/20 mt-4">
                            <span className="font-bold text-gray-800">Tổng thanh toán:</span>
                            <span className="text-xl font-black text-[#1F7A54]">{formatCurrency(detailsModal.data.order.finalAmount)}</span>
                        </div>
                    </div>
                ) : (
                    <p className="text-center text-red-500">Không tìm thấy dữ liệu.</p>
                )}
            </Modal>
        </div>
    );
};

export default TransactionContent;
