import { useEffect, useState, useCallback } from "react";
import { X, Ticket, AlertCircle } from "lucide-react";
import eventService from "../../../services/eventService";
import LoadingSpinner from "../../../components/common/LoadingSpinner";

const CheckoutPromoModal = ({
    isOpen,
    onClose,
    eventId,
    onApplyPromo,
    totalAmount,
    selectedTicketTypes,
    ticketQuantity,
}) => {
    const [promos, setPromos] = useState([]);
    const [loading, setLoading] = useState(false);
    const [manualCode, setManualCode] = useState("");
    const [applyingCode, setApplyingCode] = useState(null);

    const fetchPromos = useCallback(async () => {
        try {
            setLoading(true);
            const response = await eventService.getPublicPromoCodes(eventId);
            if (response.data.success) setPromos(response.data.data.promos || []);
        } catch (error) {
            console.log("Lỗi lấy mã giảm giá", error);
        } finally {
            setLoading(false);
        }
    }, [eventId]);

    useEffect(() => {
        if (isOpen && eventId) fetchPromos();
    }, [isOpen, eventId, fetchPromos]);

    const handleApply = async (code) => {
        setApplyingCode(code);
        await onApplyPromo(code);
        setApplyingCode(null);
    };

    const checkPromoEligibility = (promo) => {
        if (totalAmount < promo.minOrderValue)
            return { eligible: false, reason: `Đơn hàng tối thiếu ${promo.minOrderValue.toLocaleString()}đ` };

        if (promo.minTicketQuantity && ticketQuantity < promo.minTicketQuantity)
            return { eligible: false, reason: `Cần mua ít nhất ${promo.minTicketQuantity} vé` };

        if (promo.applicableTicketTypes && promo.applicableTicketTypes.length > 0) {
            const hasValidTicket = selectedTicketTypes.some((tId) => promo.applicableTicketTypes.includes(tId));
            if (!hasValidTicket) return { eligible: false, reason: "Không áp dụng cho hạng vé trong giỏ" };
        }
        return { eligible: true };
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                        <Ticket className="w-5 h-5 text-[#1F7A54]" />
                        Mã giảm giá
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-900 bg-white hover:bg-gray-200 rounded-full transition-color duration-200 shadow-sm"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="p-6 border-b border-gray-100">
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={manualCode}
                            onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                            placeholder="Nhập mã giảm giá"
                            className="flex-1 px-4 py-3 bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E] focus:border-transparent uppercase placeholder:normal-case font-medium text-gray-900"
                        />
                        <button
                            onClick={() => handleApply(manualCode)}
                            disabled={!manualCode.trim() || applyingCode === manualCode}
                            className="px-6 py-3 bg-[#1F7A54] text-white rounded-xl font-bold hover:bg-[#155A3E] disabled:opacity-50 transition-colors whitespace-nowrap min-w-25 flex justify-center"
                        >
                            {applyingCode === manualCode ? <LoadingSpinner size="4" /> : "Áp dụng"}
                        </button>
                    </div>
                </div>
                <div className="p-6 overflow-y-auto flex-1 bg-gray-50/30">
                    <h4 className="text-sm font-bold text-gray-900 mb-4">Mã ưu đãi có sẵn</h4>
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <LoadingSpinner />
                        </div>
                    ) : promos.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">Không có mã ưu đãi nào khả dụng</div>
                    ) : (
                        <div className="space-y-4">
                            {promos.map((promo) => {
                                const { eligible, reason } = checkPromoEligibility(promo);
                                return (
                                    <div
                                        key={promo._id}
                                        className={`border rounded-xl p-2 transition-all ${eligible ? "bg-white border-[#2EB87E]/30 hover:border-[#2EB87E] shadow-sm" : "bg-gray-50 border-gray-200 opacity-80 grayscale-50"}`}
                                    >
                                        <div className="flex justify-between items-start gap-4">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="font-black text-[#1F7A54] tracking-wider bg-emerald-50 px-2.5 py-1 rounded-md text-sm border border-emerald-100">
                                                        {promo.code}
                                                    </span>
                                                </div>
                                                <p className="font-bold text-gray-800 text-sm mt-2">
                                                    Giảm{" "}
                                                    {promo.discountType === "percentage"
                                                        ? `${promo.discountValue}%`
                                                        : `${promo.discountValue.toLocaleString()}đ`}
                                                </p>
                                                {promo.minOrderValue > 0 && (
                                                    <p className="text-xs text-gray-500 mt-1">
                                                        Đơn tối thiểu {promo.minOrderValue.toLocaleString()}đ
                                                    </p>
                                                )}

                                                {!eligible && (
                                                    <div className="mt-2 text-xs text-red-500 font-medium flex items-center gap-1 bg-red-50 p-1.5 rounded-md w-fit">
                                                        <AlertCircle />
                                                        {reason}
                                                    </div>
                                                )}
                                            </div>
                                            <button
                                                onClick={() => handleApply(promo.code)}
                                                disabled={!eligible || applyingCode === promo.code}
                                                className={`px-4 py-2 my-auto rounded-lg text-sm font-bold transition-colors shrink-0 min-w-20 flex justify-center
                                                    ${
                                                        !eligible
                                                            ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                                            : "bg-[#1F7A54] text-white hover:bg-[#155A3E] shadow-md shadow-[#1F7A54]/20"
                                                    }`}
                                            >
                                                {applyingCode === promo.code ? <LoadingSpinner size="4" /> : "Áp dụng"}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
export default CheckoutPromoModal;
