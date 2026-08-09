import { useState, useEffect } from "react";
import { Plus, Edit2, CheckCircle, XCircle, Users, Briefcase } from "lucide-react";
import { toast } from "react-hot-toast";
import { adminService } from "../../services/adminService";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import { formatCurrency } from "../../utils/formatters";

const AdminVouchers = () => {
    const [vouchers, setVouchers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingVoucher, setEditingVoucher] = useState(null);

    const formatDateTimeLocal = (date) => {
        if (!date) return "";
        const d = new Date(date);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 16);
    };

    const formatDateDisplay = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const [formData, setFormData] = useState({
        code: "",
        target: "organizer",
        discountType: "percentage",
        discountValue: 0,
        maxDiscountAmount: "",
        minOrderValue: 0,
        validFrom: "",
        validUntil: "",
        usageLimit: 0,
        status: "active"
    });

    useEffect(() => {
        fetchVouchers();
    }, []);

    async function fetchVouchers() {
        try {
            setLoading(true);
            const res = await adminService.getSystemVouchers();
            if (res.success) {
                setVouchers(res.data.vouchers || []);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi lấy danh sách mã giảm giá");
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (voucher = null) => {
        if (voucher) {
            setEditingVoucher(voucher);
            setFormData({
                ...voucher,
                validFrom: formatDateTimeLocal(voucher.validFrom),
                validUntil: formatDateTimeLocal(voucher.validUntil),
                maxDiscountAmount: voucher.maxDiscountAmount || ""
            });
        } else {
            const now = new Date();
            const nextWeek = new Date();
            nextWeek.setDate(now.getDate() + 7);

            setEditingVoucher(null);
            setFormData({
                code: "",
                target: "organizer",
                discountType: "percentage",
                discountValue: 0,
                maxDiscountAmount: "",
                minOrderValue: 0,
                validFrom: formatDateTimeLocal(now),
                validUntil: formatDateTimeLocal(nextWeek),
                usageLimit: 0,
                status: "active"
            });
        }
        setModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const dataToSubmit = {
                ...formData,
                code: formData.code.toUpperCase().trim(),
                maxDiscountAmount: formData.maxDiscountAmount ? Number(formData.maxDiscountAmount) : null
            };

            if (editingVoucher) {
                const res = await adminService.updateSystemVoucher(editingVoucher._id, dataToSubmit);
                if (res.success) {
                    toast.success("Cập nhật thành công");
                    fetchVouchers();
                    setModalOpen(false);
                }
            } else {
                const res = await adminService.createSystemVoucher(dataToSubmit);
                if (res.success) {
                    toast.success("Tạo mã giảm giá thành công");
                    fetchVouchers();
                    setModalOpen(false);
                }
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi lưu mã giảm giá");
        }
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Mã Giảm Giá</h1>
                    <p className="text-gray-500 mt-1">Quản lý mã giảm giá hệ thống (Vouchers) cho Ban tổ chức và Khách hàng</p>
                </div>
                <button onClick={() => handleOpenModal()} className="flex items-center gap-2 px-5 py-2.5 bg-[#1F7A54] hover:bg-emerald-800 text-white rounded-xl font-semibold transition-colors shadow-md">
                    <Plus className="w-5 h-5" /> Tạo Mã Giảm Giá
                </button>
            </div>

            {loading ? (
                <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div></div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-500">
                                    <th className="px-6 py-4">Mã CODE</th>
                                    <th className="px-6 py-4">Đối tượng</th>
                                    <th className="px-6 py-4">Mức Giảm</th>
                                    <th className="px-6 py-4">Thời Gian Áp Dụng</th>
                                    <th className="px-6 py-4">Sử Dụng</th>
                                    <th className="px-6 py-4">Trạng Thái</th>
                                    <th className="px-6 py-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {vouchers.map(v => (
                                    <tr key={v._id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-gray-900">{v.code}</div>
                                            <div className="text-xs text-gray-500 mt-0.5">Min: {formatCurrency(v.minOrderValue)}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {v.target === "organizer" ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700">
                                                    <Briefcase className="w-3.5 h-3.5" /> Ban tổ chức
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-purple-50 text-purple-700">
                                                    <Users className="w-3.5 h-3.5" /> Khách hàng
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-semibold text-primary-600">
                                                {v.discountType === "percentage" ? `${v.discountValue}%` : formatCurrency(v.discountValue)}
                                            </div>
                                            {v.discountType === "percentage" && v.maxDiscountAmount > 0 && (
                                                <div className="text-xs text-gray-500 mt-0.5">Tối đa: {formatCurrency(v.maxDiscountAmount)}</div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm">Từ: {formatDateDisplay(v.validFrom)}</div>
                                            <div className="text-sm">Đến: {formatDateDisplay(v.validUntil)}</div>
                                        </td>
                                        <td className="px-6 py-4 text-sm">
                                            <span className="font-medium text-gray-900">{v.usedCount}</span>
                                            <span className="text-gray-400"> / {v.usageLimit === 0 ? "∞" : v.usageLimit}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                                                v.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                                            }`}>
                                                {v.status === 'active' ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                                                {v.status === 'active' ? 'Đang bật' : 'Đã tắt'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button onClick={() => handleOpenModal(v)} className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {vouchers.length === 0 && (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                                            Chưa có mã giảm giá nào
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-2xl shadow-xl flex flex-col max-h-[90vh]">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center shrink-0">
                            <h2 className="text-lg font-bold text-gray-900">{editingVoucher ? "Chỉnh Sửa Mã Giảm Giá" : "Tạo Mã Giảm Giá Mới"}</h2>
                            <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1">
                                <XCircle className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <form id="voucherForm" onSubmit={handleSubmit} className="space-y-5">
                                <div className="grid grid-cols-2 gap-5">
                                    <Input
                                        label="Mã CODE"
                                        value={formData.code}
                                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                        placeholder="VD: KHUYENMAI2026"
                                        required
                                        disabled={!!editingVoucher}
                                    />
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Đối tượng áp dụng</label>
                                        <select
                                            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-colors bg-white outline-none"
                                            value={formData.target}
                                            onChange={(e) => setFormData({ ...formData, target: e.target.value })}
                                            disabled={!!editingVoucher}
                                        >
                                            <option value="organizer">Ban tổ chức </option>
                                            <option value="user">Khách hàng </option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Loại giảm giá</label>
                                        <select
                                            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-colors bg-white outline-none"
                                            value={formData.discountType}
                                            onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                                        >
                                            <option value="percentage">Giảm theo phần trăm (%)</option>
                                            <option value="fixed">Giảm số tiền cố định (VNĐ)</option>
                                        </select>
                                    </div>
                                    <Input
                                        label={formData.discountType === 'percentage' ? "Phần trăm giảm (%)" : "Số tiền giảm (VNĐ)"}
                                        type="number"
                                        min="0"
                                        value={formData.discountValue}
                                        onChange={(e) => setFormData({ ...formData, discountValue: Number(e.target.value) })}
                                        required
                                    />
                                </div>

                                {formData.discountType === 'percentage' && (
                                    <Input
                                        label="Giảm tối đa (VNĐ) - Bỏ trống nếu không giới hạn"
                                        type="number"
                                        min="0"
                                        value={formData.maxDiscountAmount}
                                        onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
                                    />
                                )}

                                <div className="grid grid-cols-2 gap-5">
                                    <Input
                                        label="Giá trị đơn hàng tối thiểu (VNĐ)"
                                        type="number"
                                        min="0"
                                        value={formData.minOrderValue}
                                        onChange={(e) => setFormData({ ...formData, minOrderValue: Number(e.target.value) })}
                                    />
                                    <Input
                                        label="Giới hạn số lần sử dụng"
                                        type="number"
                                        min="0"
                                        value={formData.usageLimit}
                                        onChange={(e) => setFormData({ ...formData, usageLimit: Number(e.target.value) })}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-5">
                                    <Input
                                        label="Thời gian bắt đầu"
                                        type="datetime-local"
                                        value={formData.validFrom}
                                        onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                                        required
                                    />
                                    <Input
                                        label="Thời gian kết thúc"
                                        type="datetime-local"
                                        value={formData.validUntil}
                                        onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                                    <div className="flex gap-4">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="status"
                                                value="active"
                                                checked={formData.status === "active"}
                                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                                className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                                            />
                                            <span>Đang bật</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="status"
                                                value="hidden"
                                                checked={formData.status === "hidden"}
                                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                                className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                                            />
                                            <span>Tạm tắt</span>
                                        </label>
                                    </div>
                                </div>
                            </form>
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 shrink-0">
                            <Button variant="outline" onClick={() => setModalOpen(false)}>Hủy</Button>
                            <Button type="submit" form="voucherForm">{editingVoucher ? "Cập nhật" : "Tạo mới"}</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminVouchers;
