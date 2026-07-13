import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, UserPlus, Star, Calendar, Check, Building2, Clock, MapPin } from "lucide-react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import publicService from "../../services/publicService";
import userServices from "../../services/userServices";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Footer from "../../components/layout/Footer";

const OrganizerDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated } = useSelector((state) => state.auth);

    const [organizer, setOrganizer] = useState(null);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);

    useEffect(() => {
        const fetchDetail = async () => {
            try {
                const res = await publicService.getOrganizerDetail(id);
                if (res.data.success) {
                    setOrganizer(res.data.data);
                    setEvents(res.data.data.events || []);
                }
                
                if (isAuthenticated) {
                    try {
                        const followRes = await userServices.checkFollowOrganization(id);
                        setIsFollowing(followRes.data.isFollowing);
                    } catch (e) {
                        console.error("Lỗi kiểm tra theo dõi:", e);
                    }
                }
            } catch (error) {
                console.error("Lỗi lấy thông tin ban tổ chức:", error);
                toast.error("Không thể tải thông tin ban tổ chức.");
                navigate("/");
            } finally {
                setLoading(false);
            }
        };
        fetchDetail();
        window.scrollTo(0, 0);
    }, [id, navigate]);

    if (loading)
        return (
            <div className="min-h-screen flex justify-center items-center bg-[#F8FAFC]">
                <LoadingSpinner />
            </div>
        );
    if (!organizer)
        return <div className="text-center mt-20 text-gray-500 font-medium">Không tìm thấy Ban tổ chức!</div>;

    const handleFollow = async () => {
        if (!isAuthenticated) {
            toast.error("Vui lòng đăng nhập để theo dõi ban tổ chức");
            navigate("/signin");
            return;
        }

        try {
            setFollowLoading(true);
            const res = await userServices.toggleFollowOrganization(id);
            if (res.data.success) {
                setIsFollowing(res.data.isFollowing);
                toast.success(res.data.message);
                setOrganizer(prev => ({
                    ...prev,
                    followerCount: res.data.isFollowing 
                        ? (prev.followerCount || 0) + 1 
                        : Math.max(0, (prev.followerCount || 0) - 1)
                }));
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi cập nhật theo dõi");
        } finally {
            setFollowLoading(false);
        }
    };

    const getEventStatus = (e) => {
        if (!e.startDate) return "upcoming";
        const start = new Date(e.startDate);
        if (isNaN(start.getTime())) return "upcoming";

        const now = new Date();
        const end = e.endDate ? new Date(e.endDate) : new Date(start.getTime() + 4 * 60 * 60 * 1000);

        if (now < start) return "upcoming";
        if (now >= start && now <= end) return "ongoing";
        return "past";
    };

    return (
        <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col font-sans">
            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                {/* Back Button */}
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-8 transition-colors w-fit group"
                >
                    <div className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center group-hover:bg-gray-50 transition-colors shadow-sm">
                        <ArrowLeft className="w-4 h-4" />
                    </div>
                    <span className="font-bold">Quay lại</span>
                </button>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
                        <div className="bg-white rounded-4xl p-8 border border-gray-100 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-32 bg-linear-to-b from-[#1F7A54]/10 to-transparent pointer-events-none" />

                            <div className="relative z-10 flex flex-col items-center text-center">
                                <div className="w-40 h-40 rounded-full bg-white p-1 border border-gray-100 shadow-md mb-6 relative">
                                    <div className="w-full h-full rounded-full overflow-hidden bg-gray-50 flex items-center justify-center">
                                        {organizer.logoUrl ? (
                                            <img
                                                src={organizer.logoUrl}
                                                alt={organizer.name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <Building2 className="w-16 h-16 text-gray-300" />
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center justify-center gap-2 mb-2">
                                    <h1 className="text-3xl font-black text-gray-900 tracking-tight leading-tight">
                                        {organizer.name}
                                    </h1>
                                    <div className="w-6 h-6 rounded-full bg-[#1F7A54] flex items-center justify-center shrink-0">
                                        <Check className="w-4 h-4 text-white" />
                                    </div>
                                </div>

                                <span className="inline-block bg-[#1F7A54]/10 text-[#1F7A54] text-xs font-black px-3.5 py-1.5 rounded-full uppercase tracking-widest mb-4">
                                    Ban tổ chức
                                </span>
                                
                                <p className="text-sm text-gray-500 font-bold mb-8">
                                    {organizer.followerCount || 0} người theo dõi
                                </p>

                                <button 
                                    onClick={handleFollow}
                                    disabled={followLoading}
                                    className={`w-full font-black py-4 rounded-2xl transition-all duration-300 shadow-[0_8px_30px_rgb(31,122,84,0.3)] hover:-translate-y-1 flex items-center justify-center gap-2 text-lg ${
                                        isFollowing 
                                            ? "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-none"
                                            : "bg-[#1F7A54] hover:bg-[#155A3E] text-white hover:shadow-[0_8px_30px_rgb(31,122,84,0.5)]"
                                    } ${followLoading ? "opacity-70 cursor-not-allowed" : ""}`}
                                >
                                    {isFollowing ? (
                                        <>
                                            <Check className="w-5 h-5" />
                                            Đã theo dõi
                                        </>
                                    ) : (
                                        <>
                                            <UserPlus className="w-5 h-5" />
                                            Theo dõi
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        {events.length > 0 && (
                            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
                                <h3 className="text-gray-900 font-black text-lg mb-4 flex items-center gap-2">
                                    <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                                    Sự kiện nổi bật
                                </h3>
                                <div
                                    className="rounded-2xl overflow-hidden cursor-pointer group relative shadow-sm border border-gray-100"
                                    onClick={() => navigate(`/events/${events[0]._id}`)}
                                >
                                    <img
                                        src={events[0].imageUrl}
                                        alt={events[0].name}
                                        className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                    <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
                                    <div className="absolute bottom-0 left-0 p-4 w-full">
                                        <h4 className="text-white font-bold line-clamp-2">{events[0].name}</h4>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-8">
                        <div className="bg-white rounded-4xl p-8 border border-gray-100 shadow-sm">
                            <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-100">
                                <h2 className="text-2xl font-black text-gray-900">Lịch hoạt động</h2>
                            </div>

                            {events.length === 0 ? (
                                <div className="text-center py-16 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                                    <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-500 font-medium">
                                        Hiện tại chưa có sự kiện nào được tổ chức.
                                    </p>
                                </div>
                            ) : (
                                <div className="relative border-l-2 border-gray-200 ml-4 space-y-10 pb-4">
                                    {events.map((event) => {
                                        const status = getEventStatus(event);

                                        let dotColor = "bg-[#1F7A54]";
                                        let opacityClass = "";

                                        if (status === "past") {
                                            dotColor = "bg-gray-400";
                                            opacityClass = "opacity-70 grayscale-[20%]";
                                        } else if (status === "ongoing") {
                                            dotColor = "bg-blue-500 animate-pulse";
                                        }

                                        return (
                                            <div key={event._id} className="relative pl-8 group">
                                                <div
                                                    className={`absolute -left-2.75 top-1 w-5 h-5 rounded-full border-4 border-white shadow-sm ${dotColor}`}
                                                />

                                                <div
                                                    onClick={() => navigate(`/events/${event._id}`)}
                                                    className={`flex flex-col sm:flex-row gap-5 bg-white p-4 rounded-2xl hover:bg-gray-50 transition-all border border-gray-100 hover:border-[#1F7A54]/30 shadow-sm hover:shadow-md cursor-pointer ${opacityClass}`}
                                                >
                                                    <div className="w-full sm:w-56 h-36 rounded-xl overflow-hidden shrink-0 relative bg-gray-900 border border-gray-100">
                                                        <img
                                                            src={event.imageUrl}
                                                            alt={event.name}
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90 group-hover:opacity-100"
                                                        />
                                                    </div>
                                                    <div className="flex-1 flex flex-col justify-center">
                                                        <h3 className="text-lg font-bold text-gray-900 line-clamp-2 mb-1.5 group-hover:text-[#1F7A54] transition-colors leading-tight">
                                                            {event.name}
                                                        </h3>
                                                        <div className="flex flex-col gap-1 mb-3 text-sm text-gray-600 font-medium">
                                                            <div className="flex items-center gap-1.5">
                                                                <Clock className="w-3.5 h-3.5 text-gray-400" />
                                                                <span>
                                                                    {new Date(event.startDate).toLocaleDateString(
                                                                        "vi-VN",
                                                                    )}{" "}
                                                                    -{" "}
                                                                    {new Date(event.endDate).toLocaleDateString(
                                                                        "vi-VN",
                                                                    )}
                                                                </span>
                                                            </div>
                                                            {event.venue && (
                                                                <div className="flex items-center gap-1.5">
                                                                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                                                                    <span className="line-clamp-1">{event.venue}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center justify-between mt-auto">
                                                            <div className="text-[#1F7A54] font-black">
                                                                Từ{" "}
                                                                {event.minPrice === 0
                                                                    ? "Miễn phí"
                                                                    : `${event.minPrice.toLocaleString()} đ`}
                                                            </div>
                                                            <div className="bg-gray-100 text-gray-600 text-xs font-bold px-3 py-1.5 rounded-lg uppercase tracking-wide">
                                                                {status === "past"
                                                                    ? "Đã kết thúc"
                                                                    : status === "ongoing"
                                                                      ? "Đang diễn ra"
                                                                      : "Mua vé"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
};

export default OrganizerDetailPage;
