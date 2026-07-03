import { useState, useEffect, useRef } from "react";
import { useNavigate, createSearchParams, Link } from "react-router-dom";
import { FiArrowRight, FiCalendar, FiMapPin } from "react-icons/fi";
import {
    Music,
    Drama,
    BookOpen,
    Trophy,
    MapPin,
    ChevronLeft,
    ChevronRight,
    Users,
    Building2,
    Check,
} from "lucide-react";
import Footer from "../../components/layout/Footer";
import Newsletter from "./components/NewsLetter";
import FeaturedCarousel from "./components/FeaturedCarousel";
import publicService from "../../services/publicService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EventCard from "../../components/common/EventCard";

const CATEGORY_META = {
    music: { icon: Music },
    theatersandart: { icon: Drama },
    education: { icon: BookOpen },
    sports: { icon: Trophy },
};

const getWeekendRange = () => {
    const now = new Date();
    const day = now.getDay();
    const toSat = (6 - day + 7) % 7 || 7;
    const sat = new Date(now);
    sat.setDate(now.getDate() + toSat);
    sat.setHours(0, 0, 0, 0);
    const sun = new Date(sat);
    sun.setDate(sat.getDate() + 1);
    sun.setHours(23, 59, 59, 999);
    return { dateFrom: sat.toISOString(), dateTo: sun.toISOString() };
};

const getMonthRange = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    return { dateFrom: start.toISOString(), dateTo: end.toISOString() };
};

const PLACEHOLDER = "https://placehold.co/400x220/1a1a2e/ffffff?text=Koncert";
const VENUE_PLACEHOLDER = "https://placehold.co/320x200/e8f5e9/1F7A54?text=Venue";

const SectionHeader = ({ title, subtitle, onViewAll }) => (
    <div className="flex justify-between items-end mb-10">
        <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">{title}</h2>
            {subtitle && <p className="text-gray-500 mt-1.5 text-sm">{subtitle}</p>}
        </div>
        {onViewAll && (
            <button
                onClick={onViewAll}
                className="hidden md:flex items-center gap-1.5 text-gray-900 font-bold hover:text-[#1F7A54] transition-colors text-sm bg-white px-5 py-2.5 rounded-full shadow-sm border border-gray-200 hover:shadow-md"
            >
                Xem tất cả <FiArrowRight className="w-4 h-4" />
            </button>
        )}
    </div>
);

