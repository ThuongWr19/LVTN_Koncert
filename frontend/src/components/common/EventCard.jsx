import { Link } from "react-router-dom";
import { FiCalendar, FiMapPin } from "react-icons/fi";

const PLACEHOLDER = "https://placehold.co/400x220/1a1a2e/ffffff?text=Koncert";

const EventCard = ({ event, badge, badgeColor = "bg-gray-900" }) => (
    <Link
        to={`/events/${event._id}`}
        className="group bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col h-full"
    >
        <div className="relative h-40 overflow-hidden bg-gray-100">
            {badge && (
                <span
                    className={`absolute top-3 left-3 z-10 ${badgeColor} text-white text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider shadow-sm`}
                >
                    {badge}
                </span>
            )}
            {event.minPrice > 0 && (
                <span className="absolute bottom-3 right-3 z-10 bg-white/95 backdrop-blur-md text-gray-900 text-xs font-bold px-3 py-1.5 rounded-full shadow-sm">
                    Từ {event.minPrice.toLocaleString()}đ
                </span>
            )}
            <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors z-0" />
            <img
                src={event.imageUrl || PLACEHOLDER}
                alt={event.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                onError={(e) => {
                    e.target.src = PLACEHOLDER;
                }}
            />
        </div>
        <div className="p-5 flex flex-col flex-1">
            <h3 className="text-base font-bold text-gray-900 line-clamp-2 group-hover:text-[#1F7A54] transition-colors mb-3 flex-1 leading-snug">
                {event.name}
            </h3>
            <div className="space-y-2.5 mt-auto pt-3 border-t border-gray-50">
                <div className="flex items-center text-sm text-gray-500 gap-2 font-medium">
                    <FiCalendar className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>
                        {new Date(event.startDate).toLocaleDateString("vi-VN", {
                            weekday: "short",
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                        })}
                    </span>
                </div>
                <div className="flex items-start text-sm text-gray-500 gap-2 font-medium">
                    <FiMapPin className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{event.venue || "Đang cập nhật"}</span>
                </div>
            </div>
        </div>
    </Link>
);

export default EventCard;
