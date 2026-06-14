import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Calendar, Info, MapPin, Clock } from 'lucide-react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import publicService from '../../services/publicService';
import userServices from '../../services/userServices';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Footer from '../../components/layout/Footer';

const ArtistDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [artist, setArtist] = useState(null);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followerCount, setFollowerCount] = useState(0);
    const { isAuthenticated } = useSelector((state) => state.auth);

    useEffect(() => {
        const fetchArtist = async () => {
            try {
                const res = await publicService.getArtistDetail(id);
                if (res.data?.success) {
                    setArtist(res.data.data.artist);
                    setFollowerCount(res.data.data.artist.followerCount || 0);
                    setEvents(res.data.data.events || []);
                }
            } catch (error) {
                toast.error("Không thể tải thông tin nghệ sĩ!");
                navigate("/");
            } finally {
                setLoading(false);
            }
        };

        const fetchFollowStatus = async () => {
            if (isAuthenticated) {
                try {
                    const res = await userServices.checkFollowArtist(id);
                    if (res.data?.success) {
                        setIsFollowing(res.data.isFollowing);
                    }
                } catch (error) {
                    console.error("Lỗi kiểm tra follow:", error);
                }
            }
        };

        fetchArtist();
        fetchFollowStatus();
        window.scrollTo(0, 0);
    }, [id, navigate, isAuthenticated]);

    if (loading) return (
        <div className="min-h-screen flex justify-center items-center bg-[#F8FAFC]">
            <LoadingSpinner />
        </div>
    );
    if (!artist) return <div className="text-center mt-20 text-gray-500 font-medium">Không tìm thấy nghệ sĩ!</div>;

    const getEventStatus = (e) => {
        if (!e.startDate) return 'upcoming';
        const start = new Date(e.startDate);
        if (isNaN(start.getTime())) return 'upcoming';
        
        const now = new Date();
        const end = e.endDate ? new Date(e.endDate) : new Date(start.getTime() + 4 * 60 * 60 * 1000);
        
        if (now < start) return 'upcoming';
        if (now >= start && now <= end) return 'ongoing';
        return 'past';
    };

    const handleFollowToggle = async () => {
        if (!isAuthenticated) {
            toast.error("Vui lòng đăng nhập để theo dõi nghệ sĩ!");
            navigate("/signin");
            return;
        }

        try {
            const res = await userServices.toggleFollowArtist(id);
            if (res.data?.success) {
                const newIsFollowing = res.data.isFollowing;
                setIsFollowing(newIsFollowing);
                setFollowerCount(prev => newIsFollowing ? prev + 1 : prev - 1);
                toast.success(res.data.message);
            }
        } catch (error) {
            toast.error("Có lỗi xảy ra, vui lòng thử lại sau!");
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] font-sans flex flex-col">
            <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 w-full">
                {/* Navigation back */}
                <button 
                    onClick={() => navigate(-1)} 
                    className="mb-8 flex items-center gap-2 text-gray-500 hover:text-[#1F7A54] transition-colors font-bold text-sm bg-white px-4 py-2 rounded-full shadow-sm border border-gray-100 w-fit"
                >
                    <ArrowLeft className="w-4 h-4" /> Quay lại
                </button>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Left Column (Artist Info) */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Profile Card */}
                        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm flex flex-col items-center text-center">
                            <div className="w-40 h-40 rounded-full shadow-lg border-4 border-white overflow-hidden bg-gray-50 mb-6 relative">
                                {artist.imageUrl ? (
                                    <img src={artist.imageUrl} alt={artist.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <User className="w-20 h-20 text-gray-300" />
                                    </div>
                                )}
                            </div>
                            
                            <h1 className="text-2xl font-black text-gray-900 mb-3 flex items-center gap-2 justify-center">
                                {artist.name}
                                <svg className="w-5 h-5 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                                </svg>
                            </h1>
                            <span className="px-4 py-1.5 bg-gray-100 text-gray-700 rounded-full text-xs font-bold tracking-wide mb-2">
                                Nghệ sĩ
                            </span>
                            <div className="text-gray-500 text-sm font-medium mb-8">
                                <span className="font-bold text-gray-900">{followerCount.toLocaleString()}</span> người theo dõi
                            </div>
                            
                            <button 
                                onClick={handleFollowToggle}
                                className={`w-full py-3.5 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-2
                                    ${isFollowing 
                                        ? "bg-gray-100 text-gray-700 hover:bg-gray-200 shadow-sm" 
                                        : "bg-[#1F7A54] hover:bg-[#155A3E] text-white shadow-[0_8px_20px_rgb(31,122,84,0.2)] hover:shadow-[0_8px_20px_rgb(31,122,84,0.4)]"
                                    }`}
                            >
                                <User className="w-4 h-4" /> {isFollowing ? "ĐÃ THEO DÕI" : "THEO DÕI"}
                            </button>
                        </div>

                        {/* Bio Card */}
                        {artist.description && (
                            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
                                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2 text-lg">
                                    <Info className="w-5 h-5 text-[#1F7A54]" />
                                    Giới thiệu
                                </h3>
                                <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line font-medium">
                                    {artist.description}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Right Column (Timeline & News) */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Lịch hoạt động */}
                        <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm">
                            <div className="flex justify-between items-center mb-10">
                                <h2 className="text-2xl font-black text-gray-900">Lịch hoạt động</h2>
                            </div>

                            {events.length === 0 ? (
                                <div className="text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                    <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                    <p className="text-gray-500 font-bold">Chưa có lịch hoạt động nào.</p>
                                </div>
                            ) : (
                                <div className="relative border-l-2 border-gray-200 ml-4 space-y-12 pb-4">
                                    {events.map((event, index) => {
                                        const status = getEventStatus(event);
                                        const startDate = event.startDate ? new Date(event.startDate) : null;
                                        
                                        let dotColor = "bg-[#1F7A54]";
                                        let opacityClass = "";
                                        
                                        if (status === 'past') {
                                            dotColor = "bg-gray-400";
                                            opacityClass = "opacity-70 grayscale-[20%]";
                                        } else if (status === 'ongoing') {
                                            dotColor = "bg-blue-500 animate-pulse";
                                        }

                                        return (
                                            <div key={event._id} className="relative pl-8">
                                                {/* Timeline Dot */}
                                                <div className={`absolute -left-[11px] top-1 w-5 h-5 rounded-full border-[4px] border-white shadow-sm ${dotColor}`}></div>
                                                
                                                {/* Horizontal Event Card */}
                                                <div 
                                                    onClick={() => navigate(`/events/${event._id}`)}
                                                    className={`flex flex-col sm:flex-row gap-5 bg-white hover:bg-gray-50 transition-all p-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md cursor-pointer group ${opacityClass}`}
                                                >
                                                    <div className="w-full sm:w-56 h-36 rounded-xl overflow-hidden shrink-0 relative bg-gray-900">
                                                        <img 
                                                            src={event.imageUrl} 
                                                            alt={event.name} 
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90 group-hover:opacity-100" 
                                                        />
                                                    </div>
                                                    
                                                    <div className="flex flex-col flex-1 justify-center py-2">
                                                        <h4 className="font-black text-gray-900 text-lg mb-2 group-hover:text-[#1F7A54] transition-colors line-clamp-2 leading-tight">
                                                            {event.name}
                                                        </h4>
                                                        <div className="flex flex-col gap-1 mb-3 text-sm text-gray-600 font-medium">
                                                            <div className="flex items-center gap-1.5">
                                                                <Clock className="w-3.5 h-3.5 text-gray-400" />
                                                                <span>{new Date(event.startDate).toLocaleDateString("vi-VN")} - {new Date(event.endDate).toLocaleDateString("vi-VN")}</span>
                                                            </div>
                                                            {event.venue && (
                                                                <div className="flex items-center gap-1.5">
                                                                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                                                                    <span className="line-clamp-1">{event.venue}</span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center gap-2 mb-4">
                                                            <span className="text-[#1F7A54] font-black">{event.minPrice > 0 ? `Từ ${event.minPrice.toLocaleString()} đ` : 'Miễn phí'}</span>
                                                        </div>

                                                        <div className="flex gap-2 mt-auto">
                                                            {status === 'past' && <span className="px-3 py-1.5 bg-gray-100 text-gray-600 text-[10px] font-black uppercase tracking-wider rounded-md">Đã diễn ra</span>}
                                                            {status === 'ongoing' && <span className="px-3 py-1.5 bg-blue-50 text-blue-600 text-[10px] font-black uppercase tracking-wider rounded-md border border-blue-100">Đang diễn ra</span>}
                                                            {status === 'upcoming' && <span className="px-3 py-1.5 bg-emerald-50 text-[#1F7A54] text-[10px] font-black uppercase tracking-wider rounded-md border border-emerald-100">Sắp diễn ra</span>}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )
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

export default ArtistDetailPage;
