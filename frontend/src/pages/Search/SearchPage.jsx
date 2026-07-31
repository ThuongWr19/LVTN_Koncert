import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Search, Filter, Calendar, MapPin, LayoutGrid, X, Sparkles, TrendingUp, User } from "lucide-react";
import EventCard from "../../components/common/EventCard";
import publicService from "../../services/publicService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Footer from "../../components/layout/Footer";

const SearchPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    const [searchTerm, setSearchTerm] = useState(searchParams.get("keyword") || "");
    const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
    const [categoryId, setCategoryId] = useState(searchParams.get("categoryId") || "");
    const [venueId, setVenueId] = useState(searchParams.get("venue") || "");
    const [upcomming, setUpcomming] = useState(searchParams.get("upcomming") || "");
    const [past, setPast] = useState(searchParams.get("past") || "");
    const [featured, setFeatured] = useState(searchParams.get("featured") || "");
    const [page, setPage] = useState(parseInt(searchParams.get("page") || "1", 10));
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    const [events, setEvents] = useState([]);
    const [artists, setArtists] = useState([]);
    const [organizers, setOrganizers] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [categories, setCategories] = useState([]);
    const [venues, setVenues] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchFilters = async () => {
        try {
            const [catRes, venRes] = await Promise.all([
                publicService.getCategories(),
                publicService.getVenues()
            ]);
            setCategories(catRes.data?.data || []);
            setVenues(venRes.data?.data || []);
        } catch (error) {
            console.error("Failed to load filters", error);
        }
    };

    const fetchEvents = useCallback(async () => {
        setLoading(true);
        try {
            const params = {
                page,
                limit: 12,
                keyword,
                categoryId,
                venue: venueId,
            };
            if (upcomming === "true") params.upcomming = "true";
            if (past === "true") params.past = "true";
            if (featured === "true") params.featured = "true";
            
            
            const [res, artistRes, orgRes] = await Promise.all([
                publicService.getEvents(params),
                keyword ? publicService.getArtists({ keyword, limit: 4 }) : Promise.resolve(null),
                keyword ? publicService.getOrganizers({ keyword, limit: 4 }) : Promise.resolve(null)
            ]);
            
            const data = res.data?.data;
            setEvents(data?.events || []);
            setTotal(data?.total || 0);
            setTotalPages(data?.totalPages || 1);
            
            if (artistRes && artistRes.data?.success) {
                setArtists(artistRes.data.data);
            } else {
                setArtists([]);
            }

            if (orgRes && orgRes.data?.success) {
                setOrganizers(orgRes.data.data);
            } else {
                setOrganizers([]);
            }
        } catch (error) {
            console.error("Search failed", error);
        } finally {
            setLoading(false);
        }
    }, [page, keyword, categoryId, venueId, upcomming, past, featured]);

    useEffect(() => {
        fetchFilters();
    }, []);

    const urlKeyword = searchParams.get("keyword") || "";
    useEffect(() => {
        if (urlKeyword !== keyword && urlKeyword !== searchTerm) {
            setKeyword(urlKeyword);
            setSearchTerm(urlKeyword);
            setPage(1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [urlKeyword]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (searchTerm !== keyword) {
                setKeyword(searchTerm);
                setPage(1);
            }
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm, keyword]);

    useEffect(() => {
        fetchEvents();
        const newParams = new URLSearchParams();
        if (keyword) newParams.set("keyword", keyword);
        if (categoryId) newParams.set("categoryId", categoryId);
        if (venueId) newParams.set("venue", venueId);
        if (upcomming) newParams.set("upcomming", upcomming);
        if (past) newParams.set("past", past);
        if (featured) newParams.set("featured", featured);
        if (page > 1) newParams.set("page", page.toString());
        setSearchParams(newParams, { replace: true });
    }, [fetchEvents, setSearchParams, keyword, categoryId, venueId, upcomming, past, featured, page]);

    const handleSearch = (e) => {
        e.preventDefault();
        setKeyword(searchTerm.trim());
        setPage(1);
    };

    const clearFilters = () => {
        setSearchTerm("");
        setKeyword("");
        setCategoryId("");
        setVenueId("");
        setUpcomming("");
        setPast("");
        setFeatured("");
        setPage(1);
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] font-sans selection:bg-[#1F7A54] selection:text-white">
            
            <div className="bg-white border-b border-gray-100 pt-10 pb-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#1F7A54]/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>
                <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>

                <div className="max-w-4xl mx-auto relative z-10">
                    <h1 className="text-3xl md:text-4xl font-black text-gray-900 text-center mb-8 tracking-tight">
                        Khám phá Thế giới Sự kiện
                    </h1>
                    <div className="flex items-center gap-2 mb-8">
                        <form onSubmit={handleSearch} className="relative flex-1 shadow-xl shadow-[#1F7A54]/10 rounded-2xl group">
                            <input
                                type="text"
                                placeholder="Tìm kiếm sự kiện, nghệ sĩ, ban tổ chức..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-14 pr-12 py-4 bg-white border border-gray-100 rounded-2xl text-base md:text-lg focus:ring-4 focus:ring-[#1F7A54]/10 focus:border-[#1F7A54] transition-all outline-none font-medium placeholder:text-gray-400"
                            />
                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-400 group-focus-within:text-[#1F7A54] transition-colors" />
                            
                            {searchTerm && (
                                <button 
                                    type="button" 
                                    onClick={() => setSearchTerm("")}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-gray-300 hover:text-gray-500 hover:bg-gray-100 rounded-full transition-all"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            )}
                        </form>
                        <button 
                            className="md:hidden flex items-center justify-center p-4 bg-white border border-gray-100 rounded-2xl shadow-xl shadow-[#1F7A54]/10 text-gray-500 hover:text-[#1F7A54] transition-colors"
                            onClick={() => setIsFilterOpen(true)}
                        >
                            <Filter className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Desktop Filters */}
                    <div className="hidden md:flex flex-wrap items-center justify-center gap-3">
                        <div className="relative flex items-center bg-white border border-gray-200 rounded-xl px-2 hover:border-[#1F7A54] hover:shadow-sm transition-all">
                            <div className="pl-2 pr-1 text-gray-400">
                                <LayoutGrid className="w-4 h-4" />
                            </div>
                            <select
                                value={categoryId}
                                onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
                                className="bg-transparent py-2.5 pr-6 text-sm font-bold text-gray-700 outline-none appearance-none cursor-pointer"
                            >
                                <option value="">Tất cả thể loại</option>
                                {categories.map((cat) => (
                                    <option key={cat._id} value={cat._id}>{cat.name}</option>
                                ))}
                            </select>
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                            </div>
                        </div>

                        <div className="relative flex items-center bg-white border border-gray-200 rounded-xl px-2 hover:border-[#1F7A54] hover:shadow-sm transition-all">
                            <div className="pl-2 pr-1 text-gray-400">
                                <MapPin className="w-4 h-4" />
                            </div>
                            <select
                                value={venueId}
                                onChange={(e) => { setVenueId(e.target.value); setPage(1); }}
                                className="bg-transparent py-2.5 pr-6 text-sm font-bold text-gray-700 outline-none appearance-none cursor-pointer"
                            >
                                <option value="">Tất cả địa điểm</option>
                                {venues.map((v) => (
                                    <option key={v._id} value={v._id}>{v.name}</option>
                                ))}
                            </select>
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                            </div>
                        </div>

                        <div className="w-px h-6 bg-gray-200 hidden sm:block"></div>

                        <label className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border cursor-pointer transition-all text-sm font-bold select-none ${upcomming === "true" ? "bg-[#1F7A54] border-[#1F7A54] text-white shadow-md shadow-[#1F7A54]/20" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                            <input
                                type="checkbox"
                                checked={upcomming === "true"}
                                onChange={(e) => { 
                                    setUpcomming(e.target.checked ? "true" : ""); 
                                    if (e.target.checked) setPast(""); 
                                    setPage(1); 
                                }}
                                className="hidden"
                            />
                            <Calendar className="w-4 h-4" /> Sắp diễn ra
                        </label>

                        <label className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border cursor-pointer transition-all text-sm font-bold select-none ${past === "true" ? "bg-purple-600 border-purple-600 text-white shadow-md shadow-purple-600/20" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                            <input
                                type="checkbox"
                                checked={past === "true"}
                                onChange={(e) => { 
                                    setPast(e.target.checked ? "true" : ""); 
                                    if (e.target.checked) setUpcomming(""); 
                                    setPage(1); 
                                }}
                                className="hidden"
                            />
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg> Đã kết thúc
                        </label>

                        <label className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border cursor-pointer transition-all text-sm font-bold select-none ${featured === "true" ? "bg-orange-500 border-orange-500 text-white shadow-md shadow-orange-500/20" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                            <input
                                type="checkbox"
                                checked={featured === "true"}
                                onChange={(e) => { setFeatured(e.target.checked ? "true" : ""); setPage(1); }}
                                className="hidden"
                            />
                            <Sparkles className="w-4 h-4" /> Nổi bật
                        </label>
                    </div>
                </div>
            </div>

            {/* Mobile Filters Drawer */}
            <div 
                className={`fixed inset-0 bg-black/60 z-[60] transition-opacity md:hidden ${isFilterOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                onClick={() => setIsFilterOpen(false)}
            />
            
            <div className={`fixed inset-y-0 right-0 w-[85vw] max-w-sm bg-white border-l border-gray-200 z-[70] transform transition-transform duration-300 md:hidden flex flex-col ${isFilterOpen ? "translate-x-0" : "translate-x-full"}`}>
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                    <span className="text-lg font-black text-gray-900">Bộ lọc</span>
                    <button 
                        onClick={() => setIsFilterOpen(false)}
                        className="p-2 text-gray-400 hover:text-gray-600 bg-gray-50 rounded-full"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                <div className="p-4 flex-1 overflow-y-auto space-y-6">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Thể loại</label>
                        <div className="relative flex items-center bg-white border border-gray-200 rounded-xl px-2">
                            <div className="pl-2 pr-1 text-gray-400"><LayoutGrid className="w-4 h-4" /></div>
                            <select
                                value={categoryId}
                                onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
                                className="w-full bg-transparent py-3 pr-6 text-sm font-bold text-gray-700 outline-none appearance-none"
                            >
                                <option value="">Tất cả thể loại</option>
                                {categories.map((cat) => (
                                    <option key={cat._id} value={cat._id}>{cat.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Địa điểm</label>
                        <div className="relative flex items-center bg-white border border-gray-200 rounded-xl px-2">
                            <div className="pl-2 pr-1 text-gray-400"><MapPin className="w-4 h-4" /></div>
                            <select
                                value={venueId}
                                onChange={(e) => { setVenueId(e.target.value); setPage(1); }}
                                className="w-full bg-transparent py-3 pr-6 text-sm font-bold text-gray-700 outline-none appearance-none"
                            >
                                <option value="">Tất cả địa điểm</option>
                                {venues.map((v) => (
                                    <option key={v._id} value={v._id}>{v.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-3">Thời gian & Trạng thái</label>
                        <div className="space-y-3">
                            <label className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all text-sm font-bold ${upcomming === "true" ? "bg-[#1F7A54] border-[#1F7A54] text-white" : "bg-gray-50 border-gray-200 text-gray-600"}`}>
                                <input
                                    type="checkbox"
                                    checked={upcomming === "true"}
                                    onChange={(e) => { 
                                        setUpcomming(e.target.checked ? "true" : ""); 
                                        if (e.target.checked) setPast(""); 
                                        setPage(1); 
                                    }}
                                    className="hidden"
                                />
                                <Calendar className="w-5 h-5" /> Sắp diễn ra
                            </label>

                            <label className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all text-sm font-bold ${past === "true" ? "bg-purple-600 border-purple-600 text-white" : "bg-gray-50 border-gray-200 text-gray-600"}`}>
                                <input
                                    type="checkbox"
                                    checked={past === "true"}
                                    onChange={(e) => { 
                                        setPast(e.target.checked ? "true" : ""); 
                                        if (e.target.checked) setUpcomming(""); 
                                        setPage(1); 
                                    }}
                                    className="hidden"
                                />
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg> Đã kết thúc
                            </label>

                            <label className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all text-sm font-bold ${featured === "true" ? "bg-orange-500 border-orange-500 text-white" : "bg-gray-50 border-gray-200 text-gray-600"}`}>
                                <input
                                    type="checkbox"
                                    checked={featured === "true"}
                                    onChange={(e) => { setFeatured(e.target.checked ? "true" : ""); setPage(1); }}
                                    className="hidden"
                                />
                                <Sparkles className="w-5 h-5" /> Nổi bật
                            </label>
                        </div>
                    </div>
                </div>
                
                <div className="p-4 border-t border-gray-100 flex gap-3">
                    <button 
                        onClick={clearFilters}
                        className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                    >
                        Xóa lọc
                    </button>
                    <button 
                        onClick={() => setIsFilterOpen(false)}
                        className="flex-1 py-3 bg-[#1F7A54] text-white rounded-xl font-bold hover:bg-[#186143] transition-colors"
                    >
                        Áp dụng
                    </button>
                </div>
            </div>

            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 md:py-12">
                <div className="flex justify-between items-center mb-8">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-3">
                        <TrendingUp className="w-5 h-5 text-[#1F7A54]" />
                        {keyword ? (
                            <span>Kết quả tìm kiếm cho <span className="text-[#1F7A54] font-black">"{keyword}"</span></span>
                        ) : (
                            "Sự kiện dành cho bạn"
                        )}
                        <span className="text-sm font-medium bg-gray-100 text-gray-500 px-3 py-1 rounded-full ml-2">
                            {total}
                        </span>
                    </h2>

                    {(keyword || categoryId || venueId || upcomming || featured) && (
                        <button onClick={clearFilters} className="text-sm font-bold text-red-500 hover:text-red-600 bg-red-50 hover:bg-red-100 px-4 py-2 rounded-full transition-colors flex items-center gap-1.5">
                            <X className="w-4 h-4" /> Xóa bộ lọc
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="flex justify-center items-center py-20">
                        <LoadingSpinner />
                    </div>
                ) : events.length === 0 && artists.length === 0 && organizers.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-16 text-center flex flex-col items-center">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                            <LayoutGrid className="w-10 h-10 text-gray-300" />
                        </div>
                        <h3 className="text-2xl font-black text-gray-900 mb-2">Không tìm thấy kết quả</h3>
                        <p className="text-gray-500 max-w-md mx-auto mb-8 font-medium">
                            Rất tiếc, chúng tôi không tìm thấy kết quả nào phù hợp với bộ lọc của bạn. Hãy thử thay đổi từ khoá hoặc xoá bớt bộ lọc để có thêm kết quả.
                        </p>
                        <button onClick={clearFilters} className="px-8 py-3.5 bg-[#1F7A54] text-white font-black rounded-full hover:bg-[#155A3E] shadow-lg shadow-[#1F7A54]/20 transition-all hover:-translate-y-0.5">
                            Xoá bộ lọc và Xem tất cả
                        </button>
                    </div>
                ) : (
                    <>
                        {artists.length > 0 && (
                            <div className="mb-12">
                                <h3 className="text-lg font-black text-gray-900 mb-6 uppercase tracking-wider">Nghệ sĩ liên quan</h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                    {artists.map((artist) => (
                                        <div 
                                            key={artist._id}
                                            onClick={() => navigate(`/artists/${artist._id}`)}
                                            className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-[#1F7A54]/30 cursor-pointer transition-all flex flex-col items-center group"
                                        >
                                            <div className="w-24 h-24 rounded-full overflow-hidden mb-4 border-4 border-gray-50 group-hover:border-emerald-100 transition-colors">
                                                {artist.imageUrl || artist.avatar ? (
                                                    <img src={artist.imageUrl || artist.avatar} alt={artist.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                                        <User className="w-10 h-10 text-gray-400" />
                                                    </div>
                                                )}
                                            </div>
                                            <h4 className="font-bold text-gray-900 group-hover:text-[#1F7A54] transition-colors text-center line-clamp-1">{artist.name}</h4>
                                            <p className="text-xs text-gray-500 font-medium mt-1">{artist.followerCount || 0} người theo dõi</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {organizers.length > 0 && (
                            <div className="mb-12">
                                <h3 className="text-lg font-black text-gray-900 mb-6 uppercase tracking-wider">Ban tổ chức liên quan</h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                    {organizers.map((org) => (
                                        <div 
                                            key={org._id}
                                            onClick={() => navigate(`/organizers/${org._id}`)}
                                            className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-[#1F7A54]/30 cursor-pointer transition-all flex flex-col items-center group"
                                        >
                                            <div className="w-24 h-24 rounded-full overflow-hidden mb-4 border-4 border-gray-50 group-hover:border-emerald-100 transition-colors">
                                                {org.logo ? (
                                                    <img src={org.logo} alt={org.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-500 text-2xl font-black">
                                                        {org.name?.charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                            </div>
                                            <h4 className="font-bold text-gray-900 group-hover:text-[#1F7A54] transition-colors text-center line-clamp-1">{org.name}</h4>
                                            <p className="text-xs text-gray-500 font-medium mt-1">{org.eventCount || 0} sự kiện</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {events.length > 0 ? (
                            <>
                                {(artists.length > 0 || organizers.length > 0) && <h3 className="text-lg font-black text-gray-900 mb-6 uppercase tracking-wider">Sự kiện</h3>}
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                    {events.map((event) => {
                                        const now = new Date();
                                        const startDate = new Date(event.startDate);
                                        const endDate = new Date(event.endDate);
                                        
                                        let badgeText = "Sắp diễn ra";
                                        let badgeColor = "bg-blue-600";
                                        
                                        if (endDate < now || event.status === "completed") {
                                            badgeText = "Đã kết thúc";
                                            badgeColor = "bg-gray-600";
                                        } else if (startDate <= now && endDate >= now) {
                                            badgeText = "Đang diễn ra";
                                            badgeColor = "bg-emerald-600";
                                        }
                                        
                                        return <EventCard key={event._id} event={event} badge={badgeText} badgeColor={badgeColor} />;
                                    })}
                                </div>
                            </>
                        ) : (
                            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-16 text-center flex flex-col items-center">
                                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                                    <LayoutGrid className="w-10 h-10 text-gray-300" />
                                </div>
                                <h3 className="text-2xl font-black text-gray-900 mb-2">Không tìm thấy sự kiện</h3>
                                <p className="text-gray-500 max-w-md mx-auto font-medium">
                                    Rất tiếc, chúng tôi không tìm thấy sự kiện nào phù hợp với bộ lọc của bạn. Hãy thử thay đổi từ khoá hoặc xoá bớt bộ lọc để có thêm kết quả.
                                </p>
                            </div>
                        )}

                        {totalPages > 1 && (
                            <div className="flex justify-center items-center gap-2 mt-16 mb-8">
                                {Array.from({ length: totalPages }).map((_, i) => (
                                    <button
                                        key={i}
                                        onClick={() => { setPage(i + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                        className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                                            page === i + 1 
                                            ? "bg-[#1F7A54] text-white shadow-lg shadow-[#1F7A54]/20 scale-110" 
                                            : "bg-white text-gray-600 border border-gray-200 hover:border-[#1F7A54] hover:text-[#1F7A54]"
                                        }`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </main>
            <Footer />
        </div>
    );
};

export default SearchPage;
