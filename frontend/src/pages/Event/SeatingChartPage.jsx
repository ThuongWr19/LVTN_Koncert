import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, ShoppingCart, ZoomIn, ZoomOut, Move, X, Info } from "lucide-react";
import toast from "react-hot-toast";
import publicService from "../../services/publicService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Button from "../../components/common/Button";
import { io } from "socket.io-client";
import { API_BASE_URL } from "../../utils/constants";

const SOCKET_URL = API_BASE_URL.replace("/api", "");
const socket = io(SOCKET_URL, { withCredentials: true, autoConnect: false });

const SeatingChartPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { isAuthenticated, user } = useSelector((state) => state.auth);

    const [event, setEvent] = useState(null);
    const [ticketTypes, setTicketTypes] = useState([]);
    const [seatingLayout, setSeatingLayout] = useState(null);

    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);

    const [selectedSeats, setSelectedSeats] = useState([]);
    const [hoveredSeat, setHoveredSeat] = useState(null);
    const [dbSeats, setDbSeats] = useState({});

    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const [scale, setScale] = useState(1);
    const [offsetX, setOffsetX] = useState(0);
    const [offsetY, setOffsetY] = useState(0);
    const [isPanning, setIsPanning] = useState(false);
    const [panStart, setPanStart] = useState({ x: 0, y: 0 });
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        const container = containerRef.current;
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

                    const layout = data.event?.venueId?.seatingLayout;
                    if (layout && layout.rows && layout.columns) {
                        const seatSize = Math.max(layout.seatSize || 50, 50);
                        setSeatingLayout({ ...layout, seatSize });
                        const totalCellSize = seatSize + (layout.seatGap || 6);
                        setCanvasSize({
                            width: layout.columns * totalCellSize + (layout.seatGap || 6),
                            height: layout.rows * totalCellSize + (layout.seatGap || 6),
                        });
                    }

                    const sectionsData = (data.sections || []).map((s) => ({
                        ...s,
                        rows: s.rows || [],
                        cols: s.cols || [],
                    }));
                    setSections(sectionsData);

                    const seatsMap = {};
                    const recoveredSeats = [];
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

    // Phục hồi ghế khi user hoặc dbSeats đã sẵn sàng
    useEffect(() => {
        if (user && dbSeats && Object.keys(dbSeats).length > 0 && sections.length > 0 && ticketTypes.length > 0) {
            const recoveredSeats = [];
            Object.values(dbSeats).forEach((s) => {
                if (s.status === "held" && s.heldBy?.toString() === user._id?.toString()) {
                    const alreadySelected = selectedSeats.find((ss) => ss.seatId === s.id);
                    if (!alreadySelected) {
                        const [r, c] = s.id.split("_");
                        const row = parseInt(r);
                        const col = parseInt(c);
                        const section = sections.find((sec) => sec.rows.includes(row) && sec.cols.includes(col));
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
                                row,
                                col,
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
    }, [user, dbSeats, sections, ticketTypes]);

    useEffect(() => {
        socket.connect();

        socket.on("seat_status_changed", (data) => {
            if (data.eventId === id) {
                setDbSeats((prev) => ({ ...prev, [data.seatId]: { ...prev[data.seatId], status: data.status } }));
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
                                const newStatus = seatsMap[seat.seatId]?.status;
                                if (newStatus === "available") {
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
            toast.success(`Giữ ghế thành công! Bạn có 10 phút để thanh toán.`, { duration: 2000 });
            setDbSeats((prev) => ({ ...prev, [data.seatId]: { ...prev[data.seatId], status: "held" } }));
        });

        socket.on("hold_failed", (data) => {
            setSelectedSeats((prev) => prev.filter((s) => s.seatId !== data.seatId));
            toast.error(data.message, { duration: 3000 });
        });

        return () => {
            socket.off("seat_status_changed");
            socket.off("hold_success");
            socket.off("hold_failed");
            socket.disconnect();
        };
    }, [id]);

    const getSectionForSeat = useCallback(
        (row, col) => {
            return sections.find((sec) => sec.rows.includes(row) && sec.cols.includes(col));
        },
        [sections],
    );

    const getTicketTypeForSeat = (row, col) => {
        const section = getSectionForSeat(row, col);
        if (!section?.ticketTypeId) return null;
        const ttId = section.ticketTypeId?._id?.toString() || section.ticketTypeId?.toString();
        return ticketTypes.find((tt) => tt._id?.toString() === ttId || tt._id === ttId) || null;
    };

    const getOrphanSeatsCausedByMe = useCallback(() => {
        const causedOrphans = [];
        const mySeatIds = selectedSeats.map((s) => s.seatId);

        sections.forEach((section) => {
            const { rows, cols } = section;
            const sortedCols = [...cols].sort((a, b) => a - b);
            const { reservedSeats = [], disabledSeats = [] } = seatingLayout || {};

            for (const row of rows) {
                let rowString = "";
                let colMap = [];
                for (const c of sortedCols) {
                    const sId = `${row}_${c}`;
                    const dbSeat = dbSeats[sId];
                    if (!dbSeat) {
                        rowString += "x"; // non-existent
                        colMap.push(null);
                        continue;
                    }

                    const isSelectedByMe = mySeatIds.includes(sId);
                    const seatStatus = dbSeat.status || "available";

                    const isOccupied =
                        isSelectedByMe ||
                        seatStatus === "sold" ||
                        seatStatus === "held" ||
                        seatStatus === "reserved" ||
                        seatStatus === "unavailable" ||
                        disabledSeats.includes(sId) ||
                        reservedSeats.includes(sId);

                    rowString += isOccupied ? "1" : "0";
                    colMap.push(sId);
                }

                // Find orphans
                for (let i = 0; i < rowString.length; i++) {
                    if (rowString[i] === "0") {
                        const leftIsBoundaryOrOccupied =
                            i === 0 || rowString[i - 1] === "1" || rowString[i - 1] === "x";
                        const rightIsBoundaryOrOccupied =
                            i === rowString.length - 1 || rowString[i + 1] === "1" || rowString[i + 1] === "x";

                        if (leftIsBoundaryOrOccupied && rightIsBoundaryOrOccupied) {
                            const orphanSeatId = colMap[i];
                            if (orphanSeatId) {
                                // Check if this orphan is adjacent to any of MY selected seats
                                const leftSeatId = i > 0 ? colMap[i - 1] : null;
                                const rightSeatId = i < rowString.length - 1 ? colMap[i + 1] : null;

                                if (
                                    (leftSeatId && mySeatIds.includes(leftSeatId)) ||
                                    (rightSeatId && mySeatIds.includes(rightSeatId))
                                ) {
                                    causedOrphans.push(orphanSeatId);
                                }
                            }
                        }
                    }
                }
            }
        });
        return causedOrphans;
    }, [selectedSeats, dbSeats, sections, seatingLayout]);

    const drawSeatmap = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !seatingLayout) return;
        const ctx = canvas.getContext("2d");
        const { rows, columns, seatSize, seatGap, reservedSeats = [], disabledSeats = [] } = seatingLayout;
        const w = canvasSize.width;
        const h = canvasSize.height;
        canvas.width = w;
        canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = false;

        sections.forEach((section) => {
            const { rows: sRows, cols: sCols, color } = section;
            for (const row of sRows) {
                for (const col of sCols) {
                    const x = col * (seatSize + seatGap) + seatGap;
                    const y = row * (seatSize + seatGap) + seatGap;
                    ctx.fillStyle = color + "30";
                    ctx.fillRect(x, y, seatSize, seatSize);
                    ctx.strokeStyle = color + "60";
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x, y, seatSize, seatSize);
                }
            }

            if (sRows.length > 0 && sCols.length > 0) {
                const minRow = Math.min(...sRows);
                const minCol = Math.min(...sCols);
                const x = minCol * (seatSize + seatGap) + seatGap;
                const y = minRow * (seatSize + seatGap) + seatGap;
                ctx.font = `bold ${Math.max(9, seatSize / 4.5)}px Arial`;

                const ttId = section.ticketTypeId?._id?.toString() || section.ticketTypeId?.toString();
                const ticketType = ticketTypes.find((tt) => tt._id?.toString() === ttId || tt._id === ttId);
                const labelText = ticketType ? `${ticketType.name} - ${section.name}` : section.name;

                const tw = ctx.measureText(labelText).width + 6;
                ctx.fillStyle = color + "CC";
                ctx.fillRect(x, y - 15, tw, 15);
                ctx.fillStyle = "#ffffff";
                ctx.textAlign = "left";
                ctx.textBaseline = "middle";
                ctx.fillText(labelText, x + 3, y - 7.5);
            }
        });

        const orphans = getOrphanSeatsCausedByMe();

        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < columns; col++) {
                const seatId = `${row}_${col}`;
                const x = col * (seatSize + seatGap) + seatGap;
                const y = row * (seatSize + seatGap) + seatGap;
                const isSelected = selectedSeats.some((s) => s.seatId === seatId);
                const isOrphan = orphans.includes(seatId);
                const section = getSectionForSeat(row, col);
                const hasSection = !!section;

                const dbSeat = dbSeats[seatId];
                const seatStatus = dbSeat?.status || "available";
                const isSold = seatStatus === "sold";
                const isHeld = seatStatus === "held" || seatStatus === "reserved";

                const isReserved = reservedSeats.includes(seatId);
                const isDisabled = disabledSeats.includes(seatId) || seatStatus === "unavailable";

                let isUnavailableTime = false;
                const ticketType = getTicketTypeForSeat(row, col);
                if (ticketType) {
                    const now = new Date();
                    if (ticketType.saleStart && new Date(ticketType.saleStart) > now) isUnavailableTime = true;
                    if (ticketType.saleEnd && new Date(ticketType.saleEnd) < now) isUnavailableTime = true;
                }

                let bgColor, textColor;
                if (isSelected) {
                    bgColor = "#2EB87E";
                    textColor = "#fff";
                } else if (isReserved || isSold) {
                    bgColor = "#ef4444";
                    textColor = "#fff";
                } else if (isHeld) {
                    bgColor = "#f59e0b";
                    textColor = "#fff";
                } else if (isDisabled || isUnavailableTime) {
                    bgColor = "#374151";
                    textColor = "#6b7280";
                } else if (hasSection) {
                    bgColor = section.color + "CC";
                    textColor = "#fff";
                } else {
                    bgColor = "#1f2937";
                    textColor = "#374151";
                }

                ctx.lineWidth = isSelected || isOrphan ? 2 : 1;
                ctx.fillStyle = bgColor;
                ctx.fillRect(x, y, seatSize, seatSize);
                ctx.strokeStyle = isOrphan
                    ? "#ef4444"
                    : isSelected
                      ? "#ffffff"
                      : hasSection && !isReserved && !isSold && !isHeld && !isDisabled
                        ? section.color
                        : "#ffffff10";
                ctx.strokeRect(x, y, seatSize, seatSize);

                if (hasSection || isReserved || isSold || isHeld || isDisabled) {
                    ctx.fillStyle = textColor;
                    ctx.font = `${Math.max(8, seatSize / 3.5)}px Arial`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(`${String.fromCharCode(65 + row)}${col + 1}`, x + seatSize / 2, y + seatSize / 2);
                }

                if (isSelected) {
                    ctx.fillStyle = "#ffffff";
                    ctx.beginPath();
                    ctx.arc(x + seatSize - 6, y + 6, 4, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }, [
        seatingLayout,
        canvasSize,
        selectedSeats,
        sections,
        dbSeats,
        getSectionForSeat,
        ticketTypes,
        getOrphanSeatsCausedByMe,
        getTicketTypeForSeat,
    ]);

    useEffect(() => {
        if (seatingLayout) drawSeatmap();
    }, [drawSeatmap, seatingLayout]);

    const getSeatFromClick = (clientX, clientY) => {
        if (!seatingLayout || !containerRef.current) return null;

        const containerRect = containerRef.current.getBoundingClientRect();
        const canvasX = (clientX - containerRect.left - offsetX) / scale;
        const canvasY = (clientY - containerRect.top - offsetY) / scale;

        if (canvasX < 0 || canvasY < 0) return null;

        const { rows, columns, seatSize, seatGap } = seatingLayout;
        const totalCellSize = seatSize + seatGap;
        const col = Math.floor(canvasX / totalCellSize);
        const row = Math.floor(canvasY / totalCellSize);
        if (row >= 0 && row < rows && col >= 0 && col < columns) {
            const cellX = col * totalCellSize + seatGap;
            const cellY = row * totalCellSize + seatGap;
            if (canvasX >= cellX && canvasX <= cellX + seatSize && canvasY >= cellY && canvasY <= cellY + seatSize) {
                return { row, col, id: `${row}_${col}` };
            }
        }
        return null;
    };

    const handleCanvasClick = (e) => {
        if (!isAuthenticated) {
            toast.error("Vui lòng đăng nhập để chọn ghế và đặt vé!");
            navigate("/signin", { state: { redirect: location.pathname } });
            return;
        }

        const seat = getSeatFromClick(e.clientX, e.clientY);
        if (!seat) return;
        const { row, col, id } = seat;
        const { reservedSeats = [], disabledSeats = [] } = seatingLayout;

        const dbSeat = dbSeats[id];
        if (!dbSeat) {
            toast.error("Ghế này chưa được mở bán !");
            return;
        }
        const seatStatus = dbSeat?.status || "available";

        const isSelected = selectedSeats.some((s) => s.seatId === id);

        if (reservedSeats.includes(id) || seatStatus === "sold") {
            toast.error("Ghế này đã có người mua!");
            return;
        }
        if (!isSelected && (seatStatus === "held" || seatStatus === "reserved")) {
            toast.error("Ghế này đang được giữ!");
            return;
        }
        if (disabledSeats.includes(id) || seatStatus === "unavailable") {
            toast.error("Ghế này không thể đặt!");
            return;
        }

        const ticketType = getTicketTypeForSeat(row, col);
        if (!ticketType) {
            toast.error("Ghế này không thuộc khu vực bán vé nào!");
            return;
        }

        const now = new Date();
        if (ticketType.saleStart && new Date(ticketType.saleStart) > now) {
            toast.error(
                `Hạng vé "${ticketType.name}" chưa đến thời gian mở bán (bắt đầu từ ${new Date(ticketType.saleStart).toLocaleString("vi-VN")}).`,
            );
            return;
        }
        if (ticketType.saleEnd && new Date(ticketType.saleEnd) < now) {
            toast.error(
                `Hạng vé "${ticketType.name}" đã kết thúc mở bán vào lúc ${new Date(ticketType.saleEnd).toLocaleString("vi-VN")}.`,
            );
            return;
        }

        const section = getSectionForSeat(row, col);

        if (isSelected) {
            setSelectedSeats((prev) => prev.filter((s) => s.seatId !== id));
            socket.emit("release_seat", { seatId: id, eventId: event._id, dbSeatId: dbSeat?._id });
        } else {
            const totalChosen = selectedSeats.length;
            if (ticketType.maxPerOrder && totalChosen >= ticketType.maxPerOrder) {
                toast.error(`Giới hạn tối đa ${ticketType.maxPerOrder} vé.`);
                return;
            }

            setSelectedSeats((prev) => [
                ...prev,
                {
                    seatId: id,
                    dbSeatId: dbSeat?._id,
                    ticketTypeId: ticketType._id,
                    price: ticketType.price,
                    name: ticketType.name,
                    row,
                    col,
                    sectionName: section ? section.name : null,
                },
            ]);
            socket.emit("hold_seat", {
                seatId: id,
                eventId: event._id,
                dbSeatId: dbSeat?._id,
                userId: user?.userId || user?._id,
            });
        }
    };

    const handleCanvasMouseMove = (e) => {
        if (isPanning) {
            setOffsetX(e.clientX - panStart.x);
            setOffsetY(e.clientY - panStart.y);
            return;
        }
        const seat = getSeatFromClick(e.clientX, e.clientY);
        if (seat) {
            const tt = getTicketTypeForSeat(seat.row, seat.col);
            setHoveredSeat(tt ? { ...seat, ticketType: tt } : null);
        } else {
            setHoveredSeat(null);
        }
    };

    const handleMouseDown = (e) => {
        if (e.button === 0) {
            setIsPanning(true);
            setPanStart({ x: e.clientX - offsetX, y: e.clientY - offsetY });
        }
    };
    const handleMouseUp = () => setIsPanning(false);
    const handleZoom = (dir) => {
        const newScale = dir === "in" ? scale * 1.2 : scale / 1.2;
        if (newScale < 0.3 || newScale > 4) return;
        setScale(newScale);
    };

    const totalPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

    const handleConfirmOrder = () => {
        if (selectedSeats.length === 0) {
            toast.error("Vui lòng chọn chỗ ngồi!");
            return;
        }

        const orphans = getOrphanSeatsCausedByMe();
        if (orphans.length > 0) {
            toast.error("Bạn đang để lại khoảng trống 1 ghế. Vui lòng chọn thêm để lấp khoảng trống!");
            return;
        }

        if (socket.connected) {
            socket.emit("confirm_checkout");
        }

        navigate("/checkout", {
            state: {
                eventId: event._id,
                eventDetails: event,
                selectedSeats,
                totalAmount: totalPrice,
                totalTickets: selectedSeats.length,
            },
        });
    };

    if (loading)
        return (
            <div className="mt-32 flex justify-center">
                <LoadingSpinner />
            </div>
        );

    const hasSeatMap = seatingLayout?.rows && seatingLayout?.columns;

    const sectionLegend = sections
        .map((sec) => {
            const ttId = sec.ticketTypeId?._id?.toString() || sec.ticketTypeId?.toString();
            const ticket = ticketTypes.find((t) => t._id?.toString() === ttId || t._id === ttId);
            return { ...sec, ticket };
        })
        .filter((s) => s.ticket);

    const orphans = getOrphanSeatsCausedByMe();

    return (
        <div className="min-h-screen bg-[#0A0E17] flex flex-col font-sans text-gray-100">
            <div className="bg-[#0A0E17] border-b border-white/10 px-4 md:px-8 py-3.5 flex items-center justify-between sticky top-0 z-40">
                <button
                    onClick={() => navigate(`/events/${id}`)}
                    className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-full text-white font-bold"
                >
                    <ArrowLeft className="w-4 h-4" /> Trở về
                </button>
                <div className="flex flex-col items-center">
                    <h2 className="text-base md:text-lg font-black text-white line-clamp-1">{event?.name}</h2>
                    <p className="text-[10px] md:text-xs font-bold text-[#2EB87E] uppercase">Bước 1: Chọn vị trí</p>
                </div>
                <div className="w-24"></div>
            </div>

            <div className="flex-1 grid grid-cols-1 xl:grid-cols-4 overflow-hidden">
                <div className="xl:col-span-3 p-4 md:p-6 flex flex-col items-center justify-start overflow-hidden relative">
                    <div className="w-full h-[75vh] bg-[#0F1523] rounded-4xl border border-white/5 shadow-2xl overflow-hidden relative flex flex-col items-center">
                        <div
                            className="absolute inset-0 opacity-10 pointer-events-none"
                            style={{
                                backgroundImage: "radial-gradient(rgba(255,255,255,0.3) 1px, transparent 1px)",
                                backgroundSize: "24px 24px",
                            }}
                        />
                        <div className="absolute top-4 right-4 z-20 flex flex-col gap-2 bg-[#1A2234]/80 backdrop-blur-md p-1.5 rounded-2xl border border-white/10">
                            <button onClick={() => handleZoom("in")} className="p-2.5 hover:bg-white/10 rounded-xl">
                                <ZoomIn />
                            </button>
                            <button onClick={() => handleZoom("out")} className="p-2.5 hover:bg-white/10 rounded-xl">
                                <ZoomOut />
                            </button>
                        </div>
                        <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-[#1A2234]/80 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10 text-xs font-bold">
                            <Move className="w-4 h-4 text-[#2EB87E]" /> Kéo thả để di chuyển
                        </div>
                        <div className="mt-8 w-full max-w-xl bg-linear-to-b from-[#2EB87E]/20 to-transparent text-[#2EB87E] text-center py-4 rounded-b-3xl font-black tracking-[0.3em] text-xs md:text-sm border-t-2 border-[#2EB87E]">
                            SÂN KHẤU / STAGE
                        </div>
                        <div className="flex-1 w-full relative flex justify-center items-center">
                            {hasSeatMap ? (
                                <div
                                    ref={containerRef}
                                    className="relative overflow-hidden w-full h-full"
                                    onMouseDown={handleMouseDown}
                                    onMouseMove={handleCanvasMouseMove}
                                    onMouseUp={handleMouseUp}
                                    onClick={handleCanvasClick}
                                    style={{ cursor: isPanning ? "grabbing" : "grab" }}
                                >
                                    <div
                                        style={{
                                            transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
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
                                            }}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className="text-gray-400 text-center p-8">Sự kiện này chưa có sơ đồ ghế ngồi.</div>
                            )}
                        </div>
                        {hoveredSeat && (
                            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 bg-[#1A2234] border border-white/20 rounded-xl px-4 py-2.5 text-sm shadow-xl pointer-events-none">
                                <p className="font-bold text-white">
                                    Ghế{" "}
                                    <span className="text-[#2EB87E]">
                                        {String.fromCharCode(65 + hoveredSeat.row)}
                                        {hoveredSeat.col + 1}
                                    </span>
                                </p>
                                <p className="text-gray-300 text-xs mt-0.5">
                                    {hoveredSeat.ticketType.name} —{" "}
                                    <span className="text-[#2EB87E] font-bold">
                                        {hoveredSeat.ticketType.price.toLocaleString()}đ
                                    </span>
                                </p>
                            </div>
                        )}
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-wrap justify-center gap-3 md:gap-5 text-[10px] md:text-xs font-bold text-gray-300 bg-[#1A2234]/90 backdrop-blur-xl px-5 md:px-6 py-3 rounded-2xl shadow-2xl border border-white/10 z-20 max-w-[90%]">
                            {sectionLegend.map((sec) => (
                                <div key={sec._id || sec.name} className="flex items-center gap-1.5">
                                    <div
                                        className="w-3.5 h-3.5 rounded-sm shadow"
                                        style={{ backgroundColor: sec.color }}
                                    ></div>
                                    {sec.ticket.name} - {sec.name} ({sec.ticket.price.toLocaleString()}đ)
                                </div>
                            ))}
                            <div className="flex items-center gap-1.5">
                                <div className="w-3.5 h-3.5 rounded-sm bg-[#2EB87E] border border-white"></div> Đang
                                chọn
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-3.5 h-3.5 rounded-sm bg-[#ef4444]"></div> Đã bán
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-3.5 h-3.5 rounded-sm bg-[#f59e0b]"></div> Đang giữ
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-3.5 h-3.5 rounded-sm bg-[#374151] border border-white/10"></div> Không
                                bán
                            </div>
                        </div>
                    </div>
                </div>
                <div className="bg-[#0A0E17] border-t xl:border-t-0 xl:border-l border-white/10 p-6 md:p-8 flex flex-col justify-between h-[calc(100vh-73px)] sticky top-18.25 shadow-2xl z-30">
                    <div className="flex-1 overflow-hidden flex flex-col">
                        <div className="flex items-center justify-between pb-5 border-b border-white/10 mb-6">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-[#2EB87E]/20 border border-[#2EB87E]/30 rounded-full flex items-center justify-center">
                                    <ShoppingCart className="w-5 h-5 text-[#2EB87E]" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-white">Giỏ hàng</h3>
                                    <p className="text-[11px] uppercase text-gray-400">
                                        Đã chọn {selectedSeats.length} vé
                                    </p>
                                </div>
                            </div>
                            {selectedSeats.length > 0 && (
                                <button
                                    onClick={() => {
                                        selectedSeats.forEach((s) => {
                                            socket.emit("release_seat", {
                                                seatId: s.seatId,
                                                eventId: event._id,
                                                dbSeatId: s.dbSeatId,
                                            });
                                        });
                                        setSelectedSeats([]);
                                    }}
                                    className="text-xs text-gray-400 hover:text-red-400 flex items-center gap-1"
                                >
                                    <X className="w-3 h-3" /> Xóa tất cả
                                </button>
                            )}
                        </div>
                        {sectionLegend.length > 0 && selectedSeats.length === 0 && (
                            <div className="mb-5 space-y-2">
                                <p className="text-xs text-gray-400 font-bold uppercase mb-2 flex items-center gap-1">
                                    <Info className="w-3 h-3" /> Hạng vé
                                </p>
                                {sectionLegend.map((sec) => (
                                    <div
                                        key={sec._id || sec.name}
                                        className="flex items-center gap-2.5 p-2.5 bg-[#1A2234] rounded-xl border border-white/5"
                                    >
                                        <div
                                            className="w-3 h-3 rounded-full shrink-0"
                                            style={{ backgroundColor: sec.color }}
                                        ></div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold text-white">
                                                {sec.ticket.name} - {sec.name}
                                            </p>
                                            <p className="text-[10px] text-gray-400">
                                                {sec.rows.length * sec.cols.length} ghế
                                            </p>
                                        </div>
                                        <p className="text-[#2EB87E] font-bold text-sm">
                                            {sec.ticket.price.toLocaleString()}đ
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className="flex-1 overflow-y-auto space-y-3 pb-4">
                            {selectedSeats.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center p-6">
                                    <div className="w-16 h-16 bg-[#1A2234] border border-white/5 rounded-full flex items-center justify-center mb-4">
                                        <ShoppingCart className="w-8 h-8 text-gray-600" />
                                    </div>
                                    <p className="text-sm font-bold text-gray-500">Chưa có vị trí nào được chọn</p>
                                    <p className="text-xs text-gray-600 mt-1">Click vào ghế trên sơ đồ để chọn</p>
                                </div>
                            ) : (
                                selectedSeats.map((seat) => (
                                    <div
                                        key={seat.seatId}
                                        className="p-4 border border-white/10 rounded-2xl bg-[#1A2234] shadow-sm hover:border-white/20 transition-all flex justify-between items-center group"
                                    >
                                        <div>
                                            <p className="font-bold text-white text-sm">
                                                Ghế{" "}
                                                <span className="text-[#2EB87E]">{`${String.fromCharCode(65 + seat.row)}${seat.col + 1}`}</span>
                                            </p>
                                            <p className="text-[10px] font-bold text-gray-300 mt-1.5 bg-white/5 inline-block px-2 py-0.5 rounded-md">
                                                {seat.name}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <p className="font-black text-white group-hover:text-[#2EB87E] transition-colors">
                                                {seat.price.toLocaleString()} đ
                                            </p>
                                            <button
                                                onClick={() => {
                                                    setSelectedSeats((prev) =>
                                                        prev.filter((s) => s.seatId !== seat.seatId),
                                                    );
                                                    socket.emit("release_seat", {
                                                        seatId: seat.seatId,
                                                        eventId: event._id,
                                                        dbSeatId: seat.dbSeatId,
                                                    });
                                                }}
                                                className="text-gray-500 hover:text-red-400"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    <div className="border-t border-white/10 pt-6 mt-2">
                        <div className="flex flex-col gap-1 mb-6">
                            <span className="text-xs text-gray-400 font-bold uppercase">Tổng thanh toán</span>
                            <span className="text-3xl font-black text-[#2EB87E]">
                                {totalPrice.toLocaleString()} <span className="text-xl">đ</span>
                            </span>
                        </div>
                        {orphans.length > 0 && (
                            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex gap-2 text-red-400">
                                <Info className="w-5 h-5 shrink-0" />
                                <p className="text-xs">
                                    Ghế bạn chọn đang để lại ghế trống lẻ loi (viền đỏ). Vui lòng chọn thêm để lấp
                                    khoảng trống.
                                </p>
                            </div>
                        )}
                        <Button
                            onClick={handleConfirmOrder}
                            disabled={selectedSeats.length === 0 || orphans.length > 0}
                            className="w-full bg-linear-to-r from-[#2EB87E] to-[#1F7A54] hover:from-[#34D399] hover:to-[#259767] text-white py-4 rounded-xl font-bold text-base transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                        >
                            Thanh toán ngay
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SeatingChartPage;
