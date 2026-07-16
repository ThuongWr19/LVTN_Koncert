import { useState, useEffect } from "react";
import { X, Tag, DollarSign, Percent, Calendar, CheckSquare } from "lucide-react";
import { toast } from "react-hot-toast";

export default function PromoCodeModal({ isOpen, onClose, onSubmit, editingCode, eventData, ticketTypes }) {
    const [formData, setFormData] = useState({
        code: "",
        discountType: "percentage",
        discountValue: 0,
        maxDiscountAmount: "",
        minOrderValue: 0,
        minTicketQuantity: 1,
        maxUses: 100,
        maxUsesPerUser: 1,
        validFrom: "",
        validUntil: "",
        applicableTicketTypes: [],
        isPublic: false,
        isActive: true,
    });

    useEffect(() => {
        if (isOpen) {
            if (editingCode) {
                setFormData({
                    ...editingCode,
                    maxDiscountAmount: editingCode.maxDiscountAmount || "",
                    validFrom: new Date(editingCode.validFrom).toISOString().slice(0, 16),
                    validUntil: new Date(editingCode.validUntil).toISOString().slice(0, 16),
                    applicableTicketTypes: editingCode.applicableTicketTypes || []
                });
            } else {
                setFormData({
                    code: "",
                    discountType: "percentage",
                    discountValue: 0,
                    maxDiscountAmount: "",
                    minOrderValue: 0,
                    minTicketQuantity: 1,
                    maxUses: 100,
                    maxUsesPerUser: 1,
                    validFrom: eventData?.startDate 
                        ? new Date(new Date(eventData.startDate).getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16) 
                        : new Date().toISOString().slice(0, 16),
                    validUntil: eventData?.startDate 
                        ? new Date(eventData.startDate).toISOString().slice(0, 16)
                        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
                    applicableTicketTypes: [],
                    isPublic: true,
                    isActive: true,
                });
            }
        }
    }, [isOpen, editingCode, eventData]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        
        if (!formData.code.trim()) {
            return toast.error("Vui lòng nhập mã giảm giá");
        }
        if (formData.discountValue <= 0) {
            return toast.error("Giá trị giảm phải lớn hơn 0");
        }
        if (new Date(formData.validFrom) >= new Date(formData.validUntil)) {
            return toast.error("Thời gian kết thúc phải sau thời gian bắt đầu");
        }

        const submitData = {
            ...formData,
            code: formData.code.toUpperCase().trim(),
            maxDiscountAmount: formData.maxDiscountAmount ? Number(formData.maxDiscountAmount) : null
        };
        
        onSubmit(submitData);
    };

    const toggleTicketType = (id) => {
        setFormData(prev => {
            const isSelected = prev.applicableTicketTypes.includes(id);
            if (isSelected) {
                return { ...prev, applicableTicketTypes: prev.applicableTicketTypes.filter(tId => tId !== id) };
            } else {
                return { ...prev, applicableTicketTypes: [...prev.applicableTicketTypes, id] };
            }
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
                {/* Header */}
                <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100 bg-gray-50/50 rounded-t-2xl">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#1F7A54]/10 flex items-center justify-center text-[#1F7A54]">
                            <Tag size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">
                                {editingCode ? "Cập nhật Mã Giảm Giá" : "Tạo Mã Giảm Giá Mới"}
                            </h2>
                            <p className="text-sm text-gray-500 mt-0.5">
                                Thiết lập ưu đãi cho người dùng khi mua vé
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        
                        {/* Section 1: Basic Info */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="col-span-2 sm:col-span-1">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Mã Giảm Giá</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="VD: SUMMER2024"
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E] focus:border-transparent uppercase placeholder:normal-case"
                                    value={formData.code}
                                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                />
                            </div>
                            <div className="col-span-2 sm:col-span-1 flex items-end">
                                <label className="flex items-center gap-2 cursor-pointer h-[46px]">
                                    <input
                                        type="checkbox"
                                        className="w-5 h-5 text-[#2EB87E] rounded focus:ring-[#2EB87E]"
                                        checked={formData.isPublic}
                                        onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
                                    />
                                    <div>
                                        <span className="block text-sm font-semibold text-gray-700">Công khai (Public)</span>
                                        <span className="text-xs text-gray-500">Hiển thị lên trang sự kiện</span>
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* Section 2: Discount Details */}
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-4">
                            <h3 className="text-sm font-bold text-gray-900 border-b pb-2">Giá trị khuyến mãi</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Loại Giảm Giá</label>
                                    <select
                                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E] focus:border-transparent"
                                        value={formData.discountType}
                                        onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                                    >
                                        <option value="percentage">Phần trăm (%)</option>
                                        <option value="fixed">Số tiền cố định (đ)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Giá trị giảm</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            className="w-full px-4 py-2.5 pl-10 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E] focus:border-transparent"
                                            value={formData.discountValue}
                                            onChange={(e) => setFormData({ ...formData, discountValue: Number(e.target.value) })}
                                        />
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                            {formData.discountType === "percentage" ? <Percent size={18} /> : <DollarSign size={18} />}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            {formData.discountType === "percentage" && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Giảm tối đa (Tuỳ chọn)</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            placeholder="Không giới hạn"
                                            min="0"
                                            className="w-full px-4 py-2.5 pl-10 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E] focus:border-transparent"
                                            value={formData.maxDiscountAmount}
                                            onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
                                        />
                                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Section 3: Conditions */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Giá trị đơn hàng tối thiểu</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        min="0"
                                        className="w-full px-4 py-2.5 pl-10 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E]"
                                        value={formData.minOrderValue}
                                        onChange={(e) => setFormData({ ...formData, minOrderValue: Number(e.target.value) })}
                                    />
                                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Số lượng vé tối thiểu</label>
                                <input
                                    type="number"
                                    min="1"
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E]"
                                    value={formData.minTicketQuantity}
                                    onChange={(e) => setFormData({ ...formData, minTicketQuantity: Number(e.target.value) })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Tổng số lượt sử dụng</label>
                                <input
                                    type="number"
                                    min="1"
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E]"
                                    value={formData.maxUses}
                                    onChange={(e) => setFormData({ ...formData, maxUses: Number(e.target.value) })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Lượt dùng / Mỗi khách</label>
                                <input
                                    type="number"
                                    min="1"
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E]"
                                    value={formData.maxUsesPerUser}
                                    onChange={(e) => setFormData({ ...formData, maxUsesPerUser: Number(e.target.value) })}
                                />
                            </div>
                        </div>

                        {/* Section 4: Times */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Thời gian bắt đầu</label>
                                <input
                                    type="datetime-local"
                                    required
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E]"
                                    value={formData.validFrom}
                                    onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Thời gian kết thúc</label>
                                <input
                                    type="datetime-local"
                                    required
                                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#2EB87E]"
                                    value={formData.validUntil}
                                    onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                                />
                            </div>
                        </div>

                        {/* Section 5: Ticket Types */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Áp dụng cho hạng vé</label>
                            <div className="text-xs text-gray-500 mb-3">Nếu không chọn, mã sẽ áp dụng cho tất cả các hạng vé.</div>
                            <div className="grid grid-cols-2 gap-3 max-h-40 overflow-y-auto p-2 border border-gray-100 rounded-xl bg-gray-50">
                                {ticketTypes.map(ticket => (
                                    <label key={ticket._id} className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors border ${formData.applicableTicketTypes.includes(ticket._id) ? 'bg-[#2EB87E]/10 border-[#2EB87E]/30 text-[#1F7A54]' : 'bg-white border-transparent hover:border-gray-200 text-gray-700 shadow-sm'}`}>
                                        <input
                                            type="checkbox"
                                            className="w-4 h-4 text-[#2EB87E] rounded focus:ring-[#2EB87E]"
                                            checked={formData.applicableTicketTypes.includes(ticket._id)}
                                            onChange={() => toggleTicketType(ticket._id)}
                                        />
                                        <span className="font-medium text-sm flex-1">{ticket.name}</span>
                                        <span className="text-xs opacity-70">{ticket.price.toLocaleString()}đ</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Status */}
                        {editingCode && (
                            <div className="flex items-center gap-3 mt-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="w-5 h-5 text-[#2EB87E] rounded focus:ring-[#2EB87E]"
                                        checked={formData.isActive}
                                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                    />
                                    <span className="font-medium text-gray-700">Đang kích hoạt (Cho phép sử dụng)</span>
                                </label>
                            </div>
                        )}
                    </form>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 rounded-b-2xl flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 text-sm font-semibold text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2EB87E] rounded-xl hover:bg-[#1F7A54] transition-colors flex items-center gap-2"
                    >
                        <CheckSquare size={18} />
                        {editingCode ? "Lưu Thay Đổi" : "Tạo Mã"}
                    </button>
                </div>
            </div>
        </div>
    );
}
