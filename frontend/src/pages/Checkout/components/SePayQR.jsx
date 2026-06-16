import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import orderService from "../../../services/orderService";
import LoadingSpinner from "../../../components/common/LoadingSpinner";

const SePayQR = ({ orderId, amount, paymentCode, qrCodeUrl, bankAccount, bankName, createdAt, ticketHoldTime }) => {
    const [polling, setPolling] = useState(true);
    const [timeLeft, setTimeLeft] = useState(0);
    const [isExpired, setIsExpired] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (!createdAt || !ticketHoldTime) return;

        const expireTime = new Date(createdAt).getTime() + ticketHoldTime * 60 * 1000;

        const timer = setInterval(() => {
            const now = new Date().getTime();
            const difference = expireTime - now;

            if (difference <= 0) {
                clearInterval(timer);
                setTimeLeft(0);
                setIsExpired(true);
                setPolling(false);
                toast.error("Đơn hàng đã hết hạn do không thanh toán kịp!");
                navigate("/");
            } else {
                setTimeLeft(Math.floor(difference / 1000));
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [createdAt, ticketHoldTime, navigate]);

    useEffect(() => {
        let interval;
        if (polling) {
            interval = setInterval(async () => {
                try {
                    const response = await orderService.getOrderStatus(orderId);
                    if (response.data.success && response.data.data.status === "completed") {
                        clearInterval(interval);
                        setPolling(false);
                        toast.success("Thanh toán thành công!");
                        navigate(`/payment/success?orderId=${orderId}`);
                    }
                } catch (error) {
                    console.log("Polling error", error);
                    if (error.response?.status === 404 || error.response?.status === 400) {
                        clearInterval(interval);
                        setPolling(false);
                        toast.error("Đơn hàng đã bị huỷ hoặc không hợp lệ!");
                        navigate("/");
                    }
                }
            }, 3000);
        }
        return () => clearInterval(interval);
    }, [polling, orderId, navigate]);

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60)
            .toString()
            .padStart(2, "0");
        const s = (seconds % 60).toString().padStart(2, "0");
        return `${m}:${s}`;
    };

    return (
        <div className="max-w-md mx-auto bg-white p-6 rounded-2xl shadow-md relative overflow-hidden">
            {isExpired && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
                    <p className="text-xl font-bold text-red-600 mb-2">Đơn hàng đã hết hạn</p>
                    <p className="text-sm text-gray-600 mb-4 text-center px-4">
                        Thời gian giữ vé đã kết thúc. Vui lòng đặt lại đơn hàng mới.
                    </p>
                    <button
                        onClick={() => navigate("/")}
                        className="px-6 py-2 bg-gray-900 text-white rounded-lg font-medium"
                    >
                        Trở về trang chủ
                    </button>
                </div>
            )}

            <h2 className="text-2xl font-bold text-center mb-2">Thông tin qua chuyển khoản</h2>

            {timeLeft > 0 && (
                <div className="flex justify-center items-center mb-4 gap-2">
                    <p className="text-sm text-gray-500">Thời gian giữ vé:</p>
                    <p className="text-lg font-bold text-red-500 bg-red-50 px-3 py-1 rounded-full">
                        {formatTime(timeLeft)}
                    </p>
                </div>
            )}

            <div className="text-center mb-4">
                <p className="text-sm text-gray-600">Số tiền cần thanh toán</p>
                <p className="text-3xl font-black text-[#1F7A54]">{amount.toLocaleString()} đ</p>
            </div>
            <div className="flex justify-center mb-4">
                <img src={qrCodeUrl} alt="QR Code thanh toán" className="w-64 h-64 border rounded-xl" />
            </div>
            <div className="bg-gray-100 border p-4 rounded-xl text-sm space-y-2">
                <p className="flex justify-between">
                    <strong className="text-gray-600">Ngân hàng:</strong>{" "}
                    <span className="font-medium text-right">{bankName}</span>
                </p>
                <p className="flex justify-between">
                    <strong className="text-gray-600">Số tài khoản:</strong>{" "}
                    <span className="font-bold text-right">{bankAccount}</span>
                </p>
                <p className="flex justify-between items-center mt-2 border-t pt-2">
                    <strong className="text-gray-600">Nội dung chuyển khoản:</strong>
                    <span className="font-black text-blue-600 bg-blue-50 px-2 py-1 rounded select-all text-right">
                        {paymentCode}
                    </span>
                </p>
            </div>
            <p className="text-xs text-gray-500 mt-4 text-center">
                Sau khi chuyển khoản, hệ thống sẽ tự dộng xác nhận trong vài giây
            </p>
            <div className="flex justify-center items-center gap-4 mt-6 text-center">
                <LoadingSpinner size="5" />
                <p className="text-sm text-gray-500 mt-2">Đang chờ xác nhận thanh toán...</p>
            </div>
        </div>
    );
};
export default SePayQR;
