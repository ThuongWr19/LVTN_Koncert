import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import orderService from "../../services/orderService";
import SePayQR from "./components/SePayQR";
import LoadingSpinner from "../../components/common/LoadingSpinner";

const CheckoutPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { eventId, selectedSeats, totalAmount, eventDetails } = location.state || {};

    const [orderData, setOrderData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const hasFetched = useRef(false);

    useEffect(() => {
        if (!eventId || !selectedSeats || !totalAmount) {
            toast.error("Thiếu thông tin đặt vé");
            navigate("/");
            return;
        }

        if (hasFetched.current) return;
        hasFetched.current = true;

        const createdOrder = async () => {
            try {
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
            } catch (error) {
                console.log(error);
                setError(error.response?.data?.message || "Lỗi tạo đơn hàng");
            } finally {
                setLoading(false);
            }
        };
        createdOrder();
    }, [eventId, selectedSeats, totalAmount, navigate]);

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
