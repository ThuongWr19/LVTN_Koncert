// src/pages/Public/EventDetailPage.jsx
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Calendar, MapPin, Clock, Ticket, User } from "lucide-react";
import toast from "react-hot-toast";
import publicService from "../../services/publicService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Button from "../../components/common/Button";

const EventDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [artists, setArtists] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDetail = async () => {
            try {
                const res = await publicService.getEventDetail(id);
                if (res.data?.success) {
                    const data = res.data.data;
                    setEvent(data.event || data);
                    setTicketTypes(data.ticketTypes || []);
                    setArtists(data.artists || []);
                }
            } catch (error) {
                toast.error("Không thể tải thông tin sự kiện!");
                navigate("/");
            } finally {
                setLoading(false);
            }
        };
        fetchDetail();
    }, [id, navigate]);

    // Luồng xử lý khi bấm nút Đặt Vé Chung duy nhất
    const handleGoToSeatingChart = () => {
        // Chuyển hoàn toàn sang trang sơ đồ để người dùng chọn vị trí hoặc phân khu
        navigate(`/events/${event._id}/seating-chart`);
    };

    if (loading)
        return (
            <div className="mt-32 flex justify-center">
                <LoadingSpinner />
            </div>
        );
    if (!event) return <div className="text-center mt-20 text-gray-500">Không tìm thấy sự kiện!</div>;

    const venueName = event.venue?.name || event.venueId?.name || "Chưa cập nhật";
    const isEventAvailable = ticketTypes.some((ticket) => ticket.quantity > 0);

    return (
        <div className="max-w-6xl mx-auto p-4 mb-20">
            {/* Banner */}
            <div className="w-full h-64 md:h-[400px] rounded-3xl overflow-hidden mb-10 shadow-sm">
                <img
                    src={event.imageUrl || "https://via.placeholder.com/1200x600?text=Event+Banner"}
                    alt={event.name}
                    className="w-full h-full object-cover"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* CỘT TRÁI: THÔNG TIN SỰ KIỆN */}
                <div className="lg:col-span-2 space-y-10">
                    <div>
                        <h1 className="text-4xl font-black text-gray-900 mb-6 leading-tight">{event.name}</h1>
                        <div className="prose max-w-none text-gray-600 whitespace-pre-line leading-relaxed">
                            {event.description || "Chưa có mô tả chi tiết."}
                        </div>
                    </div>

                    {artists.length > 0 && (
                        <div>
                            <h3 className="text-2xl font-bold mb-6 text-gray-800">Nghệ sĩ tham gia</h3>
                            <div className="flex flex-wrap gap-4">
                                {artists.map((artist) => (
                                    <div
                                        key={artist._id}
                                        className="flex items-center gap-4 bg-gray-50 px-5 py-3 rounded-2xl border border-gray-200"
                                    >
                                        <div className="w-12 h-12 rounded-full bg-white border border-gray-200 overflow-hidden flex items-center justify-center">
                                            {artist.imageUrl || artist.avatar ? (
                                                <img
                                                    src={artist.imageUrl || artist.avatar}
                                                    alt={artist.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <User className="text-gray-400 w-6 h-6" />
                                            )}
                                        </div>
                                        <span className="font-bold text-gray-800 text-lg">{artist.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* CỘT PHẢI: THÔNG TIN VÀ NÚT ĐẶT VÉ CHUNG */}
                <div className="relative">
                    <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-lg sticky top-24 flex flex-col justify-between min-h-[500px]">
                        <div>
                            <div className="space-y-4 mb-6 pb-6 border-b border-gray-100">
                                <h3 className="text-xl font-bold text-gray-900">Thông tin tổ chức</h3>
                                <div className="flex gap-3 text-sm text-gray-600">
                                    <Calendar className="w-4 h-4 text-[#1F7A54] shrink-0" />
                                    <span className="font-semibold text-gray-800">
                                        {new Date(event.startDate).toLocaleDateString("vi-VN")}
                                    </span>
                                </div>
                                <div className="flex gap-3 text-sm text-gray-600">
                                    <Clock className="w-4 h-4 text-[#1F7A54] shrink-0" />
                                    <span className="font-semibold text-gray-800">
                                        {new Date(event.startDate).toLocaleTimeString("vi-VN", {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}{" "}
                                        -{" "}
                                        {new Date(event.endDate).toLocaleTimeString("vi-VN", {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </span>
                                </div>
                                <div className="flex gap-3 text-sm text-gray-600">
                                    <MapPin className="w-4 h-4 text-[#1F7A54] shrink-0" />
                                    <span className="font-semibold text-gray-800 line-clamp-2">{venueName}</span>
                                </div>
                            </div>

                            <h3 className="text-xl font-bold text-gray-900 mb-4">Hạng vé bán</h3>
                            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                                {ticketTypes.length === 0 ? (
                                    <p className="text-sm text-gray-400 italic">Chưa cấu hình hạng vé</p>
                                ) : (
                                    ticketTypes.map((ticket) => (
                                        <div
                                            key={ticket._id}
                                            className="p-3 border border-gray-100 rounded-xl bg-gray-50/70 flex justify-between items-center"
                                        >
                                            <div>
                                                <p className="font-bold text-gray-800 text-sm">{ticket.name}</p>
                                                <p className="text-xs text-gray-500">Còn lại: {ticket.quantity} vé</p>
                                            </div>
                                            <p className="text-[#1F7A54] font-extrabold text-sm">
                                                {ticket.price === 0 ? "Miễn phí" : `${ticket.price.toLocaleString()} đ`}
                                            </p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* NÚT ĐẶT VÉ CHUNG DUY NHẤT */}
                        <div className="mt-6 pt-4 border-t border-gray-100">
                            <Button
                                onClick={handleGoToSeatingChart}
                                disabled={!isEventAvailable}
                                className="w-full bg-[#1F7A54] hover:bg-[#155A3E] text-white py-3.5 rounded-xl font-bold flex justify-center items-center gap-2 text-base transition-all disabled:opacity-40 shadow-md"
                            >
                                <Ticket className="w-5 h-5" />
                                {!isEventAvailable ? "Đã hết vé" : "Đặt vé ngay"}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EventDetailPage;
