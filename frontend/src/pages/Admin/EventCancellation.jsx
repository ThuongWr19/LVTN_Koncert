import { useState, useEffect } from "react";
import { Search, CheckCircle, Ban, X, Eye, Calendar, AlertTriangle } from "lucide-react";
import { adminService } from "../../services/adminService";
import { formatDate } from "../../utils/formatters";
import toast from "react-hot-toast";
import Modal from "../../components/common/Modal";

const EventCancellationPage = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    
    // Modal states
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [rejectReason, setRejectReason] = useState("");
    const [actionLoading, setActionLoading] = useState(false);

    const ITEMS_PER_PAGE = 10;

    const fetchRequests = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await adminService.getEventCancellationRequests();
            if (response.success) {
                setRequests(response.data?.requests || []);
            }
        } catch (err) {
            setError(err.response?.data?.message || "Lỗi khi tải dữ liệu yêu cầu hủy.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const filteredRequests = requests.filter(req => {
        const eventName = req.eventId?.name || "";
        const orgName = req.eventId?.orgId?.name || "";
        return eventName.toLowerCase().includes(searchTerm.toLowerCase()) || 
               orgName.toLowerCase().includes(searchTerm.toLowerCase());
    });

    const paginatedRequests = filteredRequests.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const handleApprove = async (eventId) => {
        if (!window.confirm("Bạn có chắc chắn muốn DUYỆT yêu cầu hủy sự kiện này? Hành động này sẽ bắt đầu hoàn tiền và không thể hoàn tác.")) return;
        
        try {
            setActionLoading(true);
            const res = await adminService.approveEventCancellation(eventId);
            if (res.success) {
                toast.success("Đã duyệt yêu cầu hủy sự kiện");
                setDetailModalOpen(false);
                fetchRequests();
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Lỗi duyệt yêu cầu");
        } finally {
            setActionLoading(false);
        }
    };

    const handleRejectClick = (event) => {
        setSelectedEvent(event);
        setRejectReason("");
        setRejectModalOpen(true);
    };

    const confirmReject = async () => {
        if (!rejectReason.trim()) {
            toast.error("Vui lòng nhập lý do từ chối");
            return;
        }
        
        try {
            setActionLoading(true);
            const res = await adminService.rejectEventCancellation(selectedEvent.eventId?._id, rejectReason);
            if (res.success) {
                toast.success("Đã từ chối yêu cầu hủy sự kiện");
                setRejectModalOpen(false);
                setDetailModalOpen(false);
                fetchRequests();
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Lỗi từ chối yêu cầu");
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">Yêu cầu hủy sự kiện</h2>
                <p className="text-sm text-gray-500 mt-1">Quản lý và duyệt các yêu cầu hủy sự kiện từ Ban tổ chức</p>
            </div>

            <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Search className="text-gray-400 w-5 h-5" />
                    </div>
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên sự kiện, ban tổ chức..."
                        className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all shadow-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg border border-red-200">
                    <p className="font-medium">Không thể tải dữ liệu:</p>
                    <p className="text-sm mt-1">{error}</p>
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4">Sự kiện</th>
                                <th className="px-6 py-4">Ban tổ chức</th>
                                <th className="px-6 py-4">Ngày yêu cầu</th>
                                <th className="px-6 py-4">Trạng thái</th>
                                <th className="px-6 py-4 text-right">Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">Đang tải...</td>
                                </tr>
                            ) : paginatedRequests.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-16 text-center">
                                        <div className="flex flex-col items-center justify-center space-y-3">
                                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center border border-gray-100">
                                                <CheckCircle className="w-8 h-8 text-green-500" />
                                            </div>
                                            <p className="text-sm font-bold text-gray-500">Không có yêu cầu hủy nào cần xử lý</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                               paginatedRequests.map((request) => (
                                    <tr key={request._id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center">
                                                <img src={request.eventId?.imageUrl || "https://via.placeholder.com/150"} alt={request.eventId?.name} className="w-12 h-12 rounded-lg object-cover mr-3" />
                                                <div className="font-medium text-gray-800">{request.eventId?.name}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">{request.eventId?.orgId?.name}</td>
                                        <td className="px-6 py-4 text-gray-600">{formatDate(request.createdAt)}</td>
                                        <td className="px-6 py-4">
                                            {request.status === "pending" && <span className="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-full text-xs font-semibold">Chờ duyệt</span>}
                                            {request.status === "processing_refund" && <span className="px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-semibold">Đang hoàn tiền</span>}
                                            {request.status === "approved" && <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-full text-xs font-semibold">Đã duyệt</span>}
                                            {request.status === "completed" && <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-full text-xs font-semibold">Hoàn tất</span>}
                                            {request.status === "rejected" && <span className="px-2.5 py-1 bg-red-50 text-red-600 rounded-full text-xs font-semibold">Từ chối</span>}
                                        </td>
                                        <td className="px-6 py-4 text-right space-x-2">
                                            <button
                                                onClick={() => {
                                                    setSelectedEvent(request);
                                                    setDetailModalOpen(true);
                                                }}
                                                className="inline-flex items-center p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                                                title="Xem chi tiết">
                                                <Eye className="w-4 h-4" />
                                            </button>
                                            {request.status === "pending" && (
                                                <>
                                                    <button
                                                        onClick={() => handleApprove(request.eventId?._id)}
                                                        className="inline-flex items-center px-3 py-1.5 bg-[#1F7A54] text-white rounded-lg text-xs font-medium hover:bg-[#155d3e] transition-colors">
                                                        Duyệt
                                                    </button>
                                                    <button
                                                        onClick={() => handleRejectClick(request)}
                                                        className="inline-flex items-center px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors border border-red-200">
                                                        Từ chối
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

            {/* Chi tiết yêu cầu Modal */}
            <Modal
                isOpen={detailModalOpen}
                onClose={() => setDetailModalOpen(false)}
                title="Chi tiết Yêu cầu Hủy"
                icon={AlertTriangle}
                iconColor="text-amber-500"
            >
                {selectedEvent && (
                    <div className="space-y-4">
                        <div className="flex items-start gap-4 border-b border-gray-100 pb-4">
                            <img src={selectedEvent.eventId?.imageUrl || "https://via.placeholder.com/150"} alt={selectedEvent.eventId?.name} className="w-20 h-20 rounded-lg object-cover" />
                            <div>
                                <h4 className="font-bold text-gray-900">{selectedEvent.eventId?.name}</h4>
                                <p className="text-sm text-gray-600 mt-1">Ban tổ chức: {selectedEvent.eventId?.orgId?.name}</p>
                                <p className="text-sm text-gray-600">Số dư Escrow: {selectedEvent.eventId?.escrowBalance?.toLocaleString()} đ</p>
                            </div>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-700 mb-2">Lý do hủy từ BTC:</p>
                            <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-sm text-gray-800 whitespace-pre-wrap">
                                {selectedEvent.reason || "Không có lý do chi tiết"}
                            </div>
                        </div>
                        <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 mt-4">
                            <p className="text-sm text-amber-800 flex items-start gap-2">
                                <AlertTriangle className="w-5 h-5 shrink-0" />
                                Lưu ý: Duyệt yêu cầu này sẽ đánh dấu sự kiện là "Đã hủy" và chuyển toàn bộ vé sang trạng thái chờ hoàn tiền. Hệ thống cronjob sẽ tự động hoàn trả.
                            </p>
                        </div>
                        <div className="flex justify-end gap-3 pt-4">
                            <button
                                onClick={() => setDetailModalOpen(false)}
                                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50"
                            >
                                Đóng
                            </button>
                            {selectedEvent.status === "pending" && (
                                <>
                                    <button
                                        onClick={() => handleRejectClick(selectedEvent)}
                                        disabled={actionLoading}
                                        className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100"
                                    >
                                        Từ chối
                                    </button>
                                    <button
                                        onClick={() => handleApprove(selectedEvent.eventId?._id)}
                                        disabled={actionLoading}
                                        className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e]"
                                    >
                                        Duyệt Hủy
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </Modal>

            {/* Từ chối Modal */}
            <Modal
                isOpen={rejectModalOpen}
                onClose={() => setRejectModalOpen(false)}
                title="Từ chối Yêu cầu Hủy"
                icon={Ban}
                iconColor="text-red-500"
            >
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                        Nhập lý do từ chối yêu cầu hủy sự kiện <strong>{selectedEvent?.name}</strong>. Sự kiện sẽ trở lại trạng thái Đang diễn ra (Published).
                    </p>
                    <textarea
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:border-red-500"
                        rows="3"
                        placeholder="Lý do từ chối..."
                    />
                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            onClick={() => setRejectModalOpen(false)}
                            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50"
                        >
                            Hủy
                        </button>
                        <button
                            onClick={confirmReject}
                            disabled={!rejectReason.trim() || actionLoading}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50"
                        >
                            Xác nhận Từ chối
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default EventCancellationPage;
