import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Search, Gift, Mail, Trash2, XCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import eventService from "../../services/eventService";
import AddGuestModal from "./components/AddGuestModal";
import ConfirmModal from "../../components/common/ConfirmModal";
import RevokeTicketModal from "./components/RevokeTicketModal";

const EventGuestListPage = () => {
    const { id: eventId } = useParams();
    const navigate = useNavigate();

    const [eventDetail, setEventDetail] = useState(null);
    const [guestList, setGuestList] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [confirmDeleteState, setConfirmDeleteState] = useState({ isOpen: false, guestId: null });
    const [revokeState, setRevokeState] = useState({ isOpen: false, guestId: null });
    const [issuingGuestId, setIssuingGuestId] = useState(null);

    useEffect(() => {
        fetchData();
    }, [eventId]);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [eventRes, guestRes] = await Promise.all([
                eventService.getEventById(eventId),
                eventService.getGuestList(eventId)
            ]);
            setEventDetail(eventRes.data.data);
            setGuestList(guestRes.data.data);
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi tải dữ liệu khách mời");
        } finally {
            setIsLoading(false);
        }
    };

    const handleIssueTicket = async (guestId) => {
        setIssuingGuestId(guestId);
        try {
            await eventService.issueGuestTicket(eventId, guestId);
            toast.success("Phát hành vé và gửi email thành công!");
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi phát hành vé");
        } finally {
            setIssuingGuestId(null);
        }
    };

    const handleRevokeTicket = async (reason) => {
        const { guestId } = revokeState;
        if (!guestId) return;

        try {
            await eventService.revokeGuestTicket(eventId, guestId, reason);
            toast.success("Thu hồi vé thành công!");
            setRevokeState({ isOpen: false, guestId: null });
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi thu hồi vé");
        }
    };

    const handleResendTicket = async (guestId) => {
        try {
            const toastId = toast.loading("Đang gửi email...");
            await eventService.resendGuestTicket(eventId, guestId);
            toast.success("Gửi lại email thành công!", { id: toastId });
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi gửi lại vé");
        }
    };

    const handleDeleteGuest = async () => {
        const { guestId } = confirmDeleteState;
        if (!guestId) return;

        try {
            await eventService.deleteGuest(eventId, guestId);
            toast.success("Xoá khách mời thành công!");
            setConfirmDeleteState({ isOpen: false, guestId: null });
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi xoá khách mời");
        }
    };

    const filteredGuests = guestList.filter((guest) =>
        guest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        guest.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (isLoading) return <div className="p-8 text-center">Đang tải dữ liệu...</div>;

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto min-h-screen">
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={() => navigate("/organizer/events")}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-gray-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Quản lý Khách Mời VIP</h1>
                    <p className="text-gray-500 mt-1">Sự kiện: {eventDetail?.name}</p>
                </div>
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên hoặc email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none text-sm focus:border-amber-500 transition-colors"
                    />
                </div>
                <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="w-full md:w-auto px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl flex items-center justify-center gap-2 font-medium transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    Thêm khách mời
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-200 text-sm text-gray-600">
                                <th className="p-4 font-medium">Họ Tên</th>
                                <th className="p-4 font-medium">Email</th>
                                <th className="p-4 font-medium">Số điện thoại</th>
                                <th className="p-4 font-medium">Hạng vé</th>
                                <th className="p-4 font-medium text-center">Trạng thái</th>
                                <th className="p-4 font-medium text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredGuests.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-gray-500">
                                        Không tìm thấy khách mời nào.
                                    </td>
                                </tr>
                            ) : (
                                filteredGuests.map((guest) => (
                                    <tr key={guest._id} className="hover:bg-gray-50/50">
                                        <td className="p-4 font-medium text-gray-900">{guest.name}</td>
                                        <td className="p-4 text-gray-600">{guest.email}</td>
                                        <td className="p-4 text-gray-600">{guest.phone || "-"}</td>
                                        <td className="p-4 text-gray-900 font-medium">
                                            {guest.ticketTypeId?.name || "N/A"}
                                        </td>
                                        <td className="p-4 text-center">
                                            {guest.ticketIssued ? (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                    Đã phát hành vé
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                    Chưa cấp vé
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-4 flex items-center justify-end gap-2">
                                            {!guest.ticketIssued ? (
                                                <>
                                                    <button
                                                        onClick={() => handleIssueTicket(guest._id)}
                                                        disabled={issuingGuestId === guest._id}
                                                        className={`p-1.5 rounded-md transition-colors ${
                                                            issuingGuestId === guest._id
                                                                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                                                : "bg-amber-50 text-amber-600 hover:bg-amber-100"
                                                        }`}
                                                        title="Phát hành vé"
                                                    >
                                                        {issuingGuestId === guest._id ? (
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                        ) : (
                                                            <Gift className="w-4 h-4" />
                                                        )}
                                                    </button>
                                                    <button
                                                        onClick={() => setConfirmDeleteState({ isOpen: true, guestId: guest._id })}
                                                        className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-md transition-colors"
                                                        title="Xoá khách mời"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        onClick={() => handleResendTicket(guest._id)}
                                                        className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-md transition-colors"
                                                        title="Gửi lại Email"
                                                    >
                                                        <Mail className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => setRevokeState({ isOpen: true, guestId: guest._id })}
                                                        className="p-1.5 bg-gray-50 text-gray-600 hover:bg-gray-200 rounded-md transition-colors"
                                                        title="Thu hồi vé"
                                                    >
                                                        <XCircle className="w-4 h-4" />
                                                    </button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <AddGuestModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                eventId={eventId}
                onSuccess={fetchData}
            />

            <ConfirmModal
                isOpen={confirmDeleteState.isOpen}
                onClose={() => setConfirmDeleteState({ isOpen: false, guestId: null })}
                onConfirm={handleDeleteGuest}
                title="Xóa khách mời"
                message="Bạn có chắc chắn muốn xóa khách mời này khỏi danh sách? Thao tác này không thể hoàn tác."
                confirmText="Xóa"
                cancelText="Hủy"
            />

            <RevokeTicketModal
                isOpen={revokeState.isOpen}
                onClose={() => setRevokeState({ isOpen: false, guestId: null })}
                onConfirm={handleRevokeTicket}
            />
        </div>
    );
};

export default EventGuestListPage;
