import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import { DollarSign, Percent, Plus, Trash2, Shield, UserCircle, Calendar, Settings, AlertCircle, ShoppingCart, X } from "lucide-react";
import { adminService } from "../../../services/adminService";
import { formatFeeValue } from "../../../utils/formatters";
import ConfirmModal from "../../../components/common/ConfirmModal";

const PlatformFeesPage = () => {
    const [rules, setRules] = useState([]);

    const [feeType, setFeeType] = useState("PERCENTAGE"); // PERCENTAGE or FIXED
    const [feeValue, setFeeValue] = useState("");
    const [applyTo, setApplyTo] = useState("ALL"); // ALL, ORGANIZER, EVENT
    const [targetId, setTargetId] = useState("");
    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, id: null });
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [organizations, setOrganizations] = useState([]);
    const [events, setEvents] = useState([]);

    const fetchFees = useCallback(async () => {
        try {
            const response = await adminService.getPlatformFees();
            if (response && response.success && response.data) {
                const mappedRules = response.data.map((r) => ({
                    id: r._id,
                    type: r.type.toUpperCase(),
                    value: r.value,
                    applyTo:
                        r.targetType === "all"
                            ? "ALL"
                            : r.targetType === "resale"
                              ? "RESALE"
                              : r.targetType === "organization"
                                ? "ORGANIZER"
                                : "EVENT",
                    targetId:
                        r.targetType === "all"
                            ? "Hệ thống"
                            : r.targetType === "resale"
                              ? "Sàn giao dịch (Chợ vé)"
                              : r.targetType === "organization"
                                ? r.orgId?.name || r.orgId
                                : r.eventId?.name || r.eventId,
                    createdAt: new Date(r.createdAt).toISOString().split("T")[0],
                }));
                setRules(mappedRules);
            } else {
                setRules([]);
            }
        } catch (error) {
            console.error("Failed to fetch platform fees", error);
            setRules([]);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;
        const fetchData = async () => {
            if (!isMounted) return;
            await fetchFees();
            try {
                const [orgRes, eventRes] = await Promise.all([
                    adminService.getAllOrganizations({ limit: 1000 }).catch(() => null),
                    adminService.getEvents({ limit: 1000 }).catch(() => null),
                ]);

                if (isMounted) {
                    if (orgRes?.success && orgRes.data?.organizers) {
                        setOrganizations(orgRes.data.organizers);
                    }

                    if (eventRes?.success && eventRes.data?.events) {
                        setEvents(eventRes.data.events);
                    }
                }
            } catch (error) {
                console.warn("Failed to load orgs or events", error);
            }
        };
        fetchData();

        return () => {
            isMounted = false;
        };
    }, [fetchFees]);

    const handleCreateRule = async (e) => {
        e.preventDefault();
        if (!feeValue) {
            toast.error("Vui lòng nhập giá trị phí.");
            return;
        }
        if (applyTo !== "ALL" && applyTo !== "RESALE" && !targetId) {
            toast.error("Vui lòng chọn đối tượng áp dụng.");
            return;
        }

        let applyToObject = "all";
        if (applyTo === "RESALE") applyToObject = "resale";
        if (applyTo === "ORGANIZER") applyToObject = { orgId: targetId };
        if (applyTo === "EVENT") applyToObject = { eventId: targetId };

        const payload = { type: feeType.toLowerCase(), value: Number(feeValue), applyTo: applyToObject };

        try {
            const response = await adminService.updatePlatformFee(payload);
            if (response && response.success) {
                fetchFees();
                setFeeValue("");
                setTargetId("");
                setIsModalOpen(false);
            }
        } catch (error) {
            console.error("Failed to create rule on backend", error);
            toast.error(error.response?.data?.message || "Có lỗi xảy ra khi tạo quy tắc phí.");
        }
    };

    const handleDeleteRule = async () => {
        if (!confirmDelete.id) return;
        try {
            await adminService.deletePlatformFee(confirmDelete.id);
            setRules(rules.filter((r) => r.id !== confirmDelete.id));
        } catch (error) {
            console.error("Failed to delete rule on backend", error);
            toast.error(error.response?.data?.message || "Không thể xóa quy tắc phí này.");
        } finally {
            setConfirmDelete({ isOpen: false, id: null });
        }
    };

    const defaultRule = rules.find(r => r.applyTo === "ALL");
    const resaleRule = rules.find(r => r.applyTo === "RESALE");
    const exceptionCount = rules.filter(r => r.applyTo === "ORGANIZER" || r.applyTo === "EVENT").length;

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">Cấu hình Phí nền tảng</h2>
                <p className="text-sm text-gray-500 mt-1">
                    Quản lý linh hoạt tỷ lệ hoa hồng hoặc phí cố định trên từng giao dịch
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Phí mặc định (Sự kiện)</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">
                            {defaultRule ? formatFeeValue(defaultRule.type, defaultRule.value) : "Chưa cài đặt"}
                        </h3>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                        <Settings className="w-6 h-6" />
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Phí Sàn chuyển nhượng</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">
                            {resaleRule ? formatFeeValue(resaleRule.type, resaleRule.value) : "Chưa cài đặt"}
                        </h3>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                        <ShoppingCart className="w-6 h-6" />
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Ngoại lệ (Custom)</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{exceptionCount}</h3>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center text-purple-600">
                        <Shield className="w-6 h-6" />
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
                    <div>
                        <h3 className="font-semibold text-gray-800">Danh Sách Quy Tắc Hiện Tại</h3>
                        <span className="text-xs text-gray-500 mt-1 block">
                            Độ ưu tiên: Sự kiện {">"} Tổ chức {">"} Toàn sàn
                        </span>
                    </div>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="inline-flex items-center px-4 py-2 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e] transition-colors shadow-sm"
                    >
                        <Plus className="w-4 h-4 mr-2" /> Thêm quy tắc phí
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-white text-gray-500 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-3">Mức phí</th>
                                <th className="px-6 py-3">Phạm vi áp dụng</th>
                                <th className="px-6 py-3">Mã Đối tượng</th>
                                <th className="px-6 py-3">Ngày tạo</th>
                                <th className="px-6 py-3 text-right">Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rules.map((rule) => (
                                <tr
                                    key={rule.id || rule._id}
                                    className={`border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors ${rule.applyTo === "ALL" ? "bg-blue-50/30" : ""}`}
                                >
                                    <td className="px-6 py-4 font-bold text-gray-800">
                                        {formatFeeValue(rule.type, rule.value)}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center font-medium">
                                            {rule.applyTo === "ALL"
                                                ? "Toàn hệ thống (Sự kiện)"
                                                : rule.applyTo === "RESALE"
                                                    ? "Sàn chuyển nhượng vé"
                                                    : rule.applyTo === "ORGANIZER"
                                                    ? "Ngoại lệ Tổ chức"
                                                    : "Ngoại lệ Sự kiện"}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600 font-mono text-xs">
                                        {rule.applyTo === "ALL" || rule.applyTo === "RESALE" ? (
                                            <span className="text-gray-400 italic">Áp dụng chung</span>
                                        ) : (
                                            rule.targetId || "N/A"
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-gray-500">{rule.createdAt}</td>
                                    <td className="px-6 py-4 text-right">
                                        {rule.applyTo !== "ALL" && rule.applyTo !== "RESALE" ? (
                                            <button
                                                onClick={() => setConfirmDelete({ isOpen: true, id: rule.id })}
                                                className="p-1.5 text-red-500 hover:text-red-700 bg-red-50 rounded-lg transition-colors"
                                                title="Xóa quy tắc"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        ) : (
                                            <span className="text-xs text-gray-400 italic px-2">
                                                Mặc định
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {rules.length === 0 && (
                        <div className="p-16 flex flex-col items-center justify-center bg-white w-full">
                            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center border border-gray-100 mb-4">
                                <AlertCircle className="w-10 h-10 text-gray-300" />
                            </div>
                            <p className="text-base font-bold text-gray-500">Chưa có cấu hình phí nào</p>
                            <p className="text-sm text-gray-400 mt-1">Hãy thiết lập phí mặc định ở cột bên trái.</p>
                        </div>
                    )}
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="text-lg font-bold text-gray-800">Tạo Quy Tắc Phí Mới</h3>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-full"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleCreateRule} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Loại phí</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setFeeType("PERCENTAGE")}
                                        className={`flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg border ${feeType === "PERCENTAGE" ? "bg-[#1F7A54] text-white border-[#1F7A54]" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"}`}
                                    >
                                        <Percent className="w-4 h-4 mr-1.5" /> Phần trăm
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFeeType("FIXED")}
                                        className={`flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg border ${feeType === "FIXED" ? "bg-[#1F7A54] text-white border-[#1F7A54]" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"}`}
                                    >
                                        <DollarSign className="w-4 h-4 mr-1.5" /> Cố định
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Giá trị {feeType === "PERCENTAGE" ? "(%)" : "(VNĐ)"}
                                </label>
                                <input
                                    type="number"
                                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                    value={feeValue}
                                    onChange={(e) => setFeeValue(e.target.value)}
                                    placeholder={feeType === "PERCENTAGE" ? "VD: 5" : "VD: 10000"}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Đối tượng áp dụng
                                </label>
                                <select
                                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                    value={applyTo}
                                    onChange={(e) => setApplyTo(e.target.value)}
                                >
                                    <option value="ALL">Mặc định (Toàn sàn)</option>
                                    <option value="RESALE">Sàn giao dịch (Chợ vé)</option>
                                    <option value="ORGANIZER">Áp dụng riêng cho Tổ chức</option>
                                    <option value="EVENT">Áp dụng riêng cho Sự kiện</option>
                                </select>
                            </div>

                            {applyTo !== "ALL" && applyTo !== "RESALE" && (
                                <div className="animate-fade-in-down">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        {applyTo === "ORGANIZER" ? "Chọn Tổ chức" : "Chọn Sự kiện"}
                                    </label>

                                    {applyTo === "ORGANIZER" ? (
                                        <select
                                            className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                            value={targetId}
                                            onChange={(e) => setTargetId(e.target.value)}
                                        >
                                            <option value="">-- Vui lòng chọn Tổ chức --</option>
                                            {organizations.map((org) => (
                                                <option key={org.id} value={org.id}>
                                                    {org.name}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <select
                                            className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                            value={targetId}
                                            onChange={(e) => setTargetId(e.target.value)}
                                        >
                                            <option value="">-- Vui lòng chọn Sự kiện --</option>
                                            {events.map((ev) => (
                                                <option key={ev._id} value={ev._id}>
                                                    {ev.name}
                                                </option>
                                            ))}
                                        </select>
                                    )}

                                    <p className="text-xs text-gray-500 mt-1">
                                        Hệ thống sẽ ghi đè phí mặc định cho đối tượng này.
                                    </p>
                                </div>
                            )}

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="w-1/2 inline-flex justify-center items-center px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={!feeValue || (applyTo !== "ALL" && applyTo !== "RESALE" && !targetId)}
                                    className="w-1/2 inline-flex justify-center items-center px-4 py-2.5 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e] transition-colors disabled:opacity-50"
                                >
                                    <Plus className="w-4 h-4 mr-2" /> Tạo Quy Tắc
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={confirmDelete.isOpen}
                onClose={() => setConfirmDelete({ isOpen: false, id: null })}
                onConfirm={handleDeleteRule}
                title="Xóa quy tắc phí"
                message="Bạn có chắc chắn muốn xóa quy tắc phí này không?"
                confirmText="Xóa quy tắc"
            />
        </div>
    );
};

export default PlatformFeesPage;
