import React, { useState, useEffect } from "react";
import eventService from "../../services/eventService";
import organizerService from "../../services/organizerService";
import { toast } from "react-hot-toast";
import { Plus, Trash2, Save, X } from "lucide-react";

export default function EventScannerSettings({ event, onClose, onSaved }) {
    const [gates, setGates] = useState(event?.gates || []);
    const [newGate, setNewGate] = useState("");

    const [members, setMembers] = useState([]);
    const [assignedStaff, setAssignedStaff] = useState(event?.assignedStaff || []);

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchMembers = async () => {
            try {
                const res = await organizerService.getOrgMembers();
                if (res.data.success) {
                    setMembers(res.data.data.members || []);
                }
            } catch (error) {
                console.error("Failed to fetch members", error);
            }
        };
        fetchMembers();
    }, []);

    const handleAddGate = () => {
        if (!newGate.trim()) return;
        if (gates.includes(newGate.trim())) {
            toast.error("Cổng này đã tồn tại");
            return;
        }
        setGates([...gates, newGate.trim()]);
        setNewGate("");
    };

    const handleRemoveGate = (idx) => {
        const newGates = [...gates];
        const removedGate = newGates.splice(idx, 1)[0];
        setGates(newGates);
        setAssignedStaff(assignedStaff.filter((s) => s.gate !== removedGate));
    };

    const handleAddStaffAssignment = () => {
        setAssignedStaff([...assignedStaff, { staffId: "", gate: gates[0] || "" }]);
    };

    const handleUpdateStaffAssignment = (idx, field, value) => {
        const updated = [...assignedStaff];
        updated[idx][field] = value;
        setAssignedStaff(updated);
    };

    const handleRemoveStaffAssignment = (idx) => {
        const updated = [...assignedStaff];
        updated.splice(idx, 1);
        setAssignedStaff(updated);
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            if (assignedStaff.some((a) => !a.staffId || !a.gate)) {
                toast.error("Vui lòng chọn đầy đủ nhân viên và cổng cho phân công");
                setLoading(false);
                return;
            }

            await eventService.updateGates(event._id, gates);
            await eventService.updateStaffAssignment(event._id, assignedStaff);

            toast.success("Đã lưu cấu hình phân công!");
            if (onSaved) onSaved({ gates, assignedStaff });
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi lưu cấu hình");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
                <div className="flex justify-between items-center p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold font-montserrat text-gray-900">Phân công Nhân viên Soát vé</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1">
                    <div className="mb-8">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 mb-3">
                            1. Cấu hình Cổng
                        </h3>
                        <div className="flex gap-2 mb-3">
                            <input
                                type="text"
                                value={newGate}
                                onChange={(e) => setNewGate(e.target.value)}
                                placeholder="Tên cổng mới (VD: Cổng VIP)"
                                className="flex-1 border-gray-300 rounded-lg text-sm"
                            />
                            <button
                                onClick={handleAddGate}
                                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium flex items-center gap-2"
                            >
                                <Plus className="w-4 h-4" /> Thêm
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {gates.map((g, idx) => (
                                <div
                                    key={idx}
                                    className="bg-[#2EB87E]/10 text-[#2EB87E] border border-[#2EB87E]/20 rounded-full px-3 py-1 text-sm font-medium flex items-center gap-2"
                                >
                                    {g}
                                    <button onClick={() => handleRemoveGate(idx)} className="hover:text-red-500">
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                            {gates.length === 0 && (
                                <span className="text-sm text-gray-400 italic">
                                    Chưa có cổng nào. Vui lòng thêm cổng.
                                </span>
                            )}
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-3">
                            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
                                2. Phân công Nhân viên
                            </h3>
                            <button
                                onClick={handleAddStaffAssignment}
                                disabled={gates.length === 0}
                                className="text-sm text-[#2EB87E] hover:text-[#259767] font-medium flex items-center gap-1 disabled:opacity-50"
                            >
                                <Plus className="w-4 h-4" /> Thêm phân công
                            </button>
                        </div>

                        <div className="space-y-3">
                            {assignedStaff.map((assignment, idx) => (
                                <div
                                    key={idx}
                                    className="flex flex-col md:flex-row gap-3 items-center bg-gray-50 p-3 rounded-lg border border-gray-100"
                                >
                                    <select
                                        value={assignment.staffId}
                                        onChange={(e) => handleUpdateStaffAssignment(idx, "staffId", e.target.value)}
                                        className="w-full md:flex-1 border-gray-300 rounded-lg text-sm"
                                    >
                                        <option value="">-- Chọn nhân viên --</option>
                                        {members.map((m, mIdx) => (
                                            <option key={m.userId || m._id || mIdx} value={m.userId || m._id}>
                                                {m.fullName || m.user?.full_name || "N/A"} (
                                                {m.email || m.user?.email || "N/A"})
                                            </option>
                                        ))}
                                    </select>

                                    <span className="text-gray-400 hidden md:block">tại</span>

                                    <div className="flex w-full md:w-auto gap-2 items-center">
                                        <select
                                            value={assignment.gate}
                                            onChange={(e) => handleUpdateStaffAssignment(idx, "gate", e.target.value)}
                                            className="flex-1 md:w-40 border-gray-300 rounded-lg text-sm"
                                        >
                                            <option value="">-- Cổng --</option>
                                            {gates.map((g, gIdx) => (
                                                <option key={gIdx} value={g}>
                                                    {g}
                                                </option>
                                            ))}
                                        </select>

                                        <button
                                            onClick={() => handleRemoveStaffAssignment(idx)}
                                            className="text-red-400 hover:text-red-600 p-2 bg-red-50 md:bg-transparent rounded-lg"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {assignedStaff.length === 0 && (
                                <div className="text-sm text-gray-400 text-center py-4 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                                    Chưa có phân công nào. Tất cả nhân viên sẽ có thể soát vé ở mọi cổng.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                    >
                        Đóng
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="bg-[#2EB87E] hover:bg-[#259767] text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
                    >
                        <Save className="w-4 h-4" /> {loading ? "Đang lưu..." : "Lưu Phân Công"}
                    </button>
                </div>
            </div>
        </div>
    );
}
