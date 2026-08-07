import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Plus, Tag, ArrowLeft, Trash2, Edit2, Percent, DollarSign, Calendar, Eye, EyeOff, Info } from "lucide-react";
import eventService from "../../services/eventService";
import PromoCodeModal from "./components/PromoCodeModal";
import ConfirmModal from "../../components/common/ConfirmModal";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { exportToExcel, importFromExcel } from "../../utils/excelUtils";

export default function EventPromoCodesPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [promoCodes, setPromoCodes] = useState([]);
    const [loading, setLoading] = useState(true);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isImportInfoModalOpen, setIsImportInfoModalOpen] = useState(false);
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

    const handleExport = () => {
        if (!promoCodes || promoCodes.length === 0) return toast.warning("Không có mã để xuất");
        const data = promoCodes.map((c, i) => ({
            "STT": i + 1,
            "Mã": c.code,
            "Chiết khấu": c.discountType === "percentage" ? `${c.discountValue}%` : `${c.discountValue} VND`,
            "Số lượng": c.usageLimit || "Không giới hạn",
            "Đã dùng": c.usedCount || 0,
            "Ngày hết hạn": c.validUntil ? new Date(c.validUntil).toLocaleString("vi-VN") : "Không giới hạn",
            "Công khai": c.isPublic ? "Có" : "Không",
            "Trạng thái": c.isActive ? "Hoạt động" : "Khóa"
        }));
        exportToExcel(data, `MaGiamGia_${event?.name || 'SuKien'}`);
    };

    const handleImport = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            toast.loading("Đang xử lý import...", { id: "import" });
            const data = await importFromExcel(file);
            if (!data || data.length === 0) {
                return toast.error("File trống", { id: "import" });
            }
            
            let successCount = 0;
            let errorCount = 0;
            
            for (const item of data) {
                try {
                    const discountValueStr = String(item["Chiết khấu"] || item["Chiết Khấu"] || item["Discount"] || "").trim();
                    let discountType = "fixed";
                    let discountValue = parseInt(discountValueStr.replace(/[^\d]/g, ""));
                    if (discountValueStr.includes("%")) discountType = "percentage";
                    
                    const payload = {
                        code: item["Mã"] || item["Code"],
                        discountType,
                        discountValue,
                        usageLimit: parseInt(item["Số lượng"] || item["Usage Limit"]) || null,
                        validUntil: item["Ngày hết hạn"] ? new Date(item["Ngày hết hạn"]) : null,
                        isPublic: item["Công khai"] === "Có" || item["Public"] === "Yes" ? true : false,
                        ticketTypeIds: [] 
                    };
                    
                    if (payload.code && payload.discountValue) {
                        await eventService.createPromoCode(id, payload);
                        successCount++;
                    } else {
                        errorCount++;
                    }
                } catch (err) {
                    errorCount++;
                }
            }
            toast.success(`Import xong: ${successCount} thành công, ${errorCount} lỗi`, { id: "import" });
            fetchData();
        } catch (error) {
            toast.error("Lỗi đọc file Excel", { id: "import" });
        } finally {
            e.target.value = "";
        }
    };

    const handleDownloadSample = () => {
        const sampleData = [
            {
                "Mã": "SUMMER24",
                "Chiết khấu": "10%",
                "Số lượng": 100,
                "Ngày hết hạn": "2024-12-31",
                "Công khai": "Có"
            },
            {
                "Mã": "GIAM50K",
                "Chiết khấu": 50000,
                "Số lượng": 50,
                "Ngày hết hạn": "",
                "Công khai": "Không"
            }
        ];
        exportToExcel(sampleData, "Mau_Nhap_Ma_Giam_Gia");
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6">

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">Danh sách Mã</h2>
                        <p className="text-sm text-gray-500 mt-1">Các chương trình khuyến mãi hiện có</p>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                        <button
                            onClick={() => setIsImportInfoModalOpen(true)}
                            className="p-2.5 text-gray-400 hover:text-[#2EB87E] hover:bg-emerald-50 rounded-xl transition-colors border border-gray-100 hover:border-[#2EB87E]"
                            title="Hướng dẫn nhập file"
                        >
                            <Info size={20} />
                        </button>
                        <label className="cursor-pointer px-4 py-2.5 border border-[#2EB87E] text-[#2EB87E] rounded-xl font-medium hover:bg-emerald-50 transition-colors flex items-center justify-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                            Nhập Excel
                            <input type="file" accept=".xlsx, .xls, .csv" className="hidden" onChange={handleImport} />
                        </label>
                        <button
                            onClick={handleExport}
                            className="px-4 py-2.5 border border-[#2EB87E] text-[#2EB87E] rounded-xl font-medium hover:bg-emerald-50 transition-colors flex items-center justify-center gap-2"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Xuất Excel
                        </button>
                        <button
                            onClick={() => handleOpenModal()}
                            className="px-4 py-2.5 bg-[#2EB87E] text-white rounded-xl font-medium hover:bg-[#1F7A54] transition-colors flex items-center justify-center gap-2"
                        >
                            <Plus size={18} />
                            Tạo mã mới
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-200">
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

            <Modal isOpen={isImportInfoModalOpen} onClose={() => setIsImportInfoModalOpen(false)} title="Hướng dẫn nhập file Excel">
                <div className="space-y-4 text-gray-600 text-sm p-2">
                    <p>Để thêm nhiều mã giảm giá cùng lúc, hãy tải lên file Excel (.xlsx, .xls) hoặc CSV với các cột sau:</p>
                    
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead className="bg-gray-50 text-gray-700">
                                <tr>
                                    <th className="px-3 py-2 font-medium border-b">Tên Cột (Header)</th>
                                    <th className="px-3 py-2 font-medium border-b w-20">Bắt buộc</th>
                                    <th className="px-3 py-2 font-medium border-b">Mô tả & Ví dụ</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                <tr>
                                    <td className="px-3 py-2 font-semibold text-gray-900">Mã / Code</td>
                                    <td className="px-3 py-2 text-red-500 font-medium">Có</td>
                                    <td className="px-3 py-2">Mã giảm giá. VD: <code>SUMMER2024</code></td>
                                </tr>
                                <tr>
                                    <td className="px-3 py-2 font-semibold text-gray-900">Chiết khấu / Discount</td>
                                    <td className="px-3 py-2 text-red-500 font-medium">Có</td>
                                    <td className="px-3 py-2">Tiền mặt (<code>50000</code>) hoặc Phần trăm (<code>10%</code>)</td>
                                </tr>
                                <tr>
                                    <td className="px-3 py-2 font-semibold text-gray-900">Số lượng / Usage Limit</td>
                                    <td className="px-3 py-2 text-gray-500">Không</td>
                                    <td className="px-3 py-2">Giới hạn số lượt dùng. Để trống = Không giới hạn.</td>
                                </tr>
                                <tr>
                                    <td className="px-3 py-2 font-semibold text-gray-900">Ngày hết hạn</td>
                                    <td className="px-3 py-2 text-gray-500">Không</td>
                                    <td className="px-3 py-2">Định dạng <code>YYYY-MM-DD</code>. VD: <code>2024-12-31</code></td>
                                </tr>
                                <tr>
                                    <td className="px-3 py-2 font-semibold text-gray-900">Công khai / Public</td>
                                    <td className="px-3 py-2 text-gray-500">Không</td>
                                    <td className="px-3 py-2"><code>Có</code> hoặc <code>Không</code> (Mặc định Không).</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div className="flex justify-end pt-2">
                        <button 
                            onClick={handleDownloadSample}
                            className="px-4 py-2 bg-[#2EB87E] text-white rounded-lg font-medium hover:bg-[#259767] transition-colors flex items-center gap-2 text-sm"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Tải file mẫu
                        </button>
                    </div>
                </div>
            </Modal>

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
