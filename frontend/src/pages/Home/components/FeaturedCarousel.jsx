import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Calendar, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatDate } from "../../../utils/formatters";

const FeaturedCarousel = ({ events }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (!events || events.length === 0 || isHovered) return;
        const timer = setInterval(() => {
            setCurrentIndex((prev) => (prev === events.length - 1 ? 0 : prev + 1));
        }, 5000);
        return () => clearInterval(timer);
    }, [events, isHovered]);

    const prevSlide = () => setCurrentIndex((prev) => (prev === 0 ? events.length - 1 : prev - 1));
    const nextSlide = () => setCurrentIndex((prev) => (prev === events.length - 1 ? 0 : prev + 1));

    if (!events || events.length === 0) return null;

    return (
        <div
            className="relative w-full h-80 md:h-100 rounded-3xl overflow-hidden group shadow-md"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div
                className="flex h-full transition-transform duration-700 ease-out"
                style={{ transform: `translateX(-${currentIndex * 100}%)` }}
            >
                {events.map((event) => (
                    <div
                        key={event._id}
                        className="w-full min-w-full h-full shrink-0 relative cursor-pointer overflow-hidden"
                        onClick={() => navigate(`/events/${event._id}`)}
                    >
                        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-transparent z-10" />
                        <img
                            src={event.imageUrl || "https://placehold.co/1200x400?text=Koncert"}
                            alt={event.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                            onError={(e) => {
                                e.target.src = "https://placehold.co/1200x400?text=Koncert";
                            }}
                        />
                        <div className="absolute bottom-0 left-0 w-full p-6 md:p-10 z-20 text-white">
                            <span className="inline-block px-4 py-1.5 bg-[#1F7A54] text-[10px] uppercase font-bold rounded-full mb-3 tracking-widest">
                                Đang hot
                            </span>
                            <h3 className="text-xl md:text-3xl font-black mb-3 drop-shadow-md leading-tight">
                                {event.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-5 text-sm font-medium text-gray-200">
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4" />
                                    <span>{formatDate(event.startDate)}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4" />
                                    <span>{event.venue?.name || event.venueId?.name || "Đang cập nhật"}</span>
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
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full bg-white/10 hover:bg-[#1F7A54] text-white backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 z-30"
            >
                <ChevronLeft className="w-6 h-6" />
            </button>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    nextSlide();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full bg-white/10 hover:bg-[#1F7A54] text-white backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 z-30"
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
                        aria-label={`Slide ${index + 1}`}
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                            currentIndex === index ? "w-8 bg-[#1F7A54]" : "w-2.5 bg-white/50 hover:bg-white"
                        }`}
                    />
                ))}
            </div>
        </div>
    );
};

export default FeaturedCarousel;
