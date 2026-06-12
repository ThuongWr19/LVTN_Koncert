// src/pages/Public/SeatingChartPage.jsx
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, ShoppingCart, Plus, Minus, ZoomIn, ZoomOut, Move } from "lucide-react";
import toast from "react-hot-toast";
import publicService from "../../services/publicService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Button from "../../components/common/Button";

// Dùng lõi Konva để tự build Viewer siêu nhẹ
import { Stage, Layer, Rect, Circle, Text, Group } from "react-konva";

const SeatingChartPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [sections, setSections] = useState([]);
    const [seatingLayout, setSeatingLayout] = useState(null);
    const [loading, setLoading] = useState(true);

    const [selectedSeats, setSelectedSeats] = useState([]);
    const [selectedStanding, setSelectedStanding] = useState({});
    const [activeStandingSection, setActiveStandingSection] = useState(null);

    // Ref cho Canvas để thực hiện tính năng Zoom/Pan
    const stageRef = useRef(null);

    useEffect(() => {
        const fetchChartData = async () => {
            try {
                const res = await publicService.getEventDetail(id);
                console.log(res);

                if (res.data?.success) {
                    const data = res.data.data;
                    setEvent(data.event || data);
                    setTicketTypes(data.ticketTypes || []);
                    setSections(data.sections || []);
                    if (data.event?.venueId?.seatingLayout) {
                        setSeatingLayout(data.event.venueId.seatingLayout);
                    }
                    console.log(data);
                }
            } catch (error) {
                toast.error("Không thể tải cấu hình sơ đồ sân khấu!");
                navigate(`/events/${id}`);
            } finally {
                setLoading(false);
            }
        };
        fetchChartData();
    }, [id, navigate]);

    // --- TÍNH NĂNG ZOOM BẰNG LĂN CHUỘT (SCROLL WHEEL) ---
    const handleWheel = (e) => {
        e.evt.preventDefault();
        const scaleBy = 1.1;
        const stage = stageRef.current;
        const oldScale = stage.scaleX();

        const pointer = stage.getPointerPosition();
        const mousePointTo = { x: (pointer.x - stage.x()) / oldScale, y: (pointer.y - stage.y()) / oldScale };

        const newScale = e.evt.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;

        // Giới hạn mức độ zoom để không bị quá to hoặc quá nhỏ
        if (newScale < 0.3 || newScale > 4) return;

        stage.scale({ x: newScale, y: newScale });
        stage.position({ x: pointer.x - mousePointTo.x * newScale, y: pointer.y - mousePointTo.y * newScale });
    };

    const handleZoom = (direction) => {
        const stage = stageRef.current;
        const oldScale = stage.scaleX();
        const newScale = direction === "in" ? oldScale * 1.2 : oldScale / 1.2;
        if (newScale < 0.3 || newScale > 4) return;
        stage.scale({ x: newScale, y: newScale });
    };

    // --- XỬ LÝ CHỌN VÉ ---
    const handleSeatClick = (seat, section, ticketType) => {
        if (seat.isBooked || seat.status === "sold") {
            toast.error("Ghế này đã có người đặt mua!");
            return;
        }

        const isAlreadySelected = selectedSeats.some((s) => s.id === seat.id);
        if (isAlreadySelected) {
            setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id));
        } else {
            const totalChosen = selectedSeats.length + Object.values(selectedStanding).reduce((a, b) => a + b, 0);
            if (ticketType.maxPerOrder && totalChosen >= ticketType.maxPerOrder) {
                toast.error(`Giới hạn tối đa ${ticketType.maxPerOrder} vé.`);
                return;
            }
            setSelectedSeats((prev) => [
                ...prev,
                {
                    id: seat.id,
                    name: seat.name || seat.label,
                    sectionId: section._id,
                    sectionName: section.name,
                    ticketTypeId: ticketType._id,
                    price: ticketType.price,
                    ticketName: ticketType.name,
                },
            ]);
        }
    };

    const handleStandingSectionClick = (section, ticketType) => {
        setActiveStandingSection({ section, ticketType });
        if (!selectedStanding[section._id]) {
            setSelectedStanding((prev) => ({ ...prev, [section._id]: 1 }));
        }
    };

    const updateStandingQty = (sectionId, delta, ticketType) => {
        const currentQty = selectedStanding[sectionId] || 0;
        const newQty = currentQty + delta;
        if (newQty <= 0) {
            const updated = { ...selectedStanding };
            delete updated[sectionId];
            setSelectedStanding(updated);
            setActiveStandingSection(null);
            return;
        }
        if (ticketType.maxPerOrder && newQty > ticketType.maxPerOrder) {
            toast.error(`Tối đa ${ticketType.maxPerOrder} vé.`);
            return;
        }
        setSelectedStanding((prev) => ({ ...prev, [sectionId]: newQty }));
    };

    // --- TÍNH TIỀN ---
    const totalSeatPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);
    const totalStandingPrice = Object.keys(selectedStanding).reduce((sum, secId) => {
        const sec = sections.find((s) => s._id === secId);
        const ticket = ticketTypes.find((t) => t._id === sec?.ticketTypeId);
        return sum + (selectedStanding[secId] || 0) * (ticket?.price || 0);
    }, 0);

    const totalPrice = totalSeatPrice + totalStandingPrice;
    const totalTicketsCount = selectedSeats.length + Object.values(selectedStanding).reduce((a, b) => a + b, 0);

    const handleConfirmOrder = () => {
        if (totalTicketsCount === 0) {
            toast.error("Vui lòng chọn chỗ ngồi hoặc phân khu!");
            return;
        }
        navigate("/checkout", {
            state: {
                eventId: event._id,
                eventDetails: event,
                selectedSeats,
                selectedStanding,
                totalAmount: totalPrice,
                totalTickets: totalTicketsCount,
            },
        });
    };

    if (loading)
        return (
            <div className="mt-32 flex justify-center">
                <LoadingSpinner />
            </div>
        );

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
                <button
                    onClick={() => navigate(`/events/${id}`)}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-medium transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" /> Quay lại
                </button>
                <h2 className="text-lg font-bold text-gray-800 line-clamp-1">{event?.name} - Chọn vị trí</h2>
                <div className="w-24"></div>
            </div>

            <div className="flex-1 grid grid-cols-1 xl:grid-cols-4 overflow-hidden">
                <div className="xl:col-span-3 p-6 flex flex-col items-center justify-start overflow-hidden relative">
                    {/* Hướng dẫn và Nút điều khiển Zoom cho khách hàng */}
                    <div className="absolute top-6 right-6 z-10 flex flex-col gap-2 bg-white p-2 rounded-xl shadow-md border border-gray-100">
                        <button
                            onClick={() => handleZoom("in")}
                            className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-gray-600"
                            title="Phóng to"
                        >
                            <ZoomIn className="w-5 h-5" />
                        </button>
                        <button
                            onClick={() => handleZoom("out")}
                            className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-gray-600"
                            title="Thu nhỏ"
                        >
                            <ZoomOut className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="w-full max-w-2xl bg-gray-800 text-white text-center py-2.5 rounded-lg font-black tracking-widest text-sm uppercase mb-4 shadow-md z-10">
                        SÂN KHẤU / STAGE
                    </div>

                    {/* VÙNG CANVAS VIEWER CÓ THỂ TƯƠNG TÁC KÉO THẢ (PAN) & ZOOM */}
                    <div className="w-full h-[60vh] bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden relative">
                        <div className="absolute top-4 left-4 text-xs font-medium text-gray-400 flex items-center gap-2 z-10">
                            <Move className="w-4 h-4" /> Kéo chuột để di chuyển bản đồ
                        </div>

                        <Stage
                            ref={stageRef}
                            width={window.innerWidth > 1024 ? window.innerWidth * 0.75 : window.innerWidth}
                            height={600}
                            draggable={true} // Bật tính năng Pan (Kéo rê bản đồ)
                            onWheel={handleWheel} // Bật tính năng Zoom chuột
                            className="cursor-grab active:cursor-grabbing"
                        >
                            <Layer>
                                {seatingLayout?.sections?.map((layoutSection, sIdx) => {
                                    // 1. RENDER CÁC NHÃN DÁN (Ví dụ: Stage/Sân khấu)
                                    if (layoutSection.type === "label") {
                                        return (
                                            <Group
                                                key={layoutSection.id || `label-${sIdx}`}
                                                x={layoutSection.x}
                                                y={layoutSection.y}
                                                rotation={layoutSection.rotation || 0}
                                            >
                                                <Rect
                                                    width={layoutSection.width || 200}
                                                    height={layoutSection.height || 100}
                                                    fill={layoutSection.color || "#2c3e50"}
                                                    cornerRadius={8}
                                                />
                                                <Text
                                                    text={layoutSection.name}
                                                    width={layoutSection.width || 200}
                                                    height={layoutSection.height || 100}
                                                    align="center"
                                                    verticalAlign="middle"
                                                    fontStyle="bold"
                                                    fontSize={20}
                                                    fill="#ffffff"
                                                />
                                            </Group>
                                        );
                                    }

                                    // 2. RENDER KHU VỰC VÀ GHẾ NGỒI
                                    if (layoutSection.type === "section") {
                                        // Khớp khu vực trên bản đồ với khu vực bán vé (dựa vào tên 'name' như VIP, V-VIP)
                                        const mappingSection = sections.find(
                                            (sec) => sec.name === layoutSection.name,
                                        ) || { _id: layoutSection.id, name: layoutSection.name };
                                        const ticketType =
                                            ticketTypes.find((t) => t._id === mappingSection.ticketTypeId) || {};

                                        const isSeated = layoutSection.seats && layoutSection.seats.length > 0;

                                        return (
                                            <Group
                                                key={layoutSection.id || `sec-${sIdx}`}
                                                x={layoutSection.x}
                                                y={layoutSection.y}
                                                rotation={layoutSection.rotation || 0}
                                            >
                                                {/* Tên khu vực */}
                                                <Text
                                                    text={layoutSection.name}
                                                    x={0}
                                                    y={-25}
                                                    fontStyle="bold"
                                                    fontSize={16}
                                                    fill="#374151"
                                                />

                                                {!isSeated ? (
                                                    // VẼ KHU VỰC ĐỨNG (Không có mảng seats)
                                                    <Group>
                                                        <Rect
                                                            width={layoutSection.width || 150}
                                                            height={layoutSection.height || 120}
                                                            cornerRadius={12}
                                                            fill={
                                                                (selectedStanding[mappingSection._id] || 0) > 0
                                                                    ? "rgba(46, 184, 126, 0.15)"
                                                                    : "#F3F4F6"
                                                            }
                                                            stroke={
                                                                (selectedStanding[mappingSection._id] || 0) > 0
                                                                    ? "#2EB87E"
                                                                    : "#D1D5DB"
                                                            }
                                                            strokeWidth={2}
                                                            onClick={() =>
                                                                handleStandingSectionClick(mappingSection, ticketType)
                                                            }
                                                            onTap={() =>
                                                                handleStandingSectionClick(mappingSection, ticketType)
                                                            }
                                                        />
                                                        <Text
                                                            text={ticketType.name || ""}
                                                            x={15}
                                                            y={40}
                                                            fontSize={13}
                                                            fill="#6B7280"
                                                        />
                                                        <Text
                                                            text={
                                                                (selectedStanding[mappingSection._id] || 0) > 0
                                                                    ? `Đã chọn: ${selectedStanding[mappingSection._id]} vé`
                                                                    : "Bấm chọn khu vực này"
                                                            }
                                                            x={15}
                                                            y={65}
                                                            fontSize={14}
                                                            fontStyle={
                                                                (selectedStanding[mappingSection._id] || 0) > 0
                                                                    ? "bold"
                                                                    : "normal"
                                                            }
                                                            fill={
                                                                (selectedStanding[mappingSection._id] || 0) > 0
                                                                    ? "#1F7A54"
                                                                    : "#9CA3AF"
                                                            }
                                                        />
                                                    </Group>
                                                ) : (
                                                    // VẼ CÁC CHẤM GHẾ (Từ mảng seats)
                                                    layoutSection.seats.map((seat) => {
                                                        const seatId = seat.id;
                                                        const isChosen = selectedSeats.some((s) => s.id === seatId);
                                                        // Tạo tên hiển thị (VD: A-1, B-2)
                                                        const seatDisplayName = `${seat.row || ""}${seat.number || ""}`;

                                                        return (
                                                            <Group
                                                                key={seatId}
                                                                x={seat.x}
                                                                y={seat.y}
                                                                onClick={() =>
                                                                    handleSeatClick(
                                                                        { ...seat, id: seatId, name: seatDisplayName },
                                                                        mappingSection,
                                                                        ticketType,
                                                                    )
                                                                }
                                                                onTap={() =>
                                                                    handleSeatClick(
                                                                        { ...seat, id: seatId, name: seatDisplayName },
                                                                        mappingSection,
                                                                        ticketType,
                                                                    )
                                                                }
                                                            >
                                                                <Circle
                                                                    radius={seat.seatSize || 10}
                                                                    fill={
                                                                        seat.isBooked || seat.status === "sold"
                                                                            ? "#D1D5DB"
                                                                            : isChosen
                                                                              ? "#2EB87E"
                                                                              : layoutSection.color || "#3B82F6"
                                                                    }
                                                                    stroke={isChosen ? "#1F7A54" : "transparent"}
                                                                    strokeWidth={2}
                                                                />
                                                                <Text
                                                                    text={String(seat.number || seat.row)}
                                                                    x={-10}
                                                                    y={-5}
                                                                    width={20}
                                                                    align="center"
                                                                    fontSize={10}
                                                                    fill={
                                                                        seat.isBooked || seat.status === "sold"
                                                                            ? "#9CA3AF"
                                                                            : "#ffffff"
                                                                    }
                                                                    fontStyle="bold"
                                                                />
                                                            </Group>
                                                        );
                                                    })
                                                )}
                                            </Group>
                                        );
                                    }
                                    return null;
                                })}
                            </Layer>
                        </Stage>
                    </div>

                    {/* Chú thích màu sắc ghế (Sử dụng div chuẩn HTML) */}
                    <div className="flex gap-6 mt-6 text-sm font-medium text-gray-600 bg-white px-6 py-3 rounded-full border border-gray-200 shadow-sm z-10">
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 rounded-full bg-blue-500"></div> Ghế trống
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 rounded-full bg-[#2EB87E]"></div> Đang chọn
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 rounded-full bg-gray-300"></div> Đã bán
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-4 bg-gray-100 border border-gray-300 rounded"></div> Khu Đứng
                        </div>
                    </div>
                </div>

                {/* THANH BÊN PHẢI: GIỎ HÀNG */}
                <div className="bg-white border-t xl:border-t-0 xl:border-l border-gray-200 p-6 flex flex-col justify-between max-h-[calc(100vh-64px)] sticky top-[64px]">
                    <div>
                        <div className="flex items-center gap-2 pb-4 border-b border-gray-100 mb-6">
                            <ShoppingCart className="w-5 h-5 text-[#1F7A54]" />
                            <h3 className="text-lg font-bold text-gray-900">Danh sách đã chọn</h3>
                        </div>

                        {activeStandingSection && (
                            <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl mb-6 shadow-sm">
                                <p className="text-xs font-bold text-[#1F7A54] uppercase mb-1">Cấu hình khu đứng</p>
                                <p className="font-bold text-gray-800 text-sm mb-3">
                                    {activeStandingSection.section.name}
                                </p>
                                <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-gray-200">
                                    <span className="text-xs text-gray-500">Số lượng:</span>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() =>
                                                updateStandingQty(
                                                    activeStandingSection.section._id,
                                                    -1,
                                                    activeStandingSection.ticketType,
                                                )
                                            }
                                            className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-md"
                                        >
                                            <Minus className="w-3 h-3" />
                                        </button>
                                        <span className="font-bold text-sm text-gray-800 w-4 text-center">
                                            {selectedStanding[activeStandingSection.section._id] || 0}
                                        </span>
                                        <button
                                            onClick={() =>
                                                updateStandingQty(
                                                    activeStandingSection.section._id,
                                                    1,
                                                    activeStandingSection.ticketType,
                                                )
                                            }
                                            className="p-1.5 bg-[#2EB87E]/10 hover:bg-[#2EB87E]/20 rounded-md text-[#1F7A54]"
                                        >
                                            <Plus className="w-3 h-3" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="space-y-3 overflow-y-auto max-h-[40vh] pr-2 custom-scrollbar">
                            {totalTicketsCount === 0 ? (
                                <p className="text-sm text-gray-400 text-center py-10 italic">
                                    Chưa có vị trí nào được chọn
                                </p>
                            ) : (
                                <>
                                    {selectedSeats.map((seat) => (
                                        <div
                                            key={seat.id}
                                            className="p-3 border border-gray-100 rounded-xl bg-gray-50 flex justify-between items-center text-sm"
                                        >
                                            <div>
                                                <p className="font-bold text-gray-800">
                                                    {seat.sectionName} - Ghế {seat.name}
                                                </p>
                                                <p className="text-xs text-gray-500">{seat.ticketName}</p>
                                            </div>
                                            <p className="font-extrabold text-gray-700">
                                                {seat.price.toLocaleString()} đ
                                            </p>
                                        </div>
                                    ))}
                                    {Object.keys(selectedStanding).map((secId) => {
                                        const sec = sections.find((s) => s._id === secId);
                                        const ticket = ticketTypes.find((t) => t._id === sec?.ticketTypeId);
                                        const qty = selectedStanding[secId];
                                        if (!qty) return null;
                                        return (
                                            <div
                                                key={secId}
                                                className="p-3 border border-gray-100 rounded-xl bg-gray-50 flex justify-between items-center text-sm"
                                            >
                                                <div>
                                                    <p className="font-bold text-gray-800">{sec?.name} (Khu đứng)</p>
                                                    <p className="text-xs text-gray-500">Số lượng: x{qty} vé</p>
                                                </div>
                                                <p className="font-extrabold text-gray-700">
                                                    {((ticket?.price || 0) * qty).toLocaleString()} đ
                                                </p>
                                            </div>
                                        );
                                    })}
                                </>
                            )}
                        </div>
                    </div>

                    <div className="border-t border-gray-100 pt-5 mt-4">
                        <div className="flex justify-between items-end mb-5">
                            <span className="text-sm text-gray-500 font-medium">
                                Tạm tính ({totalTicketsCount} vé):
                            </span>
                            <span className="text-2xl font-black text-[#1F7A54]">{totalPrice.toLocaleString()} đ</span>
                        </div>
                        <Button
                            onClick={handleConfirmOrder}
                            disabled={totalTicketsCount === 0}
                            className="w-full bg-[#2EB87E] hover:bg-[#259767] text-white py-3.5 rounded-xl font-bold transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Tiếp tục thanh toán
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SeatingChartPage;
