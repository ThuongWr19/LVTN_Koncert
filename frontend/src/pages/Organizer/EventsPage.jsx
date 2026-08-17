import { useState, useEffect } from "react";
import {
    Plus,
    Search,
    Calendar,
    Filter,
    MapPin,
    BarChart2,
    Edit2,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Trash2,
    Tag,
    Gift,
    Users
} from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate, useOutletContext } from "react-router-dom";
import eventService from "../../services/eventService";
import publicService from "../../services/publicService";
import Button from "../../components/common/Button";
import ConfirmModal from "../../components/common/ConfirmModal";
import Modal from "../../components/common/Modal";
import { formatDate } from "../../utils/formatters";
import { AlertCircle } from "lucide-react";

const TABS = [
    { id: "all", label: "Tất cả" },
    { id: "published", label: "Đang bán" },
    { id: "pending", label: "Chờ duyệt" },
    { id: "completed", label: "Đã kết thúc" },
    { id: "draft", label: "Bản nháp" },
];

const mapStatusToLabel = {
    published: "Đang bán",
    pending: "Chờ duyệt",
    completed: "Đã kết thúc",
    draft: "Bản nháp",
    locked: "Đã khóa",
    cancelled: "Đã hủy",
    removed: "Đã xóa",
    pending_cancellation: "Chờ duyệt hủy",
    cancelled_pending_refund: "Đã hủy (Đang hoàn tiền)",
};

