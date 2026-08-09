import { useState, useEffect, useRef, useMemo } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Tag, Check, X, ArrowRight, Ticket, Info, Calendar, MapPin, Clock } from "lucide-react";
import { io } from "socket.io-client";
import orderService from "../../services/orderService";
import eventService from "../../services/eventService";
import publicService from "../../services/publicService";
import userServices from "../../services/userServices";
import SePayQR from "./components/SePayQR";
import CheckoutPromoModal from "./components/CheckoutPromoModal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { API_BASE_URL } from "../../utils/constants";

const SOCKET_URL = API_BASE_URL.replace("/api", "");
const checkoutSocket = io(SOCKET_URL, { withCredentials: true, autoConnect: false });

const CheckoutPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { id: orderId } = useParams();
    const { eventId, selectedSeats = [], selectedStandingTickets = [], totalAmount } = location.state || {};

    const [orderData, setOrderData] = useState(null);
    const [eventDetail, setEventDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isCreatingOrder, setIsCreatingOrder] = useState(false);
    const [paymentTime, setPaymentTime] = useState(15);
    const [paymentMethod, setPaymentMethod] = useState("sepay");
    const [walletBalance, setWalletBalance] = useState(0);
    const hasFetched = useRef(false);

    const [promoInput, setPromoInput] = useState("");
    const [appliedPromo, setAppliedPromo] = useState(null);
    const [isApplyingPromo, setIsApplyingPromo] = useState(false);
    const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
    const [seatsExpired, setSeatsExpired] = useState(false);

    useEffect(() => {
        if (!eventId || orderId) return;

        checkoutSocket.connect();
        
        return () => {
            checkoutSocket.disconnect();
        };
    }, [eventId, orderId, paymentTime]);

    useEffect(() => {
        if (hasFetched.current) return;
        hasFetched.current = true;

        const processCheckout = async () => {
            try {
                if (orderId) {
                    const response = await orderService.getOrderDetail(orderId);
                    if (response.data.success) {
                        const { order, paymentInfo } = response.data.data;

                        if (order.status !== "pending") {
                            toast.error("Đơn hàng này không ở trạng thái chờ thanh toán");
                            navigate(-1);
                            return;
                        }

                        if (order.paymentMethod === "sepay" && paymentInfo) {
                            setOrderData({
                                orderId: order._id,
                                amount: order.finalAmount,
                                paymentCode: order.paymentCode,
                                createdAt: order.createdAt,
                                ...paymentInfo,
                            });
                        } else {
                            toast.error("Phương thức thanh toán không được hỗ trợ");
                            navigate(-1);
                        }
                    }
                } else {
                    if (
                        !eventId ||
                        (!selectedSeats.length && !selectedStandingTickets.length) ||
                        totalAmount === undefined ||
                        totalAmount === null
                    ) {
                        toast.error("Thiếu thông tin đặt vé");
                        navigate("/");
                        return;
                    }

                    const eventRes = await publicService.getEventDetail(eventId);
                    if (eventRes.data.success) {
                        setEventDetail(eventRes.data.data.event || eventRes.data.data);
                    }
                }

                // Fetch wallet balance if not an existing order
                if (!orderId) {
                    try {
                        const walletRes = await userServices.getWallet();
                        if (walletRes.data.success) {
                            setWalletBalance(walletRes.data.balance || 0);
                        }
                    } catch (err) {
                        console.error("Lỗi lấy thông tin ví", err);
                    }
                }

                const settingsRes = await publicService.getSettings();
                if (settingsRes.data.success) {
                    setPaymentTime(settingsRes.data.data.paymentTime || 15);
                }
            } catch (error) {
                console.error(error);
                setError(error.response?.data?.message || "Lỗi xử lý đơn hàng");
            } finally {
                setLoading(false);
            }
        };
        processCheckout();
    }, [orderId, eventId, selectedSeats, selectedStandingTickets, totalAmount, navigate]);

    const formatCurrency = (value) => new Intl.NumberFormat("vi-VN").format(value) + "đ";

    const handleApplyPromo = async (codeToApply) => {
        const code = typeof codeToApply === "string" ? codeToApply : promoInput;

        if (!code.trim()) return toast.error("Vui lòng nhập mã giảm giá");

        const ticketTypes = [
            ...new Set([
                ...selectedSeats.map((s) => s.ticketTypeId),
                ...selectedStandingTickets.map((s) => s.ticketTypeId),
            ]),
        ];

        const totalQty = selectedSeats.length + selectedStandingTickets.reduce((sum, s) => sum + s.quantity, 0);

        try {
            setIsApplyingPromo(true);
            const response = await eventService.validatePromoCode(eventId, {
                code: code.trim(),
                orderValue: totalAmount,
                ticketQuantity: totalQty,
                ticketTypes,
            });

            if (response.data.success) {
                setAppliedPromo({ code: code.trim().toUpperCase(), ...response.data.data });
                setPromoInput("");
                setIsPromoModalOpen(false);
                toast.success("Áp dụng mã giảm giá thành công");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể áp dụng mã");
            setAppliedPromo(null);
        } finally {
            setIsApplyingPromo(false);
        }
    };

    const handleRemovePromo = () => {
        setAppliedPromo(null);
        toast.success("Đã gỡ mã giảm giá");
    };

    const finalAmount = useMemo(() => {
        if (!totalAmount) return 0;
        let final = totalAmount;
        if (appliedPromo && appliedPromo.discountAmount) {
            final -= appliedPromo.discountAmount;
        }
        return Math.max(0, final);
    }, [totalAmount, appliedPromo]);

    const groupedSeats = useMemo(() => {
        const map = new Map();
        if (selectedSeats) {
            selectedSeats.forEach((seat) => {
                const key = seat.ticketTypeId;

                let seatLabel = seat.label;
                if (!seatLabel && seat.row !== undefined && seat.col !== undefined) {
                    seatLabel = `${String.fromCharCode(65 + seat.row)}${seat.col + 1}`;
                    if (seat.sectionName) seatLabel = `${seat.sectionName} - ${seatLabel}`;
                }

                if (!map.has(key)) {
                    map.set(key, {
                        ...seat,
                        quantity: 1,
                        labels: seatLabel ? [seatLabel] : [],
                        totalLinePrice: seat.price,
                    });
                } else {
                    const entry = map.get(key);
                    entry.quantity++;
                    entry.totalLinePrice += seat.price;
                    if (seatLabel) entry.labels.push(seatLabel);
                }
            });
        }

        if (selectedStandingTickets) {
            selectedStandingTickets.forEach((ticket) => {
                const key = ticket.ticketTypeId;
                if (!map.has(key)) {
                    map.set(key, {
                        ticketTypeId: ticket.ticketTypeId,
                        name: ticket.name,
                        price: ticket.price,
                        quantity: ticket.quantity,
                        labels: ["Vé Đứng/Tự do"],
                        totalLinePrice: ticket.price * ticket.quantity,
                    });
                } else {
                    const entry = map.get(key);
                    entry.quantity += ticket.quantity;
                    entry.totalLinePrice += ticket.price * ticket.quantity;
                    if (!entry.labels.includes("Vé Đứng/Tự do")) {
                        entry.labels.push("Vé Đứng/Tự do");
                    }
                }
            });
        }

        return Array.from(map.values());
    }, [selectedSeats, selectedStandingTickets]);

    const handleSubmitCheckout = async () => {
        try {
            setIsCreatingOrder(true);

            const itemsMap = new Map();
            if (selectedSeats) {
                selectedSeats.forEach((seat) => {
                    const key = seat.ticketTypeId;
                    if (!itemsMap.has(key))
                        itemsMap.set(key, { ticketTypeId: key, seatIds: [], quantity: 0, unitPrice: seat.price });
                    const item = itemsMap.get(key);
                    item.seatIds.push(seat.dbSeatId || seat.seatId);
                    item.quantity++;
                });
            }

            if (selectedStandingTickets) {
                selectedStandingTickets.forEach((ticket) => {
                    const key = ticket.ticketTypeId;
                    if (!itemsMap.has(key)) {
                        itemsMap.set(key, { ticketTypeId: key, seatIds: [], quantity: 0, unitPrice: ticket.price });
                    }
                    const item = itemsMap.get(key);
                    item.quantity += ticket.quantity;
                });
            }

            const items = Array.from(itemsMap.values());

            const payload = { eventId, items, totalAmount, paymentMethod };

            if (appliedPromo) {
                payload.promoCode = appliedPromo.code;
            }

            const response = await orderService.createOrder(payload);

            if (response.data.success) {
                if (paymentMethod === "wallet") {
                    toast.success("Thanh toán thành công! Chúc bạn có trải nghiệm tuyệt vời.");
                    navigate(`/account?tab=tickets`, { replace: true });
                } else {
                    setOrderData(response.data.data);
                    toast.success("Tạo đơn hàng thành công, vui lòng thanh toán!");
                    navigate(`/checkout/payment/${response.data.data.orderId}`, { replace: true });
                }
            } else setError("Không thể tạo đơn hàng");
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || "Lỗi tạo đơn hàng");
        } finally {
            setIsCreatingOrder(false);
        }
    };

    if (loading)
        return (
            <div className="flex justify-center items-center h-screen">
                <LoadingSpinner />
            </div>
        );

    if (error)
        return (
            <div className="text-center text-red-600 p-8">
                <p>{error}</p>
                <button onClick={() => navigate(-1)} className="mt-4 px-4 py-2 bg-[#1F7A54] text-white rounded-lg">
                    Quay lại
                </button>
            </div>
        );

    if (!orderId && !orderData) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] py-12">
                <div className="container mx-auto px-4 max-w-6xl">
                    <h1 className="text-3xl font-black text-gray-900 mb-8 text-center uppercase tracking-tight">
                        Thanh toán đơn hàng
                    </h1>

                    <div className="flex flex-col lg:flex-row gap-8">
                        <div className="lg:w-5/12 space-y-6">
                            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden sticky top-6">
                                {eventDetail?.imageUrl ? (
                                    <div className="h-48 w-full overflow-hidden">
                                        <img
                                            src={eventDetail.imageUrl}
                                            alt={eventDetail.name}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                ) : (
                                    <div className="h-32 w-full bg-[#1F7A54] flex items-center justify-center">
                                        <Ticket size={48} className="text-white opacity-20" />
                                    </div>
                                )}

                                <div className="p-6">
                                    <h2 className="text-xl font-bold text-gray-900 mb-4">
                                        {eventDetail?.name || "Đang tải thông tin..."}
                                    </h2>

                                    <div className="space-y-4">
                                        <div className="flex items-start gap-3">
                                            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                                                <Calendar className="w-5 h-5 text-[#1F7A54]" />
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">
                                                    Ngày diễn ra
                                                </p>
                                                <p className="text-sm font-medium text-gray-900">
                                                    {eventDetail?.startDate
                                                        ? new Date(eventDetail.startDate).toLocaleDateString("vi-VN", {
                                                              weekday: "long",
                                                              year: "numeric",
                                                              month: "long",
                                                              day: "numeric",
                                                          })
                                                        : "--"}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                                                <Clock className="w-5 h-5 text-[#1F7A54]" />
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">
                                                    Thời gian
                                                </p>
                                                <p className="text-sm font-medium text-gray-900">
                                                    {eventDetail?.startDate && eventDetail?.endDate
                                                        ? `${new Date(eventDetail.startDate).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} - ${new Date(eventDetail.endDate).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`
                                                        : "--"}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                                                <MapPin className="w-5 h-5 text-[#1F7A54]" />
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">
                                                    Địa điểm
                                                </p>
                                                <p className="text-sm font-medium text-gray-900">
                                                    {eventDetail?.venue?.name ||
                                                        eventDetail?.venueId?.name ||
                                                        "Đang cập nhật"}
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                                    {eventDetail?.venue?.address || eventDetail?.venueId?.address || ""}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="lg:w-7/12 space-y-6">
                            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                                <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                        <Ticket size={20} className="text-[#1F7A54]" />
                                        Chi tiết vé đã chọn
                                    </h2>
                                </div>
                                <div className="p-6">
                                    <div className="space-y-4">
                                        {groupedSeats.map((group, index) => (
                                            <div
                                                key={index}
                                                className="flex justify-between items-start py-4 border-b border-gray-50 last:border-0"
                                            >
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <h3 className="font-bold text-gray-900 text-lg">
                                                            {group.name || "Vé"}
                                                        </h3>
                                                        <span className="bg-emerald-50 text-[#1F7A54] text-xs font-bold px-2 py-0.5 rounded-full">
                                                            x{group.quantity}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-gray-500">
                                                        {formatCurrency(group.price)} / vé
                                                    </p>
                                                    {group.labels && group.labels.length > 0 && (
                                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                                            {group.labels.map((label, idx) => (
                                                                <span
                                                                    key={idx}
                                                                    className="inline-flex items-center justify-center px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded"
                                                                >
                                                                    Ghế: {label}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                                <p className="font-black text-gray-900 text-lg mt-0.5 whitespace-nowrap">
                                                    {formatCurrency(group.totalLinePrice)}
                                                </p>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-6 pt-6 border-t border-gray-100">
                                        <div className="flex justify-between items-center text-gray-600 mb-4 font-medium">
                                            <span>Tổng tạm tính ({selectedSeats?.length || 0} vé):</span>
                                            <span>{formatCurrency(totalAmount)}</span>
                                        </div>
                                        <div className="my-6 p-5 bg-gray-50 rounded-2xl border border-gray-100">
                                            <div className="flex justify-between items-center text-gray-900 mb-3">
                                                <p className="text-sm font-bold text-gray-900 flex items-center gap-2">
                                                    <Tag className="text-[#1F7A54] w-4 h-4" /> Mã giảm giá / Ưu đãi
                                                </p>
                                                {!appliedPromo && (
                                                    <button
                                                        onClick={() => setIsPromoModalOpen(true)}
                                                        className="text-sm font-bold text-white hover:bg-[#299c6c] transition-colors bg-[#1F7A54] py-2 px-4 rounded-2xl"
                                                    >
                                                        Xem tất cả
                                                    </button>
                                                )}
                                            </div>

                                            {!appliedPromo ? (
                                                <button
                                                    onClick={() => setIsPromoModalOpen(true)}
                                                    className="w-full px-4 py-3.5 bg-white border border-gray-200 hover:border-[#2EB87E] hover:shadow-sm rounded-xl flex justify-between items-center transition-all group"
                                                >
                                                    <span className="text-gray-500 font-medium group-hover:text-gray-700">
                                                        Chọn hoặc nhập mã giảm giá
                                                    </span>
                                                    <ArrowRight
                                                        size={18}
                                                        className="text-gray-400 group-hover:text-[#2EB87E] transition-colors"
                                                    />
                                                </button>
                                            ) : (
                                                <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-[#2EB87E]">
                                                            <Check size={20} />
                                                        </div>
                                                        <div>
                                                            <p className="text-base font-black text-[#1F7A54] uppercase tracking-wide">
                                                                {appliedPromo.code}
                                                            </p>
                                                            <p className="text-sm text-emerald-700 font-medium">
                                                                Đã giảm {formatCurrency(appliedPromo.discountAmount)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={handleRemovePromo}
                                                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Gỡ mã giảm giá"
                                                    >
                                                        <X size={20} />
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        {appliedPromo && (
                                            <div className="flex justify-between items-center text-emerald-600 mb-4 font-bold">
                                                <span>Chiết khấu khuyến mãi:</span>
                                                <span>-{formatCurrency(appliedPromo.discountAmount)}</span>
                                            </div>
                                        )}

                                        <div className="flex justify-between items-end mt-4 pt-6 border-t border-gray-200">
                                            <div>
                                                <p className="text-sm font-bold text-gray-900 mb-1">Tổng cộng</p>
                                                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                                    <Info size={12} /> Đã bao gồm thuế & phí
                                                </div>
                                            </div>
                                            <p className="text-3xl font-black text-[#1F7A54] tracking-tight">
                                                {formatCurrency(finalAmount)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {!orderId && (
                                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 mt-6">
                                    <h3 className="text-lg font-bold text-gray-900 mb-4">Phương thức thanh toán</h3>
                                    <div className="space-y-3">
                                        <label className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${paymentMethod === 'sepay' ? 'border-[#1F7A54] bg-emerald-50/30' : 'border-gray-200 hover:bg-gray-50'}`}>
                                            <input 
                                                type="radio" 
                                                name="paymentMethod" 
                                                value="sepay"
                                                checked={paymentMethod === "sepay"}
                                                onChange={(e) => setPaymentMethod(e.target.value)}
                                                className="w-4 h-4 text-[#1F7A54] focus:ring-[#1F7A54]"
                                            />
                                            <div className="flex-1">
                                                <p className="font-bold text-gray-900">Thanh toán Chuyển khoản (SePay)</p>
                                                <p className="text-xs text-gray-500">Quét mã QR bằng ứng dụng ngân hàng</p>
                                            </div>
                                        </label>
                                        
                                        <label className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${paymentMethod === 'wallet' ? 'border-[#1F7A54] bg-emerald-50/30' : 'border-gray-200 hover:bg-gray-50'}`}>
                                            <input 
                                                type="radio" 
                                                name="paymentMethod" 
                                                value="wallet"
                                                checked={paymentMethod === "wallet"}
                                                onChange={(e) => setPaymentMethod(e.target.value)}
                                                className="w-4 h-4 text-[#1F7A54] focus:ring-[#1F7A54]"
                                            />
                                            <div className="flex-1">
                                                <div className="flex justify-between items-center">
                                                    <p className="font-bold text-gray-900">Ví Koncert</p>
                                                    <p className="font-bold text-[#1F7A54]">{formatCurrency(walletBalance)}</p>
                                                </div>
                                                <p className="text-xs text-gray-500">Thanh toán ngay lập tức</p>
                                                {paymentMethod === "wallet" && walletBalance < finalAmount && (
                                                    <p className="text-xs text-red-500 font-bold mt-1">
                                                        Số dư ví không đủ. Bạn cần thêm {formatCurrency(finalAmount - walletBalance)} để thanh toán.
                                                    </p>
                                                )}
                                            </div>
                                        </label>
                                    </div>
                                </div>
                            )}

                            {seatsExpired && (
                                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3">
                                    <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center shrink-0 mt-0.5">
                                        <X size={14} className="text-white" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-bold text-red-700 text-sm">Ghế đã hết thời gian giữ!</p>
                                        <p className="text-red-600 text-xs mt-0.5">
                                            Bạn đã vượt quá {paymentTime} phút chờ thanh toán. Vui lòng quay lại chọn
                                            ghế mới.
                                        </p>
                                        <button
                                            onClick={() => navigate(`/events/${eventId}/seating`)}
                                            className="mt-2 px-4 py-1.5 bg-red-600 text-white text-xs rounded-lg font-bold hover:bg-red-700 transition-colors"
                                        >
                                            Quay lại chọn ghế
                                        </button>
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={handleSubmitCheckout}
                                disabled={isCreatingOrder || seatsExpired || (paymentMethod === "wallet" && walletBalance < finalAmount)}
                                className="w-full py-4.5 mt-6 bg-[#2EB87E] text-white rounded-2xl font-black text-lg hover:bg-[#1F7A54] disabled:opacity-70 disabled:cursor-not-allowed transition-all shadow-[0_8px_30px_rgb(31,122,84,0.3)] hover:shadow-[0_8px_30px_rgb(31,122,84,0.5)] hover:-translate-y-1 flex items-center justify-center gap-2"
                            >
                                {isCreatingOrder ? (
                                    <>
                                        <LoadingSpinner size="5" /> Đang tạo đơn hàng...
                                    </>
                                ) : (
                                    <>
                                        Tiến Hành Thanh Toán <ArrowRight size={20} />
                                    </>
                                )}
                            </button>
                            <p className="text-center text-xs text-gray-500 mt-4">
                                Bằng cách nhấp vào "Tiến Hành Thanh Toán", bạn đồng ý với Điều khoản và Điều kiện của
                                chúng tôi.
                            </p>
                        </div>
                    </div>
                </div>

                <CheckoutPromoModal
                    isOpen={isPromoModalOpen}
                    onClose={() => setIsPromoModalOpen(false)}
                    eventId={eventId}
                    onApplyPromo={handleApplyPromo}
                    totalAmount={totalAmount}
                    selectedTicketTypes={[
                        ...new Set([
                            ...(selectedSeats || []).map((s) => s.ticketTypeId),
                            ...(selectedStandingTickets || []).map((s) => s.ticketTypeId),
                        ]),
                    ]}
                    ticketQuantity={
                        (selectedSeats.length || 0) +
                        (selectedStandingTickets || []).reduce((sum, s) => sum + s.quantity, 0)
                    }
                />
            </div>
        );
    }

    if (!orderData) return null;
    return (
        <div className="min-h-screen bg-[#F8FAFC] py-12">
            <div className="container mx-auto px-4">
                <SePayQR
                    orderId={orderData.orderId}
                    amount={orderData.amount}
                    paymentCode={orderData.paymentCode}
                    qrCodeUrl={orderData.qrCodeUrl}
                    bankAccount={orderData.bankAccount}
                    bankName={orderData.bankName}
                    createdAt={orderData.createdAt}
                    paymentTime={orderData.paymentTime}
                />
            </div>
        </div>
    );
};
export default CheckoutPage;
