import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Star, CheckCircle2, Shield, X, Rocket, Clock, Ticket, AlertTriangle } from "lucide-react";
import { adminService } from "../../services/adminService";
import voucherService from "../../services/voucherService";
import organizerService from "../../services/organizerService";
import publicService from "../../services/publicService";
import { toast } from "react-hot-toast";

const EventAdvertisementPage = () => {
    const { id } = useParams();
    const [packages, setPackages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedPackage, setSelectedPackage] = useState(null);
    const [qrModalOpen, setQrModalOpen] = useState(false);
    const [orderInfo, setOrderInfo] = useState(null);
    const [creatingOrder, setCreatingOrder] = useState(false);
    const [ordersHistory, setOrdersHistory] = useState([]);
    const [sepayConfig, setSepayConfig] = useState({ account: '0000000001', bank: 'MBBank', paymentTime: 15 });
    const [timeLeft, setTimeLeft] = useState(null);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
    const [voucherCodeInput, setVoucherCodeInput] = useState("");
    const [appliedVoucherData, setAppliedVoucherData] = useState(null);
    const [validatingVoucher, setValidatingVoucher] = useState(false);
    const [availableVouchers, setAvailableVouchers] = useState([]);
    const [paymentMethod, setPaymentMethod] = useState("sepay");
    const [walletBalance, setWalletBalance] = useState(0);
    const [eventDetail, setEventDetail] = useState(null);

    useEffect(() => {
        fetchPackages();
        fetchOrdersHistory();
        fetchVouchers();
        fetchWalletInfo();
        fetchEventDetail();
    }, []);

    async function fetchEventDetail() {
        try {
            const res = await publicService.getEventDetail(id);
            if (res.data.success) {
                setEventDetail(res.data.data.event);
            }
        } catch (error) {
            console.error("Lỗi lấy thông tin sự kiện", error);
        }
    }

    async function fetchWalletInfo() {
        try {
            const res = await organizerService.getWalletInfo();
            if (res.data.success) {
                setWalletBalance(res.data.data.walletBalance || 0);
            }
        } catch (error) {
            console.error("Lỗi lấy thông tin ví", error);
        }
    }

    async function fetchVouchers() {
        try {
            const res = await voucherService.getSystemVouchers("organizer");
            if (res.success) {
                const vouchersList = res.data.vouchers || res.data || [];
                const activeVouchers = vouchersList.filter(v => v.status === "active" && (!v.usageLimit || v.usedCount < v.usageLimit) && new Date(v.validFrom) <= new Date() && new Date(v.validUntil) >= new Date());
                setAvailableVouchers(activeVouchers);
            }
        } catch (error) {
            console.error("Lỗi lấy voucher", error);
        }
    }

    async function fetchOrdersHistory() {
        try {
            const res = await organizerService.getEventAdvertisementOrders(id);
            if (res.data.success) {
                setOrdersHistory(res.data.data);
                if (res.data.sepayAccount) {
                    setSepayConfig({ account: res.data.sepayAccount, bank: res.data.sepayBank, paymentTime: res.data.paymentTime || 15 });
                }
            }
        } catch (error) {
            console.error("Lỗi lấy lịch sử giao dịch", error);
        }
    };

    const handleCancelOrder = async (orderId) => {
        if (!window.confirm("Bạn có chắc chắn muốn hủy đơn hàng này?")) return;
        try {
            const res = await organizerService.cancelAdvertisementOrder(orderId);
            if (res.data.success) {
                toast.success("Hủy đơn hàng thành công");
                fetchOrdersHistory();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Có lỗi xảy ra khi hủy đơn hàng");
        }
    };

    const handleResumePayment = (order) => {
        setOrderInfo({
            order,
            sepayAccount: sepayConfig.account,
            sepayBank: sepayConfig.bank,
            paymentTime: sepayConfig.paymentTime || 15
        });
        setQrModalOpen(true);
    };

    useEffect(() => {
        let interval;
        if (qrModalOpen && orderInfo?.order) {
            interval = setInterval(async () => {
                try {
                    const res = await organizerService.getEventAdvertisementOrders(id);
                    if (res.data.success) {
                        setOrdersHistory(res.data.data);
                        const updatedOrder = res.data.data.find(o => o._id === orderInfo.order._id);
                        if (updatedOrder && updatedOrder.status === 'paid') {
                            clearInterval(interval);
                            setQrModalOpen(false);
                            toast.success("🎉 Thanh toán thành công! Sự kiện của bạn đã được đẩy lên trang nổi bật.", { duration: 5000 });
                        }
                    }
                } catch (error) {
                    console.error("Lỗi kiểm tra trạng thái thanh toán", error);
                }
            }, 3000);
        }
        return () => clearInterval(interval);
    }, [qrModalOpen, orderInfo, id]);

    useEffect(() => {
        let timerInterval;
        if (qrModalOpen && orderInfo?.order?.createdAt) {
            const expireTime = new Date(orderInfo.order.createdAt).getTime() + (orderInfo.paymentTime || 15) * 60 * 1000;
            
            const updateTimer = () => {
                const now = new Date().getTime();
                const diff = expireTime - now;
                if (diff <= 0) {
                    clearInterval(timerInterval);
                    setTimeLeft("00:00");
                    setQrModalOpen(false);
                    toast.error("Hết thời gian thanh toán. Đơn hàng đã tự động bị hủy.");
                    fetchOrdersHistory(); 
                } else {
                    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                    const s = Math.floor((diff % (1000 * 60)) / 1000);
                    setTimeLeft(`${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
                }
            };
            
            updateTimer();
            timerInterval = setInterval(updateTimer, 1000);
        }
        return () => clearInterval(timerInterval);
    }, [qrModalOpen, orderInfo]);

    async function fetchPackages() {
        try {
            setLoading(true);
            const res = await organizerService.getAdvertisementPackages();
            if (res.data.success) {
                setPackages(res.data.data.filter(pkg => pkg.status === "active"));
            }
        } catch (error) {
            toast.error("Không thể tải danh sách gói quảng cáo");
        } finally {
            setLoading(false);
        }
    };

    const handleOpenCheckout = (pkg) => {
        setSelectedPackage(pkg);
        setVoucherCodeInput("");
        setAppliedVoucherData(null);
        setCheckoutModalOpen(true);
    };

    const handleApplyVoucher = async () => {
        if (!voucherCodeInput.trim()) {
            toast.error("Vui lòng nhập mã giảm giá");
            return;
        }
        try {
            setValidatingVoucher(true);
            const res = await voucherService.validateSystemVoucher({
                code: voucherCodeInput.trim(),
                target: "organizer",
                orderAmount: selectedPackage.price
            });
            if (res.success) {
                setAppliedVoucherData(res.data);
                toast.success("Áp dụng mã giảm giá thành công");
            }
        } catch (error) {
            setAppliedVoucherData(null);
            toast.error(error.response?.data?.message || "Mã giảm giá không hợp lệ");
        } finally {
            setValidatingVoucher(false);
        }
    };

    const handleBuyPackage = async () => {
        try {
            setCreatingOrder(true);
            const res = await organizerService.createAdvertisementOrder({
                eventId: id,
                packageId: selectedPackage._id,
                voucherCode: appliedVoucherData?.voucher?.code,
                paymentMethod
            });
            if (res.data.success) {
                setCheckoutModalOpen(false);
                setOrderInfo({
                    order: res.data.data,
                    sepayAccount: res.data.sepayAccount || sepayConfig.account,
                    sepayBank: res.data.sepayBank || sepayConfig.bank,
                    paymentTime: res.data.paymentTime || sepayConfig.paymentTime || 15
                });
                if (res.data.data.amount === 0 || paymentMethod === "wallet") {
                    toast.success("🎉 Thanh toán thành công! Sự kiện của bạn đã được đẩy lên trang nổi bật.", { duration: 5000 });
                    fetchOrdersHistory();
                    fetchWalletInfo();
                } else {
                    setQrModalOpen(true);
                    fetchOrdersHistory();
                }
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Có lỗi xảy ra khi tạo đơn hàng");
        } finally {
            setCreatingOrder(false);
        }
    };

    const getPromotionStatus = () => {
        const paidOrders = ordersHistory.filter(o => o.status === "paid" && o.validUntil);
        if (paidOrders.length === 0) return null;
        
        const maxValidUntil = new Date(Math.max(...paidOrders.map(o => new Date(o.validUntil).getTime())));
        if (maxValidUntil > new Date()) return maxValidUntil;
        return null;
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Đang tải bảng giá...</div>;

    const promotedUntil = getPromotionStatus();

    const isEventEnded = eventDetail && (new Date(eventDetail.endDate) < new Date() || eventDetail.status === "completed");

    return (
        <div className="p-6">
            {isEventEnded && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 animate-in fade-in zoom-in">
                    <AlertTriangle className="w-6 h-6 text-red-500 shrink-0" />
                    <span className="text-red-700 font-medium text-lg">Sự kiện này đã kết thúc. Bạn không thể mua gói quảng cáo cho sự kiện này nữa.</span>
                </div>
            )}
            <div className="mb-8 max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-sm font-semibold mb-4">
                    <Star className="w-4 h-4 fill-amber-500" /> Đẩy Top Nổi Bật
                </div>
                <h1 className="text-3xl font-black text-gray-900 tracking-tight mb-4">
                    Thu hút thêm khách hàng với tính năng <span className="text-primary-600">Sự kiện nổi bật</span>
                </h1>
                <p className="text-gray-600 text-lg leading-relaxed">
                    Sự kiện của bạn sẽ được ghim ưu tiên trên Trang chủ, xuất hiện đầu tiên trong danh sách tìm kiếm và hiển thị tag "Nổi bật" bắt mắt để tối đa hóa lượng vé bán ra.
                </p>
                {promotedUntil && (
                    <div className="mt-6 inline-flex items-center gap-3 px-5 py-3 bg-emerald-50 border border-emerald-200 rounded-2xl">
                        <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                        <span className="text-emerald-800 font-medium text-lg">
                            Sự kiện đang được đẩy Top. Hạn chót: <strong className="text-emerald-900">{promotedUntil.toLocaleString("vi-VN")}</strong>
                        </span>
                    </div>
                )}
            </div>

            {availableVouchers.length > 0 && (
                <div className="mb-8 max-w-5xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Ticket className="w-6 h-6 text-primary-500" /> Ưu đãi dành riêng cho Ban tổ chức
                    </h2>
                    <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
                        {availableVouchers.map(voucher => (
                            <div key={voucher._id} className="min-w-[300px] snap-start bg-gradient-to-br from-primary-50 to-white border border-primary-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                                <div>
                                    <div className="flex justify-between items-start mb-3">
                                        <span className="font-black text-xl text-primary-700 tracking-wider bg-white px-3 py-1 rounded-lg border border-primary-100 border-dashed">{voucher.code}</span>
                                        <span className="text-xs font-bold px-2 py-1 bg-primary-100 text-primary-700 rounded-lg uppercase">
                                            {voucher.discountType === "percentage" ? `Giảm ${voucher.discountValue}%` : `Giảm ${(voucher.discountValue / 1000)}k`}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-600 mb-5">
                                        {voucher.minOrderValue > 0 ? `Áp dụng cho đơn từ ${voucher.minOrderValue.toLocaleString("vi-VN")}đ.` : "Áp dụng cho mọi gói quảng cáo."}
                                    </p>
                                </div>
                                <button 
                                    onClick={() => {
                                        setVoucherCodeInput(voucher.code);
                                        navigator.clipboard.writeText(voucher.code);
                                        toast.success(`Đã sao chép mã ${voucher.code}`);
                                    }}
                                    className="w-full py-2.5 bg-white border-2 border-primary-200 text-primary-700 hover:bg-primary-50 hover:border-primary-300 font-bold rounded-xl transition-all text-sm"
                                >
                                    Sao chép mã
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl">
                {packages.map((pkg, idx) => (
                    <div 
                        key={pkg._id} 
                        className={`relative overflow-hidden bg-white rounded-3xl p-6 border-2 transition-all hover:-translate-y-1 hover:shadow-xl border-gray-100 hover:border-primary-200`}
                    >
                        {pkg.bonusDays > 0 && (
                            <div className="absolute top-5 -right-8 rotate-45 bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-black py-1 px-10 shadow-md">
                                TẶNG {pkg.bonusDays} NGÀY
                            </div>
                        )}
                        <div className="mb-6 mt-2">
                            <h3 className="text-lg font-bold text-gray-900 mb-2">{pkg.name}</h3>
                            <div className="flex flex-col gap-1">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-3xl font-black text-gray-900">{pkg.price.toLocaleString("vi-VN")}đ</span>
                                    <span className="text-gray-500 font-medium">/ {pkg.durationInDays} ngày</span>
                                </div>
                                {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-sm font-medium text-gray-400 line-through">
                                            {pkg.originalPrice.toLocaleString("vi-VN")}đ
                                        </span>
                                        <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                                            GIẢM {Math.round((1 - pkg.price / pkg.originalPrice) * 100)}%
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4 mb-8">
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-primary-500 shrink-0 mt-0.5" />
                                <span className="text-gray-600">Ghim trên <strong>Trang chủ</strong> Koncert</span>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-primary-500 shrink-0 mt-0.5" />
                                <span className="text-gray-600">Ưu tiên hiển thị khi tìm kiếm</span>
                            </div>
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-primary-500 shrink-0 mt-0.5" />
                                <span className="text-gray-600">Gắn tag <strong>Nổi bật</strong> rực rỡ</span>
                            </div>
                            <div className="flex items-start gap-3">
                                <Shield className="w-5 h-5 text-primary-500 shrink-0 mt-0.5" />
                                <span className="text-gray-600">Cam kết tự động lên Top ngay khi thanh toán</span>
                            </div>
                        </div>

                        <button
                            onClick={() => handleOpenCheckout(pkg)}
                            disabled={isEventEnded}
                            className={`w-full py-3.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${isEventEnded ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-600/20'}`}
                        >
                            <Rocket className="w-5 h-5" />
                            Mua ngay {pkg.durationInDays + (pkg.bonusDays || 0)} ngày
                        </button>
                    </div>
                ))}
                {packages.length === 0 && (
                    <div className="col-span-full py-12 text-center bg-gray-50 rounded-3xl border border-gray-100 border-dashed">
                        <p className="text-gray-500 font-medium">Hiện tại chưa có gói quảng cáo nào.</p>
                    </div>
                )}
            </div>

            <div className="max-w-5xl mt-12">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Lịch sử giao dịch & Hóa đơn</h2>
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 border-b border-gray-100 text-gray-600">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Mã Đơn Hàng</th>
                                    <th className="px-6 py-4 font-semibold">Gói Quảng Cáo</th>
                                    <th className="px-6 py-4 font-semibold">Số Tiền</th>
                                    <th className="px-6 py-4 font-semibold">Mã Thanh Toán</th>
                                    <th className="px-6 py-4 font-semibold">Trạng Thái</th>
                                    <th className="px-6 py-4 font-semibold">Thời Hạn</th>
                                    <th className="px-6 py-4 font-semibold text-right">Thao Tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {ordersHistory.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                                            Bạn chưa mua gói quảng cáo nào cho sự kiện này.
                                        </td>
                                    </tr>
                                ) : (
                                    ordersHistory.map(order => (
                                        <tr key={order._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-gray-900">
                                                {order._id.substring(order._id.length - 8).toUpperCase()}
                                            </td>
                                            <td className="px-6 py-4 text-gray-600">
                                                {order.packageId?.name || "Gói cũ"}
                                            </td>
                                            <td className="px-6 py-4 font-medium text-gray-900">
                                                {order.amount.toLocaleString("vi-VN")}đ
                                            </td>
                                            <td className="px-6 py-4 font-mono text-gray-500">
                                                {order.paymentCode}
                                            </td>
                                            <td className="px-6 py-4">
                                                {order.status === "paid" ? (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                                                        Thành công
                                                    </span>
                                                ) : order.status === "pending" ? (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                                        Chờ thanh toán
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                                        Đã hủy
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-gray-600">
                                                {order.status === "paid" && order.validUntil 
                                                    ? new Date(order.validUntil).toLocaleDateString("vi-VN") 
                                                    : "-"}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button 
                                                    onClick={() => {
                                                        setSelectedOrder(order);
                                                        setDetailModalOpen(true);
                                                    }}
                                                    className="px-3 py-1.5 bg-gray-50 text-gray-700 hover:bg-gray-100 hover:text-primary-600 rounded-lg text-xs font-semibold transition-colors border border-gray-200"
                                                >
                                                    Chi tiết
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {detailModalOpen && selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDetailModalOpen(false)}></div>
                    <div className="relative bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in duration-200 p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Chi tiết Hóa Đơn</h2>
                            <button 
                                onClick={() => setDetailModalOpen(false)}
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="space-y-4 mb-6">
                            <div className="flex justify-between py-3 border-b border-gray-100">
                                <span className="text-gray-500">Mã đơn hàng:</span>
                                <span className="font-medium text-gray-900">{selectedOrder._id}</span>
                            </div>
                            <div className="flex justify-between py-3 border-b border-gray-100">
                                <span className="text-gray-500">Mã thanh toán:</span>
                                <span className="font-mono font-bold text-primary-600">{selectedOrder.paymentCode}</span>
                            </div>
                            <div className="flex justify-between py-3 border-b border-gray-100">
                                <span className="text-gray-500">Gói quảng cáo:</span>
                                <span className="font-medium text-gray-900">{selectedOrder.packageId?.name || "Gói không tồn tại"}</span>
                            </div>
                            <div className="flex justify-between py-3 border-b border-gray-100">
                                <span className="text-gray-500">Tổng tiền:</span>
                                <span className="font-black text-lg text-gray-900">{selectedOrder.amount.toLocaleString("vi-VN")}đ</span>
                            </div>
                            <div className="flex justify-between py-3 border-b border-gray-100">
                                <span className="text-gray-500">Trạng thái:</span>
                                <div>
                                    {selectedOrder.status === "paid" ? (
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800">Đã thanh toán</span>
                                    ) : selectedOrder.status === "pending" ? (
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-amber-100 text-amber-800">Chờ thanh toán</span>
                                    ) : (
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">Đã hủy</span>
                                    )}
                                </div>
                            </div>
                            <div className="flex justify-between py-3 border-b border-gray-100">
                                <span className="text-gray-500">Ngày tạo đơn:</span>
                                <span className="font-medium text-gray-900">{new Date(selectedOrder.createdAt).toLocaleString("vi-VN")}</span>
                            </div>
                        </div>

                        {selectedOrder.status === "pending" && (
                            <div className="flex gap-3 mt-8">
                                <button
                                    onClick={() => {
                                        setDetailModalOpen(false);
                                        handleResumePayment(selectedOrder);
                                    }}
                                    className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/20"
                                >
                                    Thanh toán ngay
                                </button>
                                <button
                                    onClick={() => {
                                        setDetailModalOpen(false);
                                        handleCancelOrder(selectedOrder._id);
                                    }}
                                    className="px-6 py-3 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl font-bold transition-colors"
                                >
                                    Hủy đơn
                                </button>
                            </div>
                        )}
                        
                        {selectedOrder.status === "paid" && (
                            <div className="mt-8 p-4 bg-emerald-50 text-emerald-700 rounded-xl flex items-center justify-center gap-2 font-medium">
                                <CheckCircle2 className="w-5 h-5" /> Đơn hàng đã hoàn tất
                            </div>
                        )}
                    </div>
                </div>
            )}

            {checkoutModalOpen && selectedPackage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setCheckoutModalOpen(false)}></div>
                    <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-200">
                        <button 
                            onClick={() => setCheckoutModalOpen(false)}
                            className="absolute top-4 right-4 p-2 bg-gray-100 text-gray-500 hover:bg-gray-200 rounded-full transition-colors z-10"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        <div className="p-8">
                            <h2 className="text-2xl font-black text-gray-900 mb-6">Thanh Toán Gói Quảng Cáo</h2>
                            
                            <div className="bg-gray-50 rounded-2xl p-4 mb-6">
                                <h3 className="font-bold text-gray-900 text-lg">{selectedPackage.name}</h3>
                                <div className="flex justify-between items-center mt-2">
                                    <span className="text-gray-500">Thời gian: {selectedPackage.durationInDays + (selectedPackage.bonusDays || 0)} ngày</span>
                                    <span className="font-bold text-gray-900">{selectedPackage.price.toLocaleString("vi-VN")}đ</span>
                                </div>
                            </div>

                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                                    <Ticket className="w-4 h-4 text-primary-500" /> Mã giảm giá (Voucher)
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="Nhập mã CODE"
                                        value={voucherCodeInput}
                                        onChange={(e) => setVoucherCodeInput(e.target.value.toUpperCase())}
                                        className="flex-1 px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none uppercase"
                                    />
                                    <button
                                        onClick={handleApplyVoucher}
                                        disabled={validatingVoucher || !voucherCodeInput}
                                        className="px-4 py-2 bg-gray-900 text-white font-medium rounded-xl hover:bg-gray-800 disabled:opacity-50"
                                    >
                                        {validatingVoucher ? "..." : "Áp dụng"}
                                    </button>
                                </div>
                                {appliedVoucherData && (
                                    <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-xl">
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="text-green-800 font-medium">Giảm giá:</span>
                                            <span className="font-bold text-green-700">-{appliedVoucherData.discountAmount.toLocaleString("vi-VN")}đ</span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-700 mb-3">Phương thức thanh toán</label>
                                <div className="space-y-3">
                                    <label onClick={() => setPaymentMethod('sepay')} className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${paymentMethod === 'sepay' ? 'border-primary-500 bg-primary-50/50' : 'border-gray-200 hover:border-primary-200'}`}>
                                        <div className="flex items-center gap-3">
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${paymentMethod === 'sepay' ? 'border-primary-500' : 'border-gray-300'}`}>
                                                {paymentMethod === 'sepay' && <div className="w-3 h-3 rounded-full bg-primary-500" />}
                                            </div>
                                            <span className="font-medium text-gray-900">Chuyển khoản ngân hàng</span>
                                        </div>
                                    </label>
                                    <label onClick={() => setPaymentMethod('wallet')} className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${paymentMethod === 'wallet' ? 'border-primary-500 bg-primary-50/50' : 'border-gray-200 hover:border-primary-200'}`}>
                                        <div className="flex items-center gap-3">
                                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${paymentMethod === 'wallet' ? 'border-primary-500' : 'border-gray-300'}`}>
                                                {paymentMethod === 'wallet' && <div className="w-3 h-3 rounded-full bg-primary-500" />}
                                            </div>
                                            <div>
                                                <div className="font-medium text-gray-900">Ví nội bộ Ban tổ chức</div>
                                                <div className="text-sm text-gray-500">Khả dụng: {walletBalance.toLocaleString("vi-VN")}đ</div>
                                            </div>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <div className="border-t border-gray-200 pt-4 mb-8">
                                <div className="flex justify-between items-end">
                                    <span className="text-gray-600 font-medium">Tổng thanh toán:</span>
                                    <span className="text-2xl font-black text-primary-600">
                                        {appliedVoucherData 
                                            ? Math.max(0, selectedPackage.price - appliedVoucherData.discountAmount).toLocaleString("vi-VN")
                                            : selectedPackage.price.toLocaleString("vi-VN")
                                        }đ
                                    </span>
                                </div>
                            </div>

                            <button
                                onClick={handleBuyPackage}
                                disabled={creatingOrder}
                                className="w-full py-4 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-600/20 flex items-center justify-center gap-2"
                            >
                                {creatingOrder ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Tạo Đơn & Thanh Toán"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {qrModalOpen && orderInfo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setQrModalOpen(false)}></div>
                    <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-200">
                        <button 
                            onClick={() => setQrModalOpen(false)}
                            className="absolute top-4 right-4 p-2 bg-gray-100 text-gray-500 hover:bg-gray-200 rounded-full transition-colors z-10"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="p-8 text-center">
                            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Rocket className="w-8 h-8" />
                            </div>
                            <h2 className="text-2xl font-black text-gray-900 mb-2">Thanh toán Gói {selectedPackage?.durationInDays || orderInfo.order.packageId?.durationInDays} Ngày</h2>
                            <p className="text-gray-500 text-sm mb-4">Sử dụng App ngân hàng để quét mã QR bên dưới. Sự kiện sẽ <strong className="text-primary-600">tự động lên Top</strong> ngay sau khi chuyển khoản thành công.</p>
                            
                            {timeLeft && (
                                <div className="mb-4">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 font-bold rounded-full text-sm">
                                        <Clock className="w-4 h-4" /> Thời gian còn lại: {timeLeft}
                                    </span>
                                </div>
                            )}

                            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-col items-center justify-center">
                                <img 
                                    src={`https://qr.sepay.vn/img?acc=${orderInfo.sepayAccount}&bank=${orderInfo.sepayBank}&amount=${orderInfo.order.amount}&des=${orderInfo.order.paymentCode}`}
                                    alt="QR Thanh Toán"
                                    className="w-48 h-48 rounded-xl shadow-sm mb-4"
                                />
                                
                                <div className="w-full space-y-3 text-left">
                                    <div className="bg-white p-3 rounded-xl border border-gray-200 flex justify-between items-center">
                                        <span className="text-gray-500 text-sm">Mã thanh toán</span>
                                        <span className="font-mono font-bold text-primary-600">{orderInfo.order.paymentCode}</span>
                                    </div>
                                    <div className="bg-white p-3 rounded-xl border border-gray-200 flex justify-between items-center">
                                        <span className="text-gray-500 text-sm">Số tiền</span>
                                        <span className="font-bold text-gray-900">{orderInfo.order.amount.toLocaleString("vi-VN")}đ</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 border-t border-gray-100 flex items-center justify-center gap-2">
                            <div className="w-2 h-2 bg-primary-500 rounded-full animate-ping"></div>
                            <span className="text-sm font-medium text-gray-600">Hệ thống đang chờ nhận thanh toán...</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EventAdvertisementPage;
