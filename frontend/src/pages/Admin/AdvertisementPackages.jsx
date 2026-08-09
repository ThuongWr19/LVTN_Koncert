import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, Search, Check, X, Megaphone } from "lucide-react";
import { adminService } from "../../services/adminService";
import { toast } from "react-hot-toast";
import { formatCurrency } from "../../utils/formatters";

const AdvertisementPackages = () => {
    const [packages, setPackages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingPkg, setEditingPkg] = useState(null);
    const [formData, setFormData] = useState({ name: "", durationInDays: 7, price: 0, originalPrice: "", bonusDays: 0, status: "active" });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchPackages();
    }, []);

    async function fetchPackages() {
        try {
            setLoading(true);
            const res = await adminService.getAdvertisementPackages(true);
            if (res.success) {
                setPackages(res.data);
            }
        } catch (error) {
            toast.error("Lỗi khi tải danh sách gói");
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (pkg = null) => {
        if (pkg) {
            setEditingPkg(pkg);
            setFormData({ name: pkg.name, durationInDays: pkg.durationInDays, price: pkg.price, originalPrice: pkg.originalPrice || "", bonusDays: pkg.bonusDays || 0, status: pkg.status });
        } else {
            setEditingPkg(null);
            setFormData({ name: "", durationInDays: 7, price: 0, originalPrice: "", bonusDays: 0, status: "active" });
        }
        setModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            if (editingPkg) {
                await adminService.updateAdvertisementPackage(editingPkg._id, formData);
                toast.success("Cập nhật thành công");
            } else {
                await adminService.createAdvertisementPackage(formData);
                toast.success("Tạo gói mới thành công");
            }
            setModalOpen(false);
            fetchPackages();
        } catch (error) {
            toast.error(error.response?.data?.message || "Có lỗi xảy ra");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
                        <Megaphone className="w-6 h-6 text-primary-600" /> Quản lý Gói Quảng Cáo
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Quản lý bảng giá tính năng Đẩy Top Nổi Bật B2B</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="mt-4 md:mt-0 px-4 py-2 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" /> Thêm gói mới
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50/50 border-b border-gray-100">
                                <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tên gói</th>
                                <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Thời gian</th>
                                <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tặng thêm</th>
                                <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Giá tiền</th>
                                <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Trạng thái</th>
                                <th className="py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="py-12 text-center text-gray-500">
                                        <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                                    </td>
                                </tr>
                            ) : packages.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="py-12 text-center text-gray-500 font-medium">
                                        Chưa có gói quảng cáo nào.
                                    </td>
                                </tr>
                            ) : (
                                packages.map((pkg) => (
                                    <tr key={pkg._id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="py-4 px-6 text-sm font-bold text-gray-900">{pkg.name}</td>
                                        <td className="py-4 px-6 text-sm text-gray-600">{pkg.durationInDays} ngày</td>
                                        <td className="py-4 px-6 text-sm text-orange-600 font-medium">{pkg.bonusDays ? `+${pkg.bonusDays} ngày` : "-"}</td>
                                        <td className="py-4 px-6 text-sm">
                                            <div className="font-bold text-gray-900">{formatCurrency(pkg.price)}</div>
                                            {pkg.originalPrice && (
                                                <div className="text-xs text-gray-400 line-through">{formatCurrency(pkg.originalPrice)}</div>
                                            )}
                                        </td>
                                        <td className="py-4 px-6">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                pkg.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-800"
                                            }`}>
                                                {pkg.status === "active" ? "Đang mở bán" : "Ngừng bán"}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            <button
                                                onClick={() => handleOpenModal(pkg)}
                                                className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xl font-bold text-gray-900">
                                {editingPkg ? "Chỉnh sửa gói quảng cáo" : "Thêm gói quảng cáo mới"}
                            </h3>
                            <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Tên gói (VD: Ghim Top 7 Ngày)</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full border border-gray-300 rounded-xl p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Thời hạn (Ngày)</label>
                                <input
                                    type="number"
                                    required
                                    min="1"
                                    value={formData.durationInDays}
                                    onChange={(e) => setFormData({ ...formData, durationInDays: Number(e.target.value) })}
                                    className="w-full border border-gray-300 rounded-xl p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Giá tiền bán (VNĐ)</label>
                                <input
                                    type="number"
                                    required
                                    min="0"
                                    value={formData.price}
                                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                                    className="w-full border border-gray-300 rounded-xl p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Giá gốc (Tùy chọn hiển thị)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.originalPrice}
                                        onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value ? Number(e.target.value) : "" })}
                                        className="w-full border border-gray-300 rounded-xl p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                                        placeholder="Để trống nếu không có giá gốc"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Ngày tặng thêm (Tùy chọn)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.bonusDays === 0 ? "" : formData.bonusDays}
                                        onChange={(e) => setFormData({ ...formData, bonusDays: e.target.value ? Number(e.target.value) : 0 })}
                                        className="w-full border border-gray-300 rounded-xl p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                                        placeholder="Để trống nếu không tặng thêm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái hiển thị</label>
                                <select
                                    value={formData.status}
                                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    className="w-full border border-gray-300 rounded-xl p-2.5 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all bg-white"
                                >
                                    <option value="active">Đang mở bán (Active)</option>
                                    <option value="hidden">Ngừng bán (Hidden)</option>
                                </select>
                            </div>
                            
                            <div className="pt-4 mt-6 border-t border-gray-100 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                    {saving && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                                    {editingPkg ? "Lưu thay đổi" : "Tạo mới"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdvertisementPackages;
