import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, ShoppingCart, ZoomIn, ZoomOut, Move, X, Info, HelpCircle, Image as ImageIcon } from "lucide-react";
import toast from "react-hot-toast";
import publicService from "../../services/publicService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Button from "../../components/common/Button";
import Modal from "../../components/common/Modal";
import { io } from "socket.io-client";
import { API_BASE_URL } from "../../utils/constants";
import { Stage, Layer, Rect, Circle, Text, Group } from "react-konva";

const SOCKET_URL = API_BASE_URL.replace("/api", "");
const socket = io(SOCKET_URL, { withCredentials: true, autoConnect: false });

const SeatingChartPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { isAuthenticated, user } = useSelector((state) => state.auth);

    const currentUserId = user?.userId || user?._id;
    const currentUserIdRef = useRef(currentUserId);
    useEffect(() => {
        currentUserIdRef.current = currentUserId;
    }, [currentUserId]);

    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [seatingLayout, setSeatingLayout] = useState(null);

    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);

    const [selectedSeats, setSelectedSeats] = useState([]);
    const [standingTickets, setStandingTickets] = useState({});
    const [dbSeats, setDbSeats] = useState({});

    const standingTicketTypes = useMemo(() => {
        return ticketTypes.filter((t) => t.type === "standing" && t.status !== "hidden");
    }, [ticketTypes]);

    const containerRef = useRef(null);
    const [scale, setScale] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isSpaceDown, setIsSpaceDown] = useState(false);
    const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
    const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.code === "Space") {
                e.preventDefault();
                setIsSpaceDown(true);
            }
        };
        const handleKeyUp = (e) => {
            if (e.code === "Space") setIsSpaceDown(false);
        };
        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("keyup", handleKeyUp);
        };
    }, []);

    useEffect(() => {
        document.body.style.backgroundColor = "#0A0E17";
        return () => {
            document.body.style.backgroundColor = "";
        };
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await publicService.getEventDetail(id);
                if (res.data?.success) {
                    const data = res.data.data;
                    setEvent(data.event || data);
                    setTicketTypes(data.ticketTypes || []);

                    const layout = (data.event || data).seatingLayout;
                    if (layout && layout.blocks) {
                        setSeatingLayout(layout);
                    } else {
                        toast.error("Sơ đồ sự kiện không hợp lệ.");
                        navigate(`/events/${id}`);
                    }

                    setSections(data.sections || []);

                    const seatsMap = {};
                    (data.seats || []).forEach((s) => {
                        seatsMap[s.id] = s;
                    });
                    setDbSeats(seatsMap);
                }
            } catch (error) {
                toast.error("Không thể tải thông tin sự kiện!");
                navigate(`/events/${id}`);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id, navigate]);

    useEffect(() => {
        if (user && dbSeats && Object.keys(dbSeats).length > 0 && sections.length > 0 && ticketTypes.length > 0) {
            const recoveredSeats = [];
            Object.values(dbSeats).forEach((s) => {
                if (
                    s.status === "held" &&
                    s.heldBy &&
                    currentUserId &&
                    s.heldBy.toString() === currentUserId.toString()
                ) {
                    const alreadySelected = selectedSeats.find((ss) => ss.seatId === s.id);
                    if (!alreadySelected) {
                        const [blockId, rStr, cStr] = s.id.split("_");

                        const block = seatingLayout?.blocks?.find((b) => b.id === blockId);
                        const seatData = block?.seats[`${rStr}_${cStr}`];
                        const zoneId = seatData?.zoneId;

                        const section = sections.find((sec) => sec.zoneId === zoneId);
                        let ticketType = null;
                        if (section?.ticketTypeId) {
                            const ttId = section.ticketTypeId?._id?.toString() || section.ticketTypeId?.toString();
                            ticketType = ticketTypes.find((tt) => tt._id?.toString() === ttId || tt._id === ttId);
                        }
                        if (ticketType) {
                            recoveredSeats.push({
                                seatId: s.id,
                                dbSeatId: s._id,
                                ticketTypeId: ticketType._id,
                                price: ticketType.price,
                                name: ticketType.name,
                                blockId,
                                row: rStr,
                                col: cStr,
                                sectionName: section ? section.name : null,
                            });
                        }
                    }
                }
            });

            if (recoveredSeats.length > 0) {
                setSelectedSeats((prev) => {
                    const newSeats = [...prev];
                    let added = 0;
                    recoveredSeats.forEach((rs) => {
                        if (!newSeats.find((ss) => ss.seatId === rs.seatId)) {
                            newSeats.push(rs);
                            added++;
                        }
                    });
                    if (added > 0) {
                        toast.success(`Đã khôi phục ${added} ghế đang chọn dở dang.`, { duration: 3000 });
                    }
                    return newSeats;
                });
            }
        }
    }, [user, dbSeats, sections, ticketTypes, seatingLayout, currentUserId, selectedSeats]);

    useEffect(() => {
        socket.connect();

        socket.on("seat_status_changed", (data) => {
            if (data.eventId === id) {
                setDbSeats((prev) => ({
                    ...prev,
                    [data.seatId]: {
                        ...prev[data.seatId],
                        status: data.status,
                        ...(data.heldBy !== undefined ? { heldBy: data.heldBy } : {}),
                    },
                }));

                if (
                    data.status !== "held" ||
                    (data.heldBy &&
                        currentUserIdRef.current &&
                        data.heldBy.toString() !== currentUserIdRef.current.toString())
                ) {
                    setSelectedSeats((prev) => prev.filter((s) => s.seatId !== data.seatId));
                }
            }
        });

        socket.on("force_refresh_seats", async (data) => {
            if (data.eventId === id) {
                try {
                    const res = await publicService.getEventDetail(id);
                    if (res.data?.success) {
                        const seatsMap = {};
                        (res.data.data.seats || []).forEach((s) => {
                            seatsMap[s.id] = s;
                        });
                        setDbSeats(seatsMap);
                        setSelectedSeats((prev) => {
                            let hasRemoved = false;
                            const newSelected = prev.filter((seat) => {
                                const refreshed = seatsMap[seat.seatId];
                                if (
                                    !refreshed ||
                                    refreshed.status !== "held" ||
                                    (refreshed.heldBy &&
                                        currentUserIdRef.current &&
                                        refreshed.heldBy.toString() !== currentUserIdRef.current.toString())
                                ) {
                                    hasRemoved = true;
                                    return false;
                                }
                                return true;
                            });
                            if (hasRemoved) {
                                toast.error("Một số ghế trong giỏ hàng đã hết thời gian giữ và bị huỷ!", {
                                    duration: 4000,
                                });
                            }
                            return newSelected;
                        });
                    }
                } catch (error) {
                    console.error("Error refreshing seats:", error);
                }
            }
        });

        socket.on("hold_success", (data) => {
            setDbSeats((prev) => ({
                ...prev,
                [data.seatId]: { ...prev[data.seatId], status: "held", heldBy: data.heldBy },
            }));
        });

        socket.on("hold_failed", (data) => {
            setSelectedSeats((prev) => prev.filter((s) => s.seatId !== data.seatId));
            toast.error(data.message || "Không thể giữ ghế. Vui lòng thử ghế khác.", { duration: 3000 });
        });

        return () => {
            socket.off("seat_status_changed");
            socket.off("force_refresh_seats");
            socket.off("hold_success");
            socket.off("hold_failed");
        };
    }, [id]);

    const getTicketTypeForZone = (zoneId) => {
        const section = sections.find((sec) => sec.zoneId === zoneId);
        if (!section?.ticketTypeId) return null;
        const ttId = section.ticketTypeId?._id?.toString() || section.ticketTypeId?.toString();
        return ticketTypes.find((tt) => tt._id?.toString() === ttId || tt._id === ttId) || null;
    };

    const handleWheel = (e) => {
        e.evt.preventDefault();
        const stage = e.target.getStage();
        const scaleBy = 1.1;
        const oldScale = stage.scaleX();

        const pointer = stage.getPointerPosition();
        const mousePointTo = { x: (pointer.x - stage.x()) / oldScale, y: (pointer.y - stage.y()) / oldScale };

        const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
        const clampedScale = Math.max(0.2, Math.min(newScale, 5));

        const newPos = { 
            x: pointer.x - mousePointTo.x * clampedScale, 
            y: pointer.y - mousePointTo.y * clampedScale 
        };
        
        // Cập nhật node trực tiếp để zoom mượt tức thì mà không cần đợi React render
        stage.scale({ x: clampedScale, y: clampedScale });
        stage.position(newPos);
        stage.batchDraw();

        setScale(clampedScale);
        setPosition(newPos);
    };

    const handleSeatClick = (seatId, blockId, r, c) => {
        if (!isAuthenticated) {
            toast.error("Vui lòng đăng nhập để chọn ghế!");
            navigate("/signin", { state: { from: location.pathname } });
            return;
        }

        const block = seatingLayout.blocks.find((b) => b.id === blockId);
        const seatData = block?.seats[`${r}_${c}`];
        if (!seatData || seatData.status !== "active" || !seatData.zoneId) return;

        const dbSeat = dbSeats[seatId];
        if (!dbSeat) return;

        const seatStatus = dbSeat.status || "available";
        const isReservedByMe =
            seatStatus === "held" &&
            dbSeat.heldBy &&
            currentUserId &&
            dbSeat.heldBy.toString() === currentUserId.toString();

        if (seatStatus !== "available" && !isReservedByMe) {
            if (seatStatus === "held") {
                toast.error("Ghế này đang được người khác giữ. Vui lòng chọn ghế khác.", { duration: 2500 });
            } else if (seatStatus === "sold" || seatStatus === "locked") {
                toast.error("Ghế này đã được bán.", { duration: 2000 });
            } else {
                toast.error("Ghế này không có sẵn để mua.", { duration: 2000 });
            }
            return;
        }

        const isCurrentlySelected = selectedSeats.some((s) => s.seatId === seatId);

        if (isCurrentlySelected || isReservedByMe) {
            setSelectedSeats((prev) => prev.filter((s) => s.seatId !== seatId));
            if (isReservedByMe) {
                socket.emit("release_seat", { eventId: id, seatId, dbSeatId: dbSeat._id, userId: currentUserId });
            }
        } else {
            const ticketType = getTicketTypeForZone(seatData.zoneId);
            if (!ticketType) {
                toast.error("Ghế này chưa được cấu hình hạng vé.");
                return;
            }

            const now = new Date();
            if (ticketType.saleStart && new Date(ticketType.saleStart) > now) {
                toast.error("Hạng vé này chưa mở bán.");
                return;
            }
            if (ticketType.saleEnd && new Date(ticketType.saleEnd) < now) {
                toast.error("Hạng vé này đã kết thúc mở bán.");
                return;
            }

            const maxAllowed = ticketType.maxPerOrder || 10;
            if (selectedSeats.length >= maxAllowed) {
                toast.error(`Hạng vé "${ticketType.name}" chỉ cho phép chọn tối đa ${maxAllowed} ghế mỗi lần mua.`);
                return;
            }

            setSelectedSeats((prev) => [
                ...prev,
                {
                    seatId,
                    dbSeatId: dbSeat._id,
                    ticketTypeId: ticketType._id,
                    price: ticketType.price,
                    name: ticketType.name,
                    blockId,
                    row: r,
                    col: c,
                    sectionName: sections.find((sec) => sec.zoneId === seatData.zoneId)?.name || "",
                },
            ]);

            socket.emit("hold_seat", { eventId: id, seatId, dbSeatId: dbSeat._id, userId: currentUserId });
        }
    };

    const handleCheckout = () => {
        const selectedStandingTickets = Object.entries(standingTickets)
            .filter(([_, qty]) => qty > 0)
            .map(([ttId, qty]) => {
                const tt = ticketTypes.find((t) => t._id === ttId);
                return { ticketTypeId: ttId, name: tt.name, price: tt.price, quantity: qty };
            });

        if (selectedSeats.length === 0 && selectedStandingTickets.length === 0) {
            toast.error("Vui lòng chọn ít nhất 1 vé!");
            return;
        }

        const seatedTotal = selectedSeats.reduce((sum, s) => sum + s.price, 0);
        const standingTotal = selectedStandingTickets.reduce((sum, s) => sum + s.price * s.quantity, 0);

        navigate(`/checkout`, {
            state: { eventId: event._id, selectedSeats, selectedStandingTickets, totalAmount: seatedTotal + standingTotal },
        });
    };

    const standingTotal = Object.entries(standingTickets).reduce((sum, [ttId, qty]) => {
        const tt = ticketTypes.find((t) => t._id === ttId);
        return sum + (tt ? tt.price * qty : 0);
    }, 0);
    const seatedTotal = selectedSeats.reduce((sum, s) => sum + s.price, 0);
    const grandTotal = seatedTotal + standingTotal;
    const totalSelectedTickets = selectedSeats.length + Object.values(standingTickets).reduce((a, b) => a + b, 0);

    const hasOrphanSeats = useMemo(() => {
        const affectedRows = {};
        for (const seat of selectedSeats) {
            affectedRows[`${seat.blockId}_${seat.row}`] = true;
        }

        for (const key of Object.keys(affectedRows)) {
            const [blockId, rowStr] = key.split("_");
            const r = parseInt(rowStr, 10);

            const block = seatingLayout?.blocks?.find((b) => b.id === blockId);
            if (!block) continue;

            let rowString = "";
            for (let c = 0; c < block.cols; c++) {
                const seatData = block.seats[`${r}_${c}`];
                if (!seatData || seatData.status !== "active" || !seatData.zoneId) {
                    continue;
                }

                const checkSeatId = `${blockId}_${r}_${c}`;
                const isSelected = selectedSeats.some((s) => s.seatId === checkSeatId);

                const dbSeat = dbSeats[checkSeatId];
                const isOccupiedDb = dbSeat && dbSeat.status !== "available";

                if (isSelected || isOccupiedDb) {
                    rowString += "1";
                } else {
                    rowString += "0";
                }
            }

            if (rowString.includes("101") || rowString.startsWith("01") || rowString.endsWith("10")) {
                return true;
            }
        }
        return false;
    }, [selectedSeats, seatingLayout, dbSeats]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-[#0A0E17]">
                <LoadingSpinner />
            </div>
        );
    }

    const { blocks = [], stages = [], texts = [], zones = [], config = {} } = event.seatingLayout || {};
    const seatSize = config.seatSize || 18;
    const seatSpacing = config.seatSpacing || 8;
    const totalCellSize = seatSize + seatSpacing;

    const renderBlocks = () => {
        return blocks.map((block) => {
            const elements = [];
            let blockZoneColor = null;

            for (let r = 0; r < block.rows; r++) {
                const rowLabel = String.fromCharCode(65 + r);
                let hasActiveSeat = false;
                for (let c = 0; c < block.cols; c++) {
                    const seatData = block.seats[`${r}_${c}`];
                    if (seatData && seatData.status === "active") {
                        if (getTicketTypeForZone(seatData.zoneId)) {
                            hasActiveSeat = true;
                            break;
                        }
                    }
                }

                if (hasActiveSeat) {
                    elements.push(
                        <Text
                            key={`row-label-${block.id}-${r}`}
                            x={-30}
                            y={r * totalCellSize + seatSize / 2}
                            text={rowLabel}
                            fill="#9CA3AF"
                            fontSize={Math.max(10, seatSize / 2.5)}
                            fontStyle="bold"
                            align="right"
                            verticalAlign="middle"
                            offsetY={seatSize / 4}
                            listening={false}
                        />,
                    );
                }

                for (let c = 0; c < block.cols; c++) {
                    const seatId = `${block.id}_${r}_${c}`;
                    const seatData = block.seats[`${r}_${c}`] || { status: "active" };
                    if (seatData.status !== "active") continue;

                    const dbSeat = dbSeats[seatId];
                    if (!dbSeat) continue;

                    const zone = zones.find((z) => z.id === seatData.zoneId);
                    if (zone && !blockZoneColor) {
                        blockZoneColor = zone.color;
                    }
                    const seatStatus = dbSeat.status || "available";
                    const isSelected = selectedSeats.some((s) => s.seatId === seatId);
                    const isHeldByMe =
                        seatStatus === "held" &&
                        dbSeat.heldBy &&
                        currentUserId &&
                        dbSeat.heldBy.toString() === currentUserId.toString();

                    const zoneColor = zone ? zone.color : "#6B7280";
                    let fill, stroke, textColor;
                    let strokeWidth = 1.5;
                    let opacity = 1;
                    let cursor = "pointer";

                    if (isSelected || isHeldByMe) {
                        fill = "#2EB87E";
                        stroke = "#2EB87E";
                        textColor = "#ffffff";
                        strokeWidth = 2;
                    } else if (seatStatus === "sold" || seatStatus === "locked" || seatStatus === "reserved") {
                        fill = "#ef4444";
                        stroke = "#ef4444";
                        textColor = "#ffffff";
                        opacity = 0.6;
                        cursor = "not-allowed";
                    } else if (seatStatus === "held") {
                        fill = "#f59e0b";
                        stroke = "#f59e0b";
                        textColor = "#ffffff";
                        opacity = 0.7;
                        cursor = "not-allowed";
                    } else if (seatStatus === "unavailable") {
                        fill = "#374151";
                        stroke = "#374151";
                        textColor = "#9CA3AF";
                        opacity = 0.5;
                        cursor = "not-allowed";
                    } else {
                        fill = "#ffffff";
                        stroke = "#000000";
                        textColor = "#000000";
                    }

                    // Hover is handled directly in onMouseEnter/onMouseLeave to avoid React re-renders

                    elements.push(
                        <Group
                            key={seatId}
                            x={c * totalCellSize}
                            y={r * totalCellSize}
                            onClick={() => handleSeatClick(seatId, block.id, r, c)}
                            onTap={() => handleSeatClick(seatId, block.id, r, c)}
                            onMouseEnter={(e) => {
                                const container = e.target.getStage().container();
                                container.style.cursor = cursor;
                                if (seatStatus === "available" && !isSelected && !isHeldByMe) {
                                    const circle = e.currentTarget.findOne('Circle');
                                    if (circle) {
                                        circle.fill("#f3f4f6");
                                        circle.strokeWidth(2);
                                        circle.getLayer().batchDraw();
                                    }
                                }
                            }}
                            onMouseLeave={(e) => {
                                const container = e.target.getStage().container();
                                container.style.cursor = "default";
                                if (seatStatus === "available" && !isSelected && !isHeldByMe) {
                                    const circle = e.currentTarget.findOne('Circle');
                                    if (circle) {
                                        circle.fill(fill);
                                        circle.strokeWidth(strokeWidth);
                                        circle.getLayer().batchDraw();
                                    }
                                }
                            }}
                        >
                            <Circle
                                x={seatSize / 2}
                                y={seatSize / 2}
                                radius={seatSize / 2}
                                fill={fill}
                                stroke={stroke}
                                strokeWidth={strokeWidth}
                                opacity={opacity}
                            />
                            <Text
                                x={0}
                                y={0}
                                width={seatSize}
                                height={seatSize}
                                text={`${c + 1}`}
                                fill={textColor}
                                fontSize={Math.max(8, seatSize / 3)}
                                fontStyle="bold"
                                align="center"
                                verticalAlign="middle"
                                listening={false}
                            />
                        </Group>,
                    );
                }
            }

            return (
                <Group key={block.id} x={block.x} y={block.y}>
                    {blockZoneColor && (
                        <Rect
                            x={-seatSpacing / 2}
                            y={-seatSpacing / 2}
                            width={block.cols * totalCellSize}
                            height={block.rows * totalCellSize}
                            fill={blockZoneColor}
                            opacity={0.3}
                            cornerRadius={8}
                        />
                    )}
                    {elements}
                </Group>
            );
        });
    };

    return (
        <div className="flex flex-col md:flex-row h-dvh bg-[#0A0E17] text-white overflow-hidden relative">
            <div className="flex-1 min-w-0 min-h-0 relative overflow-hidden" ref={containerRef}>
                <div className="absolute top-4 left-4 z-10 flex gap-2">
                    <button
                        onClick={() => navigate(`/events/${id}`)}
                        className="bg-[#1E293B]/80 backdrop-blur-md hover:bg-[#1E293B] text-white p-3 rounded-xl transition-all shadow-lg border border-white/10"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => setIsGuideModalOpen(true)}
                        className="bg-[#1F7A54] hover:bg-[#165a3d] text-white p-3 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 font-semibold border border-white/10"
                        title="Hướng dẫn đặt vé"
                    >
                        <HelpCircle className="w-5 h-5" /> <span className="hidden sm:inline text-sm">Hướng dẫn</span>
                    </button>
                    {(event?.seatmapImage || event?.imageUrl) && (
                        <button
                            onClick={() => setIsImageModalOpen(true)}
                            className="bg-[#3B82F6] hover:bg-[#2563EB] text-white p-3 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 font-semibold border border-white/10"
                            title="Sơ đồ tham khảo"
                        >
                            <ImageIcon className="w-5 h-5" /> <span className="hidden sm:inline text-sm">Sơ đồ ảnh</span>
                        </button>
                    )}
                    <div className="bg-[#1E293B]/80 backdrop-blur-md flex items-center rounded-xl overflow-hidden shadow-lg border border-white/10">
                        <button
                            onClick={() => setScale(scale * 1.2)}
                            className="p-3 hover:bg-white/10 transition-colors"
                        >
                            <ZoomIn className="w-5 h-5" />
                        </button>
                        <div className="w-px h-6 bg-white/20"></div>
                        <button
                            onClick={() => setScale(scale / 1.2)}
                            className="p-3 hover:bg-white/10 transition-colors"
                        >
                            <ZoomOut className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                <div className="absolute top-4 right-4 z-10 hidden md:flex items-center gap-2 bg-[#1E293B]/80 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 shadow-lg">
                    <Move className="w-4 h-4 text-gray-400" />
                    <span className="text-sm font-medium text-gray-300">
                        Giữ <kbd className="bg-gray-700 px-2 py-0.5 rounded text-white mx-1 font-sans">Space</kbd> hoặc
                        chuột giữa để kéo thả bản đồ
                    </span>
                </div>

                {seatingLayout ? (
                    <Stage
                        width={window.innerWidth}
                        height={window.innerHeight}
                        scaleX={scale}
                        scaleY={scale}
                        x={position.x}
                        y={position.y}
                        onWheel={handleWheel}
                        draggable={isSpaceDown || window.innerWidth <= 768}
                        onDragEnd={(e) => setPosition({ x: e.target.x(), y: e.target.y() })}
                    >
                        <Layer>
                            {stages.map((s) => (
                                <Group key={s.id} x={s.x} y={s.y}>
                                    <Rect width={s.width} height={s.height} fill="#1E293B" cornerRadius={8} />
                                    <Text
                                        text={s.text === "STAGE" ? "SÂN KHẤU" : s.text}
                                        width={s.width}
                                        height={s.height}
                                        align="center"
                                        verticalAlign="middle"
                                        fill="#94A3B8"
                                        fontSize={24}
                                        fontStyle="bold"
                                    />
                                </Group>
                            ))}
                            {texts.map((t) => (
                                <Text
                                    key={t.id}
                                    x={t.x}
                                    y={t.y}
                                    text={t.text}
                                    fontSize={t.fontSize}
                                    fill={t.color}
                                    fontStyle="bold"
                                />
                            ))}
                            {renderBlocks()}
                        </Layer>
                    </Stage>
                ) : (
                    <div className="flex h-full items-center justify-center">
                        <div className="text-center bg-[#1E293B] p-8 rounded-2xl border border-white/10 max-w-sm">
                            <Info className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                            <h3 className="text-xl font-bold text-white mb-2">Sơ đồ đang cập nhật</h3>
                            <p className="text-gray-400">
                                Sự kiện này chưa có sơ đồ ghế cụ thể hoặc đang trong quá trình thiết lập.
                            </p>
                            <Button onClick={() => navigate(`/events/${id}`)} className="mt-6 w-full">
                                Quay lại sự kiện
                            </Button>
                        </div>
                    </div>
                )}

                <div className="absolute bottom-22 md:bottom-4 left-4 z-10 bg-[#1E293B]/90 backdrop-blur-md p-3 md:p-4 rounded-xl border border-white/10 shadow-lg text-xs md:text-sm flex flex-col gap-2 md:gap-3 max-w-[calc(100vw-32px)] overflow-x-auto">
                    <h4 className="font-bold text-gray-200 border-b border-white/10 pb-1 md:pb-2">Chú giải</h4>
                    <div className="flex gap-3 md:gap-4 w-max">
                        <div className="space-y-1.5 md:space-y-2">
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 md:w-4 md:h-4 rounded-full bg-white border-2 border-black"></div>
                                <span className="text-gray-300">Có thể chọn</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 md:w-4 md:h-4 rounded-full bg-[#2EB87E]"></div>
                                <span className="text-gray-300">Đang chọn</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 md:w-4 md:h-4 rounded-full bg-[#f59e0b] opacity-70"></div>
                                <span className="text-gray-300">Đang giữ</span>
                            </div>
                        </div>
                        <div className="space-y-1.5 md:space-y-2">
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 md:w-4 md:h-4 rounded-full bg-[#ef4444] opacity-60"></div>
                                <span className="text-gray-300">Đã bán</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 md:w-4 md:h-4 rounded-full bg-[#374151] opacity-50"></div>
                                <span className="text-gray-300">Không bán</span>
                            </div>
                        </div>
                        {zones && zones.length > 0 && (
                            <div className="space-y-1.5 md:space-y-2 border-l border-white/10 pl-3 md:pl-4 ml-1">
                                <span className="text-gray-400 text-xs uppercase font-bold block mb-1">Khu vực</span>
                                {zones.filter((zone) => getTicketTypeForZone(zone.id)).map((zone) => (
                                    <div key={zone.id} className="flex items-center gap-2">
                                        <div
                                            className="w-3 h-3 md:w-4 md:h-4 rounded-full"
                                            style={{ backgroundColor: zone.color }}
                                        ></div>
                                        <span className="text-gray-300 truncate max-w-20" title={zone.name}>
                                            {zone.name}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0F172A] border-t border-white/10 p-4 flex items-center justify-between z-40 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] min-h-20">
                <div
                    className="flex-1 cursor-pointer min-w-0 flex flex-col justify-center"
                    onClick={() => setIsMobileCartOpen(true)}
                >
                    <div className="flex items-center gap-1.5 mb-1">
                        <ShoppingCart className="w-4 h-4 text-[#2EB87E]" />
                        <span className="font-bold text-white text-sm whitespace-nowrap">
                            {totalSelectedTickets} vé
                        </span>
                        <div className="w-1 h-1 bg-gray-500 rounded-full mx-1"></div>
                        <span className="text-gray-300 font-medium text-xs whitespace-nowrap hover:text-white transition-colors">
                            Chi tiết
                        </span>
                    </div>
                    <div className="text-[#2EB87E] font-bold text-lg truncate leading-none">
                        {grandTotal.toLocaleString()}đ
                    </div>
                </div>
                <button
                    onClick={handleCheckout}
                    disabled={totalSelectedTickets === 0}
                    className="h-12 px-6 text-base font-bold bg-[#2EB87E] hover:bg-[#259a69] text-white rounded-xl shadow-lg border-0 whitespace-nowrap ml-3 transition-colors disabled:opacity-50"
                >
                    Tiếp tục
                </button>
            </div>

            <div
                className={`md:hidden fixed inset-0 bg-black/60 z-40 transition-opacity duration-300 ${isMobileCartOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                onClick={() => setIsMobileCartOpen(false)}
            />

            <div
                className={`
                fixed inset-x-0 bottom-0 z-50 flex flex-col bg-[#0F172A] shadow-2xl transition-transform duration-300 transform rounded-t-3xl border-t border-white/10 h-full
                ${isMobileCartOpen ? "translate-y-0" : "translate-y-full"}
                md:static md:translate-y-0 md:w-95 md:h-full md:rounded-none md:border-l md:border-t-0 md:border-white/10 md:z-20
            `}
            >
                <div
                    className="md:hidden flex justify-center pt-3 pb-1 cursor-pointer"
                    onClick={() => setIsMobileCartOpen(false)}
                >
                    <div className="w-12 h-1.5 bg-gray-600 rounded-full"></div>
                </div>

                <div className="p-5 md:p-6 pt-2 md:pt-6 border-b border-white/10 bg-[#1E293B]/50 flex justify-between items-center shrink-0">
                    <div>
                        <h2 className="text-xl font-bold text-white mb-1 line-clamp-1">{event?.name}</h2>
                        <p className="text-gray-400 text-sm line-clamp-1">{event?.venueId?.name}</p>
                    </div>
                    <button
                        onClick={() => setIsMobileCartOpen(false)}
                        className="md:hidden w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                    <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-2">
                        <h3 className="font-bold text-gray-200 flex items-center gap-2">
                            <ShoppingCart className="w-5 h-5 text-[#2EB87E]" />
                            Giỏ hàng ({totalSelectedTickets})
                        </h3>
                    </div>

                    {standingTicketTypes.length > 0 && (
                        <div className="mb-6 space-y-3 border-b border-white/10 pb-6">
                            <h4 className="font-semibold text-gray-300 text-sm">Vé Tự Do / Đứng</h4>
                            {standingTicketTypes.map((tt) => {
                                const currentQty = standingTickets[tt._id] || 0;
                                return (
                                    <div
                                        key={tt._id}
                                        className="bg-[#1E293B] border border-white/5 p-4 rounded-xl flex justify-between items-center group"
                                    >
                                        <div className="flex-1">
                                            <p className="font-bold text-white">{tt.name}</p>
                                            <p className="text-[#2EB87E] font-semibold text-sm">
                                                {(tt.price || 0).toLocaleString()}đ
                                            </p>
                                            {tt.maxPerOrder && (
                                                <p className="text-gray-500 text-xs mt-0.5">
                                                    Tối đa {tt.maxPerOrder} vé
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3 bg-[#0F172A] rounded-lg p-1 border border-white/5">
                                            <button
                                                className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 rounded-md transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                                                onClick={() =>
                                                    setStandingTickets((prev) => ({
                                                        ...prev,
                                                        [tt._id]: Math.max(0, currentQty - 1),
                                                    }))
                                                }
                                                disabled={currentQty === 0}
                                            >
                                                -
                                            </button>
                                            <span className="w-4 text-center font-semibold text-white text-sm">
                                                {currentQty}
                                            </span>
                                            <button
                                                className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 rounded-md transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                                                onClick={() =>
                                                    setStandingTickets((prev) => ({
                                                        ...prev,
                                                        [tt._id]: tt.maxPerOrder
                                                            ? Math.min(tt.maxPerOrder, currentQty + 1)
                                                            : currentQty + 1,
                                                    }))
                                                }
                                                disabled={tt.maxPerOrder && currentQty >= tt.maxPerOrder}
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {selectedSeats.length > 0 && (
                        <h4 className="font-semibold text-gray-300 text-sm mb-3">Ghế đã chọn</h4>
                    )}

                    {totalSelectedTickets === 0 ? (
                        <div className="text-center py-10">
                            <div className="w-16 h-16 bg-[#1E293B] rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5">
                                <ShoppingCart className="w-8 h-8 text-gray-600" />
                            </div>
                            <p className="text-gray-500 font-medium">Chưa có vé nào được chọn</p>
                            <p className="text-gray-600 text-sm mt-1">Vui lòng thêm vé để tiếp tục</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {selectedSeats.map((seat) => {
                                const rowNum = parseInt(seat.row, 10);
                                const colNum = parseInt(seat.col, 10);
                                const seatLabel =
                                    !isNaN(rowNum) && !isNaN(colNum)
                                        ? `${String.fromCharCode(65 + rowNum)}${colNum + 1}`
                                        : seat.seatId;
                                return (
                                    <div
                                        key={seat.seatId}
                                        className="bg-[#1E293B] border border-white/5 p-4 rounded-xl flex justify-between items-center group hover:border-white/20 transition-colors"
                                    >
                                        <div>
                                            <p className="font-bold text-white text-lg flex items-center gap-2">
                                                Ghế {seatLabel}
                                                {seat.sectionName && (
                                                    <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                                                        {seat.sectionName}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-gray-400 text-sm mt-1">{seat.name}</p>
                                            <p className="text-[#2EB87E] font-semibold mt-1">
                                                {(seat.price || 0).toLocaleString()}đ
                                            </p>
                                        </div>
                                        <button
                                            onClick={() =>
                                                handleSeatClick(
                                                    seat.seatId,
                                                    seat.blockId,
                                                    parseInt(seat.row, 10),
                                                    parseInt(seat.col, 10),
                                                )
                                            }
                                            className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                                            title="Bỏ chọn"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="p-5 md:p-6 bg-[#1E293B] border-t border-white/10 mt-auto shrink-0">
                    <div className="flex justify-between items-end mb-4">
                        <span className="text-gray-400 font-medium">Tổng tiền</span>
                        <span className="text-2xl font-bold text-white">{grandTotal.toLocaleString()}đ</span>
                    </div>

                    {hasOrphanSeats && (
                        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-2">
                            <Info className="w-5 h-5 shrink-0 mt-0.5" />
                            <p>
                                Không thể để trống 1 ghế đơn độc. Vui lòng chọn liền kề hoặc không để lại ghế trống liền
                                kề
                            </p>
                        </div>
                    )}

                    <Button
                        onClick={handleCheckout}
                        disabled={totalSelectedTickets === 0 || hasOrphanSeats}
                        className="w-full h-12 text-lg font-bold bg-[#2EB87E] hover:bg-[#259a69] text-white shadow-[0_0_20px_rgba(46,184,126,0.3)] hover:shadow-[0_0_25px_rgba(46,184,126,0.5)] transition-all disabled:opacity-50 disabled:shadow-none border-0"
                    >
                        Thanh toán ngay
                    </Button>
                </div>
            </div>
            {/* Guide Modal */}
            <Modal
                isOpen={isGuideModalOpen}
                onClose={() => setIsGuideModalOpen(false)}
                title="Hướng dẫn đặt vé trực tuyến"
                icon={HelpCircle}
                iconColor="text-blue-500"
                footer={
                    <button
                        onClick={() => setIsGuideModalOpen(false)}
                        className="px-6 py-2.5 bg-[#1F7A54] hover:bg-[#165a3d] text-white font-bold rounded-xl w-full sm:w-auto transition-colors shadow-sm"
                    >
                        Đã hiểu
                    </button>
                }
            >
                <div className="space-y-5 p-4 md:p-6 text-gray-700 bg-white">
                    <div className="flex gap-4 items-start">
                        <div className="bg-blue-100 text-blue-600 font-bold w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                            1
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-900 mb-1">Chọn ghế hoặc khu vực</h4>
                            <p className="text-sm">
                                Bạn có thể phóng to sơ đồ (dùng nút <strong>+</strong> / <strong>-</strong>, hoặc cuộn
                                chuột) và bấm vào các ghế trống (màu trắng viền đen) để chọn vé có chỗ ngồi.
                            </p>
                        </div>
                    </div>
                    <div className="flex gap-4 items-start">
                        <div className="bg-blue-100 text-blue-600 font-bold w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                            2
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-900 mb-1">Vé khu vực đứng (Standing)</h4>
                            <p className="text-sm">
                                Với vé đứng không có ghế cố định, bạn có thể thêm số lượng ở bảng phía bên phải bằng nút{" "}
                                <strong>+</strong> / <strong>-</strong>.
                            </p>
                        </div>
                    </div>
                    <div className="flex gap-4 items-start">
                        <div className="bg-blue-100 text-blue-600 font-bold w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                            3
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-900 mb-1">Tiến hành thanh toán</h4>
                            <p className="text-sm">
                                Sau khi chọn xong, kiểm tra lại số tiền ở góc dưới (hoặc trên bảng bên phải) và nhấn nút{" "}
                                <strong>Tiếp tục</strong> để chuyển sang bước thanh toán. Thời gian giữ ghế tối đa cho
                                mỗi phiên giao dịch thường là 10 phút.
                            </p>
                        </div>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={isImageModalOpen}
                onClose={() => setIsImageModalOpen(false)}
                title="Sơ đồ sân khấu tham khảo"
                size="4xl"
            >
                <div className="p-2 md:p-4 bg-white overflow-y-auto max-h-[70vh]">
                    <img 
                        src={event?.seatmapImage || event?.imageUrl} 
                        alt="Sơ đồ sân khấu" 
                        className="w-full h-auto object-contain rounded-lg"
                    />
                </div>
            </Modal>
        </div>
    );
};

export default SeatingChartPage;
