import { MapPin, CalendarDays, Ticket } from "lucide-react";
import { formatCurrency, formatDateTime } from "../../../utils/formatters";
import Button from "../../../components/common/Button";

const PLACEHOLDER = "https://placehold.co/400x220/1a1a2e/ffffff?text=Koncert";
const AVATAR_PLACEHOLDER = "https://ui-avatars.com/api/?name=User&background=random";

const ResaleTicketCard = ({ resaleTicket, onBuy, isProcessing }) => {
    const event = resaleTicket.ticket?.event;
    const seller = resaleTicket.seller;
    return (
        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col h-full group">
            <div className="relative h-40 overflow-hidden bg-gray-100 shrink-0">
                <span className="absolute top-3 left-3 z-10 bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider shadow-sm">
                    Vé bán lại
                </span>
                <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors z-0">
                    <img
                        src={event?.imageUrl || PLACEHOLDER}
                        alt={event?.name || "Event image"}
                        className="w-full h-full object-cover transition-transform duration-700"
                        onError={(e) => {
                            e.target.src = PLACEHOLDER;
                        }}
                    />
                </div>
            </div>
            <div className="p-5 flex flex-col flex-1">
                <div className="mb-4 pb-4 border-b border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900 line-clamp-2 group-hover:text-[#1F7A54] transition-colors leading-tight mb-3 text-center">
                        {event?.name || "Sự kiện không xác định"}
                    </h3>
                    <div className="flex items-center justify-between">
                        {event?.startDate && (
                            <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
                                <CalendarDays className="w-3.5 h-3. text-gray-400 shrink-0" />
                                <span>{formatDateTime(event?.startDate)}</span>
                            </div>
                        )}
                        {event?.venueId && (
                            <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
                                <MapPin className="w-3.5 h-3. text-gray-400 shrink-0" />
                                <span className="line-clamp-1">{event?.venueId?.name}</span>
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex-1 flex flex-col justify-end">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <p className="text-[11px] text-gray-500 uppercase font-bold tracking-wider mb-1">
                                Khu vực / Ghế
                            </p>
                            <p className="font-bold text-gray-900 flex items-center gap-1.5 text-sm">
                                <Ticket className="w-4 h-4 text-[#1F7A54]" />
                                {resaleTicket.seat || "Tự do"}
                            </p>
                        </div>
                        <div className="text-right flex flex-col items-end">
                            <p className="text-[11px] text-gray-500 uppercase font-bold tracking-wider mb-1">
                                Người bán
                            </p>
                            <div className="flex items-center gap-2">
                                <p className="font-semibold text-gray-800 text-sm line-clamp-1">
                                    {seller.full_name || "Ẩn danh"}
                                </p>
                                <img
                                    src={seller?.avatarUrl || AVATAR_PLACEHOLDER}
                                    alt="ảnh đại diện người bán"
                                    className="w-6 h-6 rounded-full object-cover border border-gray-200"
                                    onError={(e) => {
                                        e.target.src = AVATAR_PLACEHOLDER;
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <div>
                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50">
                        <p className="text-xs text-gray-400 line-through mb-0.5" title="Giá gốc">
                            {formatCurrency(resaleTicket.originalPrice)}
                        </p>
                        <p className="text-xl font-black text-[#1F7A54]" title="Giá bán lại">
                            {formatCurrency(resaleTicket.salePrice)}
                        </p>
                    </div>
                    <Button
                        onClick={() => onBuy(resaleTicket.transferId)}
                        disabled={isProcessing}
                        className="w-auto mt-0 px-5 py-2.5 rounded-xl text-sm"
                    >
                        {isProcessing ? "Đang xử lý..." : "Mua ngay"}
                    </Button>
                </div>
            </div>
            <div></div>
        </div>
    );
};
export default ResaleTicketCard;
