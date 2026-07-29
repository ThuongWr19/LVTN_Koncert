import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import { DollarSign, Percent, Plus, Trash2, Shield, UserCircle, Calendar } from "lucide-react";
import { adminService } from "../../../services/adminService";
import { formatFeeValue } from "../../../utils/formatters";
import ConfirmModal from "../../../components/common/ConfirmModal";

const PlatformFeesPage = () => {
    const [rules, setRules] = useState([]);

    // Form state
    const [feeType, setFeeType] = useState("PERCENTAGE"); // PERCENTAGE or FIXED
    const [feeValue, setFeeValue] = useState("");
    const [applyTo, setApplyTo] = useState("ALL"); // ALL, ORGANIZER, EVENT
    const [targetId, setTargetId] = useState("");
    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, id: null });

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

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800 uppercase"> Cấu hình Phí nền tảng</h2>
                <p className="text-sm text-gray-500 mt-1">
                    Quản lý linh hoạt tỷ lệ hoa hồng hoặc phí cố định trên từng giao dịch
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1">
                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm sticky top-6">
                        <h3 className="text-lg font-semibold mb-4 text-gray-800">Tạo Quy Tắc Phí Mới</h3>
                        <form onSubmit={handleCreateRule} className="space-y-4">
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

                            <button
                                type="submit"
                                disabled={!feeValue || (applyTo !== "ALL" && !targetId)}
                                className="w-full mt-4 inline-flex justify-center items-center px-4 py-2.5 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e] transition-colors disabled:opacity-50"
                            >
                                <Plus className="w-5 h-5 mr-2" /> Tạo Quy Tắc
                            </button>
                        </form>
                    </div>
                </div>

                <div className="lg:col-span-2">
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
                            <h3 className="font-semibold text-gray-800">Danh Sách Quy Tắc Hiện Tại</h3>
                            <span className="text-xs text-gray-500">
                                Độ ưu tiên: Sự kiện {">"} Tổ chức {">"} Toàn sàn
                            </span>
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
                                                        ? "Toàn sàn"
                                                        : rule.applyTo === "ORGANIZER"
                                                          ? "Ngoại lệ Tổ chức"
                                                          : "Ngoại lệ Sự kiện"}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-gray-600 font-mono text-xs">
                                                {rule.targetId || "N/A"}
                                            </td>
                                            <td className="px-6 py-4 text-gray-500">{rule.createdAt}</td>
                                            <td className="px-6 py-4 text-right">
                                                {rule.applyTo !== "ALL" ? (
                                                    <button
                                                        onClick={() => setConfirmDelete({ isOpen: true, id: rule.id })}
                                                        className="p-1.5 text-red-500 hover:text-red-700 bg-red-50 rounded transition-colors"
                                                        title="Xóa quy tắc"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-gray-400 italic px-2">
                                                        Không thể xóa
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {rules.length === 0 && (
                                        <tr>
                                            <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                                Chưa có quy tắc nào.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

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
