import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Calendar, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatDate } from "../../../utils/formatters";

const FeaturedCarousel = ({ events }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (!events || events.length === 0) return;
        if (isHovered) return;
        const timer = setInterval(() => {
            setCurrentIndex((prev) => (prev === events.length - 1 ? 0 : prev + 1));
        }, 5000);
        return () => clearInterval(timer);
    }, [events, isHovered]);

    const prevSlide = () => [setCurrentIndex((prev) => (prev === 0 ? events.length - 1 : prev - 1))];
    const nextSlide = () => [setCurrentIndex((prev) => (prev === events.length - 1 ? 0 : prev + 1))];

    if (!events || events.length === 0)
        return <div className="text-center text-gray-500 py-10">Hiện chưa có sự kiện nổi bật nào.</div>;

    return (
        <div
            className="relative w-full h-full lg:h-125 rounded-3xl overflow-hidden group shadow-lg border border-emerald-600"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div
                className="flex w-6xl h-full transition-transform duration-700 ease-out"
                style={{ transform: `translateX(-${currentIndex * 100}%)` }}
            >
                {events.map((event) => (
                    <div
                        key={event._id}
                        className="w-full h-full shrink-0 relative cursor-pointer"
                        onClick={() => navigate(`/events/${event._id}`)}
                    >
                        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-transparent z-10"></div>
                        <img
                            src={event.imageUrl || ""}
                            alt={event.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute bottom-0 left-0 w-full p-6 md:p-12 z-20 text-white">
                            <span className="inline-block px-4 py-1.5 bg-[#1F7A54] text-sm uppercase font-bold rounded-full mb-4 shadow-sm tracking-wide">
                                Đang hot
                            </span>
                            <h3 className="text-3xl md:text-5xl mb-4 font-black drop-shadow-md">{event.name}</h3>
                            <div className="flex flex-wrap items-center gap-6 text-sm md:text-base font-medium text-gray-200">
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-5 h-5" /> <span>{formatDate(event.startDate)}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-5 h-5" />
                                    <span>{event.venue || "Đang cập nhật"}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    prevSlide();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-[#1F7A54] text-white backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 z-30 shadow-sm"
            >
                <ChevronLeft className="w-6 h-6" />
            </button>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    nextSlide();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-[#1F7A54] text-white backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 z-30 shadow-sm"
            >
                <ChevronRight className="w-6 h-6" />
            </button>

            <div className="absolute bottom-6 right-8 flex gap-2 z-30">
                {events.map((_, index) => (
                    <button
                        key={index}
                        onClick={(e) => {
                            e.stopPropagation();
                            setCurrentIndex(index);
                        }}
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                            currentIndex === index ? "w-8 bg-[#1F7A54]" : "w-2.5 bg-white/50 hover:bg-white"
                        }`}
                        aria-label={`Chuyển đến slide ${index + 1}`}
                    ></button>
                ))}
            </div>
        </div>
    );
};
export default FeaturedCarousel;
