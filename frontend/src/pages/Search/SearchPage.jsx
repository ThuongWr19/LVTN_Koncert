import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Search, Filter, Calendar, MapPin, X, LayoutGrid } from "lucide-react";
import EventCard from "../../components/common/EventCard";
import publicService from "../../services/publicService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Footer from "../../components/layout/Footer";

const SearchPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    // Filters state
    const [searchTerm, setSearchTerm] = useState(searchParams.get("keyword") || "");
    const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
    const [categoryId, setCategoryId] = useState(searchParams.get("categoryId") || "");
    const [venueId, setVenueId] = useState(searchParams.get("venue") || "");
    const [upcomming, setUpcomming] = useState(searchParams.get("upcomming") || "");
    const [featured, setFeatured] = useState(searchParams.get("featured") || "");
    const [page, setPage] = useState(parseInt(searchParams.get("page") || "1", 10));

    // Data state
    const [events, setEvents] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [categories, setCategories] = useState([]);
    const [venues, setVenues] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isFilterOpen, setIsFilterOpen] = useState(false);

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
            if (featured === "true") params.featured = "true";
            
            const res = await publicService.getEvents(params);
            const data = res.data?.data;
            setEvents(data?.events || []);
            setTotal(data?.total || 0);
            setTotalPages(data?.totalPages || 1);
        } catch (error) {
            console.error("Search failed", error);
        } finally {
            setLoading(false);
        }
    }, [page, keyword, categoryId, venueId, upcomming, featured]);

    useEffect(() => {
        fetchFilters();
    }, []);

    // Sync state with URL params if they change externally (e.g. from Navbar)
    useEffect(() => {
        const urlKeyword = searchParams.get("keyword") || "";
        if (urlKeyword !== keyword && urlKeyword !== searchTerm) {
            setKeyword(urlKeyword);
            setSearchTerm(urlKeyword);
            setPage(1);
        }
    }, [searchParams.get("keyword")]);

    useEffect(() => {
        fetchEvents();
        // Update URL
        const newParams = new URLSearchParams();
        if (keyword) newParams.set("keyword", keyword);
        if (categoryId) newParams.set("categoryId", categoryId);
        if (venueId) newParams.set("venue", venueId);
        if (upcomming) newParams.set("upcomming", upcomming);
        if (featured) newParams.set("featured", featured);
        if (page > 1) newParams.set("page", page.toString());
        setSearchParams(newParams, { replace: true });
    }, [fetchEvents, setSearchParams, keyword, categoryId, venueId, upcomming, featured, page]);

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
        setFeatured("");
        setPage(1);
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] font-sans selection:bg-[#1F7A54] selection:text-white">
            <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 md:py-12">
                <div className="flex flex-col md:flex-row gap-8 items-start">
                    
                    {/* Filters Sidebar */}
                    <aside className={`w-full md:w-72 bg-white rounded-3xl border border-gray-100 shadow-sm p-6 shrink-0 ${isFilterOpen ? 'block' : 'hidden md:block'}`}>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                                <Filter className="w-5 h-5" /> Bộ lọc
                            </h2>
                            <button onClick={clearFilters} className="text-sm font-bold text-gray-400 hover:text-[#1F7A54] transition-colors">
                                Xóa tất cả
                            </button>
                        </div>

                        <div className="space-y-6">
                            {/* Search */}
                            <div>
                                <label className="block text-sm font-bold text-gray-900 mb-2">Tìm kiếm</label>
                                <form onSubmit={handleSearch} className="relative">
                                    <input
                                        type="text"
                                        placeholder="Tên sự kiện..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all outline-none"
                                    />
                                    <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                </form>
                            </div>

                            {/* Category */}
                            <div>
                                <label className="block text-sm font-bold text-gray-900 mb-2">Thể loại</label>
                                <div className="space-y-2">
                                    <button
                                        onClick={() => { setCategoryId(""); setPage(1); }}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${!categoryId ? "bg-[#1F7A54]/10 text-[#1F7A54]" : "text-gray-600 hover:bg-gray-50"}`}
                                    >
                                        Tất cả thể loại
                                    </button>
                                    {categories.map((cat) => (
                                        <button
                                            key={cat._id}
                                            onClick={() => { setCategoryId(cat._id); setPage(1); }}
                                            className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${categoryId === cat._id ? "bg-[#1F7A54]/10 text-[#1F7A54]" : "text-gray-600 hover:bg-gray-50"}`}
                                        >
                                            {cat.name}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Venue */}
                            <div>
                                <label className="block text-sm font-bold text-gray-900 mb-2">Địa điểm</label>
                                <select
                                    value={venueId}
                                    onChange={(e) => { setVenueId(e.target.value); setPage(1); }}
                                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all outline-none"
                                >
                                    <option value="">Tất cả địa điểm</option>
                                    {venues.map((v) => (
                                        <option key={v._id} value={v._id}>{v.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Options */}
                            <div>
                                <label className="block text-sm font-bold text-gray-900 mb-2">Tuỳ chọn</label>
                                <div className="space-y-3">
                                    <label className="flex items-center gap-3 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={upcomming === "true"}
                                            onChange={(e) => { setUpcomming(e.target.checked ? "true" : ""); setPage(1); }}
                                            className="w-4 h-4 rounded text-[#1F7A54] focus:ring-[#1F7A54]"
                                        />
                                        <span className="text-sm font-medium text-gray-700">Sắp diễn ra</span>
                                    </label>
                                    <label className="flex items-center gap-3 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={featured === "true"}
                                            onChange={(e) => { setFeatured(e.target.checked ? "true" : ""); setPage(1); }}
                                            className="w-4 h-4 rounded text-[#1F7A54] focus:ring-[#1F7A54]"
                                        />
                                        <span className="text-sm font-medium text-gray-700">Nổi bật</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* Main Content */}
                    <div className="flex-1 w-full">
                        <div className="flex justify-between items-center mb-6">
                            <h1 className="text-2xl font-black text-gray-900">
                                Khám phá sự kiện
                                <span className="ml-3 text-sm font-medium text-gray-500 bg-gray-200 px-3 py-1 rounded-full">
                                    {total} kết quả
                                </span>
                            </h1>
                            <button
                                className="md:hidden p-2 bg-white border border-gray-200 rounded-xl shadow-sm"
                                onClick={() => setIsFilterOpen(!isFilterOpen)}
                            >
                                <Filter className="w-5 h-5 text-gray-600" />
                            </button>
                        </div>

                        {loading ? (
                            <div className="flex justify-center items-center py-20">
                                <LoadingSpinner />
                            </div>
                        ) : events.length === 0 ? (
                            <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-12 text-center flex flex-col items-center">
                                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                                    <LayoutGrid className="w-8 h-8 text-gray-300" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 mb-1">Không tìm thấy sự kiện</h3>
                                <p className="text-sm text-gray-500 max-w-sm">Không có sự kiện nào phù hợp với bộ lọc của bạn. Hãy thử thay đổi từ khoá hoặc xoá bớt bộ lọc.</p>
                                <button onClick={clearFilters} className="mt-6 px-6 py-2.5 bg-[#1F7A54] text-white font-bold rounded-full hover:bg-[#155A3E] transition-colors">
                                    Xoá bộ lọc
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {events.map((event) => (
                                        <EventCard key={event._id} event={event} />
                                    ))}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex justify-center items-center gap-2 mt-12">
                                        {Array.from({ length: totalPages }).map((_, i) => (
                                            <button
                                                key={i}
                                                onClick={() => { setPage(i + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                                                    page === i + 1 
                                                    ? "bg-[#1F7A54] text-white shadow-md" 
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
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
};

export default SearchPage;
