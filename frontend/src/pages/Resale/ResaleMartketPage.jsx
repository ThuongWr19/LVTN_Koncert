import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Loader2Icon, Ticket } from "lucide-react";
import toast from "react-hot-toast";
import ticketService from "../../services/ticketService";
import ResaleTicketCard from "./components/ResaleTicketCard";
import Input from "../../components/common/Input";
import LoadingSpinner from "../../components/common/LoadingSpinner";

const ResaleMartketPage = () => {
    const navigate = useNavigate();
    const [resaleTickets, setResaleTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [processingId, setProcessingId] = useState(null);

    const fetchResaleTickets = async () => {
        try {
            const response = await ticketService.getResaleTickets();
            if (response.data?.success) setResaleTickets(response.data.data || []);
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể tải danh sách vé chuyển nhượng.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchResaleTickets();
    }, []);

    const handleBuyTicket = async (transferId) => {
        setProcessingId(transferId);
        try {
            const response = await ticketService.buyResaleTicket(transferId);
            if (response.data?.success && response.data?.data?.orderId) {
                toast.success("Tạo đơn mua lại thành công!");
                navigate(`/checkout/payment/${response.data.data.orderId}`);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Có lỗi xảy ra khi tạo đơn mua vé.");
        } finally {
            setProcessingId(null);
        }
    };

    const filteredTickets = resaleTickets.filter((ticket) => {
        if (!searchTerm) return true;
        const searchLower = searchTerm.toLowerCase();
        const eventNameMatch = ticket.eventId?.name?.toLowerCase().includes(searchLower);
        const seatMatch = ticket.ticketId?.seat?.toLowerCase().includes(searchLower);
        return eventNameMatch || seatMatch;
    });
    return (
        <div className="min-h-screen bg-gray-50 py-12 font-sans">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="mb-10 text-center">
                    <h1 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight mb-4 uppercase">
                        Sàn giao dịch vé
                    </h1>
                    <p className="text-gray-500 max-w-2xl mx-auto text-base">
                        Tìm kiếm và mua lại những tấm vé từ người dùng khác với mức giá ưu đãi. Giao dịch an toàn, minh
                        bạch và nhanh chóng.
                    </p>
                </div>

                <div className="flex justify-center mb-10">
                    <div className="w-full max-w-2xl">
                        <Input
                            icon={Search}
                            type="text"
                            name="searchTerm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Tìm kiếm theo tên sự kiện, khu vực, ghế..."
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center py-20">
                        <LoadingSpinner size="lg" />
                    </div>
                ) : filteredTickets.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-3xl p-16 flex flex-col items-center justify-center text-center shadow-sm max-w-2xl mx-auto">
                        <div className="ww-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                            <Ticket className="w-12 h-12 text-gray-300" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Không tìm thấy vé nào</h3>
                        <p className="text-sm text-gray-500">
                            Hiện tại chưa có vé nào được đăng bán hoặc phù hợp với từ khóa tìm kiếm của bạn.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredTickets.map((resaleTicket) => (
                            <ResaleTicketCard
                                key={resaleTicket.transferId}
                                resaleTicket={resaleTicket}
                                onBuy={handleBuyTicket}
                                isProcessing={processingId === resaleTicket._id}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
export default ResaleMartketPage;
