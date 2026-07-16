import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Plus, Tag, ArrowLeft, Trash2, Edit2, Percent, DollarSign, Calendar, Eye, EyeOff } from "lucide-react";
import eventService from "../../services/eventService";
import PromoCodeModal from "./components/PromoCodeModal";
import ConfirmModal from "../../components/common/ConfirmModal";
import LoadingSpinner from "../../components/common/LoadingSpinner";

export default function EventPromoCodesPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [promoCodes, setPromoCodes] = useState([]);
    const [loading, setLoading] = useState(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCode, setEditingCode] = useState(null);

    const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null });

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [eventRes, promosRes] = await Promise.all([
                eventService.getEventById(id),
                eventService.getPromoCodes(id)
            ]);
            
            if (eventRes.data.success) {
                setEvent(eventRes.data.data.event || eventRes.data.data);
                const t = eventRes.data.data.ticketTypes || [];
                setTicketTypes(Array.isArray(t) ? t : (t.ticketTypes || [])); 
            }
            if (promosRes.data.success) {
                setPromoCodes(promosRes.data.data.promos || []);
            }
        } catch (error) {
            toast.error("Không thể tải thông tin khuyến mãi");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenModal = (code = null) => {
        setEditingCode(code);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingCode(null);
    };

    const handleSubmit = async (data) => {
        try {
            if (editingCode) {
                await eventService.updatePromoCode(id, editingCode._id, data);
                toast.success("Cập nhật mã giảm giá thành công");
            } else {
                await eventService.createPromoCode(id, data);
                toast.success("Tạo mã giảm giá thành công");
            }
            handleCloseModal();
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Có lỗi xảy ra");
        }
    };

    const handleDelete = async () => {
        try {
            await eventService.deletePromoCode(id, deleteModal.id);
            toast.success("Đã xóa mã giảm giá");
            setDeleteModal({ isOpen: false, id: null });
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi xóa mã");
        }
    };

    const toggleStatus = async (promo) => {
        try {
            await eventService.updatePromoCode(id, promo._id, { isActive: !promo.isActive });
            toast.success(`Đã ${!promo.isActive ? 'kích hoạt' : 'khóa'} mã giảm giá`);
            fetchData();
        } catch (error) {
            toast.error("Không thể cập nhật trạng thái");
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);
    };

    if (loading) return <LoadingSpinner />;

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate("/organizer/events")}
                    className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                    <ArrowLeft size={20} className="text-gray-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Quản lý Mã Giảm Giá</h1>
                    <p className="text-gray-500 text-sm mt-1">{event?.name}</p>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">Danh sách Mã</h2>
                        <p className="text-sm text-gray-500 mt-1">Các chương trình khuyến mãi hiện có</p>
                    </div>
                    <button
                        onClick={() => handleOpenModal()}
                        className="px-4 py-2.5 bg-[#2EB87E] text-white rounded-xl font-medium hover:bg-[#1F7A54] transition-colors flex items-center justify-center gap-2"
                    >
                        <Plus size={18} />
                        Tạo mã mới
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                                <th className="px-6 py-4 text-sm font-semibold text-gray-600 w-[20%]">Mã Khuyến Mãi</th>
                                <th className="px-6 py-4 text-sm font-semibold text-gray-600 w-[15%]">Chiết Khấu</th>
                                <th className="px-6 py-4 text-sm font-semibold text-gray-600 w-[20%]">Thời Gian Hiệu Lực</th>
                                <th className="px-6 py-4 text-sm font-semibold text-gray-600 w-[15%]">Lượt Dùng</th>
                                <th className="px-6 py-4 text-sm font-semibold text-gray-600 w-[15%]">Trạng Thái</th>
                                <th className="px-6 py-4 text-sm font-semibold text-gray-600 w-[15%] text-right">Thao Tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {promoCodes.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                                        Chưa có mã giảm giá nào. Hãy tạo mã đầu tiên!
                                    </td>
                                </tr>
                            ) : (
                                promoCodes.map((code) => {
                                    const isExpired = new Date(code.validUntil) < new Date();
                                    return (
                                        <tr key={code._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-gray-900 uppercase tracking-wide">{code.code}</div>
                                                <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                                                    {code.isPublic ? (
                                                        <span className="flex items-center gap-1 text-blue-600"><Eye size={12}/> Công khai</span>
                                                    ) : (
                                                        <span className="flex items-center gap-1"><EyeOff size={12}/> Ẩn</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-1.5 font-semibold text-[#1F7A54]">
                                                    {code.discountType === "percentage" ? (
                                                        <>
                                                            <Percent size={16} />
                                                            {code.discountValue}%
                                                        </>
                                                    ) : (
                                                        <>
                                                            <DollarSign size={16} />
                                                            {formatCurrency(code.discountValue)}
                                                        </>
                                                    )}
                                                </div>
                                                {code.maxDiscountAmount && (
                                                    <div className="text-xs text-gray-500 mt-1">
                                                        Tối đa: {formatCurrency(code.maxDiscountAmount)}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <Calendar size={14} className="text-gray-400" />
                                                    {new Date(code.validFrom).toLocaleDateString("vi-VN")}
                                                </div>
                                                <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                                                    <div className="w-3.5 flex justify-center text-gray-400">-</div>
                                                    {new Date(code.validUntil).toLocaleDateString("vi-VN")}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {code.usedCount} <span className="text-gray-400 font-normal">/ {code.maxUses}</span>
                                                </div>
                                                <div className="w-full h-1.5 bg-gray-100 rounded-full mt-1.5 overflow-hidden">
                                                    <div 
                                                        className="h-full bg-blue-500 rounded-full" 
                                                        style={{ width: `${Math.min(100, (code.usedCount / code.maxUses) * 100)}%` }}
                                                    ></div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <button
                                                    onClick={() => toggleStatus(code)}
                                                    className={`px-3 py-1 text-xs font-semibold rounded-full border transition-colors ${
                                                        !code.isActive
                                                            ? "bg-red-50 text-red-600 border-red-200"
                                                            : isExpired
                                                            ? "bg-gray-50 text-gray-600 border-gray-200"
                                                            : "bg-emerald-50 text-[#2EB87E] border-emerald-200"
                                                    }`}
                                                >
                                                    {!code.isActive ? "Đã Khóa" : isExpired ? "Hết hạn" : "Hoạt động"}
                                                </button>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={() => handleOpenModal(code)}
                                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Sửa"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => setDeleteModal({ isOpen: true, id: code._id })}
                                                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Xóa"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <PromoCodeModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                onSubmit={handleSubmit}
                editingCode={editingCode}
                eventData={event}
                ticketTypes={ticketTypes}
            />

            <ConfirmModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, id: null })}
                onConfirm={handleDelete}
                title="Xóa mã giảm giá"
                message="Bạn có chắc chắn muốn xóa mã giảm giá này không? Mã đã xóa không thể phục hồi."
            />
        </div>
    );
}
