import { useState, useEffect, useCallback } from "react";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import eventService from "../../../services/eventService";

const AddGuestModal = ({ isOpen, onClose, eventId, onSuccess }) => {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        ticketTypeId: "",
    });
    const [ticketTypes, setTicketTypes] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const fetchTicketTypes = useCallback(async () => {
        try {
            const res = await eventService.getEventById(eventId);
            if (res.data.data.ticketTypes) {
                setTicketTypes(res.data.data.ticketTypes);
            }
        } catch (error) {
            toast.error("Không thể tải danh sách hạng vé");
        }
    }, [eventId]);

    useEffect(() => {
        if (isOpen) {
            fetchTicketTypes();
            setFormData({ name: "", email: "", phone: "", ticketTypeId: "" });
        }
    }, [isOpen, fetchTicketTypes]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await eventService.addGuestVIP(eventId, formData);
            toast.success("Thêm khách mời thành công");
            onSuccess();
            onClose();
        } catch (error) {
            toast.error(error.response?.data?.message || "Có lỗi xảy ra");
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                <h2 className="text-xl font-bold text-gray-900 mb-6">Thêm khách mời VIP</h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Họ và Tên <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-amber-500"
                            placeholder="Nhập tên khách mời"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Email nhận vé <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="email"
                            required
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-amber-500"
                            placeholder="Địa chỉ email"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                        <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-amber-500"
                            placeholder="Số điện thoại liên hệ"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Hạng vé tặng <span className="text-red-500">*</span>
                        </label>
                        <select
                            required
                            value={formData.ticketTypeId}
                            onChange={(e) => setFormData({ ...formData, ticketTypeId: e.target.value })}
                            className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-amber-500"
                        >
                            <option value="">-- Chọn hạng vé --</option>
                            {ticketTypes.map((t) => (
                                <option key={t._id} value={t._id}>
                                    {t.name} (Gốc: {t.price.toLocaleString()}đ)
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50"
                        >
                            Huỷ
                        </button>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="flex-1 px-4 py-2.5 bg-amber-500 text-white rounded-xl font-medium hover:bg-amber-600 disabled:opacity-50"
                        >
                            {isLoading ? "Đang xử lý..." : "Lưu danh sách"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddGuestModal;
