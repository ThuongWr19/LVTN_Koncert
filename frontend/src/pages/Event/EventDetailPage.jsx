import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Calendar,
    MapPin,
    Clock,
    Ticket,
    User,
    Barcode,
    Share2,
    Heart,
    AlertCircle,
    Info,
    Building2,
    Check,
    ChevronRight,
    Tag,
    Percent,
    Flag,
    X,
} from "lucide-react";
import toast from "react-hot-toast";
import publicService from "../../services/publicService";
import eventService from "../../services/eventService";
import { reportService } from "../../services/reportService";
import { useSelector } from "react-redux";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Footer from "../../components/layout/Footer";
import EventReviews from "./components/EventReviews";
import "react-quill-new/dist/quill.snow.css";

const EventDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [artists, setArtists] = useState([]);
    const [publicPromoCodes, setPublicPromoCodes] = useState([]);
    const [loading, setLoading] = useState(true);

    const { user } = useSelector((state) => state.auth);
    const [reportModalOpen, setReportModalOpen] = useState(false);
    const [reportReason, setReportReason] = useState("scam");
    const [reportDetails, setReportDetails] = useState("");
    const [submittingReport, setSubmittingReport] = useState(false);
    const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [isDescExpanded, setIsDescExpanded] = useState(false);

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
                const promoRes = await eventService.getPublicPromoCodes(id);
                if (promoRes.data?.success) {
                    setPublicPromoCodes(promoRes.data.data.promos || []);
                }
            } catch (error) {
                toast.error(error.response?.data?.message || "Không thể tải thông tin sự kiện!");
                navigate("/");
            } finally {
                setLoading(false);
            }
        };
        fetchDetail();
    }, [id, navigate]);

    const handleGoToSeatingChart = async () => {
        if (!user) {
            navigate(`/events/${event.slug || event._id}/seating`);
            return;
        }

        if (user.role === "admin") {
            toast.error("Tài khoản quản trị (Admin) không được phép mua vé.");
            return;
        }

        if (user.role === "organizer") {
            try {
                const res = await eventService.checkEligibility(event._id);
                if (res.success) {
                    navigate(`/events/${event.slug || event._id}/seating`);
                }
            } catch (error) {
                toast.error(error.response?.data?.message || "Bạn không đủ điều kiện mua vé sự kiện này.");
                return;
            }
        } else {
            navigate(`/events/${event.slug || event._id}/seating`);
        }
    };

    const handleReportEvent = async (e) => {
        e.preventDefault();
        if (!user) {
            toast.error("Vui lòng đăng nhập để báo cáo sự kiện.");
            return;
        }
        if (!reportDetails.trim()) {
            toast.error("Vui lòng nhập chi tiết báo cáo.");
            return;
        }

        setSubmittingReport(true);
        try {
            const res = await reportService.submitReport({
                eventId: event._id,
                reason: reportReason,
                details: reportDetails,
            });
            if (res.success) {
                toast.success("Gửi báo cáo thành công!");
                setReportModalOpen(false);
                setReportDetails("");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi gửi báo cáo.");
        } finally {
            setSubmittingReport(false);
        }
    };

    if (loading)
        return (
            <div className="min-h-screen flex justify-center items-center bg-[#F8FAFC]">
                <LoadingSpinner />
            </div>
        );
    if (!event) return <div className="text-center mt-20 text-gray-500 font-medium">Không tìm thấy sự kiện!</div>;

    const venueName = event.venue?.name || event.venueId?.name || "Chưa cập nhật";
    const venueAddress = event.venue?.address || event.venueId?.address || "Chưa có địa chỉ";
    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);
    const now = new Date();
    const isBeforeEvent = startDate > now;
    const isCancelled = event.status === "cancelled" || event.status === "cancelled_pending_refund";
    const isEventAvailable = ticketTypes.some((ticket) => ticket.quantity > 0) && isBeforeEvent && !isCancelled;
    const minPrice = ticketTypes.length > 0 ? Math.min(...ticketTypes.map((t) => t.price)) : 0;
    const maxPrice = ticketTypes.length > 0 ? Math.max(...ticketTypes.map((t) => t.price)) : 0;

    const groupedTicketTypes = ticketTypes.reduce((acc, ticket) => {
        const saleStart = ticket.saleStart
            ? new Date(ticket.saleStart).toLocaleDateString("vi-VN", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
              })
            : "Chưa xác định";
        if (!acc[saleStart]) {
            acc[saleStart] = [];
        }
        acc[saleStart].push(ticket);
        return acc;
    }, {});

    return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] font-sans selection:bg-[#1F7A54] selection:text-white">
            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 md:py-12">
                <div className="relative w-full flex flex-col md:flex-row rounded-4xl overflow-hidden shadow-2xl mb-12 bg-white">
                    <div className="relative flex-1 p-8 md:p-12 text-white min-h-100 flex flex-col justify-end overflow-hidden group">
                        <div className="absolute inset-0">
                            <img
                                src={event.imageUrl || "https://placehold.co/1200x600?text=Event+Banner"}
                                alt={event.name}
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-linear-to-t from-gray-900 via-gray-900/40 to-black/30" />
                        </div>

                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-4">
                                {event.categoryId?.name && (
                                    <span className="inline-flex items-center justify-center px-4 py-1.5 bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-widest rounded-full border border-white/10">
                                        {event.categoryId.name}
                                    </span>
                                )}
                            </div>

                            <h1 className="text-4xl md:text-5xl lg:text-4xl font-black mb-8 leading-tight drop-shadow-lg">
                                {event.name}
                            </h1>

                            <div className="flex gap-4 justify-around md:gap-6 text-gray-200 font-medium">
                                <div className="flex items-center gap-3 bg-black/40 backdrop-blur-sm px-5 py-3 rounded-2xl border border-white/10 hover:bg-black/60 transition-colors">
                                    <Calendar className="w-6 h-6 text-[#1F7A54]" />
                                    <div className="flex flex-col">
                                        <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-0.5">
                                            Ngày diễn ra
                                        </span>
                                        <span className="text-[9px] font-bold text-white">
                                            {startDate.toLocaleDateString("vi-VN", {
                                                weekday: "long",
                                                year: "numeric",
                                                month: "long",
                                                day: "numeric",
                                            })}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 bg-black/40 backdrop-blur-sm px-5 py-3 rounded-2xl border border-white/10 hover:bg-black/60 transition-colors">
                                    <Clock className="w-6 h-6 text-[#1F7A54]" />
                                    <div className="flex flex-col">
                                        <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-0.5">
                                            Thời gian
                                        </span>
                                        <span className="text-[9px] font-bold text-white">
                                            {startDate.toLocaleTimeString("vi-VN", {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}{" "}
                                            -{" "}
                                            {endDate.toLocaleTimeString("vi-VN", {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 bg-black/40 backdrop-blur-sm px-5 py-3 rounded-2xl border border-white/10 hover:bg-black/60 transition-colors">
                                    <MapPin className="w-6 h-6 text-[#1F7A54]" />
                                    <div className="flex flex-col">
                                        <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-0.5">
                                            Địa điểm
                                        </span>
                                        <span className="text-[9px] font-bold text-white max-w-50 truncate">
                                            {venueName}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {isCancelled && (
                                <div className="mt-6 bg-red-500/20 border border-red-500/50 backdrop-blur-md rounded-2xl p-4 flex items-start gap-3">
                                    <AlertCircle className="w-6 h-6 text-red-400 shrink-0" />
                                    <div>
                                        <h4 className="font-bold text-red-100 uppercase tracking-wider text-xs mb-1">
                                            Sự kiện đã bị hủy
                                        </h4>
                                        <p className="text-xs text-red-200">
                                            Sự kiện này đã bị hủy. Những vé đã mua sẽ được hoàn tiền tự động theo quy
                                            định của hệ thống.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="w-full md:w-80 bg-white p-8 flex flex-col justify-between relative z-10">
                        <div className="w-full py-8 border-b border-dashed border-gray-500 my-auto text-center">
                            <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-3">Giá vé từ</p>
                            <p className="text-4xl lg:text-5xl font-black text-[#1F7A54] mb-3 tracking-tight">
                                {ticketTypes.length === 0
                                    ? "N/A"
                                    : minPrice === 0
                                      ? "Miễn phí"
                                      : `${minPrice.toLocaleString()}đ`}
                            </p>
                            {maxPrice > minPrice && (
                                <p className="text-xs text-gray-500 font-medium">
                                    Lên đến{" "}
                                    <span className="font-bold text-gray-700">{maxPrice.toLocaleString()}đ</span>
                                </p>
                            )}
                        </div>

                        {isCancelled ? (
                            <div className="w-full mt-8 p-4 bg-red-50 border border-red-200 rounded-2xl text-center">
                                <p className="text-red-600 font-bold mb-1">Sự kiện đã bị hủy</p>
                                <p className="text-red-500 text-xs">
                                    Vui lòng kiểm tra Danh sách vé để xem trạng thái hoàn tiền.
                                </p>
                            </div>
                        ) : isBeforeEvent ? (
                            <div className="w-full mt-8">
                                <button
                                    onClick={handleGoToSeatingChart}
                                    disabled={!isEventAvailable}
                                    className="w-full bg-[#1F7A54] text-white py-4 rounded-2xl font-black text-lg shadow-[0_8px_30px_rgb(31,122,84,0.3)] hover:shadow-[0_8px_30px_rgb(31,122,84,0.5)] hover:bg-[#155A3E] hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none flex items-center justify-center gap-3"
                                >
                                    <Ticket className="w-6 h-6" />
                                    {!isEventAvailable ? "Đã Hết Vé" : "Mua Vé Ngay"}
                                </button>
                            </div>
                        ) : (
                            <div className="w-full mt-8 p-4 bg-gray-50 border border-gray-200 rounded-2xl text-center">
                                <p className="text-gray-500 font-medium text-sm">
                                    Sự kiện đã hoặc đang diễn ra. Đã đóng tính năng mua vé.
                                </p>
                            </div>
                        )}

                        {publicPromoCodes.length > 0 && (
                            <div className="w-full mt-4">
                                <button
                                    onClick={() => setIsPromoModalOpen(true)}
                                    className="w-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#1F7A54] py-3 rounded-2xl font-bold text-sm transition-all flex items-center justify-between px-4 group shadow-sm"
                                >
                                    <div className="flex items-center gap-2">
                                        <Tag className="w-5 h-5" />
                                        <span>Xem {publicPromoCodes.length} mã giảm giá / ưu đãi</span>
                                    </div>
                                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                </button>
                            </div>
                        )}

                        <div className="mt-6 flex justify-center border-t border-gray-100 pt-6">
                            <button
                                onClick={() => setReportModalOpen(true)}
                                className="flex items-center gap-2 text-gray-500 hover:text-red-600 transition-colors text-sm font-medium"
                            >
                                <Flag className="w-4 h-4" /> Báo cáo sự kiện này
                            </button>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12">
                    <div className="lg:col-span-2 space-y-8 md:space-y-12">
                        {event.orgId && (
                            <section
                                onClick={() => navigate(`/organizers/${event.orgId._id}`)}
                                className="bg-[#1F7A54] rounded-3xl p-6 md:p-8 shadow-sm cursor-pointer hover:shadow-md transition-all duration-300 group relative overflow-hidden"
                            >
                                <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 group-hover:opacity-10 transition-opacity duration-500" />
                                <div className="absolute bottom-0 left-0 w-40 h-40 bg-black opacity-10 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4" />

                                <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
                                    <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-white shadow-lg overflow-hidden flex items-center justify-center shrink-0 border-4 border-white/20">
                                        {event.orgId.logoUrl ? (
                                            <img
                                                src={event.orgId.logoUrl}
                                                alt={event.orgId.name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <Building2 className="text-gray-300 w-10 h-10" />
                                        )}
                                    </div>
                                    <div className="flex-1 text-center md:text-left">
                                        <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                                            <span className="bg-white/20 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm">
                                                Ban tổ chức sự kiện
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-center md:justify-start gap-2 mb-1.5">
                                            <h3 className="font-bold text-white text-sm md:text-xl line-clamp-1 group-hover:text-emerald-100 transition-colors">
                                                {event.orgId.name}
                                            </h3>
                                            <div className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                                                <Check className="w-3.5 h-3.5 text-[#1F7A54]" />
                                            </div>
                                        </div>
                                        {event.orgId.address && (
                                            <p className="text-emerald-100 text-sm line-clamp-1">
                                                {event.orgId.address}
                                            </p>
                                        )}
                                    </div>

                                    <div className="shrink-0 mt-4 md:mt-0">
                                        <div className="bg-white text-[#1F7A54] w-12 h-12 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:shadow-xl transition-all duration-300">
                                            <ChevronRight className="w-6 h-6" />
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}

                        <section className="bg-white rounded-3xl p-8 md:p-10 border border-gray-100 shadow-sm">
                            <h2 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3 uppercase">
                                <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                                    <Info className="w-5 h-5 text-[#1F7A54]" />
                                </span>
                                Giới thiệu sự kiện
                            </h2>
                            {event.description ? (
                                <div>
                                    <div className="relative">
                                        <div
                                            className={`prose prose-lg max-w-none text-gray-600 leading-relaxed ql-editor p-0! event-description overflow-hidden ${!isDescExpanded ? "max-h-70" : ""}`}
                                            dangerouslySetInnerHTML={{
                                                __html: event.description.replace(/&nbsp;/g, " "),
                                            }}
                                        />
                                        {!isDescExpanded && event.description.length > 500 && (
                                            <div className="absolute bottom-0 left-0 right-0 h-20 bg-linear-to-t from-white to-transparent pointer-events-none" />
                                        )}
                                    </div>
                                    {event.description.length > 500 && (
                                        <button
                                            onClick={() => setIsDescExpanded(!isDescExpanded)}
                                            className="mt-4 font-bold text-[#1F7A54] hover:underline"
                                        >
                                            {isDescExpanded ? "Thu gọn" : "Xem thêm"}
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="prose prose-lg max-w-none text-gray-600 whitespace-pre-line leading-relaxed font-medium">
                                    Chưa có mô tả chi tiết cho sự kiện này. Thông tin sẽ được ban tổ chức cập nhật trong
                                    thời gian sớm nhất.
                                </div>
                            )}
                        </section>

                        {event.seatmapImage && (
                            <section className="bg-white rounded-3xl p-8 md:p-10 border border-gray-100 shadow-sm">
                                <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
                                    <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                                        <MapPin className="w-5 h-5 text-[#1F7A54]" />
                                    </span>
                                    Sơ đồ sân khấu
                                </h2>
                                <div className="w-full rounded-2xl overflow-hidden border border-gray-200">
                                    <img
                                        src={event.seatmapImage}
                                        alt="Sơ đồ sân khấu"
                                        className="w-full object-cover"
                                    />
                                </div>
                            </section>
                        )}

                        {artists.length > 0 && (
                            <section className="bg-white rounded-3xl p-8 md:p-10 border border-gray-100 shadow-sm">
                                <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
                                    <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                                        <User className="w-5 h-5 text-[#1F7A54]" />
                                    </span>
                                    Nghệ sĩ tham gia
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                    {artists.map((artist) => (
                                        <div
                                            key={artist._id}
                                            onClick={() => navigate(`/artists/${artist._id}`)}
                                            className="flex items-center gap-4 bg-gray-50 hover:bg-gray-100 transition-colors p-4 rounded-2xl border border-gray-100 cursor-pointer group"
                                        >
                                            <div className="w-16 h-16 rounded-full bg-white border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                                                {artist.imageUrl || artist.avatar ? (
                                                    <img
                                                        src={artist.imageUrl || artist.avatar}
                                                        alt={artist.name}
                                                        className="w-full h-full object-cover transition-transform duration-500"
                                                    />
                                                ) : (
                                                    <User className="text-gray-400 w-6 h-6" />
                                                )}
                                            </div>
                                            <div>
                                                <span className="font-bold text-gray-900 text-base line-clamp-1 group-hover:text-[#1F7A54] transition-colors">
                                                    {artist.name}
                                                </span>
                                                {artist.role && (
                                                    <span className="text-xs text-gray-500 line-clamp-1 font-medium">
                                                        {artist.role}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        <EventReviews eventId={event._id} endDate={event.endDate} />
                    </div>

                    <div className="space-y-8">
                        <section className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm sticky top-24">
                            <h2 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3 uppercase">
                                Các hạng vé
                            </h2>

                            <div className="space-y-6">
                                {ticketTypes.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-10 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                        <p className="text-sm font-bold text-gray-600">Chưa có thông tin vé</p>
                                        <p className="text-xs text-gray-400 mt-1">Sự kiện hiện chưa mở bán</p>
                                    </div>
                                ) : (
                                    Object.entries(groupedTicketTypes).map(([saleDate, ticketsInGroup]) => (
                                        <div key={saleDate} className="space-y-4">
                                            <h3 className="text-sm font-bold bg-emerald-50 text-emerald-800 px-4 py-2 rounded-xl inline-block">
                                                Mở bán từ: {saleDate}
                                            </h3>
                                            <div className="space-y-4 pl-2 border-l-2 border-emerald-100">
                                                {ticketsInGroup.map((ticket) => (
                                                    <div
                                                        key={ticket._id}
                                                        className="p-5 border border-gray-100 rounded-2xl bg-white shadow-sm hover:shadow-md hover:border-[#1F7A54]/30 transition-all group cursor-pointer ml-2"
                                                        onClick={() => setSelectedTicket(ticket)}
                                                    >
                                                        <div className="flex justify-between items-start mb-3">
                                                            <div className="flex items-center gap-3">
                                                                <p className="font-black text-gray-900 text-sm tracking-tight">
                                                                    {ticket.name}
                                                                </p>
                                                            </div>
                                                            <p className="text-[#1F7A54] font-black text-sm group-hover:scale-105 transition-transform">
                                                                {ticket.price === 0
                                                                    ? "Miễn phí"
                                                                    : `${ticket.price.toLocaleString()}đ`}
                                                            </p>
                                                        </div>
                                                        <div className="flex justify-between items-start text-xs mt-2">
                                                            <div className="flex-1 pr-4">
                                                                <p className="text-gray-500 font-medium whitespace-pre-wrap line-clamp-2">
                                                                    {ticket.description || "Vé phổ thông"}
                                                                </p>
                                                            </div>
                                                            <span
                                                                className={`shrink-0 px-2.5 py-1 rounded-md font-bold uppercase tracking-wider text-[10px] ${ticket.quantity > 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}
                                                            >
                                                                {ticket.quantity > 0
                                                                    ? `Còn ${ticket.quantity} vé`
                                                                    : "Hết vé"}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="mt-8 pt-8 border-t border-dashed border-gray-200">
                                <h3 className="text-sm font-black text-gray-900 mb-4 uppercase tracking-widest text-center">
                                    Vị trí tổ chức
                                </h3>
                                <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 text-center">
                                    <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm border border-gray-100">
                                        <MapPin className="w-5 h-5 text-[#1F7A54]" />
                                    </div>
                                    <p className="font-bold text-gray-900 text-base mb-1.5">{venueName}</p>
                                    <p className="text-xs text-gray-500 font-medium leading-relaxed max-w-50 mx-auto">
                                        {venueAddress}
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </main>
            <Footer />

            {/* Report Modal */}
            {reportModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl">
                        <div className="flex items-center gap-3 text-red-600 mb-6">
                            <AlertCircle className="w-8 h-8" />
                            <h2 className="text-2xl font-black">Báo cáo sự kiện</h2>
                        </div>
                        <form onSubmit={handleReportEvent} className="space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Lý do báo cáo</label>
                                <select
                                    value={reportReason}
                                    onChange={(e) => setReportReason(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none transition-all font-medium"
                                >
                                    <option value="scam">Sự kiện lừa đảo</option>
                                    <option value="inappropriate">Nội dung không phù hợp</option>
                                    <option value="fake_tickets">Vé giả / Gian lận bán vé</option>
                                    <option value="other">Lý do khác</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    Chi tiết (Bắt buộc)
                                </label>
                                <textarea
                                    value={reportDetails}
                                    onChange={(e) => setReportDetails(e.target.value)}
                                    placeholder="Vui lòng cung cấp thêm thông tin chi tiết để quản trị viên xử lý..."
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none transition-all min-h-30 resize-none"
                                    required
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => setReportModalOpen(false)}
                                    className="px-6 py-2.5 rounded-xl text-gray-600 hover:bg-gray-100 font-bold transition-colors"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    disabled={submittingReport || !reportDetails.trim()}
                                    className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 shadow-md"
                                >
                                    {submittingReport ? "Đang gửi..." : "Gửi báo cáo"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Promo Codes Modal */}
            {isPromoModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative">
                        <button
                            onClick={() => setIsPromoModalOpen(false)}
                            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="flex items-center gap-3 text-[#1F7A54] mb-6">
                            <Tag className="w-6 h-6" />
                            <h2 className="text-xl font-black">Mã giảm giá khả dụng</h2>
                        </div>

                        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                            {publicPromoCodes.map((promo) => (
                                <div key={promo._id} className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="font-black text-[#1F7A54] tracking-wide text-lg border-dashed border-b-2 border-[#1F7A54] pb-0.5">
                                            {promo.code}
                                        </span>
                                        <span className="text-[10px] bg-white border border-emerald-200 text-emerald-600 px-2 py-0.5 rounded-full font-bold uppercase shadow-sm">
                                            Áp dụng khi thanh toán
                                        </span>
                                    </div>
                                    <div className="text-sm text-emerald-700 font-medium">
                                        Giảm{" "}
                                        {promo.discountType === "percentage"
                                            ? `${promo.discountValue}%`
                                            : `${promo.discountValue.toLocaleString()}đ`}
                                        {promo.minOrderValue > 0 &&
                                            ` cho đơn từ ${promo.minOrderValue.toLocaleString()}đ`}
                                    </div>
                                    <div className="text-xs text-emerald-600 mt-2">
                                        HSD: {new Date(promo.validUntil).toLocaleDateString("vi-VN")}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
            {/* Ticket Details Modal */}
            {selectedTicket && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative">
                        <button
                            onClick={() => setSelectedTicket(null)}
                            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="flex items-center gap-3 text-[#1F7A54] mb-6">
                            <Ticket className="w-6 h-6" />
                            <h2 className="text-xl font-black">Thông tin hạng vé</h2>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <h3 className="font-black text-gray-900 text-lg">{selectedTicket.name}</h3>
                                <p className="text-[#1F7A54] font-bold text-xl mt-1">
                                    {selectedTicket.price === 0
                                        ? "Miễn phí"
                                        : `${selectedTicket.price.toLocaleString()}đ`}
                                </p>
                            </div>

                            <div className="bg-gray-50 rounded-xl p-4 space-y-3 text-sm">
                                <div className="flex justify-between border-b border-gray-200 pb-2">
                                    <span className="text-gray-500 font-medium">Loại vé:</span>
                                    <span className="font-bold text-gray-900">
                                        {selectedTicket.type === "seated" ? "Ghế ngồi" : "Đứng"}
                                    </span>
                                </div>
                                <div className="flex justify-between border-b border-gray-200 pb-2">
                                    <span className="text-gray-500 font-medium">Tình trạng:</span>
                                    <span
                                        className={`font-bold ${selectedTicket.quantity > 0 ? "text-emerald-600" : "text-red-600"}`}
                                    >
                                        {selectedTicket.quantity > 0 ? `Còn ${selectedTicket.quantity} vé` : "Hết vé"}
                                    </span>
                                </div>
                                <div className="flex justify-between border-b border-gray-200 pb-2">
                                    <span className="text-gray-500 font-medium">Giới hạn mua:</span>
                                    <span className="font-bold text-gray-900">
                                        {selectedTicket.minPerOrder} - {selectedTicket.maxPerOrder || "Không giới hạn"}{" "}
                                        vé/đơn
                                    </span>
                                </div>
                                <div className="flex flex-col border-b border-gray-200 pb-2 gap-1">
                                    <span className="text-gray-500 font-medium">Thời gian mở bán:</span>
                                    <span className="font-bold text-gray-900">
                                        {selectedTicket.saleStart
                                            ? new Date(selectedTicket.saleStart).toLocaleString("vi-VN")
                                            : "Chưa cập nhật"}
                                    </span>
                                </div>
                                <div className="flex flex-col pb-1 gap-1">
                                    <span className="text-gray-500 font-medium">Thời gian kết thúc:</span>
                                    <span className="font-bold text-gray-900">
                                        {selectedTicket.saleEnd
                                            ? new Date(selectedTicket.saleEnd).toLocaleString("vi-VN")
                                            : "Chưa cập nhật"}
                                    </span>
                                </div>
                            </div>

                            {selectedTicket.description && (
                                <div>
                                    <h4 className="font-bold text-gray-900 mb-2">Mô tả chi tiết</h4>
                                    <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100/50 max-h-40 overflow-y-auto custom-scrollbar">
                                        <p className="text-gray-600 text-sm whitespace-pre-line leading-relaxed">
                                            {selectedTicket.description}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EventDetailPage;
