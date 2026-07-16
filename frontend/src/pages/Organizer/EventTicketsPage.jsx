import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Loader2,
    X,
    Check,
    ChevronDown,
    Ticket,
    AlertCircle,
    Plus,
    Edit2,
    Trash2,
    Users,
    Tag,
    Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import eventService from "../../services/eventService";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import ConfirmModal from "../../components/common/ConfirmModal";

const EventTicketsPage = () => {
    const { id: eventId } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [venueLayout, setVenueLayout] = useState(null);
    const [venueZones, setVenueZones] = useState([]);
    const [sections, setSections] = useState([]);

    const [zoneMappings, setZoneMappings] = useState({});
    const [highlightZoneId, setHighlightZoneId] = useState(null);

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

    const canvasRef = useRef(null);
    const canvasContainerRef = useRef(null);
    const [scale, setScale] = useState(1);
    const [offsetX, setOffsetX] = useState(0);
    const [offsetY, setOffsetY] = useState(0);
    const [isPanning, setIsPanning] = useState(false);
    const [panStart, setPanStart] = useState({ x: 0, y: 0 });
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        const container = canvasContainerRef.current;
        if (!container) return;
        const handleWheel = (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            const newScale = Math.min(3, Math.max(0.5, scale * delta));
            setScale(newScale);
        };
        container.addEventListener("wheel", handleWheel, { passive: false });
        return () => container.removeEventListener("wheel", handleWheel);
    }, [scale]);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const eventRes = await eventService.getEventById(eventId);
            if (eventRes.data?.success) {
                const eventData = eventRes.data.data.event || eventRes.data.data;
                setEvent(eventData);
                setTicketTypes(eventRes.data.data.ticketTypes || []);

                const layout = eventData.venue?.seatingLayout || eventData.venueId?.seatingLayout;
                if (layout && layout.rows && layout.columns) {
                    const seatSize = Math.max(layout.seatSize || 50, 50);
                    setVenueLayout({ ...layout, seatSize });
                    const totalCellSize = seatSize + (layout.seatGap || 6);
                    setCanvasSize({
                        width: layout.columns * totalCellSize + (layout.seatGap || 6),
                        height: layout.rows * totalCellSize + (layout.seatGap || 6),
                    });
                    setVenueZones(layout.zones || []);
                }

                const rawSections = eventRes.data.data.sections || [];
                setSections(rawSections.map((s) => ({ ...s, rows: s.rows || [], cols: s.cols || [] })));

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
                    rows: zone.rows,
                    cols: zone.cols,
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
                message: `Có ${unmapped.length} khu vực chưa được gắn hạng vé (${unmapped.map((z) => z.name).join(", ")}). Những khu vực này sẽ không bán được vé. Tiếp tục?`
            });
            return;
        }
        await executeSaveMapping();
    };

    const drawSeatmap = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !venueLayout) return;
        const ctx = canvas.getContext("2d");
        const { rows, columns, seatSize, seatGap, reservedSeats = [], disabledSeats = [] } = venueLayout;
        const w = canvasSize.width;
        const h = canvasSize.height;
        canvas.width = w;
        canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = false;

        ctx.fillStyle = "#1a1a2e";
        ctx.fillRect(0, 0, w, h);

        venueZones.forEach((zone) => {
            const { rows: zRows, cols: zCols, color, id } = zone;
            const isHighlighted = highlightZoneId === id;
            const hasMapping = !!zoneMappings[id];

            for (const row of zRows) {
                for (const col of zCols) {
                    const x = col * (seatSize + seatGap) + seatGap;
                    const y = row * (seatSize + seatGap) + seatGap;

                    ctx.fillStyle = isHighlighted ? color + "80" : color + "40";
                    ctx.fillRect(x, y, seatSize, seatSize);
                    ctx.strokeStyle = isHighlighted ? color : color + "90";
                    ctx.lineWidth = isHighlighted ? 2 : 1;
                    ctx.strokeRect(x, y, seatSize, seatSize);
                }
            }

            if (zRows.length > 0 && zCols.length > 0) {
                const minRow = Math.min(...zRows);
                const minCol = Math.min(...zCols);
                const x = minCol * (seatSize + seatGap) + seatGap;
                const y = minRow * (seatSize + seatGap) + seatGap;

                ctx.fillStyle = isHighlighted ? color : color + "CC";
                ctx.font = `bold ${Math.max(10, seatSize / 4)}px Arial`;

                const mappedTicketId = zoneMappings[zone.id];
                const mappedTicket = mappedTicketId
                    ? ticketTypes.find((t) => t._id?.toString() === mappedTicketId || t._id === mappedTicketId)
                    : null;
                const labelText = mappedTicket ? `✓ ${mappedTicket.name} - ${zone.name}` : zone.name;

                const textWidth = ctx.measureText(labelText).width + 8;
                ctx.fillRect(x, y - 16, textWidth, 16);
                ctx.fillStyle = "#ffffff";
                ctx.textAlign = "left";
                ctx.textBaseline = "middle";
                ctx.fillText(labelText, x + 4, y - 8);
            }
        });

        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < columns; col++) {
                const seatId = `${row}_${col}`;
                const x = col * (seatSize + seatGap) + seatGap;
                const y = row * (seatSize + seatGap) + seatGap;

                const zone = venueZones.find((z) => z.rows.includes(row) && z.cols.includes(col));
                const inZone = !!zone;
                const hasMapping = zone ? !!zoneMappings[zone.id] : false;

                let bgColor;
                if (reservedSeats.includes(seatId)) bgColor = "#ef4444";
                else if (disabledSeats.includes(seatId)) bgColor = "#374151";
                else if (!inZone) bgColor = "#1f2937";
                else if (hasMapping) bgColor = "#22c55e40";
                else bgColor = "#f59e0b20";

                ctx.lineWidth = 1;
                ctx.fillStyle = bgColor;
                ctx.fillRect(x, y, seatSize, seatSize);
                ctx.strokeStyle = inZone ? zone?.color + "60" : "#ffffff10";
                ctx.strokeRect(x, y, seatSize, seatSize);

                if (inZone) {
                    ctx.fillStyle = hasMapping ? "#ffffff" : "#fbbf24";
                    ctx.font = `${Math.max(8, seatSize / 4)}px Arial`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(`${String.fromCharCode(65 + row)}${col + 1}`, x + seatSize / 2, y + seatSize / 2);
                }
            }
        }
    }, [venueLayout, canvasSize, venueZones, zoneMappings, highlightZoneId, ticketTypes]);

    useEffect(() => {
        if (venueLayout) drawSeatmap();
    }, [drawSeatmap, venueLayout]);

    const handleMouseDown = (e) => {
        if (e.button === 0) {
            setIsPanning(true);
            setPanStart({ x: e.clientX - offsetX, y: e.clientY - offsetY });
        }
    };
    const handleMouseMove = (e) => {
        if (isPanning) {
            setOffsetX(e.clientX - panStart.x);
            setOffsetY(e.clientY - panStart.y);
        }
    };
    const handleMouseUp = () => setIsPanning(false);
    const handleZoom = (dir) => {
        const newScale = dir === "in" ? scale * 1.2 : scale / 1.2;
        if (newScale < 0.3 || newScale > 4) return;
        setScale(newScale);
    };

    const getZoneSeatCount = (zone) => zone.rows.length * zone.cols.length;

    const mappedCount = venueZones.filter((z) => zoneMappings[z.id]).length;
    const totalZones = venueZones.length;

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
                <Loader2 className="w-8 h-8 animate-spin text-[#2EB87E]" />
                <p className="text-gray-500 font-medium">Đang tải dữ liệu...</p>
            </div>
        );
    }

    if (!venueLayout) {
        return (
            <div className="p-6 max-w-6xl mx-auto">
                <button
                    onClick={() => navigate("/organizer/events")}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6"
                >
                    <ArrowLeft className="w-4 h-4" /> Quay lại
                </button>
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-6 rounded-xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
                    <div>
                        <p className="font-bold">Địa điểm chưa có sơ đồ ghế</p>
                        <p className="text-sm mt-1">
                            Vui lòng liên hệ Admin để cấu hình sơ đồ ghế cho địa điểm này trước khi thiết lập khu vực.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    if (venueZones.length === 0) {
        return (
            <div className="p-6 max-w-6xl mx-auto">
                <button
                    onClick={() => navigate("/organizer/events")}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6"
                >
                    <ArrowLeft className="w-4 h-4" /> Quay lại
                </button>
                <div className="bg-orange-50 border border-orange-200 text-orange-800 p-6 rounded-xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
                    <div>
                        <p className="font-bold">Địa điểm chưa có khu vực nào được định nghĩa</p>
                        <p className="text-sm mt-1">
                            Admin cần vào <strong>Thiết kế sơ đồ ghế</strong> và tạo các khu vực (VIP, Standard, v.v.)
                            trước khi bạn có thể gắn hạng vé.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-7xl mx-auto pb-24">
            <button
                onClick={() => navigate("/organizer/events")}
                className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6"
            >
                <ArrowLeft className="w-4 h-4" /> Quay lại danh sách sự kiện
            </button>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-900">Cấu hình hạng vé theo khu vực</h1>
                    <p className="text-gray-500 mt-1">
                        Sự kiện: <span className="font-semibold text-gray-800">{event?.name}</span>
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Button
                        onClick={() => handleOpenModal()}
                        className="w-fit! px-4 py-2 mt-0 bg-[#2EB87E] hover:bg-[#259767] text-white rounded-lg flex items-center justify-center gap-2 shadow-sm font-medium"
                    >
                        <Plus className="w-4 h-4" />
                        Tạo hạng vé mới
                    </Button>
                </div>
            </div>

            <div className="flex flex-col md:flex-row justify-end items-center mb-6 gap-4">
                <div className="flex items-center gap-3">
                    <div className="text-sm text-gray-500">
                        Đã gắn:{" "}
                        <span className="font-bold text-gray-800">
                            {mappedCount}/{totalZones}
                        </span>{" "}
                        khu vực
                    </div>
                    <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-[#2EB87E] rounded-full transition-all"
                            style={{ width: totalZones > 0 ? `${(mappedCount / totalZones) * 100}%` : "0%" }}
                        />
                    </div>
                    <Button
                        onClick={handleSaveAll}
                        disabled={saving || mappedCount === 0}
                        className="w-fit! px-5 py-2 mt-0 bg-[#2EB87E] hover:bg-[#259767] text-white rounded-lg flex items-center gap-2 disabled:opacity-50"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        Lưu cấu hình
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                <div className="xl:col-span-3 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                        <h3 className="text-base font-semibold text-gray-800">Sơ đồ địa điểm</h3>
                        <div className="flex gap-1">
                            <button
                                onClick={() => handleZoom("in")}
                                className="p-1.5 hover:bg-gray-100 rounded text-gray-600 text-xs"
                            >
                                🔍+
                            </button>
                            <button
                                onClick={() => handleZoom("out")}
                                className="p-1.5 hover:bg-gray-100 rounded text-gray-600 text-xs"
                            >
                                🔍-
                            </button>
                        </div>
                    </div>
                    <div
                        ref={canvasContainerRef}
                        className="relative overflow-hidden bg-[#1a1a2e]"
                        style={{ height: "480px", cursor: isPanning ? "grabbing" : "grab" }}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                    >
                        <div
                            style={{
                                transform: `translate(${offsetX + 16}px, ${offsetY + 16}px) scale(${scale})`,
                                transformOrigin: "0 0",
                                width: canvasSize.width,
                                height: canvasSize.height,
                            }}
                        >
                            <canvas
                                ref={canvasRef}
                                style={{
                                    display: "block",
                                    width: canvasSize.width,
                                    height: canvasSize.height,
                                    pointerEvents: "none",
                                }}
                            />
                        </div>

                        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-green-900/60 border border-green-600 text-green-300 text-[10px] font-bold px-4 py-1 rounded-full tracking-widest">
                            SÂN KHẤU / STAGE
                        </div>

                        <div className="absolute bottom-2 right-2 bg-black/60 rounded-lg p-2 text-[10px] text-gray-300 space-y-1">
                            <div className="flex items-center gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-sm bg-green-500 opacity-50"></div> Đã gắn hạng vé
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-sm bg-yellow-400 opacity-50"></div> Chưa gắn hạng vé
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-sm bg-gray-700"></div> Ngoài khu vực
                            </div>
                        </div>
                    </div>
                </div>

                <div className="xl:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                    <div className="px-4 py-3 border-b border-gray-100">
                        <h3 className="text-base font-semibold text-gray-800">Khu vực từ địa điểm</h3>
                        <p className="text-xs text-gray-400 mt-0.5">Chọn hạng vé cho từng khu vực</p>
                    </div>
                    <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
                        {venueZones.map((zone) => {
                            const mapped = zoneMappings[zone.id];
                            const ticket = ticketTypes.find((t) => t._id === mapped || t._id?.toString() === mapped);
                            const seatCount = getZoneSeatCount(zone);

                            return (
                                <div
                                    key={zone.id}
                                    className={`p-4 transition-all cursor-pointer ${
                                        highlightZoneId === zone.id
                                            ? "bg-blue-50 border-l-4"
                                            : "hover:bg-gray-50 border-l-4 border-transparent"
                                    }`}
                                    style={highlightZoneId === zone.id ? { borderLeftColor: zone.color } : {}}
                                    onMouseEnter={() => setHighlightZoneId(zone.id)}
                                    onMouseLeave={() => setHighlightZoneId(null)}
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <div
                                            className="w-4 h-4 rounded-full shrink-0"
                                            style={{ backgroundColor: zone.color }}
                                        ></div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-gray-900 text-sm truncate">{zone.name}</p>
                                            <p className="text-xs text-gray-400">
                                                {seatCount} ghế ({zone.rows.length} hàng × {zone.cols.length} cột)
                                            </p>
                                        </div>
                                        {mapped && (
                                            <span className="shrink-0 w-5 h-5 rounded-full bg-[#2EB87E] flex items-center justify-center">
                                                <Check className="w-3 h-3 text-white" />
                                            </span>
                                        )}
                                    </div>

                                    <div className="relative">
                                        <select
                                            value={zoneMappings[zone.id] || ""}
                                            onChange={(e) =>
                                                setZoneMappings((prev) => ({ ...prev, [zone.id]: e.target.value }))
                                            }
                                            className={`w-full border rounded-lg px-3 py-2 text-sm appearance-none pr-8 focus:outline-none focus:ring-2 ${
                                                mapped
                                                    ? "border-[#2EB87E] bg-[#2EB87E]/5 focus:ring-[#2EB87E]/30 text-gray-900"
                                                    : "border-gray-200 bg-gray-50 focus:ring-blue-200 text-gray-500"
                                            }`}
                                        >
                                            <option value="">-- Chọn hạng vé --</option>
                                            {ticketTypes.map((tt) => (
                                                <option key={tt._id} value={tt._id}>
                                                    {tt.name} — {tt.price.toLocaleString()}đ
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                                    </div>

                                    {ticket && (
                                        <div className="mt-2 flex items-center gap-2 text-xs text-[#2EB87E] font-medium">
                                            <Ticket className="w-3 h-3" />
                                            {ticket.name} — {ticket.price.toLocaleString()}đ/vé
                                            <span className="text-gray-400">
                                                (Tổng: {(ticket.price * seatCount).toLocaleString()}đ)
                                            </span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                        <div className="flex justify-between text-sm text-gray-500 mb-1">
                            <span>Tổng ghế có vé:</span>
                            <span className="font-bold text-gray-900">
                                {venueZones
                                    .filter((z) => zoneMappings[z.id])
                                    .reduce((sum, z) => sum + getZoneSeatCount(z), 0)
                                    .toLocaleString()}{" "}
                                ghế
                            </span>
                        </div>
                        {ticketTypes.length === 0 && (
                            <p className="text-xs text-orange-600 mt-2 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                Chưa có hạng vé nào. Tạo hạng vé trước rồi quay lại đây.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6">
                {ticketTypes.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center flex flex-col items-center">
                        <div className="w-16 h-16 bg-[#2EB87E]/10 rounded-full flex items-center justify-center mb-4">
                            <Ticket className="w-8 h-8 text-[#2EB87E]" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Chưa có hạng vé nào</h3>
                        <p className="text-gray-500 max-w-md mb-6">
                            Bạn cần tạo ít nhất một hạng vé để có thể xuất bản sự kiện này và bắt đầu bán vé.
                        </p>
                    </div>
                ) : (
                    ticketTypes.map((ticket) => (
                        <div
                            key={ticket._id}
                            className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow group flex flex-col md:flex-row gap-6"
                        >
                            <div className="flex-1">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            <h3 className="text-xl font-bold text-gray-900">{ticket.name}</h3>
                                            {ticket.isEarlyBird && (
                                                <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">
                                                    Early Bird
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-gray-500 text-sm">
                                            {ticket.description || "Không có mô tả"}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-2xl font-black text-[#1F7A54]">
                                            {ticket.price === 0 ? "Miễn phí" : ticket.price.toLocaleString() + " đ"}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-100">
                                    <div>
                                        <div className="text-xs text-gray-500 flex items-center gap-1.5 mb-1">
                                            <Users className="w-3.5 h-3.5" /> Tổng số lượng
                                        </div>
                                        <div className="font-semibold text-gray-900">
                                            {ticket.quantity.toLocaleString()} vé
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-gray-500 flex items-center gap-1.5 mb-1">
                                            <Tag className="w-3.5 h-3.5" /> Giới hạn mua
                                        </div>
                                        <div className="font-semibold text-gray-900">
                                            {ticket.maxPerOrder
                                                ? `${ticket.minPerOrder || 3} - ${ticket.maxPerOrder} vé/đơn`
                                                : `Tối thiểu ${ticket.minPerOrder || 3} vé/đơn`}
                                        </div>
                                    </div>
                                    <div className="col-span-2">
                                        <div className="text-xs text-gray-500 flex items-center gap-1.5 mb-1">
                                            <Calendar className="w-3.5 h-3.5" /> Thời gian bán
                                        </div>
                                        <div className="font-semibold text-gray-900 text-sm">
                                            {new Date(ticket.saleStart).toLocaleString("vi-VN")} <br />
                                            <span className="text-gray-400 font-normal">đến</span>{" "}
                                            {new Date(ticket.saleEnd).toLocaleString("vi-VN")}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex md:flex-col gap-3 justify-center border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6 min-w-30">
                                <button
                                    onClick={() => handleOpenModal(ticket)}
                                    className="py-2.5 px-4 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                                >
                                    <Edit2 className="w-4 h-4" /> Sửa
                                </button>
                                <button
                                    onClick={() => setConfirmDelete({ isOpen: true, ticketId: ticket._id })}
                                    className="py-2.5 px-4 bg-red-50 hover:bg-red-100 text-red-600 font-medium rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                                >
                                    <Trash2 className="w-4 h-4" /> Xoá
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100">
                            <h2 className="text-xl font-bold text-gray-900">
                                {editingTicket ? "Chỉnh sửa hạng vé" : "Tạo hạng vé mới"}
                            </h2>
                            <button
                                onClick={handleCloseModal}
                                className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-500 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto">
                            <form id="ticket-form" onSubmit={handleSaveTicket} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="md:col-span-2">
                                        <Input
                                            label="Tên hạng vé *"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            placeholder="VD: VIP, Standard, Early Bird..."
                                            required
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                                            Mô tả (Tuỳ chọn)
                                        </label>
                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleChange}
                                            rows="2"
                                            className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl outline-none text-sm focus:border-[#1F7A54] transition-colors"
                                            placeholder="Đặc quyền của vé này là gì?"
                                        ></textarea>
                                    </div>

                                    <div>
                                        <Input
                                            label="Giá vé (VNĐ) *"
                                            type="number"
                                            name="price"
                                            value={formData.price}
                                            onChange={handleChange}
                                            placeholder="Nhập 0 nếu miễn phí"
                                            min="0"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Số lượng vé *"
                                            type="number"
                                            name="quantity"
                                            value={formData.quantity}
                                            onChange={handleChange}
                                            placeholder="Tổng số vé bán ra"
                                            min="1"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                                            Loại vé *
                                        </label>
                                        <select
                                            name="type"
                                            value={formData.type}
                                            onChange={handleChange}
                                            className="w-full border border-gray-200 rounded-lg px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#2EB87E]/30 focus:border-[#2EB87E] transition-all bg-gray-50/50"
                                            required
                                        >
                                            <option value="standing">Vé đứng / Tự do (Standing)</option>
                                            <option value="seated">Vé ngồi (Seated - Tự động sinh ghế)</option>
                                        </select>
                                    </div>

                                    <div>
                                        <Input
                                            label="Thời gian mở bán *"
                                            type="datetime-local"
                                            name="saleStart"
                                            value={formData.saleStart}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Thời gian kết thúc bán *"
                                            type="datetime-local"
                                            name="saleEnd"
                                            value={formData.saleEnd}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <Input
                                            label="Mua tối thiểu (vé/đơn)"
                                            type="number"
                                            name="minPerOrder"
                                            value={formData.minPerOrder}
                                            onChange={handleChange}
                                            min="1"
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Mua tối đa (vé/đơn)"
                                            type="number"
                                            name="maxPerOrder"
                                            value={formData.maxPerOrder}
                                            onChange={handleChange}
                                            min="1"
                                        />
                                    </div>
                                </div>
                            </form>
                        </div>

                        <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
                            <Button
                                type="button"
                                onClick={handleCloseModal}
                                className="mt-0 bg-[#2EB87E] hover:bg-[#259767] text-white"
                            >
                                Hủy
                            </Button>
                            <Button
                                form="ticket-form"
                                type="submit"
                                disabled={saving}
                                className="mt-0 bg-[#2EB87E] hover:bg-[#259767] text-white"
                            >
                                {saving ? "Đang lưu..." : "Lưu hạng vé"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={confirmDelete.isOpen}
                onClose={() => setConfirmDelete({ isOpen: false, ticketId: null })}
                onConfirm={handleDeleteTicket}
                title="Xóa hạng vé"
                message="Bạn có chắc chắn muốn xoá hạng vé này không?"
                confirmText="Xóa hạng vé"
            />

            <ConfirmModal
                isOpen={confirmMapping.isOpen}
                onClose={() => setConfirmMapping({ isOpen: false, message: "" })}
                onConfirm={executeSaveMapping}
                title="Cảnh báo chưa gắn vé"
                message={confirmMapping.message}
                confirmText="Tiếp tục"
                isDanger={false}
            />
        </div>
    );
};

export default EventTicketsPage;
