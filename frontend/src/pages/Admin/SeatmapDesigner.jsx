import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Save,
    PlusSquare,
    Type,
    BoxSelect,
    Eraser,
    MousePointer2,
    Hand,
    MonitorPlay,
    Plus,
} from "lucide-react";
import { Stage, Layer, Rect, Circle, Text, Group, Transformer } from "react-konva";
import axios from "../../services/axiosInstance";
import toast from "react-hot-toast";

const ToolBtn = ({ icon: Icon, tool, active, set, title }) => (
    <button
        title={title}
        onClick={() => set(tool)}
        className={`p-3 rounded-xl transition-all ${
            active === tool
                ? "bg-[#2EB87E] text-white shadow-lg shadow-[#2EB87E]/30"
                : "bg-[#1E293B] text-gray-400 hover:bg-gray-700 hover:text-white"
        }`}
    >
        <Icon className="w-5 h-5" />
    </button>
);

const config = { seatSize: 18, seatSpacing: 8 };

const SeatmapDesigner = () => {
    const { venueId } = useParams();
    const navigate = useNavigate();

    const [venueName, setVenueName] = useState("");
    const [loading, setLoading] = useState(true);

    const [activeTool, setActiveTool] = useState("pointer"); // pointer, pan, lasso, erase
    const [isSpaceDown, setIsSpaceDown] = useState(false);

    const containerRef = useRef(null);
    const [canvasSize, setCanvasSize] = useState({ width: window.innerWidth - 384, height: window.innerHeight });

    const [blocks, setBlocks] = useState([]);
    const [stages, setStages] = useState([]);
    const [texts, setTexts] = useState([]);
    const [zones, setZones] = useState([]);

    const [selectedSeats, setSelectedSeats] = useState(new Set());
    const [selectedObjectId, setSelectedObjectId] = useState(null); // block, stage, or text ID
    const [activeZoneId, setActiveZoneId] = useState(null);

    const stageRef = useRef(null);
    const trRef = useRef(null);
    const [scale, setScale] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });

    const [selectionBox, setSelectionBox] = useState(null); // { relX1, relY1, relX2, relY2 }
    const isSelecting = useRef(false);

    const [showZoneModal, setShowZoneModal] = useState(false);
    const [editingZone, setEditingZone] = useState(null);
    const [zoneForm, setZoneForm] = useState({ name: "", color: "#ff0000" });

    const [showTextModal, setShowTextModal] = useState(false);
    const [textForm, setTextForm] = useState({ text: "TẦNG 1", fontSize: 24, color: "#ffffff" });

    useEffect(() => {
        const handleResize = () => {
            if (containerRef.current) {
                setCanvasSize({ width: containerRef.current.offsetWidth, height: containerRef.current.offsetHeight });
            }
        };
        window.addEventListener("resize", handleResize);
        handleResize();
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.code === "Space") setIsSpaceDown(true);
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
        const fetchVenue = async () => {
            try {
                const res = await axios.get(`/admin/venues/${venueId}`);
                if (res.data.success) {
                    setVenueName(res.data.data.name);
                    const layout = res.data.data.seatingLayout;
                    if (layout) {
                        setBlocks(layout.blocks || []);
                        setStages(layout.stages || []);
                        setTexts(layout.texts || []);
                        setZones(layout.zones || []);
                    }
                }
            } catch (error) {
                toast.error("Lỗi khi tải dữ liệu địa điểm");
            } finally {
                setLoading(false);
            }
        };
        fetchVenue();
    }, [venueId]);

    useEffect(() => {
        if (selectedObjectId && activeTool === "pointer" && !selectedObjectId.startsWith("block")) {
            const node = stageRef.current.findOne(`#${selectedObjectId}`);
            if (node && trRef.current) {
                trRef.current.nodes([node]);
                trRef.current.getLayer().batchDraw();
            }
        } else if (trRef.current) {
            trRef.current.nodes([]);
            trRef.current.getLayer().batchDraw();
        }
    }, [selectedObjectId, activeTool]);

    const handleSave = async () => {
        try {
            const layout = { blocks, stages, texts, zones };
            await axios.put(`/admin/venues/${venueId}`, { seatingLayout: layout });
            toast.success("Đã lưu sơ đồ thành công!");
        } catch (error) {
            toast.error("Lỗi khi lưu sơ đồ");
        }
    };

    const handleWheel = (e) => {
        e.evt.preventDefault();
        const stage = e.target.getStage();
        const oldScale = stage.scaleX();
        const pointer = stage.getPointerPosition();

        const mousePointTo = { x: (pointer.x - stage.x()) / oldScale, y: (pointer.y - stage.y()) / oldScale };

        const newScale = e.evt.deltaY > 0 ? oldScale * 0.9 : oldScale * 1.1;
        const newPos = { x: pointer.x - mousePointTo.x * newScale, y: pointer.y - mousePointTo.y * newScale };
        
        stage.scale({ x: newScale, y: newScale });
        stage.position(newPos);
        stage.batchDraw();
        
        setScale(newScale);
        setPosition(newPos);
    };

    const handleMouseDown = (e) => {
        if (isSpaceDown || activeTool === "pan") return;

        if (e.target.getParent()?.className === "Transformer") {
            return;
        }

        const clickedOnEmpty = e.target === e.target.getStage();

        if (clickedOnEmpty) {
            setSelectedObjectId(null);

            if (activeTool === "lasso" || activeTool === "erase") {
                const pos = e.target.getStage().getRelativePointerPosition();
                isSelecting.current = true;
                setSelectionBox({ relX1: pos.x, relY1: pos.y, relX2: pos.x, relY2: pos.y });
                if (!e.evt.shiftKey && activeTool === "lasso") {
                    setSelectedSeats(new Set());
                }
            }
        } else {
            if (activeTool === "pointer") {
                const name = e.target.name();
                if (name === "block" || name === "stage" || name === "custom-text") {
                    // Không làm gì cả
                } else if (e.target.parent?.name() === "block") {
                    setSelectedObjectId(e.target.parent.id());
                } else {
                    setSelectedObjectId(null);
                }
            } else if (activeTool === "lasso" || activeTool === "erase") {
                if (e.target.name() === "seat") {
                    const seatId = e.target.id(); // format: blockId_r_c
                    const [blockId, rStr, cStr] = seatId.split("_");
                    const block = blocks.find((b) => b.id === blockId);
                    const seatData = block?.seats[`${rStr}_${cStr}`] || { status: "active" };

                    if (seatData.status !== "disabled") {
                        if (activeTool === "lasso") {
                            const newSelection = new Set(e.evt.shiftKey ? selectedSeats : []);
                            if (newSelection.has(seatId)) newSelection.delete(seatId);
                            else newSelection.add(seatId);
                            setSelectedSeats(newSelection);
                        } else if (activeTool === "erase") {
                            toggleSeatStatus(seatId);
                        }
                    }
                }
            }
        }
    };

    const handleMouseMove = (e) => {
        if (!isSelecting.current || isSpaceDown || activeTool === "pan") return;
        const pos = e.target.getStage().getRelativePointerPosition();
        setSelectionBox((prev) => ({ ...prev, relX2: pos.x, relY2: pos.y }));
    };

    const toggleSeatStatus = (seatId) => {
        const [blockId, rStr, cStr] = seatId.split("_");
        setBlocks((prev) =>
            prev.map((b) => {
                if (b.id !== blockId) return b;
                const newSeats = { ...b.seats };
                const key = `${rStr}_${cStr}`;
                const currentStatus = newSeats[key]?.status || "active";
                newSeats[key] = { ...newSeats[key], status: currentStatus === "active" ? "disabled" : "active" };
                return { ...b, seats: newSeats };
            }),
        );
    };

    const handleMouseUp = (e) => {
        if (!isSelecting.current) return;
        isSelecting.current = false;

        if (selectionBox) {
            const rect = {
                x: Math.min(selectionBox.relX1, selectionBox.relX2),
                y: Math.min(selectionBox.relY1, selectionBox.relY2),
                width: Math.abs(selectionBox.relX2 - selectionBox.relX1),
                height: Math.abs(selectionBox.relY2 - selectionBox.relY1),
            };

            const newlySelected = new Set(activeTool === "lasso" && e.evt.shiftKey ? selectedSeats : []);
            let seatsToToggle = [];

            blocks.forEach((block) => {
                const totalCellSize = config.seatSize + config.seatSpacing;
                for (let r = 0; r < block.rows; r++) {
                    for (let c = 0; c < block.cols; c++) {
                        const seatX = block.x + c * totalCellSize + config.seatSize / 2;
                        const seatY = block.y + r * totalCellSize + config.seatSize / 2;

                        if (
                            seatX >= rect.x &&
                            seatX <= rect.x + rect.width &&
                            seatY >= rect.y &&
                            seatY <= rect.y + rect.height
                        ) {
                            const seatId = `${block.id}_${r}_${c}`;
                            const seatData = block.seats[`${r}_${c}`] || { status: "active" };
                            if (seatData.status !== "disabled") {
                                if (activeTool === "lasso") {
                                    newlySelected.add(seatId);
                                } else if (activeTool === "erase") {
                                    seatsToToggle.push(seatId);
                                }
                            }
                        }
                    }
                }
            });

            if (activeTool === "lasso") {
                setSelectedSeats(newlySelected);
            } else if (activeTool === "erase" && seatsToToggle.length > 0) {
                setBlocks((prev) =>
                    prev.map((b) => {
                        const newSeats = { ...b.seats };
                        let changed = false;
                        seatsToToggle.forEach((sid) => {
                            const [bId, r, c] = sid.split("_");
                            if (bId === b.id) {
                                const key = `${r}_${c}`;
                                const currentStatus = newSeats[key]?.status || "active";
                                newSeats[key] = {
                                    ...newSeats[key],
                                    status: currentStatus === "active" ? "disabled" : "active",
                                };
                                changed = true;
                            }
                        });
                        return changed ? { ...b, seats: newSeats } : b;
                    }),
                );
            }

            setSelectionBox(null);
        }
    };

    const addBlock = () => {
        const id = `block-${Date.now()}`;
        setBlocks([...blocks, { id, x: 50, y: 50, rows: 10, cols: 20, seats: {} }]);
        setActiveTool("pointer");
    };

    const addStage = () => {
        const id = `stage-${Date.now()}`;
        setStages([...stages, { id, x: 100, y: 50, width: 400, height: 80, text: "SÂN KHẤU" }]);
        setActiveTool("pointer");
    };

    const addText = () => {
        const id = `text-${Date.now()}`;
        setTexts([...texts, { id, x: 100, y: 100, text: "TEXT", fontSize: 24, color: "#ffffff" }]);
        setActiveTool("pointer");
    };

    const saveZoneModal = () => {
        if (!zoneForm.name) return toast.error("Vui lòng nhập tên khu vực");
        if (editingZone) {
            setZones(zones.map((z) => (z.id === editingZone.id ? { ...z, ...zoneForm } : z)));
        } else {
            const newZone = { id: `zone-${Date.now()}`, ...zoneForm };
            setZones([...zones, newZone]);
        }
        setShowZoneModal(false);
    };

    const assignSeatsToZone = (zoneId) => {
        if (selectedSeats.size === 0) return toast.error("Chưa chọn ghế nào!");
        setBlocks((prev) =>
            prev.map((b) => {
                const newSeats = { ...b.seats };
                let changed = false;
                selectedSeats.forEach((sid) => {
                    const [bId, r, c] = sid.split("_");
                    if (bId === b.id) {
                        const key = `${r}_${c}`;
                        newSeats[key] = { ...(newSeats[key] || { status: "active" }), zoneId };
                        changed = true;
                    }
                });
                return changed ? { ...b, seats: newSeats } : b;
            }),
        );
        setSelectedSeats(new Set());
    };

    const deleteSelectedObject = () => {
        if (!selectedObjectId) return;
        if (selectedObjectId.startsWith("block")) setBlocks(blocks.filter((b) => b.id !== selectedObjectId));
        if (selectedObjectId.startsWith("stage")) setStages(stages.filter((s) => s.id !== selectedObjectId));
        if (selectedObjectId.startsWith("text")) setTexts(texts.filter((t) => t.id !== selectedObjectId));
        setSelectedObjectId(null);
    };

    const renderBlocks = () => {
        const totalCellSize = config.seatSize + config.seatSpacing;
        return blocks.map((block) => {
            const elements = [];

            elements.push(
                <Rect
                    key="block_bg"
                    x={-12}
                    y={-12}
                    width={block.cols * totalCellSize + 24}
                    height={block.rows * totalCellSize + 24}
                    fill="rgba(255, 255, 255, 0.03)"
                    cornerRadius={12}
                />,
            );

            if (selectedObjectId === block.id) {
                elements.push(
                    <Rect
                        key="bg"
                        x={-12}
                        y={-12}
                        width={block.cols * totalCellSize + 24}
                        height={block.rows * totalCellSize + 24}
                        stroke="#2EB87E"
                        strokeWidth={2}
                        dash={[5, 5]}
                        cornerRadius={12}
                    />,
                );
            }

            for (let r = 0; r < block.rows; r++) {
                const rowLabel = String.fromCharCode(65 + r);
                let hasActiveSeat = false;
                for (let c = 0; c < block.cols; c++) {
                    const seatData = (block.seats && block.seats[`${r}_${c}`]) || { status: "active" };
                    if (seatData.status !== "disabled") {
                        hasActiveSeat = true;
                        break;
                    }
                }
                
                if (hasActiveSeat) {
                    elements.push(
                        <Text
                            key={`row-label-${block.id}-${r}`}
                            x={-30}
                            y={r * totalCellSize + config.seatSize / 2}
                            text={rowLabel}
                            fill="#9CA3AF"
                            fontSize={Math.max(10, config.seatSize / 2.5)}
                            fontStyle="bold"
                            align="right"
                            verticalAlign="middle"
                            offsetY={config.seatSize / 4}
                            listening={false}
                        />
                    );
                }

                for (let c = 0; c < block.cols; c++) {
                    const seatId = `${block.id}_${r}_${c}`;
                    const seatData = (block.seats && block.seats[`${r}_${c}`]) || { status: "active" };
                    if (seatData.status === "disabled") {
                        elements.push(
                            <Circle
                                key={seatId}
                                id={seatId}
                                name="seat"
                                x={c * totalCellSize + config.seatSize / 2}
                                y={r * totalCellSize + config.seatSize / 2}
                                radius={config.seatSize / 2}
                                fill="transparent"
                                stroke="#333333"
                                strokeWidth={1}
                                opacity={0.3}
                            />,
                        );
                        continue;
                    }

                    const isSelected = selectedSeats.has(seatId);
                    const zone = zones.find((z) => z.id === seatData.zoneId);
                    const strokeColor = zone ? zone.color : "#64748B";
                    const fill = isSelected ? "#2EB87E" : "#1E293B";
                    const stroke = isSelected ? "#2EB87E" : strokeColor;
                    const textColor = isSelected ? "#ffffff" : strokeColor;

                    elements.push(
                        <Group key={seatId} x={c * totalCellSize} y={r * totalCellSize}>
                            <Circle
                                id={seatId}
                                name="seat"
                                x={config.seatSize / 2}
                                y={config.seatSize / 2}
                                radius={config.seatSize / 2}
                                fill={fill}
                                stroke={stroke}
                                strokeWidth={2}
                            />
                            <Text
                                x={0}
                                y={0}
                                width={config.seatSize}
                                height={config.seatSize}
                                text={`${c + 1}`}
                                fill={textColor}
                                fontSize={Math.max(8, config.seatSize / 3)}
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
                <Group
                    key={block.id}
                    id={block.id}
                    name="block"
                    x={block.x}
                    y={block.y}
                    draggable={activeTool === "pointer"}
                    onClick={(e) => {
                        if (activeTool === "pointer") setSelectedObjectId(block.id);
                    }}
                    onDragEnd={(e) => {
                        setBlocks(
                            blocks.map((b) => (b.id === block.id ? { ...b, x: e.target.x(), y: e.target.y() } : b)),
                        );
                    }}
                >
                    {elements}
                </Group>
            );
        });
    };

    if (loading) return <div className="p-10 text-center text-white">Đang tải...</div>;

    return (
        <div className="flex h-screen bg-[#0F172A] text-white overflow-hidden">
            <div className="w-16 shrink-0 bg-[#1E293B] border-r border-gray-700 flex flex-col items-center py-4 space-y-4 z-10">
                <button
                    onClick={() => navigate("/admin/venue-category")}
                    className="p-2 bg-gray-700 rounded-lg mb-4 hover:bg-gray-600"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-8 h-px bg-gray-600 my-2"></div>
                <ToolBtn
                    icon={MousePointer2}
                    tool="pointer"
                    active={activeTool}
                    set={setActiveTool}
                    title="Chọn / Di chuyển Khối (Pointer)"
                />
                <ToolBtn
                    icon={Hand}
                    tool="pan"
                    active={activeTool}
                    set={setActiveTool}
                    title="Di chuyển Bản đồ (Pan)"
                />
                <ToolBtn
                    icon={BoxSelect}
                    tool="lasso"
                    active={activeTool}
                    set={setActiveTool}
                    title="Chọn ghế (Lasso/Click)"
                />
                <ToolBtn
                    icon={Eraser}
                    tool="erase"
                    active={activeTool}
                    set={setActiveTool}
                    title="Bật/Tắt ghế (Click/Quét)"
                />

                <div className="w-8 h-px bg-gray-600 my-2"></div>
                <button
                    onClick={addBlock}
                    title="Thêm Khối ghế"
                    className="p-3 rounded-xl bg-gray-800 hover:bg-gray-700 transition-all text-blue-400"
                >
                    <PlusSquare className="w-5 h-5" />
                </button>
                <button
                    onClick={addStage}
                    title="Thêm Sân khấu"
                    className="p-3 rounded-xl bg-gray-800 hover:bg-gray-700 transition-all text-yellow-400"
                >
                    <MonitorPlay className="w-5 h-5" />
                </button>
                <button
                    onClick={addText}
                    title="Thêm Chữ"
                    className="p-3 rounded-xl bg-gray-800 hover:bg-gray-700 transition-all text-pink-400"
                >
                    <Type className="w-5 h-5" />
                </button>
            </div>

            <div
                className="flex-1 min-w-0 relative overflow-hidden"
                style={{ cursor: isSpaceDown ? "grab" : activeTool === "pointer" ? "default" : "crosshair" }}
                ref={containerRef}
            >
                <Stage
                    width={canvasSize.width}
                    height={canvasSize.height}
                    ref={stageRef}
                    scaleX={scale}
                    scaleY={scale}
                    x={position.x}
                    y={position.y}
                    onWheel={handleWheel}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    draggable={activeTool === "pan" || isSpaceDown}
                    onDragEnd={(e) => {
                        if (e.target === e.target.getStage()) {
                            setPosition({ x: e.target.x(), y: e.target.y() });
                        }
                    }}
                >
                    <Layer>
                        {stages.map((s) => (
                            <Group
                                key={s.id}
                                id={s.id}
                                name="stage"
                                x={s.x}
                                y={s.y}
                                draggable={activeTool === "pointer"}
                                onClick={() => activeTool === "pointer" && setSelectedObjectId(s.id)}
                                onDragEnd={(e) =>
                                    setStages(
                                        stages.map((st) =>
                                            st.id === s.id ? { ...st, x: e.target.x(), y: e.target.y() } : st,
                                        ),
                                    )
                                }
                            >
                                <Rect width={s.width} height={s.height} fill="#475569" cornerRadius={8} />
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

                        {renderBlocks()}

                        {texts.map((t) => (
                            <Text
                                key={t.id}
                                id={t.id}
                                name="custom-text"
                                x={t.x}
                                y={t.y}
                                text={t.text}
                                fontSize={t.fontSize}
                                fill={t.color}
                                fontStyle="bold"
                                draggable={activeTool === "pointer"}
                                onClick={() => activeTool === "pointer" && setSelectedObjectId(t.id)}
                                onDragEnd={(e) =>
                                    setTexts(
                                        texts.map((tx) =>
                                            tx.id === t.id ? { ...tx, x: e.target.x(), y: e.target.y() } : tx,
                                        ),
                                    )
                                }
                                onDblClick={() => {
                                    setTextForm(t);
                                    setShowTextModal(true);
                                }}
                            />
                        ))}

                        {selectedObjectId && (
                            <Transformer
                                ref={trRef}
                                boundBoxFunc={(oldBox, newBox) => {
                                    if (newBox.width < 10 || newBox.height < 10) return oldBox;
                                    return newBox;
                                }}
                                onTransformEnd={(e) => {
                                    const node = e.target;
                                    if (selectedObjectId.startsWith("stage")) {
                                        setStages(
                                            stages.map((s) =>
                                                s.id === selectedObjectId
                                                    ? {
                                                          ...s,
                                                          x: node.x(),
                                                          y: node.y(),
                                                          width: Math.max(5, node.width() * node.scaleX()),
                                                          height: Math.max(5, node.height() * node.scaleY()),
                                                      }
                                                    : s,
                                            ),
                                        );
                                        node.scaleX(1);
                                        node.scaleY(1);
                                    } else if (selectedObjectId.startsWith("text")) {
                                        setTexts(
                                            texts.map((t) =>
                                                t.id === selectedObjectId
                                                    ? {
                                                          ...t,
                                                          x: node.x(),
                                                          y: node.y(),
                                                          fontSize: t.fontSize * node.scaleY(),
                                                      }
                                                    : t,
                                            ),
                                        );
                                        node.scaleX(1);
                                        node.scaleY(1);
                                    }
                                }}
                            />
                        )}

                        {selectionBox && (
                            <Rect
                                fill="rgba(46, 184, 126, 0.2)"
                                stroke="#2EB87E"
                                strokeWidth={1 / scale}
                                x={Math.min(selectionBox.relX1, selectionBox.relX2)}
                                y={Math.min(selectionBox.relY1, selectionBox.relY2)}
                                width={Math.abs(selectionBox.relX2 - selectionBox.relX1)}
                                height={Math.abs(selectionBox.relY2 - selectionBox.relY1)}
                                listening={false}
                            />
                        )}
                    </Layer>
                </Stage>

                <div className="absolute top-4 left-4 flex space-x-2 bg-gray-900/80 p-2 rounded-lg backdrop-blur-sm shadow-xl pointer-events-auto">
                    <span className="text-sm font-semibold">{venueName}</span>
                </div>

                {isSpaceDown && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 px-4 py-2 rounded-full text-sm font-medium backdrop-blur-sm pointer-events-none">
                        Chế độ Kéo thả (Pan Mode)
                    </div>
                )}
            </div>

            <div className="w-80 shrink-0 relative z-10 bg-[#1E293B] border-l border-gray-700 flex flex-col h-full overflow-y-auto">
                <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                    <h2 className="font-bold">Cấu hình Sơ đồ</h2>
                    <button
                        onClick={handleSave}
                        className="flex items-center gap-2 bg-[#2EB87E] text-white px-3 py-1.5 rounded-lg text-sm hover:bg-[#259a69]"
                    >
                        <Save className="w-4 h-4" /> Lưu
                    </button>
                </div>

                {selectedObjectId && (
                    <div className="p-4 border-b border-gray-700 bg-red-900/20">
                        <p className="text-sm text-gray-300 mb-2">Đang chọn đối tượng: {selectedObjectId}</p>

                        {selectedObjectId.startsWith("block") && (
                            <div className="flex gap-2 mb-3">
                                <div className="flex-1">
                                    <label className="text-xs text-gray-400 block mb-1">Số hàng</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        className="w-full bg-[#0F172A] border border-gray-600 rounded p-1.5 text-white text-sm focus:border-[#2EB87E] outline-none"
                                        value={blocks.find((b) => b.id === selectedObjectId)?.rows || 0}
                                        onChange={(e) => {
                                            const newRows = Math.max(1, parseInt(e.target.value) || 1);
                                            setBlocks(
                                                blocks.map((b) =>
                                                    b.id === selectedObjectId ? { ...b, rows: newRows } : b,
                                                ),
                                            );
                                        }}
                                    />
                                </div>
                                <div className="flex-1">
                                    <label className="text-xs text-gray-400 block mb-1">Số cột</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        className="w-full bg-[#0F172A] border border-gray-600 rounded p-1.5 text-white text-sm focus:border-[#2EB87E] outline-none"
                                        value={blocks.find((b) => b.id === selectedObjectId)?.cols || 0}
                                        onChange={(e) => {
                                            const newCols = Math.max(1, parseInt(e.target.value) || 1);
                                            setBlocks(
                                                blocks.map((b) =>
                                                    b.id === selectedObjectId ? { ...b, cols: newCols } : b,
                                                ),
                                            );
                                        }}
                                    />
                                </div>
                            </div>
                        )}

                        <button
                            onClick={deleteSelectedObject}
                            className="w-full bg-red-500/10 text-red-400 py-2 rounded hover:bg-red-500/20 text-sm font-medium"
                        >
                            Xoá đối tượng này
                        </button>
                    </div>
                )}

                <div className="p-4 flex-1">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-300 uppercase text-xs tracking-wider">
                            Danh sách Khu vực
                        </h3>
                        <button
                            onClick={() => {
                                setEditingZone(null);
                                setZoneForm({ name: "", color: "#ff0000" });
                                setShowZoneModal(true);
                            }}
                            className="text-gray-400 hover:text-white"
                        >
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="space-y-2">
                        {zones.map((zone) => (
                            <div
                                key={zone.id}
                                className={`p-3 rounded-xl border transition-all ${activeZoneId === zone.id ? "border-[#2EB87E] bg-[#2EB87E]/10" : "border-gray-700 bg-[#0F172A]"}`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: zone.color }}></div>
                                    <span className="flex-1 font-medium text-sm">{zone.name}</span>
                                    <button
                                        onClick={() => {
                                            setEditingZone(zone);
                                            setZoneForm({ name: zone.name, color: zone.color });
                                            setShowZoneModal(true);
                                        }}
                                        className="text-xs text-gray-400 hover:text-white"
                                    >
                                        Sửa
                                    </button>
                                </div>
                                <div className="mt-3 flex gap-2">
                                    <button
                                        onClick={() => setActiveZoneId(zone.id)}
                                        className={`flex-1 py-1.5 rounded text-xs font-medium ${activeZoneId === zone.id ? "bg-[#2EB87E] text-white" : "bg-gray-700 text-gray-300 hover:bg-gray-600"}`}
                                    >
                                        Chọn
                                    </button>
                                    <button
                                        onClick={() => assignSeatsToZone(zone.id)}
                                        className="flex-1 py-1.5 rounded text-xs font-medium bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                                    >
                                        Gán ghế đã chọn
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {showZoneModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-[#1E293B] border border-gray-700 rounded-xl w-96 p-6 shadow-2xl">
                        <h3 className="text-xl font-bold mb-4">{editingZone ? "Sửa khu vực" : "Thêm khu vực"}</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-gray-300 block mb-1">Tên khu vực</label>
                                <input
                                    type="text"
                                    value={zoneForm.name}
                                    onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
                                    className="w-full bg-[#0F172A] border border-gray-700 rounded-lg p-2.5 text-white outline-none focus:border-[#2EB87E]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-300 block mb-1">Màu sắc</label>
                                <input
                                    type="color"
                                    value={zoneForm.color}
                                    onChange={(e) => setZoneForm({ ...zoneForm, color: e.target.value })}
                                    className="w-full h-10 rounded cursor-pointer bg-transparent"
                                />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowZoneModal(false)}
                                className="flex-1 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 font-medium"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={saveZoneModal}
                                className="flex-1 py-2 rounded-lg bg-[#2EB87E] hover:bg-[#259a69] font-medium text-white"
                            >
                                Lưu
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showTextModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-[#1E293B] border border-gray-700 rounded-xl w-96 p-6 shadow-2xl">
                        <h3 className="text-xl font-bold mb-4">Sửa Chữ</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-gray-300 block mb-1">Nội dung</label>
                                <input
                                    type="text"
                                    value={textForm.text}
                                    onChange={(e) => setTextForm({ ...textForm, text: e.target.value })}
                                    className="w-full bg-[#0F172A] border border-gray-700 rounded-lg p-2.5 text-white outline-none focus:border-[#2EB87E]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-300 block mb-1">Màu sắc</label>
                                <input
                                    type="color"
                                    value={textForm.color}
                                    onChange={(e) => setTextForm({ ...textForm, color: e.target.value })}
                                    className="w-full h-10 rounded cursor-pointer bg-transparent"
                                />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowTextModal(false)}
                                className="flex-1 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 font-medium"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={() => {
                                    setTexts(texts.map((t) => (t.id === textForm.id ? { ...t, ...textForm } : t)));
                                    setShowTextModal(false);
                                }}
                                className="flex-1 py-2 rounded-lg bg-[#2EB87E] hover:bg-[#259a69] font-medium text-white"
                            >
                                Lưu
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SeatmapDesigner;