const HomePage = () => {
    const navigate = useNavigate();
    const sliderRef = useRef(null);

    const [loading, setLoading] = useState(true);
    const [featuredEvents, setFeaturedEvents] = useState([]);
    const [newEvents, setNewEvents] = useState([]);
    const [upcomingEvents, setUpcomingEvents] = useState([]);
    const [weekendEvents, setWeekendEvents] = useState([]);
    const [monthEvents, setMonthEvents] = useState([]);
    const [artists, setArtists] = useState([]);
    const [organizers, setOrganizers] = useState([]);
    const [categories, setCategories] = useState([]);
    const [venues, setVenues] = useState([]);
    const [categoryEvents, setCategoryEvents] = useState({});
    const [selectedCatTab, setSelectedCatTab] = useState(null);
    const [catLoading, setCatLoading] = useState(false);

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const weekend = getWeekendRange();
                const month = getMonthRange();

                const [
                    featuredRes,
                    newRes,
                    upcomingRes,
                    weekendRes,
                    monthRes,
                    artistsRes,
                    organizersRes,
                    categoriesRes,
                    venuesRes,
                ] = await Promise.all([
                    publicService.getEvents({ limit: 5, featured: "true", upcomming: "false" }),
                    publicService.getEvents({ limit: 12, upcomming: "false" }),
                    publicService.getEvents({ limit: 8, upcomming: "true" }),
                    publicService.getEvents({
                        limit: 8,
                        upcomming: "false",
                        dateFrom: weekend.dateFrom,
                        dateTo: weekend.dateTo,
                    }),
                    publicService.getEvents({
                        limit: 8,
                        upcomming: "false",
                        dateFrom: month.dateFrom,
                        dateTo: month.dateTo,
                    }),
                    publicService.getArtists({ limit: 10 }),
                    publicService.getOrganizers({ limit: 10 }),
                    publicService.getCategories(),
                    publicService.getVenues(),
                ]);

                const ev = (res) => res.data?.data?.events || res.data?.data || [];
                setFeaturedEvents(ev(featuredRes));
                setNewEvents(ev(newRes));
                setUpcomingEvents(ev(upcomingRes));
                setWeekendEvents(ev(weekendRes));
                setMonthEvents(ev(monthRes));

                const cats = categoriesRes.data?.data || [];
                setCategories(cats);
                setArtists(artistsRes.data?.data || []);
                setOrganizers(organizersRes.data?.data || []);
                setVenues(venuesRes.data?.data || []);

                if (cats.length > 0) {
                    setSelectedCatTab(cats[0]._id);
                    const firstCatRes = await publicService.getEvents({
                        limit: 8,
                        upcomming: "false",
                        categoryId: cats[0]._id,
                    });
                    setCategoryEvents({ [cats[0]._id]: ev(firstCatRes) });
                }
            } catch (error) {
                console.error("Lỗi tải dữ liệu trang chủ:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    const handleCatTabClick = async (catId) => {
        setSelectedCatTab(catId);
        if (categoryEvents[catId]) return;
        setCatLoading(true);
        try {
            const res = await publicService.getEvents({ limit: 8, upcomming: "false", categoryId: catId });
            setCategoryEvents((prev) => ({ ...prev, [catId]: res.data?.data?.events || res.data?.data || [] }));
        } finally {
            setCatLoading(false);
        }
    };

    const scrollSlider = (direction) => {
        if (sliderRef.current) {
            // Scroll by a larger amount for a smoother UX (e.g. 2-3 items)
            const scrollAmount = direction === "left" ? -600 : 600;
            sliderRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex justify-center items-center bg-transparent">
                <LoadingSpinner />
            </div>
        );
    }

    const currentCatEvents = selectedCatTab ? categoryEvents[selectedCatTab] || [] : [];

    return (
        <div className="min-h-screen bg-transparent font-sans selection:bg-[#1F7A54] selection:text-white flex flex-col">
            <main className="flex-1">
                <section className="pt-6 pb-12 bg-transparent relative">
                    <div className="absolute top-0 left-0 w-full h-96 bg-transparent z-0" />
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                        <SectionHeader
                            title="Sự kiện nổi bật"
                            subtitle="Những sự kiện được quan tâm nhất hiện nay"
                            onViewAll={() =>
                                navigate({
                                    pathname: "/search",
                                    search: createSearchParams({ featured: "true" }).toString(),
                                })
                            }
                        />
                        {featuredEvents.length > 0 ? (
                            <FeaturedCarousel events={featuredEvents} />
                        ) : (
                            <div className="text-center py-20 text-gray-400 bg-white rounded-3xl border border-dashed border-gray-200">
                                Chưa có sự kiện nổi bật.
                            </div>
                        )}
                    </div>
                </section>

                <section className="py-16 bg-[#F8FAFC]">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <SectionHeader
                            title="Sự kiện mới nhất"
                            subtitle="Vừa được mở bán vé trên hệ thống"
                            onViewAll={() => navigate("/search")}
                        />
                        {newEvents.length === 0 ? (
                            <p className="text-gray-400 text-center py-8">Chưa có sự kiện.</p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {newEvents.slice(0, 8).map((e) => (
                                    <EventCard key={e._id} event={e} badge="Mới" badgeColor="bg-blue-600" />
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                <section className="py-16 bg-white">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <SectionHeader
                            title="Sắp diễn ra"
                            subtitle="Đặt vé ngay để không bỏ lỡ"
                            onViewAll={() =>
                                navigate({
                                    pathname: "/search",
                                    search: createSearchParams({ upcomming: "true" }).toString(),
                                })
                            }
                        />
                        {upcomingEvents.length === 0 ? (
                            <p className="text-gray-400 text-center py-8">Chưa có sự kiện sắp diễn ra.</p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {upcomingEvents.map((e) => (
                                    <EventCard key={e._id} event={e} badge="Sắp diễn ra" badgeColor="bg-orange-500" />
                                ))}
                            </div>
                        )}
                        <button
                            onClick={() => navigate("/search")}
                            className="md:hidden mt-8 w-full py-3.5 rounded-full border border-gray-200 text-gray-900 font-bold flex justify-center items-center gap-2 text-sm shadow-sm"
                        >
                            Xem tất cả <FiArrowRight />
                        </button>
                    </div>
                </section>

                <section className="py-16 bg-linear-to-br from-emerald-50 to-teal-50">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <SectionHeader title="Cuối tuần này" subtitle="Lên kế hoạch xả stress cuối tuần hoàn hảo" />
                        {weekendEvents.length === 0 ? (
                            <div className="text-center py-12 text-gray-500 bg-white/50 backdrop-blur-sm rounded-3xl border border-white/60 shadow-sm">
                                Không có sự kiện cuối tuần này.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {weekendEvents.slice(0, 4).map((e) => (
                                    <EventCard key={e._id} event={e} badge="Cuối tuần" badgeColor="bg-teal-600" />
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                <section className="py-16 bg-white">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <SectionHeader
                            title="Trong tháng này"
                            subtitle={`Các sự kiện diễn ra trong tháng ${new Date().getMonth() + 1}/${new Date().getFullYear()}`}
                        />
                        {monthEvents.length === 0 ? (
                            <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                                Không có sự kiện trong tháng này.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {monthEvents.map((e) => (
                                    <EventCard key={e._id} event={e} />
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {categories.length > 0 && (
                    <section className="py-16 bg-gray-900 text-white">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="flex justify-between items-end mb-10">
                                <div>
                                    <h2 className="text-2xl font-black tracking-tight text-white">
                                        Khám phá theo thể loại
                                    </h2>
                                    <p className="text-gray-400 mt-1.5 text-sm">
                                        Tìm kiếm sự kiện phù hợp với sở thích của bạn
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-3 flex-wrap mb-10">
                                {categories.map((cat) => {
                                    const meta = CATEGORY_META[cat.code] || {};
                                    const Icon = meta.icon;
                                    const isActive = selectedCatTab === cat._id;
                                    return (
                                        <button
                                            key={cat._id}
                                            onClick={() => handleCatTabClick(cat._id)}
                                            className={`flex items-center gap-2.5 px-6 py-3 rounded-full text-sm font-bold transition-all duration-300 ${
                                                isActive
                                                    ? "bg-white text-gray-900 shadow-lg scale-105"
                                                    : "bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white"
                                            }`}
                                        >
                                            {Icon && <Icon className="w-4 h-4" />}
                                            {cat.name}
                                        </button>
                                    );
                                })}
                            </div>

                            {catLoading ? (
                                <div className="flex justify-center py-16">
                                    <LoadingSpinner />
                                </div>
                            ) : currentCatEvents.length === 0 ? (
                                <div className="text-center py-16 text-gray-400 bg-gray-800 rounded-3xl border border-gray-700">
                                    Chưa có sự kiện thuộc thể loại này.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                    {currentCatEvents.map((e) => (
                                        <Link
                                            key={e._id}
                                            to={`/events/${e._id}`}
                                            className="group bg-gray-800 rounded-3xl border border-gray-700 overflow-hidden hover:border-gray-500 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col h-full"
                                        >
                                            <div className="relative h-40 overflow-hidden bg-gray-900">
                                                {e.minPrice > 0 && (
                                                    <span className="absolute bottom-3 right-3 z-10 bg-white/10 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-full border border-white/20">
                                                        Từ {e.minPrice.toLocaleString()}đ
                                                    </span>
                                                )}
                                                <img
                                                    src={e.imageUrl || PLACEHOLDER}
                                                    alt={e.name}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90 group-hover:opacity-100"
                                                    onError={(e) => {
                                                        e.target.src = PLACEHOLDER;
                                                    }}
                                                />
                                            </div>
                                            <div className="p-5 flex flex-col flex-1">
                                                <h3 className="text-base font-bold text-white line-clamp-2 mb-3 flex-1 leading-snug">
                                                    {e.name}
                                                </h3>
                                                <div className="space-y-2.5 mt-auto pt-3 border-t border-gray-700">
                                                    <div className="flex items-center text-sm text-gray-400 gap-2 font-medium">
                                                        <FiCalendar className="w-4 h-4 text-gray-500 shrink-0" />
                                                        <span>
                                                            {new Date(e.startDate).toLocaleDateString("vi-VN", {
                                                                day: "2-digit",
                                                                month: "2-digit",
                                                                year: "numeric",
                                                            })}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-start text-sm text-gray-400 gap-2 font-medium">
                                                        <FiMapPin className="w-4 h-4 text-gray-500 shrink-0 mt-0.5" />
                                                        <span className="line-clamp-1">
                                                            {e.venue || "Đang cập nhật"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {selectedCatTab && currentCatEvents.length > 0 && (
                                <div className="mt-10 text-center">
                                    <button
                                        onClick={() =>
                                            navigate({
                                                pathname: "/search",
                                                search: createSearchParams({ categoryId: selectedCatTab }).toString(),
                                            })
                                        }
                                        className="inline-flex items-center gap-2 text-white font-bold hover:text-gray-300 transition-colors text-sm bg-white/10 px-6 py-3 rounded-full hover:bg-white/20"
                                    >
                                        Xem tất cả thể loại này <FiArrowRight className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {(artists.length > 0 || organizers.length > 0) && (
                    <section className="py-16 bg-white">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <SectionHeader
                                title="Nghệ sĩ & Ban tổ chức nổi bật"
                                subtitle="Những gương mặt đồng hành cùng các sự kiện hàng đầu"
                                onViewAll={() => navigate("/artists-organizers")}
                            />
                            <div className="relative group">
                                {/* Navigation Arrows */}
                                <button
                                    onClick={() => scrollSlider("left")}
                                    className="absolute left-0 top-[40%] -translate-y-1/2 -ml-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg border border-gray-100 flex items-center justify-center text-gray-600 hover:text-[#1F7A54] opacity-0 group-hover:opacity-100 transition-all duration-300 disabled:opacity-0"
                                >
                                    <ChevronLeft className="w-6 h-6" />
                                </button>

                                <button
                                    onClick={() => scrollSlider("right")}
                                    className="absolute right-0 top-[40%] -translate-y-1/2 -mr-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg border border-gray-100 flex items-center justify-center text-gray-600 hover:text-[#1F7A54] opacity-0 group-hover:opacity-100 transition-all duration-300 disabled:opacity-0"
                                >
                                    <ChevronRight className="w-6 h-6" />
                                </button>

                                <div
                                    ref={sliderRef}
                                    className="flex overflow-x-auto gap-6 pb-6 pt-2 snap-x scroll-smooth scrollbar-hide px-4 -mx-4"
                                    style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                                >
                                    {/* Artists */}
                                    {artists.slice(0, 10).map((artist) => (
                                        <Link
                                            key={`artist-${artist._id}`}
                                            to={`/artists/${artist._id}`}
                                            className="flex flex-col items-center text-center group cursor-pointer shrink-0 snap-start w-32 sm:w-40"
                                        >
                                            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden mb-4 border border-gray-100 shadow-sm group-hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 relative">
                                                <img
                                                    src={
                                                        artist.imageUrl ||
                                                        `https://placehold.co/128x128/f3f4f6/111827?text=${encodeURIComponent(artist.name[0])}`
                                                    }
                                                    alt={artist.name}
                                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                    onError={(e) => {
                                                        e.target.src = `https://placehold.co/128x128/f3f4f6/111827?text=${encodeURIComponent(artist.name[0])}`;
                                                    }}
                                                />
                                            </div>
                                            <h4 className="text-sm sm:text-base font-bold text-gray-900 line-clamp-1 group-hover:text-[#1F7A54] transition-colors w-full">
                                                {artist.name}
                                            </h4>
                                            <span className="text-xs text-[#1F7A54] bg-[#1F7A54]/10 px-2 py-0.5 rounded-full mt-1.5 font-bold">
                                                Nghệ sĩ
                                            </span>
                                        </Link>
                                    ))}

                                    {/* Organizers */}
                                    {organizers.slice(0, 10).map((org) => (
                                        <Link
                                            key={`org-${org._id}`}
                                            to={`/organizers/${org._id}`}
                                            className="flex flex-col items-center text-center group cursor-pointer shrink-0 snap-start w-32 sm:w-40"
                                        >
                                            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden mb-4 border-2 border-white shadow-md group-hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 relative bg-gray-50 p-1">
                                                <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                                                    {org.logoUrl ? (
                                                        <img
                                                            src={org.logoUrl}
                                                            alt={org.name}
                                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                        />
                                                    ) : (
                                                        <Building2 className="w-10 h-10 text-gray-300" />
                                                    )}
                                                </div>
                                                <div className="absolute bottom-0 right-0 w-6 h-6 bg-[#1F7A54] rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                                                    <Check className="w-3.5 h-3.5 text-white" />
                                                </div>
                                            </div>
                                            <h4 className="text-sm sm:text-base font-bold text-gray-900 line-clamp-1 group-hover:text-[#1F7A54] transition-colors w-full">
                                                {org.name}
                                            </h4>
                                            <span className="text-xs text-[#1F7A54] bg-[#1F7A54]/10 px-2 py-0.5 rounded-full mt-1.5 font-bold">
                                                Ban tổ chức
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <style
                            dangerouslySetInnerHTML={{
                                __html: `
                            .scrollbar-hide::-webkit-scrollbar {
                                display: none;
                            }
                        `,
                            }}
                        />
                    </section>
                )}

                {venues.length > 0 && (
                    <section className="py-16 bg-[#F8FAFC]">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <SectionHeader
                                title="Địa điểm tổ chức"
                                subtitle="Các không gian sự kiện uy tín trên toàn quốc"
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                {venues.slice(0, 4).map((venue) => (
                                    <div
                                        key={venue._id}
                                        className="group cursor-pointer"
                                        onClick={() =>
                                            navigate({
                                                pathname: "/search",
                                                search: createSearchParams({ venue: venue._id }).toString(),
                                            })
                                        }
                                    >
                                        <div className="rounded-3xl overflow-hidden border border-gray-100 shadow-sm group-hover:shadow-xl transition-all duration-300 bg-white group-hover:-translate-y-1">
                                            <div className="h-44 overflow-hidden bg-gray-100 relative">
                                                <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors z-10" />
                                                <img
                                                    src={venue.imageUrl || VENUE_PLACEHOLDER}
                                                    alt={venue.name}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                                    onError={(e) => {
                                                        e.target.src = VENUE_PLACEHOLDER;
                                                    }}
                                                />
                                            </div>
                                            <div className="p-5">
                                                <h4 className="font-bold text-gray-900 text-base group-hover:text-[#1F7A54] transition-colors line-clamp-1 mb-2">
                                                    {venue.name}
                                                </h4>
                                                <div className="flex items-center gap-2 mt-1 text-sm text-gray-500 font-medium">
                                                    <MapPin className="w-4 h-4 text-gray-400" />
                                                    <span>{venue.city || venue.address || "Việt Nam"}</span>
                                                </div>
                                                {venue.capacity && (
                                                    <div className="flex items-center gap-2 mt-2 text-sm text-gray-500 font-medium">
                                                        <Users className="w-4 h-4 text-gray-400" />
                                                        <span>Sức chứa: {venue.capacity.toLocaleString()}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                <Newsletter />
            </main>
            <Footer />
        </div>
    );
};

export default HomePage;
