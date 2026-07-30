import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Loader2,
    X,
    Check,
    Ticket,
    Plus,
    Edit2,
    Trash2,
    Users,
    Tag,
    Calendar,
    LayoutTemplate
} from "lucide-react";
import toast from "react-hot-toast";
import eventService from "../../services/eventService";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import ConfirmModal from "../../components/common/ConfirmModal";
import { Stage, Layer, Rect, Circle, Text as KonvaText, Group } from "react-konva";

const SeatmapPreview = ({ layout }) => {
    if (!layout || !layout.blocks) return (
        <div className="w-full h-[300px] flex items-center justify-center bg-gray-100 rounded-xl border border-gray-200">
            <span className="text-gray-400">Không có dữ liệu sơ đồ</span>
        </div>
    );

    const { blocks = [], stages = [], texts = [], zones = [], config = {} } = layout;
    const seatSize = config.seatSize || 24;
    const seatSpacing = config.seatSpacing || 8;
    const totalCellSize = seatSize + seatSpacing;

    return (
        <div className="w-full h-[400px] bg-[#f8fafc] rounded-xl border border-gray-200 overflow-hidden shadow-inner cursor-grab active:cursor-grabbing">
            <Stage width={2000} height={2000} scaleX={0.6} scaleY={0.6} draggable>
                <Layer>
                    {stages.map(s => (
                        <Group key={s.id} x={s.x} y={s.y}>
                            <Rect width={s.width} height={s.height} fill="#94a3b8" cornerRadius={8} />
                            <KonvaText x={0} y={0} width={s.width} height={s.height} text={s.name} fill="#ffffff" fontSize={24} fontStyle="bold" align="center" verticalAlign="middle" />
                        </Group>
                    ))}
                    {texts.map(t => (
                        <KonvaText key={t.id} x={t.x} y={t.y} text={t.text} fontSize={t.fontSize} fill={t.color} fontStyle="bold" />
                    ))}
                    {blocks.map(block => {
                        const elements = [];
                        for (let r = 0; r < block.rows; r++) {
                            for (let c = 0; c < block.cols; c++) {
                                const seatId = `${block.id}_${r}_${c}`;
                                const seatData = block.seats[`${r}_${c}`] || { status: "active" };
                                if (seatData.status !== "active") continue;
                                const zone = zones.find(z => z.id === seatData.zoneId);
                                const strokeColor = zone ? zone.color : "#cbd5e1";
                                elements.push(
                                    <Group key={seatId} x={c * totalCellSize} y={r * totalCellSize}>
                                        <Circle x={seatSize / 2} y={seatSize / 2} radius={seatSize / 2} fill="#ffffff" stroke={strokeColor} strokeWidth={2} />
                                        <KonvaText x={0} y={0} width={seatSize} height={seatSize} text={`${c + 1}`} fill={strokeColor} fontSize={Math.max(8, seatSize / 3)} fontStyle="bold" align="center" verticalAlign="middle" />
                                    </Group>
                                );
                            }
                        }
                        return <Group key={block.id} x={block.x} y={block.y}>{elements}</Group>;
                    })}
                </Layer>
            </Stage>
        </div>
    );
};

