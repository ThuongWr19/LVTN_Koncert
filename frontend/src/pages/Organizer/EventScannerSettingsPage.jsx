import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import eventService from "../../services/eventService";
import organizerService from "../../services/organizerService";
import { toast } from "react-hot-toast";
import { Plus, Trash2, Save, X, QrCode } from "lucide-react";
import LoadingSpinner from "../../components/common/LoadingSpinner";

export default function EventScannerSettingsPage() {
    const { id: eventId } = useParams();
    const [event, setEvent] = useState(null);
    const [loadingEvent, setLoadingEvent] = useState(true);

    const [gates, setGates] = useState([]);
    const [newGate, setNewGate] = useState("");

    const [members, setMembers] = useState([]);
    const [assignedStaff, setAssignedStaff] = useState([]);

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchEventAndMembers = async () => {
            try {
                const [eventRes, membersRes] = await Promise.all([
                    eventService.getEventById(eventId),
                    organizerService.getOrgMembers()
                ]);

                if (eventRes.data.success) {
                    const evt = eventRes.data.data.event || eventRes.data.data;
                    setEvent(evt);
                    setGates(evt.gates || []);
                    setAssignedStaff(evt.assignedStaff || []);
                }
                
                if (membersRes.data.success) {
                    setMembers(membersRes.data.data.members || []);
                }
            } catch (error) {
                console.error("Failed to fetch data", error);
                toast.error("Lỗi khi tải thông tin cấu hình");
            } finally {
                setLoadingEvent(false);
            }
        };
        fetchEventAndMembers();
    }, [eventId]);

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

            await eventService.updateGates(eventId, gates);
            await eventService.updateStaffAssignment(eventId, assignedStaff);

            toast.success("Đã lưu cấu hình phân công!");
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi lưu cấu hình");
        } finally {
            setLoading(false);
        }
    };

    if (loadingEvent) return <LoadingSpinner />;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center gap-3 bg-gray-50/50">
                <div className="w-10 h-10 bg-[#2EB87E]/10 text-[#2EB87E] rounded-xl flex items-center justify-center">
                    <QrCode className="w-5 h-5" />
                </div>
                <div>
                    <h2 className="text-xl font-bold font-montserrat text-gray-900">Cấu hình Soát vé</h2>
                    <p className="text-sm text-gray-500 mt-0.5">Quản lý cổng vào và phân công nhân viên kiểm duyệt vé</p>
                </div>
            </div>

            <div className="p-6">
                <div className="mb-10 max-w-3xl">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-700 mb-4 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center text-xs">1</span>
                        Cấu hình Cổng vào (Gates)
                    </h3>
                    <div className="flex gap-2 mb-4">
                        <input
                            type="text"
                            value={newGate}
                            onChange={(e) => setNewGate(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddGate()}
                            placeholder="Tên cổng mới (VD: Cổng VIP, Cổng A...)"
                            className="flex-1 border-gray-300 focus:border-[#2EB87E] focus:ring-[#2EB87E] rounded-xl text-sm px-4 py-2.5 shadow-sm"
                        />
                        <button
                            onClick={handleAddGate}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-colors shadow-sm"
                        >
                            <Plus className="w-4 h-4" /> Thêm
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2 p-4 bg-gray-50 rounded-xl border border-gray-100 min-h-15 items-center">
                        {gates.map((g, idx) => (
                            <div
                                key={idx}
                                className="bg-white text-gray-800 border border-gray-200 shadow-sm rounded-lg px-3 py-1.5 text-sm font-bold flex items-center gap-2"
                            >
                                {g}
                                <button onClick={() => handleRemoveGate(idx)} className="text-gray-400 hover:text-red-500 transition-colors ml-1">
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ))}
                        {gates.length === 0 && (
                            <span className="text-sm text-gray-400 font-medium">
                                Sự kiện chưa có cổng nào. Vui lòng thêm cổng để có thể phân công.
                            </span>
                        )}
                    </div>
                </div>

                <div className="max-w-3xl">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-700 flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center text-xs">2</span>
                            Phân công Nhân viên
                        </h3>
                        <button
                            onClick={handleAddStaffAssignment}
                            disabled={gates.length === 0}
                            className="text-sm text-white bg-[#2EB87E] hover:bg-[#259767] font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Plus className="w-4 h-4" /> Thêm phân công
                        </button>
                    </div>

                    <div className="space-y-3">
                        {assignedStaff.map((assignment, idx) => (
                            <div
                                key={idx}
                                className="flex flex-col md:flex-row gap-3 items-center bg-gray-50 p-4 rounded-xl border border-gray-200 transition-colors hover:border-gray-300"
                            >
                                <div className="flex-1 w-full">
                                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Nhân viên</label>
                                    <select
                                        value={assignment.staffId}
                                        onChange={(e) => handleUpdateStaffAssignment(idx, "staffId", e.target.value)}
                                        className="w-full border-gray-300 focus:border-[#2EB87E] focus:ring-[#2EB87E] rounded-lg text-sm shadow-sm"
                                    >
                                        <option value="">-- Chọn nhân viên --</option>
                                        {members.map((m, mIdx) => (
                                            <option key={m.userId || m._id || mIdx} value={m.userId || m._id}>
                                                {m.fullName || m.user?.full_name || "N/A"} - {m.email || m.user?.email || "N/A"}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="w-full md:w-48">
                                    <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Cổng trực</label>
                                    <select
                                        value={assignment.gate}
                                        onChange={(e) => handleUpdateStaffAssignment(idx, "gate", e.target.value)}
                                        className="w-full border-gray-300 focus:border-[#2EB87E] focus:ring-[#2EB87E] rounded-lg text-sm shadow-sm"
                                    >
                                        <option value="">-- Cổng --</option>
                                        {gates.map((g, gIdx) => (
                                            <option key={gIdx} value={g}>
                                                {g}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex items-end md:pb-0">
                                    <button
                                        onClick={() => handleRemoveStaffAssignment(idx)}
                                        className="text-red-400 hover:text-red-600 p-2.5 bg-red-50 hover:bg-red-100 rounded-lg transition-colors mt-5 md:mt-6"
                                        title="Xóa phân công"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {assignedStaff.length === 0 && (
                            <div className="text-sm text-gray-500 text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                                Chưa có phân công nào. <br />
                                <span className="text-xs mt-1 block opacity-80">Nếu không phân công, mọi nhân viên (Staff) đều có quyền soát vé ở mọi cổng.</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end">
                <button
                    onClick={handleSave}
                    disabled={loading}
                    className="bg-[#2EB87E] hover:bg-[#259767] text-white px-8 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Save className="w-5 h-5" /> {loading ? "Đang lưu..." : "Lưu Thay Đổi"}
                </button>
            </div>
        </div>
    );
}
