import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Search, ShieldAlert, Unlock, Loader2, RefreshCcw } from "lucide-react";
import toast from "react-hot-toast";
import eventService from "../../services/eventService";
import LockTicketModal from "./components/LockTicketModal";
import { exportToExcel } from "../../utils/excelUtils";

const EventAttendeesPage = () => {
    const { id: eventId } = useParams();
    const navigate = useNavigate();

    const [eventDetail, setEventDetail] = useState(null);
    const [tickets, setTickets] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);

    const [modalState, setModalState] = useState({ isOpen: false, ticketId: null, actionType: null });

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [eventRes, ticketsRes] = await Promise.all([
                eventService.getEventById(eventId),
                eventService.getEventAttendees(eventId, { page, limit: 20, status: filterStatus || undefined }),
            ]);
            setEventDetail(eventRes.data.data);
            setTickets(ticketsRes.data.data.tickets);
            setTotal(ticketsRes.data.data.total);
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi tải dữ liệu người tham dự");
        } finally {
            setIsLoading(false);
        }
    }, [eventId, page, filterStatus]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleConfirmAction = async (reason) => {
        const { ticketId, actionType } = modalState;
        if (!ticketId || !actionType) return;

        try {
            if (actionType === "lock") {
                await eventService.lockTicket(eventId, ticketId, reason);
                toast.success("Khóa vé thành công!");
            } else {
                await eventService.unlockTicket(eventId, ticketId, reason);
                toast.success("Mở khóa vé thành công!");
            }
            setModalState({ isOpen: false, ticketId: null, actionType: null });
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || `Lỗi ${actionType === "lock" ? "khóa" : "mở khóa"} vé`);
        }
    };

    const filteredTickets = tickets.filter((ticket) => {
        if (!searchTerm) return true;
        const codeMatch = ticket.ticketCode.toLowerCase().includes(searchTerm.toLowerCase());
        const orderMatch = ticket.orderItemId?.orderId?.toLowerCase().includes(searchTerm.toLowerCase());
        return codeMatch || orderMatch;
    });

    const getStatusBadge = (status) => {
        switch (status) {
            case "active":
                return (
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                        Hợp lệ
                    </span>
                );
            case "checked_in":
                return (
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                        Đã check-in
                    </span>
                );
            case "cancelled":
                return (
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">Đã hủy</span>
                );
            case "locked":
                return (
                    <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">Đã khóa</span>
                );
            case "transferred":
                return (
                    <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                        Đã chuyển nhượng
                    </span>
                );
            default:
                return (
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
                        {status}
                    </span>
                );
        }
    };

    if (isLoading && tickets.length === 0)
        return (
            <div className="p-8 text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-amber-500" />
            </div>
        );

    const handleExport = async () => {
        try {
            toast.loading("Đang chuẩn bị dữ liệu...", { id: "export" });
            const res = await eventService.getEventAttendees(eventId, { page: 1, limit: 10000, status: filterStatus || undefined });
            if (res.data.success) {
                const allData = res.data.data.tickets;
                if (!allData || allData.length === 0) {
                    return toast.warning("Không có dữ liệu để xuất", { id: "export" });
                }
                const dataToExport = allData.map((item, index) => ({
                    "STT": index + 1,
                    "Mã vé": item.ticketCode,
                    "Mã đơn hàng": item.orderItemId?.orderId || "Không rõ",
                    "Loại vé": item.ticketTypeId?.name || "Không rõ",
                    "Khu vực": item.sectionId?.name || "Không rõ",
                    "Ghế / Cổng": item.seatId ? item.seatId : item.gateId ? item.gateId.name : "Không rõ",
                    "Trạng thái": item.status === "active" ? "Hợp lệ" : item.status === "checked_in" ? "Đã check-in" : item.status === "locked" ? "Đã khóa" : item.status === "cancelled" ? "Đã hủy" : item.status
                }));
                exportToExcel(dataToExport, "Danh_sach_nguoi_tham_du");
                toast.success("Xuất file thành công", { id: "export" });
            }
        } catch (error) {
            toast.error("Lỗi khi xuất file", { id: "export" });
        }
    };

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto min-h-[calc(100vh-200px)]">
            <div className="flex items-center justify-end mb-6 gap-2">
                <button
                    onClick={handleExport}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors shadow-sm font-medium text-sm"
                    title="Xuất Excel"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    Xuất Excel
                </button>
                <button
                    onClick={fetchData}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-xl transition-colors border border-gray-200 bg-white shadow-sm font-medium text-gray-700 text-sm"
                    title="Làm mới"
                >
                    <RefreshCcw className="w-4 h-4 text-gray-600" />
                    Làm mới
                </button>
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Tìm theo Mã vé hoặc Mã đơn hàng..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none text-sm focus:border-amber-500 transition-colors"
                    />
                </div>

                <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full md:w-48 bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-amber-500"
                >
                    <option value="">Tất cả trạng thái</option>
                    <option value="active">Hợp lệ</option>
                    <option value="checked_in">Đã check-in</option>
                    <option value="locked">Bị khóa</option>
                    <option value="cancelled">Đã hủy</option>
                </select>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-200">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-200 text-sm text-gray-600">
                                <th className="p-4 font-medium">Mã vé</th>
                                <th className="p-4 font-medium">Mã đơn hàng</th>
                                <th className="p-4 font-medium">Ghế ngồi</th>
                                <th className="p-4 font-medium">Cập nhật cuối</th>
                                <th className="p-4 font-medium text-center">Trạng thái</th>
                                <th className="p-4 font-medium text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredTickets.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-gray-500">
                                        Không tìm thấy vé nào!
                                    </td>
                                </tr>
                            ) : (
                                filteredTickets.map((ticket) => (
                                    <tr key={ticket._id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="p-4 font-mono font-medium text-gray-900">{ticket.ticketCode}</td>
                                        <td className="p-4 text-sm text-gray-600">
                                            {ticket.orderItemId ? "Đơn thường" : "Vé mời"}
                                        </td>
                                        <td className="p-4 text-sm text-gray-600">{ticket.seat || "Tự do"}</td>
                                        <td className="p-4 text-sm text-gray-500">
                                            {new Date(ticket.issuedAt).toLocaleString("vi-VN", {
                                                day: "2-digit",
                                                month: "2-digit",
                                                year: "numeric",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </td>
                                        <td className="p-4 text-center">{getStatusBadge(ticket.status)}</td>
                                        <td className="p-4">
                                            <div className="flex items-center justify-end gap-2">
                                                {ticket.status === "active" && (
                                                    <button
                                                        onClick={() =>
                                                            setModalState({
                                                                isOpen: true,
                                                                ticketId: ticket._id,
                                                                actionType: "lock",
                                                            })
                                                        }
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1 text-sm font-medium"
                                                        title="Khóa vé"
                                                    >
                                                        <ShieldAlert className="w-4 h-4" />
                                                        Khóa
                                                    </button>
                                                )}
                                                {ticket.status === "locked" && (
                                                    <button
                                                        onClick={() =>
                                                            setModalState({
                                                                isOpen: true,
                                                                ticketId: ticket._id,
                                                                actionType: "unlock",
                                                            })
                                                        }
                                                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors flex items-center gap-1 text-sm font-medium"
                                                        title="Mở khóa vé"
                                                    >
                                                        <Unlock className="w-4 h-4" />
                                                        Mở khóa
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="p-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
                    <div>
                        Hiển thị {tickets.length} trên tổng {total} vé
                    </div>
                    <div className="flex gap-2">
                        <button
                            disabled={page === 1}
                            onClick={() => setPage((p) => p - 1)}
                            className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
                        >
                            Trang trước
                        </button>
                        <button
                            disabled={page * 20 >= total}
                            onClick={() => setPage((p) => p + 1)}
                            className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
                        >
                            Trang sau
                        </button>
                    </div>
                </div>
            </div>

            <LockTicketModal
                isOpen={modalState.isOpen}
                onClose={() => setModalState({ isOpen: false, ticketId: null, actionType: null })}
                onConfirm={handleConfirmAction}
                actionType={modalState.actionType}
            />
        </div>
    );
};

export default EventAttendeesPage;
