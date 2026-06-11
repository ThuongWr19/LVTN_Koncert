import { useState, useEffect } from "react";
import { FiSearch, FiMapPin, FiArrowRight } from "react-icons/fi";
import Footer from "../../components/layout/Footer";
import EventCard from "./components/EventCard";
import Newsletter from "./components/NewsLetter";
import publicService from "../../services/publicService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { formatDate } from "../../utils/formatters";

import home1 from "../../assets/images/home-1.jpg";
import home2 from "../../assets/images/home-2.jpg";
import home3 from "../../assets/images/home-3.jpg";

const HomePage = () => {
    const [featuredEvents, setFeaturedEvents] = useState([]);
    const [upcommingEvents, setUpcommingEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                setLoading(true);

                const featuredResponse = await publicService.getEvents({ limit: 3, featured: true });
                if (featuredResponse.data.success) setFeaturedEvents(featuredResponse.data.data.events);

                const upcommingResponse = await publicService.getEvents({ limit: 4, upcomming: true });
                if (upcommingResponse.data.success) setUpcommingEvents(upcommingResponse.data.data.events);
            } catch (error) {
                console.error("Lỗi tải sự kiện:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchEvents();
    }, []);

    return (
        <div className="min-h-screen bg-[#F9FAFB] bg-[radial-gradient(#d1d5db_1px,transparent_1px)] bg-size-[20px_20px] flex flex-col">
            <main className="grow">
                <section className="relative w-full pt-16 pb-24 md:pt-24 md:pb-32 overflow-hidden bg-linear-to-br from-white/80 to-[#E8F5F1]/90 backdrop-blur-sm">
                    <div className="max-w-6xl mx-auto px-4 md:px-8 relative z-10">
                        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-8">
                            <div className="w-full lg:w-1/2 flex flex-col items-start">
                                <h1 className="text-center md:text-left text-5xl md:text-6xl font-extrabold text-gray-900 leading-[1.1] mb-6 tracking-tight">
                                    Sống trọn <br />
                                    <span className="text-[#1F7A54]">từng khoảnh khắc</span> <br />
                                    đỉnh cao.
                                </h1>

                                <p className="text-lg text-gray-600 mb-10 max-w-md leading-relaxed">
                                    Khám phá hàng ngàn sự kiện âm nhạc, hội thảo và giải trí. Đặt vé nhanh chóng, an
                                    toàn và chuyên nghiệp cùng Koncert.
                                </p>

                                <div className="bg-white p-3 rounded-2xl shadow-xl flex flex-col md:flex-row items-center w-full max-w-xl gap-3 border border-gray-100">
                                    <div className="grow flex items-center px-4 w-full border-b md:border-b-0 md:border-r border-gray-200 py-2 md:py-0">
                                        <FiSearch className="w-5 h-5 text-gray-400 mr-3" />
                                        <input
                                            type="text"
                                            placeholder="Tìm sự kiện, nghệ sĩ..."
                                            className="w-full bg-transparent border-none outline-none text-sm text-gray-700 placeholder-gray-400"
                                        />
                                    </div>
                                    <div className="flex items-center px-4 w-full md:w-auto py-2 md:py-0">
                                        <FiMapPin className="w-5 h-5 text-gray-400 mr-2" />
                                        <select className="bg-transparent border-none outline-none text-sm font-bold text-gray-700 cursor-pointer appearance-none">
                                            <option>Hà Nội</option>
                                            <option>TP.HCM</option>
                                        </select>
                                    </div>
                                    <button className="w-full md:w-auto bg-[#1F7A54] hover:bg-emerald-800 text-white font-bold py-3 px-8 rounded-xl transition-colors whitespace-nowrap">
                                        Tìm kiếm
                                    </button>
                                </div>
                            </div>

                            <div className="w-full lg:w-1/2 relative h-125 hidden md:block">
                                <div className="absolute top-0 right-0 w-[60%] h-[80%] rounded-3xl overflow-hidden shadow-2xl z-10 border-4 border-white">
                                    <div
                                        className="w-full h-full bg-cover bg-center"
                                        style={{ backgroundImage: `url(${home1})` }}
                                    ></div>
                                    <div className="absolute inset-0 bg-[#064e3b]/30 mix-blend-multiply"></div>
                                </div>

                                <div className="absolute bottom-0 left-[10%] w-[50%] h-[60%] rounded-3xl overflow-hidden shadow-2xl z-20 border-4 border-white">
                                    <div
                                        className="w-full h-full bg-cover bg-center"
                                        style={{ backgroundImage: `url(${home3})` }}
                                    ></div>
                                </div>

                                <div className="absolute top-[20%] left-0 w-[40%] h-[30%] rounded-2xl overflow-hidden shadow-lg z-0 border-4 border-white">
                                    <div
                                        className="w-full h-full bg-cover bg-center"
                                        style={{ backgroundImage: `url(${home2})` }}
                                    ></div>
                                    <div className="absolute inset-0 bg-emerald-900/40 mix-blend-multiply"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="py-20 bg-white/90 backdrop-blur-sm border-t border-gray-100">
                    <div className="max-w-7xl mx-auto px-4 md:px-8">
                        <h2 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">Sự kiện nổi bật</h2>
                        <p className="text-gray-500 mb-10 text-sm max-w-xl">
                            Những trải nghiệm được săn đón nhất trong tuần này. Cơ hội sở hữu những tấm vé cuối cùng.
                        </p>

                        <div className="grid grid-cols-1 lg:grid-cols-2 grid-rows-1 gap-6">
                            {loading ? (
                                <div>
                                    <LoadingSpinner />
                                </div>
                            ) : (
                                <div>
                                    {featuredEvents[0] && (
                                        <EventCard
                                            image={
                                                featuredEvents[0].imageUrl ||
                                                "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=800"
                                            }
                                            tag="Âm nhạc"
                                            title={featuredEvents[0].name}
                                            venue={featuredEvents[0].venue}
                                            date={formatDate(featuredEvents[0].startDate)}
                                            className="lg:row-span-2 h-100 lg:h-full"
                                        />
                                    )}
                                    {featuredEvents[1] && (
                                        <EventCard
                                            image={
                                                featuredEvents[1].imageUrl ||
                                                "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=800"
                                            }
                                            tag="Âm nhạc"
                                            title={featuredEvents[1].name}
                                            venue={featuredEvents[1].venue}
                                            date={formatDate(featuredEvents[1].startDate)}
                                            className="h-72"
                                        />
                                    )}
                                    {featuredEvents[2] && (
                                        <EventCard
                                            image={
                                                featuredEvents[2].imageUrl ||
                                                "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=800"
                                            }
                                            tag="Âm nhạc"
                                            title={featuredEvents[2].name}
                                            venue={featuredEvents[2].venue}
                                            date={formatDate(featuredEvents[2].startDate)}
                                            className="h-72"
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                <section className="py-20 bg-transparent">
                    <div className="max-w-7xl mx-auto px-4 md:px-8">
                        <div className="flex justify-between items-end mb-10">
                            <div>
                                <h2 className="text-3xl font-black text-gray-900 tracking-tight mb-2">
                                    Khám phá theo Thể loại
                                </h2>
                                <p className="text-gray-500 text-sm">
                                    Tìm kiếm trải nghiệm phù hợp với sở thích của bạn.
                                </p>
                            </div>
                            <button className="text-[#1F7A54] font-bold text-sm hover:underline hidden md:flex items-center gap-1">
                                Xem tất cả <FiArrowRight />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                            {[
                                {
                                    name: "Âm nhạc & Lễ hội",
                                    count: "24 sự kiện",
                                    icon: "🎵",
                                    bg: "bg-purple-100",
                                    text: "text-purple-600",
                                    border: "hover:border-purple-200",
                                },
                                {
                                    name: "Hội thảo & Khóa học",
                                    count: "12 sự kiện",
                                    icon: "🎤",
                                    bg: "bg-blue-100",
                                    text: "text-blue-600",
                                    border: "hover:border-blue-200",
                                },
                                {
                                    name: "Thể thao & E-Sports",
                                    count: "8 sự kiện",
                                    icon: "⚽",
                                    bg: "bg-orange-100",
                                    text: "text-orange-600",
                                    border: "hover:border-orange-200",
                                },
                                {
                                    name: "Sân khấu & Nghệ thuật",
                                    count: "15 sự kiện",
                                    icon: "🎭",
                                    bg: "bg-rose-100",
                                    text: "text-rose-600",
                                    border: "hover:border-rose-200",
                                },
                            ].map((category, i) => (
                                <div
                                    key={i}
                                    className={`bg-white/90 backdrop-blur-md rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group flex flex-col items-center text-center ${category.border}`}
                                >
                                    <div
                                        className={`w-20 h-20 rounded-2xl ${category.bg} ${category.text} flex items-center justify-center text-4xl mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}
                                    >
                                        {category.icon}
                                    </div>
                                    <h4 className="text-lg font-bold text-gray-900 mb-2">{category.name}</h4>
                                    <p className="text-sm font-medium text-gray-500 bg-gray-50 px-3 py-1 rounded-full">
                                        {category.count}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="py-20 bg-white/90 backdrop-blur-sm border-y border-gray-100">
                    <div className="max-w-7xl mx-auto px-4 md:px-8">
                        <div className="flex justify-between items-end mb-10">
                            <div>
                                <h2 className="text-3xl font-black text-gray-900 tracking-tight mb-2">
                                    Sự kiện sắp diễn ra
                                </h2>
                                <p className="text-gray-500 text-sm">
                                    Đừng bỏ lỡ những sự kiện hấp dẫn chuẩn bị bùng nổ.
                                </p>
                            </div>
                            <button className="text-[#1F7A54] font-bold text-sm hover:underline hidden md:flex items-center gap-1">
                                Khám phá thêm <FiArrowRight />
                            </button>
                        </div>

                        {loading ? (
                            <div className="flex justify-center py-12">
                                <LoadingSpinner size="lg" />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                {upcommingEvents.map((event) => (
                                    <EventCard
                                        key={event._id}
                                        image={
                                            event.imageUrl ||
                                            "https://images.unsplash.com/photo-1540039155733-d7696d4eb98b?q=80&w=500"
                                        }
                                        tag="Sắp diễn ra"
                                        title={event.name}
                                        venue={event.venue}
                                        date={formatDate(event.startDate)}
                                        className="h-64"
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                <section className="py-20 bg-transparent">
                    <div className="max-w-7xl mx-auto px-4 md:px-8">
                        <div className="text-center mb-12">
                            <h2 className="text-3xl font-black text-gray-900 tracking-tight mb-2">
                                Nghệ sĩ & Diễn giả nổi bật
                            </h2>
                            <p className="text-gray-500 text-sm">
                                Theo dõi thần tượng để nhận thông báo ngay khi có sự kiện mới.
                            </p>
                        </div>

                        <div className="flex overflow-x-auto lg:grid lg:grid-cols-5 gap-6 pb-6 scrollbar-hide snap-x">
                            {[
                                {
                                    name: "Sơn Tùng M-TP",
                                    type: "Ca sĩ",
                                    img: "https://images.unsplash.com/photo-1516280440502-d95bc4dc85db?q=80&w=300&h=300&fit=crop",
                                },
                                {
                                    name: "Hà Anh Tuấn",
                                    type: "Ca sĩ",
                                    img: "https://images.unsplash.com/photo-1506157786151-b8491531f063?q=80&w=300&h=300&fit=crop",
                                },
                                {
                                    name: "Đen Vâu",
                                    type: "Rapper",
                                    img: "https://images.unsplash.com/photo-1493225457124-a1a2a5f5f9af?q=80&w=300&h=300&fit=crop",
                                },
                                {
                                    name: "Vũ.",
                                    type: "Ca sĩ / Nhạc sĩ",
                                    img: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=300&h=300&fit=crop",
                                },
                                {
                                    name: "TS. Lê Thẩm Dương",
                                    type: "Diễn giả",
                                    img: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=300&h=300&fit=crop",
                                },
                            ].map((artist, i) => (
                                <div key={i} className="min-w-40 flex flex-col items-center snap-center group">
                                    <div className="w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden mb-4 border-4 border-white shadow-lg relative cursor-pointer">
                                        <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors z-10"></div>
                                        <img
                                            src={artist.img}
                                            alt={artist.name}
                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                        />
                                    </div>
                                    <h4 className="font-bold text-gray-900 text-center">{artist.name}</h4>
                                    <p className="text-xs text-gray-500 mb-3">{artist.type}</p>
                                    <button className="bg-white border border-gray-200 text-gray-700 hover:border-[#1F7A54] hover:text-[#1F7A54] text-xs font-bold py-1.5 px-5 rounded-full transition-colors">
                                        Theo dõi
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <Newsletter />
            </main>

            <Footer />
        </div>
    );
};

export default HomePage;