const EventTicketsPage = () => {
    const { id: eventId } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [venueZones, setVenueZones] = useState([]);
    const [zoneSeatCounts, setZoneSeatCounts] = useState({});

    const [zoneMappings, setZoneMappings] = useState({});
    
    const [useCustomSeating, setUseCustomSeating] = useState(false);

    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, ticketId: null });
    const [confirmMapping, setConfirmMapping] = useState({ isOpen: false, message: "" });

    const [showModal, setShowModal] = useState(false);
    const [editingTicket, setEditingTicket] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        price: "",
        quantity: "",
        type: "standing",
        minPerOrder: 1,
        maxPerOrder: 10,
        saleStart: "",
        saleEnd: "",
    });

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const eventRes = await eventService.getEventById(eventId);
            if (eventRes.data?.success) {
                const eventData = eventRes.data.data.event || eventRes.data.data;
                setEvent(eventData);
                setTicketTypes(eventRes.data.data.ticketTypes || []);
                setUseCustomSeating(eventData.useCustomSeating || false);

                const layout = eventData.useCustomSeating ? eventData.seatingLayout : eventData.venueId?.seatingLayout;
                if (layout) {
                    setVenueZones(layout.zones || []);
                    const seatCounts = {};
                    (layout.blocks || []).forEach(block => {
                        Object.values(block.seats || {}).forEach(seat => {
                            if (seat.status === 'active' && seat.zoneId) {
                                seatCounts[seat.zoneId] = (seatCounts[seat.zoneId] || 0) + 1;
                            }
                        });
                    });
                    setZoneSeatCounts(seatCounts);
                } else {
                    setVenueZones([]);
                    setZoneSeatCounts({});
                }

                const rawSections = eventRes.data.data.sections || [];
                const mappings = {};
                rawSections.forEach((s) => {
                    if (s.zoneId) mappings[s.zoneId] = s.ticketTypeId?.toString() || "";
                });
                setZoneMappings(mappings);
            }
        } catch (error) {
            toast.error("Không thể tải dữ liệu");
        } finally {
            setLoading(false);
        }
    }, [eventId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenModal = (ticket = null) => {
        if (ticket) {
            setEditingTicket(ticket);
            setFormData({
                name: ticket.name,
                description: ticket.description || "",
                price: ticket.price,
                quantity: ticket.quantity,
                type: ticket.type || "standing",
                minPerOrder: ticket.minPerOrder || 1,
                maxPerOrder: ticket.maxPerOrder || 10,
                saleStart: ticket.saleStart ? new Date(ticket.saleStart).toISOString().slice(0, 16) : "",
                saleEnd: ticket.saleEnd ? new Date(ticket.saleEnd).toISOString().slice(0, 16) : "",
            });
        } else {
            setEditingTicket(null);
            setFormData({
                name: "",
                description: "",
                price: "",
                quantity: "",
                type: "standing",
                minPerOrder: 1,
                maxPerOrder: 10,
                saleStart: event?.startDate
                    ? new Date(new Date(event.startDate).getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
                    : "",
                saleEnd: event?.startDate ? new Date(event.startDate).toISOString().slice(0, 16) : "",
            });
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingTicket(null);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSaveTicket = async (e) => {
        e.preventDefault();
        if (!formData.name || !formData.price || !formData.quantity || !formData.saleStart || !formData.saleEnd) {
            return toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
        }
        try {
            setSaving(true);
            const payload = {
                ...formData,
                price: Number(formData.price),
                quantity: Number(formData.quantity),
                minPerOrder: Number(formData.minPerOrder),
                maxPerOrder: Number(formData.maxPerOrder),
            };
            if (editingTicket) {
                await eventService.updateTicketType(eventId, editingTicket._id, payload);
                toast.success("Cập nhật hạng vé thành công");
            } else {
                await eventService.createTicketType(eventId, payload);
                toast.success("Tạo hạng vé mới thành công");
            }
            handleCloseModal();
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi lưu hạng vé");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteTicket = async () => {
        if (!confirmDelete.ticketId) return;
        try {
            await eventService.deleteTicketType(eventId, confirmDelete.ticketId);
            toast.success("Đã xoá hạng vé");
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể xoá hạng vé");
        } finally {
            setConfirmDelete({ isOpen: false, ticketId: null });
        }
    };

    const toggleCustomSeating = async () => {
        try {
            const newValue = !useCustomSeating;
            const payload = { useCustomSeating: newValue };
            if (newValue && !event.seatingLayout) {
                // Initialize with venue layout
                payload.seatingLayout = event.venueId?.seatingLayout;
            }
            await eventService.updateEvent(eventId, payload);
            toast.success(newValue ? "Đã bật sơ đồ tuỳ chỉnh" : "Đã chuyển về sơ đồ mặc định");
            setUseCustomSeating(newValue);
            fetchData(); // Reload zones
        } catch (error) {
            toast.error("Lỗi khi chuyển đổi cài đặt sơ đồ");
        }
    };

    const executeSaveMapping = async () => {
        try {
            setSaving(true);
            const payload = venueZones
                .filter((zone) => zoneMappings[zone.id])
                .map((zone) => ({
                    zoneId: zone.id,
                    sectionName: zone.name,
                    ticketTypeId: zoneMappings[zone.id],
                    color: zone.color,
                }));

            const res = await eventService.mapTicketsToSections(eventId, payload);
            if (res.data.success) {
                toast.success("Đã lưu cấu hình khu vực thành công!");
                fetchData();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi lưu cấu hình");
        } finally {
            setSaving(false);
            setConfirmMapping({ isOpen: false, message: "" });
        }
    };

    const handleSaveAll = async () => {
        const unmapped = venueZones.filter((z) => !zoneMappings[z.id]);
        if (unmapped.length > 0) {
            setConfirmMapping({
                isOpen: true,
                message: `Có ${unmapped.length} khu vực chưa được gán vé (${unmapped.map((z) => z.name).join(", ")}). Những khu vực này sẽ không bán được vé. Tiếp tục?`
            });
            return;
        }
        await executeSaveMapping();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
        );
    }

    const mappedCount = venueZones.filter((z) => zoneMappings[z.id]).length;
    const totalZones = venueZones.length;

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <button
                onClick={() => navigate("/organizer/events")}
                className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6 transition-colors"
            >
                <ArrowLeft className="w-4 h-4" />
                Quay lại danh sách
            </button>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Quản lý vé: {event?.name}</h1>
                    <p className="text-gray-500 mt-1">
                        Tạo các hạng vé và gán chúng vào các khu vực trên sơ đồ
                    </p>
                </div>
                <Button onClick={() => handleOpenModal()} className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Thêm hạng vé
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Cột trái: Hạng vé */}
                <div className="lg:col-span-4 space-y-4">
                    <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                        <Ticket className="w-5 h-5 text-blue-500" />
                        Các hạng vé ({ticketTypes.length})
                    </h2>
                    
                    {ticketTypes.map((ticket) => (
                        <div key={ticket._id} className="bg-white rounded-xl shadow-sm border p-4 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <h3 className="font-bold text-gray-900">{ticket.name}</h3>
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mt-1 ${
                                        ticket.type === "seated" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"
                                    }`}>
                                        {ticket.type === "seated" ? "Vé Ngồi" : "Vé Đứng"}
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => handleOpenModal(ticket)} className="p-1 text-gray-400 hover:text-blue-500">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => setConfirmDelete({ isOpen: true, ticketId: ticket._id })} className="p-1 text-gray-400 hover:text-red-500">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                            
                            <div className="space-y-2 mt-4 text-sm">
                                <div className="flex items-center justify-between text-gray-600">
                                    <span className="flex items-center gap-2"><Tag className="w-4 h-4" /> Giá:</span>
                                    <span className="font-semibold text-gray-900">{ticket.price.toLocaleString()}đ</span>
                                </div>
                                <div className="flex items-center justify-between text-gray-600">
                                    <span className="flex items-center gap-2"><Users className="w-4 h-4" /> Số lượng:</span>
                                    <span className="font-semibold text-gray-900">{ticket.quantity}</span>
                                </div>
                                <div className="flex items-center justify-between text-gray-600">
                                    <span className="flex items-center gap-2"><Calendar className="w-4 h-4" /> Mở bán:</span>
                                    <span className="text-gray-900">{new Date(ticket.saleStart).toLocaleDateString("vi-VN")}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                    
                    {ticketTypes.length === 0 && (
                        <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed">
                            <Ticket className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                            <p className="text-gray-500 font-medium">Chưa có hạng vé nào</p>
                            <button onClick={() => handleOpenModal()} className="text-blue-500 text-sm font-medium mt-2">
                                + Tạo ngay
                            </button>
                        </div>
                    )}
                </div>

                {/* Cột phải: Thiết lập Sơ đồ & Gán khu vực */}
                <div className="lg:col-span-8 space-y-6">
                    <div className="bg-white p-6 rounded-xl border shadow-sm flex flex-col items-start gap-4">
                        <div className="flex items-center justify-between w-full">
                            <div>
                                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                                    <LayoutTemplate className="w-5 h-5 text-green-500" />
                                    Thiết lập Sơ đồ
                                </h3>
                                <p className="text-sm text-gray-500 mt-1">Sử dụng sơ đồ mặc định của nhà hát hoặc vẽ lại sơ đồ riêng biệt</p>
                            </div>
                            <label className="flex items-center cursor-pointer">
                                <div className="relative">
                                    <input type="checkbox" className="sr-only" checked={useCustomSeating} onChange={toggleCustomSeating} />
                                    <div className={`block w-14 h-8 rounded-full transition-colors ${useCustomSeating ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                                    <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${useCustomSeating ? 'transform translate-x-6' : ''}`}></div>
                                </div>
                            </label>
                        </div>

                        {useCustomSeating && (
                            <div className="w-full bg-blue-50 rounded-lg p-4 flex items-center justify-between border border-blue-100">
                                <span className="text-sm text-blue-800 font-medium">Sơ đồ này là phiên bản độc lập, chỉnh sửa sẽ không ảnh hưởng đến sơ đồ gốc của địa điểm.</span>
                                <Button onClick={() => navigate(`/organizer/events/${eventId}/seatmap`)} className="bg-blue-600 hover:bg-blue-700">
                                    Mở trang Thiết kế Sơ đồ
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
                        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
                            <h3 className="font-bold text-gray-900">Xem trước Sơ đồ</h3>
                        </div>
                        <div className="p-4 bg-gray-50 border-b">
                            <SeatmapPreview layout={event?.useCustomSeating ? event?.seatingLayout : event?.venueId?.seatingLayout} />
                        </div>

                        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-gray-900">Gán Hạng vé vào Khu vực Sơ đồ</h3>
                            <Button 
                                onClick={handleSaveAll}
                                disabled={saving || mappedCount === 0}
                                className="bg-green-600 hover:bg-green-700"
                            >
                                {saving ? "Đang lưu..." : "Lưu cấu hình"}
                            </Button>
                        </div>
                        
                        <div className="p-0">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-100 border-b text-sm text-gray-600">
                                        <th className="p-4 font-semibold">Khu vực</th>
                                        <th className="p-4 font-semibold w-1/3">Hạng vé</th>
                                        <th className="p-4 font-semibold text-right">Số ghế thiết kế</th>
                                        <th className="p-4 font-semibold text-right">Trạng thái</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {venueZones.map((zone) => {
                                        const mappedTicketId = zoneMappings[zone.id];
                                        const mappedTicket = ticketTypes.find((t) => t._id === mappedTicketId);
                                        const seatCount = zoneSeatCounts[zone.id] || 0;
                                        
                                        let statusObj = { text: "Chưa gán", color: "text-gray-400 bg-gray-100" };
                                        if (mappedTicket) {
                                            if (mappedTicket.type === 'seated') {
                                                if (seatCount === mappedTicket.quantity) {
                                                    statusObj = { text: "Hợp lệ", color: "text-green-700 bg-green-100" };
                                                } else {
                                                    statusObj = { text: `Lệch (${mappedTicket.quantity} vé)`, color: "text-red-700 bg-red-100" };
                                                }
                                            } else {
                                                if (seatCount > 0) {
                                                    statusObj = { text: "Lỗi: Vé đứng", color: "text-red-700 bg-red-100" };
                                                } else {
                                                    statusObj = { text: "Hợp lệ", color: "text-green-700 bg-green-100" };
                                                }
                                            }
                                        }

                                        return (
                                            <tr key={zone.id} className="border-b hover:bg-gray-50 transition-colors">
                                                <td className="p-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: zone.color }}></div>
                                                        <span className="font-medium text-gray-900">{zone.name}</span>
                                                    </div>
                                                </td>
                                                <td className="p-4">
                                                    <select
                                                        value={zoneMappings[zone.id] || ""}
                                                        onChange={(e) => setZoneMappings(prev => ({ ...prev, [zone.id]: e.target.value }))}
                                                        className="w-full border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                                    >
                                                        <option value="">-- Chọn hạng vé --</option>
                                                        {ticketTypes.map(t => (
                                                            <option key={t._id} value={t._id}>{t.name}</option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td className="p-4 text-right font-medium text-gray-700">
                                                    {seatCount}
                                                </td>
                                                <td className="p-4 text-right">
                                                    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${statusObj.color}`}>
                                                        {statusObj.text}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    
                                    {venueZones.length === 0 && (
                                        <tr>
                                            <td colSpan="4" className="p-8 text-center text-gray-500">
                                                Sơ đồ hiện tại chưa có khu vực nào.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal Edit Ticket */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
                    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center z-10">
                            <h2 className="text-xl font-bold">{editingTicket ? "Sửa hạng vé" : "Tạo hạng vé mới"}</h2>
                            <button onClick={handleCloseModal} className="p-2 hover:bg-gray-100 rounded-full">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <div className="p-6">
                            <form id="ticket-form" onSubmit={handleSaveTicket} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="md:col-span-2">
                                        <Input label="Tên hạng vé *" name="name" value={formData.name} onChange={handleChange} required placeholder="Ví dụ: VIP, VVIP, GA..." />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            rows="2"
                                            placeholder="Quyền lợi đi kèm vé (áo thun, lightstick...)"
                                        ></textarea>
                                    </div>
                                    <div>
                                        <Input label="Giá vé (VNĐ) *" name="price" type="number" value={formData.price} onChange={handleChange} required min="0" />
                                    </div>
                                    <div>
                                        <Input label="Số lượng phát hành *" name="quantity" type="number" value={formData.quantity} onChange={handleChange} required min="1" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Loại vé *</label>
                                        <select
                                            name="type"
                                            value={formData.type}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        >
                                            <option value="standing">Vé Đứng (Không có số ghế)</option>
                                            <option value="seated">Vé Ngồi (Có số ghế trên sơ đồ)</option>
                                        </select>
                                    </div>
                                    <div></div>
                                    <div>
                                        <Input label="Mua tối thiểu/đơn" name="minPerOrder" type="number" value={formData.minPerOrder} onChange={handleChange} min="1" />
                                    </div>
                                    <div>
                                        <Input label="Mua tối đa/đơn" name="maxPerOrder" type="number" value={formData.maxPerOrder} onChange={handleChange} min="1" />
                                    </div>
                                    <div>
                                        <Input label="Thời gian bắt đầu bán *" name="saleStart" type="datetime-local" value={formData.saleStart} onChange={handleChange} required />
                                    </div>
                                    <div>
                                        <Input label="Thời gian kết thúc bán *" name="saleEnd" type="datetime-local" value={formData.saleEnd} onChange={handleChange} required />
                                    </div>
                                </div>
                            </form>
                        </div>
                        
                        <div className="sticky bottom-0 bg-gray-50 border-t px-6 py-4 flex justify-end gap-3 z-10">
                            <Button variant="secondary" onClick={handleCloseModal}>Hủy</Button>
                            <Button type="submit" form="ticket-form" isLoading={saving}>Lưu hạng vé</Button>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={confirmDelete.isOpen}
                onClose={() => setConfirmDelete({ isOpen: false, ticketId: null })}
                onConfirm={handleDeleteTicket}
                title="Xác nhận xoá"
                message="Bạn có chắc chắn muốn xoá hạng vé này? Hành động này không thể hoàn tác."
            />

            <ConfirmModal
                isOpen={confirmMapping.isOpen}
                onClose={() => setConfirmMapping({ isOpen: false, message: "" })}
                onConfirm={executeSaveMapping}
                title="Cảnh báo chưa gán vé"
                message={confirmMapping.message}
                confirmText="Tiếp tục"
                isDanger={false}
            />
        </div>
    );
};

export default EventTicketsPage;
