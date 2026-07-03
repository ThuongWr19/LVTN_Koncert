import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import orderService from "../../services/orderService";
import SePayQR from "./components/SePayQR";
import LoadingSpinner from "../../components/common/LoadingSpinner";

const CheckoutPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { id: orderId } = useParams();
    const { eventId, selectedSeats, totalAmount } = location.state || {};

    const [orderData, setOrderData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const hasFetched = useRef(false);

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
                                ...paymentInfo
                            });
                        } else {
                            toast.error("Phương thức thanh toán không được hỗ trợ");
                            navigate(-1);
                        }
                    }
                } else {
                    if (!eventId || !selectedSeats || !totalAmount) {
                        toast.error("Thiếu thông tin đặt vé");
                        navigate("/");
                        return;
                    }

                    const itemsMap = new Map();
                    selectedSeats.forEach((seat) => {
                        const key = seat.ticketTypeId;
                        if (!itemsMap.has(key))
                            itemsMap.set(key, { ticketTypeId: key, seatIds: [], quantity: 0, unitPrice: seat.price });
                        const item = itemsMap.get(key);
                        item.seatIds.push(seat.dbSeatId || seat.seatId);
                        item.quantity++;
                    });

                    const items = Array.from(itemsMap.values());

                    const response = await orderService.createOrder({
                        eventId,
                        items,
                        totalAmount,
                        paymentMethod: "sepay",
                    });

                    if (response.data.success) setOrderData(response.data.data);
                    else setError("Không thể tạo đơn hàng");
                }
            } catch (error) {
                console.error(error);
                setError(error.response?.data?.message || "Lỗi xử lý đơn hàng");
            } finally {
                setLoading(false);
            }
        };
        processCheckout();
    }, [orderId, eventId, selectedSeats, totalAmount, navigate]);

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

    if (!orderData) return null;
    return (
        <div className="min-h-screen bg-gray-100 py-12">
            <div className="container mx-auto px-4">
                <SePayQR
                    orderId={orderData.orderId}
                    amount={orderData.amount}
                    paymentCode={orderData.paymentCode}
                    qrCodeUrl={orderData.qrCodeUrl}
                    bankAccount={orderData.bankAccount}
                    bankName={orderData.bankName}
                    createdAt={orderData.createdAt}
                    ticketHoldTime={orderData.ticketHoldTime}
                />
            </div>
        </div>
    );
};
export default CheckoutPage;
