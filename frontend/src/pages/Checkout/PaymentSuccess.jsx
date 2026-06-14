import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import orderService from "../../services/orderService";
import LoadingSpinner from "../../components/common/LoadingSpinner";

const PaymentSuccess = () => {
    const [searchParams] = useSearchParams();
    const orderId = searchParams.get("orderId");
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (orderId) {
            orderService
                .getOrderDetail(orderId)
                .then((res) => {
                    if (res.data.success) setOrder(res.data.data);
                })
                .catch((err) => console.log(err))
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, [orderId]);

    if (loading)
        return (
            <div className="flex justify-center items-center">
                <LoadingSpinner /> Đang tải dữ liệu...
            </div>
        );

    return (
        <div className="min-h-screen bg-gray-100 flex items-centers justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
                <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Thanh toán thành công!</h1>
                <p className="text-gray-600 mb-4">
                    Mã đơn hàng: <strong>{orderId}</strong>
                </p>
                <p className="text-gray-600 mb-6">
                    Cảm ơn bạn đã mua vé. Vui lòng kiểm tra email để nhận vé hoặc xem trong mục "Vé của tôi"
                </p>
                <div className="flex flex-col gap-3">
                    <Link
                        to="/account?tab=tickets"
                        className="bg-[#1F7A54] text-white px-6 py-3 rounded-lg font-bold hover:bg-[#155d3e] transition"
                    >
                        Xem vé của tôi
                    </Link>
                    <Link to="/" className="text-gray-600 hover:text-gray-900 font-medium">
                        Về trang chủ
                    </Link>
                </div>
            </div>
        </div>
    );
};
export default PaymentSuccess;
