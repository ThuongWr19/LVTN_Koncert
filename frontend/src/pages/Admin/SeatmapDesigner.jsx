import { useEffect, useRef, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save, ZoomIn, ZoomOut, Plus, Minus, Trash2, Edit2 } from "lucide-react";
import { adminService } from "../../services/adminService";

const SeatmapDesigner = () => {
    const { venueId } = useParams();
    const navigate = useNavigate();

    const [venueName, setVenueName] = useState("Đang tải...");
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState(8);
    const [cols, setCols] = useState(12);
    const [seatSize, setSeatSize] = useState(50);
    const [seatGap, setSeatGap] = useState(6);
    const [reservedSeats, setReservedSeats] = useState([]);
    const [disabledSeats, setDisabledSeats] = useState([]);
    const [zones, setZones] = useState([]); // các khu vực (không có ticketTypeId)

    const [editMode, setEditMode] = useState("available");
    const [showZoneModal, setShowZoneModal] = useState(false);
    const [editingZone, setEditingZone] = useState(null);
    const [zoneForm, setZoneForm] = useState({ name: "", color: "#ff6b6b", rows: [], cols: [] });

    const canvasRef = useRef(null);
    const [scale, setScale] = useState(1);
    const [offsetX, setOffsetX] = useState(0);
    const [offsetY, setOffsetY] = useState(0);
    const [isPanning, setIsPanning] = useState(false);
    const [panStart, setPanStart] = useState({ x: 0, y: 0 });

    const canvasWidth = cols * (seatSize + seatGap) + seatGap;
    const canvasHeight = rows * (seatSize + seatGap) + seatGap;

    useEffect(() => {
        const fetchVenue = async () => {
            try {
                const res = await adminService.getVenues({ limit: 1000 });
                if (res.success) {
                    const venue = res.data.venues.find((v) => v._id === venueId);
                    if (venue) {
                        setVenueName(venue.name);
                        const layout = venue.seatingLayout;
                        if (layout) {
                            setRows(layout.rows || 8);
                            setCols(layout.columns || 12);
                            setSeatSize(layout.seatSize || 50);
                            setSeatGap(layout.seatGap || 6);
                            setReservedSeats(layout.reservedSeats || []);
                            setDisabledSeats(layout.disabledSeats || []);
                            // Đọc zones, bỏ qua ticketTypeId nếu có (dữ liệu cũ)
                            const rawZones = layout.zones || [];
                            setZones(
                                rawZones.map(({ id, name, color, rows, cols }) => ({
                                    id,
                                    name,
                                    color: color || "#ff6b6b",
                                    rows: rows || [],
                                    cols: cols || [],
                                })),
                            );
                        }
                    }
                }
            } catch (error) {
                console.error("Lỗi tải địa điểm:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchVenue();
    }, [venueId]);

    const drawSeatmap = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const w = canvasWidth;
        const h = canvasHeight;
        canvas.width = w;
        canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = false;

        // Vẽ nền các zone
        zones.forEach((zone) => {
            const { rows: zRows, cols: zCols, color } = zone;
            for (const row of zRows) {
                for (const col of zCols) {
                    const x = col * (seatSize + seatGap) + seatGap;
                    const y = row * (seatSize + seatGap) + seatGap;
                    ctx.fillStyle = color + "40";
                    ctx.fillRect(x, y, seatSize, seatSize);
                    ctx.strokeStyle = color;
                    ctx.lineWidth = 2;
                    ctx.strokeRect(x, y, seatSize, seatSize);
                }
            }
        });

        // Vẽ ghế
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const seatId = `${row}_${col}`;
                const x = col * (seatSize + seatGap) + seatGap;
                const y = row * (seatSize + seatGap) + seatGap;

                // Kiểm tra seat có trong zone không
                const inZone = zones.some((z) => z.rows.includes(row) && z.cols.includes(col));

                let bgColor;
                if (reservedSeats.includes(seatId)) bgColor = "#ef4444";
                else if (disabledSeats.includes(seatId)) bgColor = "#6b7280";
                else if (inZone) bgColor = "#22c55e";
                else bgColor = "#374151";

                ctx.lineWidth = 1;
                ctx.fillStyle = bgColor;
                ctx.fillRect(x, y, seatSize, seatSize);
                ctx.strokeStyle = "#ffffff30";
                ctx.strokeRect(x, y, seatSize, seatSize);

                ctx.fillStyle = "#ffffff";
                ctx.font = `${Math.max(10, seatSize / 3)}px Arial`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(`${String.fromCharCode(65 + row)}${col + 1}`, x + seatSize / 2, y + seatSize / 2);
            }
        }

        // Vẽ tên zone lên góc đầu của zone
        zones.forEach((zone) => {
            if (zone.rows.length === 0 || zone.cols.length === 0) return;
            const minRow = Math.min(...zone.rows);
            const minCol = Math.min(...zone.cols);
            const x = minCol * (seatSize + seatGap) + seatGap;
            const y = minRow * (seatSize + seatGap) + seatGap;

            ctx.fillStyle = zone.color;
            const textWidth = ctx.measureText(zone.name).width + 8;
            ctx.fillRect(x, y - 18, textWidth, 18);
            ctx.fillStyle = "#ffffff";
            ctx.font = `bold ${Math.max(10, seatSize / 4)}px Arial`;
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillText(zone.name, x + 4, y - 9);
        });
    }, [rows, cols, seatSize, seatGap, reservedSeats, disabledSeats, zones, canvasWidth, canvasHeight]);

    useEffect(() => {
        if (!loading) drawSeatmap();
    }, [drawSeatmap, loading]);

    // Hàm xác định ô ghế từ click
    const getSeatFromClick = (clientX, clientY) => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        const rect = canvas.getBoundingClientRect();
        const canvasX = (clientX - rect.left - offsetX) / scale;
        const canvasY = (clientY - rect.top - offsetY) / scale;
        if (canvasX < 0 || canvasY < 0) return null;

        const totalCellSize = seatSize + seatGap;
        const col = Math.floor(canvasX / totalCellSize);
        const row = Math.floor(canvasY / totalCellSize);
        if (row >= 0 && row < rows && col >= 0 && col < cols) {
            const cellX = col * totalCellSize + seatGap;
            const cellY = row * totalCellSize + seatGap;
            if (canvasX >= cellX && canvasX <= cellX + seatSize && canvasY >= cellY && canvasY <= cellY + seatSize) {
                return { row, col, id: `${row}_${col}` };
            }
        }
        return null;
    };

    const handleCanvasClick = (e) => {
        const seat = getSeatFromClick(e.clientX, e.clientY);
        if (!seat) return;
        const { id } = seat;
        if (editMode === "disabled") {
            setDisabledSeats((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
            setReservedSeats((prev) => prev.filter((s) => s !== id));
        } else if (editMode === "reserved") {
            setReservedSeats((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
            setDisabledSeats((prev) => prev.filter((s) => s !== id));
        } else {
            setReservedSeats((prev) => prev.filter((s) => s !== id));
            setDisabledSeats((prev) => prev.filter((s) => s !== id));
        }
    };

    // Toggle row/col selection inside modal (no canvas interaction needed)
    const toggleRow = (rowIdx) => {
        setZoneForm((prev) => ({
            ...prev,
            rows: prev.rows.includes(rowIdx) ? prev.rows.filter((r) => r !== rowIdx) : [...prev.rows, rowIdx],
        }));
    };
    const toggleCol = (colIdx) => {
        setZoneForm((prev) => ({
            ...prev,
            cols: prev.cols.includes(colIdx) ? prev.cols.filter((c) => c !== colIdx) : [...prev.cols, colIdx],
        }));
    };
    const selectAllRows = () => setZoneForm((prev) => ({ ...prev, rows: Array.from({ length: rows }, (_, i) => i) }));
    const clearAllRows = () => setZoneForm((prev) => ({ ...prev, rows: [] }));
    const selectAllCols = () => setZoneForm((prev) => ({ ...prev, cols: Array.from({ length: cols }, (_, i) => i) }));
    const clearAllCols = () => setZoneForm((prev) => ({ ...prev, cols: [] }));

    // Pan & Zoom
    const handleMouseDown = (e) => {
        if (e.button === 1 || (e.button === 0 && e.altKey)) {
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
    const handleWheel = (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        const newScale = Math.min(3, Math.max(0.5, scale * delta));
        setScale(newScale);
    };
    const handleZoom = (dir) => {
        const newScale = dir === "in" ? scale * 1.2 : scale / 1.2;
        if (newScale < 0.3 || newScale > 4) return;
        setScale(newScale);
    };

    const changeDimension = (type, delta) => {
        if (type === "rows") setRows((r) => Math.max(1, r + delta));
        else setCols((c) => Math.max(1, c + delta));
    };

    // Zone management (không có ticketTypeId)
    const openZoneModal = (zone = null) => {
        if (zone) {
            setEditingZone(zone);
            setZoneForm({ name: zone.name, color: zone.color, rows: [...zone.rows], cols: [...zone.cols] });
        } else {
            setEditingZone(null);
            setZoneForm({ name: "", color: "#ff6b6b", rows: [], cols: [] });
        }
        setShowZoneModal(true);
    };

    const saveZone = () => {
        if (!zoneForm.name) return toast.error("Vui lòng nhập tên khu vực");
        if (zoneForm.rows.length === 0 || zoneForm.cols.length === 0)
            return toast.error("Vui lòng chọn hàng và cột cho khu vực");
        const newZone = {
            id: editingZone ? editingZone.id : Date.now().toString(),
            name: zoneForm.name,
            color: zoneForm.color,
            rows: zoneForm.rows,
            cols: zoneForm.cols,
        };
        if (editingZone) {
            setZones((prev) => prev.map((z) => (z.id === editingZone.id ? newZone : z)));
        } else {
            setZones((prev) => [...prev, newZone]);
        }
        setShowZoneModal(false);
    };

    const deleteZone = (id) => {
        setZones((prev) => prev.filter((z) => z.id !== id));
    };

    const handleSave = async () => {
        try {
            const payload = {
                seatingLayout: { rows, columns: cols, seatSize, seatGap, reservedSeats, disabledSeats, zones },
            };
            const res = await adminService.updateVenue(venueId, payload);
            if (res.success) toast.success("Đã lưu sơ đồ rạp thành công!");
            else toast.error("Lỗi: " + (res.message || "Không xác định"));
        } catch (error) {
            console.error(error);
            toast.error("Lưu thất bại: " + (error.response?.data?.message || error.message));
        }
    };

    if (loading) return <div className="p-8 text-center">Đang tải dữ liệu...</div>;

    // // Colors for legend
    // const COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#c77dff", "#ff9f43", "#48dbfb"];

    return (
        <div className="h-screen w-full flex flex-col bg-gray-900">
            {/* Header */}
            <div className="bg-gray-800 border-b border-gray-700 px-6 py-3 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-700 rounded-lg text-gray-300">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-white">Thiết kế sơ đồ ghế</h1>
                        <p className="text-sm text-gray-400">{venueName}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={() => handleZoom("in")} className="p-2 hover:bg-gray-700 rounded-lg text-gray-300">
                        <ZoomIn className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => handleZoom("out")}
                        className="p-2 hover:bg-gray-700 rounded-lg text-gray-300"
                    >
                        <ZoomOut className="w-4 h-4" />
                    </button>
                    <span className="text-gray-400 text-sm">{Math.round(scale * 100)}%</span>
                    <button
                        onClick={handleSave}
                        className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg flex items-center gap-2 ml-2"
                    >
                        <Save className="w-4 h-4" /> Lưu sơ đồ
                    </button>
                </div>
            </div>

            {/* Toolbar */}
            <div className="bg-gray-800 border-b border-gray-700 px-6 py-3 flex flex-wrap gap-6 items-center">
                {/* Rows */}
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-300">Hàng:</span>
                    <button
                        onClick={() => changeDimension("rows", -1)}
                        className="border border-gray-600 p-1 rounded text-gray-300 hover:bg-gray-700"
                    >
                        <Minus className="w-4 h-4" />
                    </button>
                    <input
                        type="number"
                        value={rows}
                        onChange={(e) => setRows(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-16 text-center border border-gray-600 rounded p-1 bg-gray-700 text-white"
                    />
                    <button
                        onClick={() => changeDimension("rows", 1)}
                        className="border border-gray-600 p-1 rounded text-gray-300 hover:bg-gray-700"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                </div>
                {/* Cols */}
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-300">Cột:</span>
                    <button
                        onClick={() => changeDimension("cols", -1)}
                        className="border border-gray-600 p-1 rounded text-gray-300 hover:bg-gray-700"
                    >
                        <Minus className="w-4 h-4" />
                    </button>
                    <input
                        type="number"
                        value={cols}
                        onChange={(e) => setCols(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-16 text-center border border-gray-600 rounded p-1 bg-gray-700 text-white"
                    />
                    <button
                        onClick={() => changeDimension("cols", 1)}
                        className="border border-gray-600 p-1 rounded text-gray-300 hover:bg-gray-700"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                </div>
                {/* Seat size */}
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-300">Kích thước ghế:</span>
                    <input
                        type="number"
                        value={seatSize}
                        onChange={(e) => setSeatSize(Math.max(20, parseInt(e.target.value) || 50))}
                        className="w-20 text-center border border-gray-600 rounded p-1 bg-gray-700 text-white"
                    />
                </div>
                {/* Seat gap */}
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-300">Khoảng cách:</span>
                    <input
                        type="number"
                        value={seatGap}
                        onChange={(e) => setSeatGap(Math.max(2, parseInt(e.target.value) || 6))}
                        className="w-20 text-center border border-gray-600 rounded p-1 bg-gray-700 text-white"
                    />
                </div>

                <div className="ml-auto flex items-center gap-4">
                    {/* Edit mode */}
                    <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                        <input
                            type="radio"
                            name="editMode"
                            checked={editMode === "available"}
                            onChange={() => setEditMode("available")}
                        />
                        <span className="text-sm bg-green-500 w-3 h-3 rounded inline-block"></span> Trống
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                        <input
                            type="radio"
                            name="editMode"
                            checked={editMode === "disabled"}
                            onChange={() => setEditMode("disabled")}
                        />
                        <span className="text-sm bg-gray-500 w-3 h-3 rounded inline-block"></span> Không bán
                    </label>
                    <button
                        onClick={() => openZoneModal()}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-sm"
                    >
                        <Plus className="w-4 h-4" /> Thêm khu vực
                    </button>
                </div>
            </div>

            {/* Zone list */}
            {zones.length > 0 && (
                <div className="bg-gray-800 border-b border-gray-700 px-6 py-2 flex flex-wrap gap-2 items-center">
                    <span className="text-xs text-gray-400 font-semibold uppercase mr-2">Khu vực:</span>
                    {zones.map((zone) => (
                        <div key={zone.id} className="flex items-center gap-1.5 bg-gray-700 rounded-full px-3 py-1">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: zone.color }}></div>
                            <span className="text-sm font-medium text-white">{zone.name}</span>
                            <span className="text-xs text-gray-400">({zone.rows.length * zone.cols.length} ghế)</span>
                            <button
                                onClick={() => openZoneModal(zone)}
                                className="text-blue-400 hover:text-blue-300 ml-0.5"
                            >
                                <Edit2 className="w-3 h-3" />
                            </button>
                            <button onClick={() => deleteZone(zone.id)} className="text-red-400 hover:text-red-300">
                                <Trash2 className="w-3 h-3" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <div
                className="flex-1 overflow-hidden relative bg-gray-900"
                onClick={handleCanvasClick}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onWheel={handleWheel}
                style={{ cursor: isPanning ? "grabbing" : "default" }}
            >
                <div
                    style={{
                        transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
                        transformOrigin: "0 0",
                        width: canvasWidth,
                        height: canvasHeight,
                        position: "absolute",
                        top: 20,
                        left: 20,
                    }}
                >
                    <canvas ref={canvasRef} style={{ display: "block", width: canvasWidth, height: canvasHeight }} />
                </div>

                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-green-900/70 border border-green-600 text-green-300 text-xs font-bold px-6 py-1.5 rounded-full tracking-widest">
                    SÂN KHẤU / STAGE
                </div>

                <div className="absolute bottom-4 left-4 bg-black/60 text-gray-300 text-xs px-3 py-1.5 rounded-lg">
                    Alt + Kéo để di chuyển | Cuộn chuột để zoom
                </div>

                <div className="absolute bottom-4 right-4 bg-gray-800/90 rounded-lg p-3 text-xs text-gray-300 space-y-1.5">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded bg-green-500"></div> Ghế trong khu vực
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded bg-gray-600"></div> Ghế chưa phân khu
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded bg-gray-500"></div> Không bán
                    </div>
                </div>
            </div>

            {showZoneModal && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-2xl w-full max-w-lg border border-gray-700 shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="px-6 py-4 border-b border-gray-700 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-white">
                                {editingZone ? "✏️ Sửa khu vực" : "➕ Thêm khu vực mới"}
                            </h3>
                            <button
                                onClick={() => setShowZoneModal(false)}
                                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-700"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1.5">Tên khu vực *</label>
                                <input
                                    type="text"
                                    placeholder="VD: VIP, Standard, Khu A..."
                                    value={zoneForm.name}
                                    onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
                                    className="w-full border border-gray-600 rounded-lg p-2.5 bg-gray-700 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
                                    autoFocus
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Màu sắc khu vực</label>
                                <div className="flex items-center gap-3 flex-wrap">
                                    {["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#c77dff", "#ff9f43", "#48dbfb"].map(
                                        (c) => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => setZoneForm({ ...zoneForm, color: c })}
                                                className={`w-7 h-7 rounded-full transition-transform ${zoneForm.color === c ? "ring-2 ring-white scale-125" : "hover:scale-110"}`}
                                                style={{ backgroundColor: c }}
                                            />
                                        ),
                                    )}
                                    <input
                                        type="color"
                                        value={zoneForm.color}
                                        onChange={(e) => setZoneForm({ ...zoneForm, color: e.target.value })}
                                        className="w-8 h-8 rounded cursor-pointer border-0"
                                        title="Màu tùy chỉnh"
                                    />
                                    <div
                                        className="w-8 h-8 rounded-lg border-2 border-white/20"
                                        style={{ backgroundColor: zoneForm.color }}
                                    />
                                </div>
                            </div>

                            {/* ── Rows chip selector ── */}
                            <div className="bg-gray-700/40 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <label className="text-sm font-semibold text-gray-200">
                                        Chọn hàng
                                        {zoneForm.rows.length > 0 && (
                                            <span className="ml-2 text-xs font-normal px-2 py-0.5 rounded-full bg-blue-600/30 text-blue-300">
                                                Đã chọn:{" "}
                                                {zoneForm.rows
                                                    .sort((a, b) => a - b)
                                                    .map((r) => String.fromCharCode(65 + r))
                                                    .join(", ")}
                                            </span>
                                        )}
                                    </label>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={selectAllRows}
                                            className="text-xs text-blue-400 hover:text-blue-300 underline"
                                        >
                                            Tất cả
                                        </button>
                                        <span className="text-gray-600">|</span>
                                        <button
                                            type="button"
                                            onClick={clearAllRows}
                                            className="text-xs text-gray-400 hover:text-gray-300 underline"
                                        >
                                            Bỏ chọn
                                        </button>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {Array.from({ length: rows }, (_, i) => i).map((rowIdx) => {
                                        const isSelected = zoneForm.rows.includes(rowIdx);
                                        return (
                                            <button
                                                key={rowIdx}
                                                type="button"
                                                onClick={() => toggleRow(rowIdx)}
                                                className={`w-9 h-9 rounded-lg text-sm font-bold transition-all ${
                                                    isSelected
                                                        ? "text-white shadow-lg scale-105"
                                                        : "bg-gray-600 text-gray-300 hover:bg-gray-500"
                                                }`}
                                                style={isSelected ? { backgroundColor: zoneForm.color } : {}}
                                            >
                                                {String.fromCharCode(65 + rowIdx)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* ── Cols chip selector ── */}
                            <div className="bg-gray-700/40 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <label className="text-sm font-semibold text-gray-200">
                                        Chọn cột
                                        {zoneForm.cols.length > 0 && (
                                            <span className="ml-2 text-xs font-normal px-2 py-0.5 rounded-full bg-blue-600/30 text-blue-300">
                                                Đã chọn:{" "}
                                                {zoneForm.cols
                                                    .sort((a, b) => a - b)
                                                    .map((c) => c + 1)
                                                    .join(", ")}
                                            </span>
                                        )}
                                    </label>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={selectAllCols}
                                            className="text-xs text-blue-400 hover:text-blue-300 underline"
                                        >
                                            Tất cả
                                        </button>
                                        <span className="text-gray-600">|</span>
                                        <button
                                            type="button"
                                            onClick={clearAllCols}
                                            className="text-xs text-gray-400 hover:text-gray-300 underline"
                                        >
                                            Bỏ chọn
                                        </button>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {Array.from({ length: cols }, (_, i) => i).map((colIdx) => {
                                        const isSelected = zoneForm.cols.includes(colIdx);
                                        return (
                                            <button
                                                key={colIdx}
                                                type="button"
                                                onClick={() => toggleCol(colIdx)}
                                                className={`w-9 h-9 rounded-lg text-sm font-bold transition-all ${
                                                    isSelected
                                                        ? "text-white shadow-lg scale-105"
                                                        : "bg-gray-600 text-gray-300 hover:bg-gray-500"
                                                }`}
                                                style={isSelected ? { backgroundColor: zoneForm.color } : {}}
                                            >
                                                {colIdx + 1}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Preview */}
                            {zoneForm.rows.length > 0 && zoneForm.cols.length > 0 && (
                                <div
                                    className="rounded-xl p-3 text-sm border flex items-center gap-3"
                                    style={{
                                        backgroundColor: zoneForm.color + "20",
                                        borderColor: zoneForm.color + "60",
                                    }}
                                >
                                    <div
                                        className="w-3 h-3 rounded-full shrink-0"
                                        style={{ backgroundColor: zoneForm.color }}
                                    />
                                    <span className="text-gray-200">
                                        Khu <strong className="text-white">{zoneForm.name || "..."}</strong> gồm{" "}
                                        <strong className="text-white">
                                            {zoneForm.rows.length * zoneForm.cols.length} ghế
                                        </strong>{" "}
                                        ({zoneForm.rows.length} hàng × {zoneForm.cols.length} cột)
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="px-6 py-4 border-t border-gray-700 flex justify-end gap-3">
                            <button
                                onClick={() => setShowZoneModal(false)}
                                className="px-4 py-2 border border-gray-600 rounded-lg text-gray-300 hover:bg-gray-700"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={saveZone}
                                style={{ backgroundColor: zoneForm.color }}
                                className="px-5 py-2 text-white rounded-lg font-semibold hover:opacity-90 transition-opacity"
                            >
                                {editingZone ? "Cập nhật" : "Tạo khu vực"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SeatmapDesigner;