const EventsPage = () => {
    const navigate = useNavigate();
    const { orgRole } = useOutletContext();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [activeTab, setActiveTab] = useState("all");
    const [eventDepositFee, setEventDepositFee] = useState(500000);

    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    const [confirmPublish, setConfirmPublish] = useState({ isOpen: false, eventId: null });
    const [confirmRevoke, setConfirmRevoke] = useState({ isOpen: false, eventId: null });
    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, eventId: null });
    const [cancelModal, setCancelModal] = useState({ isOpen: false, eventId: null, reason: "" });

    const fetchEvents = async () => {
        try {
            setLoading(true);
            const response = await eventService.getOrgEvents({ limit: 1000 });
            if (response.data.success) {
                setEvents(response.data.data.events);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể tải danh sách sự kiện");
        } finally {
            setLoading(false);
        }
    };

    const fetchSettings = async () => {
        try {
            const res = await publicService.getSettings();
            if (res.data?.success && res.data?.data?.eventDepositFee) {
                setEventDepositFee(res.data.data.eventDepositFee);
            }
        } catch (error) {
            console.error("Failed to fetch settings", error);
        }
    };

    useEffect(() => {
        fetchEvents();
        fetchSettings();
    }, []);

    const handlePublishEvent = async () => {
        if (!confirmPublish.eventId) return;
        try {
            const response = await eventService.publishEvent(confirmPublish.eventId);
            if (response.data.success) {
                toast.success("Đã xuất bản sự kiện thành công!");
                fetchEvents();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể xuất bản sự kiện");
        } finally {
            setConfirmPublish({ isOpen: false, eventId: null });
        }
    };

    const handleRevokePublish = async () => {
        if (!confirmRevoke.eventId) return;
        try {
            const response = await eventService.revokePublishRequest(confirmRevoke.eventId);
            if (response.data.success) {
                toast.success("Đã rút yêu cầu xuất bản thành công!");
                fetchEvents();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể rút yêu cầu xuất bản");
        } finally {
            setConfirmRevoke({ isOpen: false, eventId: null });
        }
    };

    const handleDeleteDraft = async () => {
        if (!confirmDelete.eventId) return;
        try {
            const response = await eventService.deleteDraftEvent(confirmDelete.eventId);
            if (response.data.success) {
                toast.success("Đã xoá sự kiện bản nháp thành công!");
                fetchEvents();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể xoá sự kiện");
        } finally {
            setConfirmDelete({ isOpen: false, eventId: null });
        }
    };

    const handleCancelEvent = async () => {
        if (!cancelModal.eventId || !cancelModal.reason.trim()) return;
        try {
            const response = await eventService.cancelEvent(cancelModal.eventId, cancelModal.reason);
            if (response.data.success) {
                toast.success("Đã gửi yêu cầu hủy sự kiện thành công!");
                fetchEvents();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể gửi yêu cầu hủy");
        } finally {
            setCancelModal({ isOpen: false, eventId: null, reason: "" });
        }
    };

    const filteredEvents = events.filter((event) => {
        const matchesSearch = (event.name || "").toLowerCase().includes(searchTerm.toLowerCase());
        const matchesTab = activeTab === "all" || event.status === activeTab;
        return matchesSearch && matchesTab;
    });

    const totalPages = Math.ceil(filteredEvents.length / itemsPerPage);
    const currentEvents = filteredEvents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 tracking-tight">Quản lý sự kiện</h1>
                    <p className="text-gray-500 mt-1">Quản lý và theo dõi hiệu suất tất cả các sự kiện của bạn.</p>
                </div>
                {orgRole !== "staff" && (
                    <Button
                        onClick={() => navigate("/organizer/events/create")}
                        className="w-fit! px-3 py-1.5 mt-0 bg-[#2EB87E] hover:bg-[#259767] text-white rounded-lg flex items-center justify-center gap-2 shadow-sm font-medium"
                    >
                        <Plus className="w-4 h-4" />
                        Tạo sự kiện mới
                    </Button>
                )}
            </div>

            {orgRole !== "staff" && (
                <div className="flex items-center gap-6 mb-6 border-b border-gray-200">
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => {
                                setActiveTab(tab.id);
                                setCurrentPage(1);
                            }}
                            className={`py-3 text-sm font-medium border-b-2 transition-colors relative ${activeTab === tab.id
                                    ? "border-[#2EB87E] text-[#2EB87E]"
                                    : "border-transparent text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            )}

            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên sự kiên..."
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="w-full pl-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none transiction-all text-sm focus:border-[#1F7A54]"
                    />
                </div>

                <div className="flex gap-2">
                    <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none text-sm focus:border-[#1F7A54] cursor-pointer hover:bg-gray-50 transition-colors text-gray-600">
                        <Calendar size={16} />
                        Tháng này
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none text-sm focus:border-[#1F7A54] cursor-pointer hover:bg-gray-50 transition-colors text-gray-600">
                        <Filter size={16} />
                        Bộ lọc
                    </button>
                </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-6 space-y-4 min-h-75 relative bg-gray-50/30">
                    {loading ? (
                        <div>
                            <Loader2 className="w-8 h-8 animate-spin text-[#2EB87E]" />
                        </div>
                    ) : currentEvents.length === 0 ? (
                        <div>Không tìm thấy sự kiện nào phù hợp.</div>
                    ) : (
                        currentEvents.map((event) => {
                            const displayStatus = mapStatusToLabel[event.status] || event.status;
                            const isPending = event.status === "pending";
                            const isPublished = event.status === "published";

                            return (
                                <div
                                    key={event._id}
                                    className="flex flex-col md:flex-row gap-6 p-4 border border-gray-200 rounded-xl hover:border-[#2EB87E]/30 hover:shadow-sm transition-all bg-white group"
                                >
                                    <div className="relative w-full md:w-64 h-40 md:h-36 shrink-0 bg-gray-100 rounded-lg overflow-hidden border border-gray-100">
                                        {event.imageUrl ? (
 <img
                                                src={event.imageUrl}
                                                alt={event.name}
 className="w-full h-full object-cover rounded-lg transition-transform duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                {" "}
                                                Không có ảnh
                                            </div>
                                        )}
                                        <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-semibold shadow-sm text-gray-700">
                                            <div
                                                className={`w-2 h-2 rounded-full ${isPublished ? "bg-[#2EB87E]" : isPending ? "bg-amber-400" : (event.status === "pending_cancellation" || event.status === "cancelled_pending_refund" || event.status === "cancelled") ? "bg-red-500" : "bg-blue-500"}`}
                                            ></div>
                                            {displayStatus}
                                        </div>
                                    </div>

                                    <div className="flex-1 py-1 flex flex-col justify-between">
                                        <div>
                                            <h3 className="text-lg font-bold text-gray-900 group-hover:text-[#1F7A54] transition-colors line-clamp-1">
                                                {event.name}
                                            </h3>
                                            <div className="mt-3 space-y-2">
                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <Calendar size={15} className="text-gray-400" />
                                                    {formatDate(event.startDate)}
                                                </div>
                                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                                    <MapPin size={15} className="text-gray-400 shrink-0" />
                                                    <span className="truncate">
                                                        {event.venueId?.name || "Chưa cập nhật địa điểm"}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="w-full md:w-72 md:border-l border-gray-100 md:pl-6 py-1 flex flex-col justify-between mt-4 md:mt-0 pt-4 md:pt-0 border-t md:border-t-0">
                                        <div>
                                            <div className="flex justify-between items-center text-xs text-gray-500 mb-1.5">
                                                <span>Tiến độ bán vé</span>
                                                <span className="font-medium text-gray-900">
                                                    {event.soldTickets || 0} <span className="text-gray-400">/ {event.totalTickets || 0}</span>
                                                </span>
                                            </div>
                                            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mb-3">
                                                <div
                                                    className="h-full bg-[#2EB87E] rounded-full"
                                                    style={{ width: `${event.totalTickets ? Math.round(((event.soldTickets || 0) / event.totalTickets) * 100) : 0}%` }}
                                                ></div>
                                            </div>
                                            <div className="text-xs text-gray-500 mt-2">Trạng thái</div>
                                            <div className={`font-bold text-base mt-0.5 text-gray-900`}>
                                                {displayStatus}
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 mt-4">
                                            {orgRole !== "staff" && (
                                                <>
                                                    {event.status === "draft" && (
                                                        <>
                                                            <button
                                                                onClick={() => setConfirmPublish({ isOpen: true, eventId: event._id })}
                                                                className="px-3 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                                                                title="Xuất bản sự kiện"
                                                            >
                                                                Xuất bản
                                                            </button>
                                                            <button
                                                                onClick={() => setConfirmDelete({ isOpen: true, eventId: event._id })}
                                                                className="p-2 border border-red-200 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors"
                                                                title="Xoá bản nháp"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </>
                                                    )}
                                                    {event.status === "published" && (
                                                        <button
                                                            onClick={() => setCancelModal({ isOpen: true, eventId: event._id, reason: "" })}
                                                            className="px-3 py-2 border border-red-200 rounded-lg text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 transition-colors"
                                                            title="Yêu cầu hủy sự kiện"
                                                        >
                                                            Hủy sự kiện
                                                        </button>
                                                    )}
                                                    {event.status === "pending" && (
                                                        <button
                                                            onClick={() => setConfirmRevoke({ isOpen: true, eventId: event._id })}
                                                            className="px-3 py-2 border border-amber-200 rounded-lg text-sm font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors"
                                                            title="Rút lại yêu cầu duyệt"
                                                        >
                                                            Rút yêu cầu
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                            <button
                                                onClick={() => {
                                                    if (event.status === "pending_cancellation" || event.status === "cancelled_pending_refund" || event.status === "cancelled") return;
                                                    
                                                    if (orgRole === 'staff') {
                                                        navigate(`/organizer/events/${event._id}/scanner`);
                                                    } else {
                                                        navigate(`/organizer/events/${event._id}/dashboard`);
                                                    }
                                                }}
                                                disabled={event.status === "pending_cancellation" || event.status === "cancelled_pending_refund" || event.status === "cancelled"}
                                                className={`flex-1 px-4 py-2 text-white rounded-lg text-sm font-bold text-center transition-colors shadow-sm ${
                                                    (event.status === "pending_cancellation" || event.status === "cancelled_pending_refund" || event.status === "cancelled")
                                                    ? "bg-gray-400 cursor-not-allowed opacity-70" 
                                                    : "bg-[#2EB87E] hover:bg-[#259767] shadow-[#2EB87E]/20"
                                                }`}
                                            >
                                                {orgRole === 'staff' ? 'Soát vé' : 'Quản lý sự kiện'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="flex justify-center mt-8">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <span className="text-sm text-gray-600 font-medium px-4">
                            Trang {currentPage} / {totalPages || 1}
                        </span>
                        <button
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages || totalPages === 0}
                            className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                </div>
            </div>

            <ConfirmModal
                isOpen={confirmPublish.isOpen}
                onClose={() => setConfirmPublish({ isOpen: false, eventId: null })}
                onConfirm={handlePublishEvent}
                title="Xuất bản sự kiện"
                message={`Bạn có chắc chắn muốn xuất bản sự kiện này không? Hệ thống sẽ tự động trừ ${eventDepositFee.toLocaleString()}đ tiền ký quỹ từ Ví của bạn. (Tiền ký quỹ sẽ được hoàn trả 100% khi sự kiện kết thúc thành công). Cần có ít nhất 1 hạng vé để xuất bản.`}
                confirmText="Xuất bản"
                isDanger={false}
            />

            <ConfirmModal
                isOpen={confirmRevoke.isOpen}
                onClose={() => setConfirmRevoke({ isOpen: false, eventId: null })}
                onConfirm={handleRevokePublish}
                title="Rút yêu cầu xuất bản"
                message="Bạn có chắc chắn muốn rút lại yêu cầu xuất bản sự kiện này không? Trạng thái sự kiện sẽ chuyển về Bản nháp và Quản trị viên sẽ không duyệt sự kiện này nữa."
            />

            <ConfirmModal
                isOpen={confirmDelete.isOpen}
                onClose={() => setConfirmDelete({ isOpen: false, eventId: null })}
                onConfirm={handleDeleteDraft}
                title="Xóa bản nháp"
                message="Bạn có chắc chắn muốn xoá vĩnh viễn sự kiện bản nháp này không? Dữ liệu không thể khôi phục."
                confirmText="Xóa sự kiện"
            />

            <Modal
                isOpen={cancelModal.isOpen}
                onClose={() => setCancelModal({ isOpen: false, eventId: null, reason: "" })}
                title="Yêu cầu hủy sự kiện"
                icon={AlertCircle}
                iconColor="text-red-500"
                footer={
                    <>
                        <Button variant="outline" onClick={() => setCancelModal({ isOpen: false, eventId: null, reason: "" })}>Hủy</Button>
                        <Button 
                            onClick={handleCancelEvent} 
                            disabled={!cancelModal.reason.trim()} 
                            className="bg-red-500 hover:bg-red-600 border-red-500 text-white"
                        >
                            Gửi yêu cầu
                        </Button>
                    </>
                }
            >
                <div className="space-y-4">
                    <p className="text-gray-600 text-sm">
                        Khi sự kiện bị hủy, toàn bộ tiền vé sẽ được hệ thống lên lịch hoàn trả cho khách hàng (không bao gồm phí). Quyết định này không thể hoàn tác sau khi Admin duyệt.
                    </p>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Lý do hủy sự kiện <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={cancelModal.reason}
                            onChange={(e) => setCancelModal(prev => ({ ...prev, reason: e.target.value }))}
                            className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:border-red-500"
                            rows="3"
                            placeholder="Vui lòng nhập lý do cụ thể..."
                        ></textarea>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default EventsPage;
