import { useState, useEffect, useCallback, useMemo } from "react";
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
    LayoutTemplate,
    Info,
    Unlock,
} from "lucide-react";
import toast from "react-hot-toast";
import eventService from "../../services/eventService";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import ConfirmModal from "../../components/common/ConfirmModal";
import { Stage, Layer, Rect, Circle, Text as KonvaText, Group } from "react-konva";

const SeatmapPreview = ({ layout, zoneMappings, ticketTypes }) => {
    const [scale, setScale] = useState(0.6);
    const [position, setPosition] = useState({ x: 0, y: 0 });

    const handleWheel = useCallback((e) => {
        e.evt.preventDefault();
        const stage = e.target.getStage();
        const scaleBy = 1.1;
        const oldScale = stage.scaleX();

        const pointer = stage.getPointerPosition();
        if (!pointer) return;

        const mousePointTo = { x: (pointer.x - stage.x()) / oldScale, y: (pointer.y - stage.y()) / oldScale };

        const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
        const clampedScale = Math.max(0.1, Math.min(newScale, 5));

        const newPos = {
            x: pointer.x - mousePointTo.x * clampedScale,
            y: pointer.y - mousePointTo.y * clampedScale,
        };

        stage.scale({ x: clampedScale, y: clampedScale });
        stage.position(newPos);
        stage.batchDraw();

        setScale(clampedScale);
        setPosition(newPos);
    }, []);

    if (!layout || !layout.blocks)
        return (
            <div className="w-full h-75 flex items-center justify-center bg-gray-100 rounded-xl border border-gray-200">
                <span className="text-gray-400">Không có dữ liệu sơ đồ</span>
            </div>
        );

    const { blocks = [], stages = [], texts = [], zones = [], config = {} } = layout;
    const seatSize = config.seatSize || 18;
    const seatSpacing = config.seatSpacing || 8;
    const totalCellSize = seatSize + seatSpacing;

    return (
        <div className="w-full h-100 bg-[#0F172A] rounded-xl border border-gray-700 overflow-hidden shadow-inner cursor-grab active:cursor-grabbing">
            <Stage
                width={window.innerWidth > 0 ? window.innerWidth : 2000}
                height={window.innerHeight > 0 ? window.innerHeight : 2000}
                scaleX={scale}
                scaleY={scale}
                x={position.x}
                y={position.y}
                onWheel={handleWheel}
                onDragEnd={(e) => setPosition({ x: e.target.x(), y: e.target.y() })}
                draggable
            >
                <Layer>
                    {stages.map((s) => (
                        <Group key={s.id} x={Number(s.x) || 0} y={Number(s.y) || 0}>
                            <Rect width={Number(s.width) || 100} height={Number(s.height) || 50} fill="#1E293B" cornerRadius={8} />
                            <KonvaText
                                x={0}
                                y={0}
                                width={Number(s.width) || 100}
                                height={Number(s.height) || 50}
                                text={s.name || (s.text === "STAGE" ? "SÂN KHẤU" : s.text)}
                                fill="#94A3B8"
                                fontSize={24}
                                fontStyle="bold"
                                align="center"
                                verticalAlign="middle"
                            />
                        </Group>
                    ))}
                    {texts.map((t) => (
                        <KonvaText
                            key={t.id}
                            x={Number(t.x) || 0}
                            y={Number(t.y) || 0}
                            text={t.text}
                            fontSize={Number(t.fontSize) || 16}
                            fill={t.color}
                            fontStyle="bold"
                        />
                    ))}
                    {blocks.map((block) => {
                        const elements = [];
                        let hasAnySeat = false;

                        for (let r = 0; r < block.rows; r++) {
                            const rowLabel = String.fromCharCode(65 + r);
                            let hasActiveSeatInRow = false;
                            
                            for (let c = 0; c < block.cols; c++) {
                                const seatId = `${block.id}_${r}_${c}`;
                                const seatData = (block.seats && block.seats[`${r}_${c}`]) || { status: "active" };
                                if (seatData.status !== "active") continue;
                                
                                hasActiveSeatInRow = true;
                                hasAnySeat = true;

                                const zone = zones.find((z) => z.id === seatData.zoneId);
                                const strokeColor = zone ? zone.color : "#cbd5e1";
                                const fill = "#1E293B";
                                elements.push(
                                    <Group key={seatId} x={c * totalCellSize} y={r * totalCellSize}>
                                        <Circle
                                            x={seatSize / 2}
                                            y={seatSize / 2}
                                            radius={seatSize / 2}
                                            fill={fill}
                                            stroke={strokeColor}
                                            strokeWidth={2}
                                        />
                                        <KonvaText
                                            x={0}
                                            y={0}
                                            width={seatSize}
                                            height={seatSize}
                                            text={`${c + 1}`}
                                            fill={strokeColor}
                                            fontSize={Math.max(8, seatSize / 3)}
                                            fontStyle="bold"
                                            align="center"
                                            verticalAlign="middle"
                                        />
                                    </Group>,
                                );
                            }

                            if (hasActiveSeatInRow) {
                                elements.push(
                                    <KonvaText
                                        key={`row-label-${block.id}-${r}`}
                                        x={-30}
                                        y={r * totalCellSize + seatSize / 2}
                                        text={rowLabel}
                                        fill="#9CA3AF"
                                        fontSize={Math.max(10, seatSize / 2.5)}
                                        fontStyle="bold"
                                        verticalAlign="middle"
                                    />
                                );
                            }
                        }

                        let labelNode = null;
                        if (elements.length > 0 && zoneMappings && ticketTypes) {
                            const zoneCounts = {};
                            for (let r = 0; r < block.rows; r++) {
                                for (let c = 0; c < block.cols; c++) {
                                    const seatData = block.seats && block.seats[`${r}_${c}`];
                                    if (seatData && seatData.status === "active" && seatData.zoneId) {
                                        zoneCounts[seatData.zoneId] = (zoneCounts[seatData.zoneId] || 0) + 1;
                                    }
                                }
                            }
                            let primaryZoneId = null;
                            let maxCount = 0;
                            for (const [zId, count] of Object.entries(zoneCounts)) {
                                if (count > maxCount) {
                                    maxCount = count;
                                    primaryZoneId = zId;
                                }
                            }

                            if (primaryZoneId) {
                                const mappedTicketId = zoneMappings[primaryZoneId];
                                if (mappedTicketId) {
                                    const mappedTicket = ticketTypes.find((t) => t._id === mappedTicketId);
                                    if (mappedTicket) {
                                        const blockWidth = block.cols * totalCellSize;
                                        const blockHeight = block.rows * totalCellSize;
                                        labelNode = (
                                            <Group x={0} y={blockHeight / 2 - 20}>
                                                <Rect
                                                    width={blockWidth}
                                                    height={40}
                                                    fill="rgba(0,0,0,0.7)"
                                                    cornerRadius={4}
                                                />
                                                <KonvaText
                                                    width={blockWidth}
                                                    height={40}
                                                    text={mappedTicket.name}
                                                    fill="#fff"
                                                    fontSize={14}
                                                    fontStyle="bold"
                                                    align="center"
                                                    verticalAlign="middle"
                                                />
                                            </Group>
                                        );
                                    }
                                }
                            }
                        }

                        return (
                            <Group key={block.id} x={Number(block.x) || 0} y={Number(block.y) || 0} rotation={Number(block.rotation || 0)}>
                                {hasAnySeat && (
                                    <Rect
                                        key="block_bg"
                                        x={-12}
                                        y={-12}
                                        width={block.cols * totalCellSize + 24}
                                        height={block.rows * totalCellSize + 24}
                                        fill="rgba(255, 255, 255, 0.03)"
                                        cornerRadius={12}
                                    />
                                )}
                                {elements}
                                {labelNode}
                            </Group>
                        );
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
    
    const ticketMappedSeatCounts = useMemo(() => {
        const counts = {};
        Object.entries(zoneMappings).forEach(([zId, tId]) => {
            if (tId) {
                counts[tId] = (counts[tId] || 0) + (zoneSeatCounts[zId] || 0);
            }
        });
        return counts;
    }, [zoneMappings, zoneSeatCounts]);

    const [useCustomSeating, setUseCustomSeating] = useState(false);

    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, ticketId: null });
    const [confirmMapping, setConfirmMapping] = useState({ isOpen: false, message: "" });
    const [showGuideModal, setShowGuideModal] = useState(false);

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
                    (layout.blocks || []).forEach((block) => {
                        Object.values(block.seats || {}).forEach((seat) => {
                            if (seat.status === "active" && seat.zoneId) {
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
                quantity: ticket.totalQuantity !== undefined ? ticket.totalQuantity : ticket.quantity,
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
                totalQuantity: Number(formData.quantity),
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

    const handleUnlockTicket = async (ticketId) => {
        try {
            await eventService.unlockTicketType(eventId, ticketId);
            toast.success("Đã mở khóa hạng vé");
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi mở khóa hạng vé");
        }
    };

    const toggleCustomSeating = async () => {
        try {
            const newValue = !useCustomSeating;
            const payload = { useCustomSeating: newValue };
            if (newValue && !event.seatingLayout) {
                payload.seatingLayout = event.venueId?.seatingLayout;
            }
            await eventService.updateEvent(eventId, payload);
            toast.success(newValue ? "Đã bật sơ đồ tuỳ chỉnh" : "Đã chuyển về sơ đồ mặc định");
            setUseCustomSeating(newValue);
            fetchData();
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
                message: `Có ${unmapped.length} khu vực chưa được gán vé (${unmapped.map((z) => z.name).join(", ")}). Những khu vực này sẽ không bán được vé. Tiếp tục?`,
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

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <div className="space-y-8">
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                            <Ticket className="w-5 h-5 text-blue-500" />
                            Các hạng vé ({ticketTypes.length})
                        </h2>

                        <div className="flex justify-end mb-8">
                            <Button onClick={() => handleOpenModal()} className="flex items-center gap-2 px-10">
                                <Plus className="w-4 h-4" />
                                Thêm hạng vé
                            </Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {ticketTypes.map((ticket) => (
                            <div
                                key={ticket._id}
                                className="relative bg-white rounded-xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] hover:shadow-[0_8px_30px_-4px_rgba(6,81,237,0.15)] transition-all duration-300 flex overflow-hidden group hover:-translate-y-0.5"
                            >
                                <div
                                    className={`w-2 shrink-0 ${ticket.type === "seated" ? "bg-linear-to-b from-cyan-400 to-blue-500" : "bg-linear-to-b from-fuchsia-400 to-purple-500"}`}
                                ></div>
                                <div className="p-4 flex-1 relative bg-white">
                                    <div className="flex justify-between items-start mb-3">
                                        <div>
                                            <h3 className="font-bold text-gray-900 text-lg group-hover:text-blue-600 transition-colors">
                                                {ticket.name}
                                            </h3>
                                            <span
                                                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold mt-1 tracking-wide uppercase ${
                                                    ticket.type === "seated"
                                                        ? "bg-cyan-50 text-cyan-700 border border-cyan-100"
                                                        : "bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-100"
                                                }`}
                                            >
                                                {ticket.type === "seated" ? "Vé Ngồi" : "Vé Đứng"}
                                            </span>
                                            {ticket.status === "locked" && (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold mt-1 tracking-wide uppercase bg-red-50 text-red-700 border border-red-100 ml-2">
                                                    Đã Xoá / Khoá
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex gap-1 bg-gray-50/80 rounded-lg p-1 border border-gray-100/50 backdrop-blur-sm">
                                            {ticket.status !== "locked" ? (
                                                <>
                                                    <button
                                                        onClick={() => handleOpenModal(ticket)}
                                                        className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-white rounded-md transition-all shadow-sm"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => setConfirmDelete({ isOpen: true, ticketId: ticket._id })}
                                                        className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-white rounded-md transition-all shadow-sm"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </>
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs text-gray-400 p-1 font-medium flex items-center">
                                                        Không thể sửa/xoá
                                                    </span>
                                                    <button
                                                        onClick={() => handleUnlockTicket(ticket._id)}
                                                        className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-white rounded-md transition-all shadow-sm"
                                                        title="Mở khóa hạng vé"
                                                    >
                                                        <Unlock className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="relative my-4">
                                        <div className="absolute inset-0 flex items-center">
                                            <div className="w-full border-t border-dashed border-gray-200"></div>
                                        </div>
                                        <div className="absolute -left-6 top-1/2 -translate-y-1/2 w-4 h-4 bg-[#f8fafc] border-r border-gray-200 rounded-full shadow-inner z-10"></div>
                                        <div className="absolute -right-6 top-1/2 -translate-y-1/2 w-4 h-4 bg-[#f8fafc] border-l border-gray-200 rounded-full shadow-inner z-10"></div>
                                    </div>

                                    <div className="space-y-2.5 text-sm">
                                        <div className="flex items-center justify-between">
                                            <span className="flex items-center gap-2 text-gray-500 font-medium">
                                                <Tag className="w-4 h-4" /> Giá vé:
                                            </span>
                                            <span className="font-bold text-gray-900 text-base">
                                                {ticket.price.toLocaleString()}đ
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="flex items-center gap-2 text-gray-500 font-medium">
                                                <Users className="w-4 h-4" /> Số lượng:
                                            </span>
                                            <span className="font-semibold text-gray-900 bg-gray-100 px-2 rounded-md">
                                                {ticket.totalQuantity || ticket.quantity}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="flex items-center gap-2 text-gray-500 font-medium">
                                                <Calendar className="w-4 h-4" /> Mở bán:
                                            </span>
                                            <span className="text-gray-700 font-medium">
                                                {new Date(ticket.saleStart).toLocaleDateString("vi-VN")}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {ticketTypes.length === 0 && (
                            <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed col-span-full">
                                <Ticket className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                                <p className="text-gray-500 font-medium">Chưa có hạng vé nào</p>
                                <button
                                    onClick={() => handleOpenModal()}
                                    className="text-blue-500 text-sm font-medium mt-2"
                                >
                                    + Tạo ngay
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-xl border shadow-sm flex flex-col items-start gap-4">
                        <div className="flex items-center justify-between w-full">
                            <div>
                                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                                    <LayoutTemplate className="w-5 h-5 text-green-500" />
                                    Thiết lập Sơ đồ
                                </h3>
                                <p className="text-sm text-gray-500 mt-1">
                                    Sử dụng sơ đồ mặc định của nhà hát hoặc vẽ lại sơ đồ riêng biệt
                                </p>
                            </div>
                            <label className="flex items-center cursor-pointer">
                                <div className="relative">
                                    <input
                                        type="checkbox"
                                        className="sr-only"
                                        checked={useCustomSeating}
                                        onChange={toggleCustomSeating}
                                    />
                                    <div
                                        className={`block w-14 h-8 rounded-full transition-colors ${useCustomSeating ? "bg-green-500" : "bg-gray-300"}`}
                                    ></div>
                                    <div
                                        className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${useCustomSeating ? "transform translate-x-6" : ""}`}
                                    ></div>
                                </div>
                            </label>
                        </div>

                        {useCustomSeating && (
                            <div className="w-full bg-blue-50 rounded-lg p-4 flex items-center justify-between border border-blue-100">
                                <span className="text-sm text-blue-800 font-medium">
                                    Sơ đồ này là phiên bản độc lập, chỉnh sửa sẽ không ảnh hưởng đến sơ đồ gốc của địa
                                    điểm.
                                </span>
                                <Button
                                    onClick={() => navigate(`/organizer/events/${eventId}/seatmap`)}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    Mở trang Thiết kế Sơ đồ
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
                        <div className="p-4 bg-gray-50 flex justify-between items-center">
                            <h3 className="font-bold text-gray-900">Xem trước Sơ đồ</h3>
                        </div>
                        <div className="p-4 bg-gray-50 border-b">
                            <SeatmapPreview
                                layout={event?.useCustomSeating ? event?.seatingLayout : event?.venueId?.seatingLayout}
                                zoneMappings={zoneMappings}
                                ticketTypes={ticketTypes}
                            />
                        </div>

                        <div className="p-4 bg-gray-50 flex items-center gap-4">
                            <h3 className="font-bold text-gray-900">Gán Hạng vé vào Khu vực Sơ đồ</h3>
                            <button
                                onClick={() => setShowGuideModal(true)}
                                className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors text-sm font-medium rounded-full border border-blue-200"
                            >
                                <Info className="w-4 h-4" />
                                Hướng dẫn sử dụng
                            </button>
                        </div>

                        <div className="p-6 bg-gray-50/50">
                            {venueZones.length === 0 ? (
                                <div className="text-center py-12 bg-white rounded-xl border border-dashed shadow-sm">
                                    <LayoutTemplate className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                    <p className="text-gray-500 font-medium">Sơ đồ hiện tại chưa có khu vực nào.</p>
                                    <p className="text-sm text-gray-400 mt-1">
                                        Vui lòng thiết kế sơ đồ trước khi gán vé.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {venueZones.map((zone) => {
                                        const mappedTicketId = zoneMappings[zone.id];
                                        const mappedTicket = ticketTypes.find((t) => t._id === mappedTicketId);
                                        const seatCount = zoneSeatCounts[zone.id] || 0;

                                        let statusObj = {
                                            text: "Chưa gán",
                                            color: "text-gray-400 bg-gray-100 ring-1 ring-gray-200",
                                        };
                                        let isError = false;
                                        if (mappedTicket) {
                                            const expectedQty = mappedTicket.totalQuantity || mappedTicket.quantity;
                                            if (mappedTicket.type === "seated") {
                                                const totalMapped = ticketMappedSeatCounts[mappedTicketId] || 0;
                                                if (totalMapped === expectedQty) {
                                                    statusObj = {
                                                        text: "Hợp lệ",
                                                        color: "text-green-700 bg-green-50 ring-1 ring-green-200",
                                                    };
                                                } else {
                                                    statusObj = {
                                                        text: `Lệch tổng (${totalMapped}/${expectedQty})`,
                                                        color: "text-red-700 bg-red-50 ring-1 ring-red-200",
                                                    };
                                                    isError = true;
                                                }
                                            } else {
                                                if (seatCount > 0) {
                                                    statusObj = {
                                                        text: "Lỗi: Vé đứng",
                                                        color: "text-red-700 bg-red-50 ring-1 ring-red-200",
                                                    };
                                                    isError = true;
                                                } else {
                                                    statusObj = {
                                                        text: "Hợp lệ",
                                                        color: "text-green-700 bg-green-50 ring-1 ring-green-200",
                                                    };
                                                }
                                            }
                                        }

                                        return (
                                            <div
                                                key={zone.id}
                                                className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden border"
                                            >
                                                <div className="pl-3 flex flex-col h-full gap-4">
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex items-center gap-2">
                                                            <div
                                                                className="w-3 h-3 rounded-full shadow-sm"
                                                                style={{ backgroundColor: zone.color }}
                                                            ></div>
                                                            <span className="font-bold text-gray-900">{zone.name}</span>
                                                        </div>
                                                        <span
                                                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold shadow-sm ${statusObj.color}`}
                                                        >
                                                            {statusObj.text}
                                                        </span>
                                                    </div>

                                                    <div className="flex-1 flex flex-col justify-end gap-3">
                                                        <div className="flex justify-between text-sm">
                                                            <span className="text-gray-500">Số ghế thực tế:</span>
                                                            <span className="font-bold text-gray-900">{seatCount}</span>
                                                        </div>

                                                        <div className="pt-3 border-t border-gray-100">
                                                            <label className="block text-xs font-medium text-gray-500 mb-1.5">
                                                                Gán Hạng vé
                                                            </label>
                                                            <select
                                                                value={zoneMappings[zone.id] || ""}
                                                                onChange={(e) =>
                                                                    setZoneMappings((prev) => ({
                                                                        ...prev,
                                                                        [zone.id]: e.target.value,
                                                                    }))
                                                                }
                                                                className={`w-full border rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-1 transition-shadow cursor-pointer ${
                                                                    isError
                                                                        ? "border-red-300 bg-red-50/30 text-red-900 focus:ring-red-500/50"
                                                                        : "border-gray-200 bg-gray-50 text-gray-900 hover:bg-gray-100 focus:ring-blue-500/50"
                                                                }`}
                                                            >
                                                                <option value="">-- Chọn hạng vé --</option>
                                                                {ticketTypes.map((t) => (
                                                                    <option key={t._id} value={t._id}>
                                                                        {t.name} ({t.totalQuantity || t.quantity} vé)
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="p-4 bg-white flex justify-end">
                            <Button
                                onClick={handleSaveAll}
                                disabled={saving || mappedCount === 0}
                                className="w-auto! mt-0! px-10 bg-green-600 hover:bg-green-700 shadow-md hover:shadow-lg"
                            >
                                {saving ? "Đang lưu..." : "Lưu cấu hình"}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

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
                                        <Input
                                            label="Tên hạng vé *"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            required
                                            placeholder="Ví dụ: VIP, VVIP, GA..."
                                        />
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
                                        <Input
                                            label="Giá vé (VNĐ) *"
                                            name="price"
                                            type="number"
                                            value={formData.price}
                                            onChange={handleChange}
                                            required
                                            min="0"
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Số lượng phát hành *"
                                            name="quantity"
                                            type="number"
                                            value={formData.quantity}
                                            onChange={handleChange}
                                            required
                                            min="1"
                                        />
                                        {editingTicket && (
                                            <div className="mt-2 flex gap-2 text-xs font-medium bg-blue-50/50 p-2 rounded-lg border border-blue-100">
                                                <span className="text-gray-500">
                                                    Đã bán: <strong className="text-blue-600">{editingTicket.ticketsSold || 0}</strong> vé
                                                </span>
                                                <span className="text-gray-300">|</span>
                                                <span className="text-gray-500">
                                                    Còn lại: <strong className="text-green-600">{editingTicket.quantity}</strong> vé
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Loại vé *
                                        </label>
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
                                        <Input
                                            label="Mua tối thiểu/đơn"
                                            name="minPerOrder"
                                            type="number"
                                            value={formData.minPerOrder}
                                            onChange={handleChange}
                                            min="1"
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Mua tối đa/đơn"
                                            name="maxPerOrder"
                                            type="number"
                                            value={formData.maxPerOrder}
                                            onChange={handleChange}
                                            min="1"
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Thời gian bắt đầu bán *"
                                            name="saleStart"
                                            type="datetime-local"
                                            value={formData.saleStart}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Input
                                            label="Thời gian kết thúc bán *"
                                            name="saleEnd"
                                            type="datetime-local"
                                            value={formData.saleEnd}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>
                            </form>
                        </div>

                        <div className="sticky bottom-0 bg-gray-50 border-t px-6 py-4 flex justify-end gap-3 z-10">
                            <Button variant="secondary" onClick={handleCloseModal}>
                                Hủy
                            </Button>
                            <Button type="submit" form="ticket-form" isLoading={saving}>
                                Lưu hạng vé
                            </Button>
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

            {showGuideModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
                    <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
                        <div className="bg-blue-600 px-6 py-4 flex justify-between items-center text-white">
                            <h2 className="text-xl font-bold flex items-center gap-2">
                                <Info className="w-5 h-5" />
                                Hướng dẫn thiết lập
                            </h2>
                            <button onClick={() => setShowGuideModal(false)} className="p-1 hover:bg-white/20 rounded-full transition">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4 text-sm text-gray-700">
                            <p>Để sơ đồ và hạng vé hoạt động chính xác, vui lòng lưu ý:</p>
                            <ul className="list-disc pl-5 space-y-2">
                                <li>
                                    <strong>Số lượng phát hành</strong> của hạng vé phải khớp <strong>tuyệt đối</strong> với tổng số ghế của các khu vực được gán trên sơ đồ.
                                </li>
                                <li>
                                    Việc <strong>thay đổi số lượng phát hành</strong> trên thẻ Hạng vé sẽ <strong>không tự động cập nhật sơ đồ</strong>. Sau khi đổi số lượng, bạn phải chọn lại hạng vé cho khu vực tương ứng ở dưới và bấm <strong className="text-green-600">Lưu cấu hình</strong>.
                                </li>
                                <li>
                                    <strong>Đối với khu vực đã có người mua vé:</strong> Hệ thống sẽ tự động khóa, không cho phép bạn đổi sang Hạng vé khác hoặc gỡ bỏ hạng vé để bảo vệ quyền lợi của khách hàng đã mua trước đó.
                                </li>
                            </ul>
                        </div>
                        <div className="p-4 border-t flex justify-end bg-gray-50">
                            <Button onClick={() => setShowGuideModal(false)} className="bg-blue-600 hover:bg-blue-700 px-8">
                                Đã hiểu
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EventTicketsPage;
