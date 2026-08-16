import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Flag, Eye, CheckCircle, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { disputeService } from "../../services/disputeService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Modal from "../../components/common/Modal";

const DisputeManagement = () => {
    const [disputes, setDisputes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState("open");

    // Modal state
    const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
    const [selectedDisputeId, setSelectedDisputeId] = useState(null);
    const [resolutionText, setResolutionText] = useState("");
    const [isRefund, setIsRefund] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const fetchDisputes = useCallback(async () => {
        try {
            setLoading(true);
            const res = await disputeService.getAdminDisputes(statusFilter);
            if (res.success) {
                setDisputes(res.data);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi tải danh sách khiếu nại");
        } finally {
            setLoading(false);
        }
    }, [statusFilter]);

    useEffect(() => {
        fetchDisputes();
    }, [fetchDisputes]);

    const openResolveModal = (id) => {
        setSelectedDisputeId(id);
        setResolutionText("");
        setIsRefund(false);
        setIsResolveModalOpen(true);
    };

    const handleResolve = async () => {
        if (!resolutionText.trim()) {
            return toast.error("Vui lòng nhập nội dung xử lý");
        }
        try {
            setSubmitting(true);
            const res = await disputeService.resolveDispute(selectedDisputeId, resolutionText, isRefund);
            if (res.success) {
                toast.success("Xử lý khiếu nại thành công");
                setIsResolveModalOpen(false);
                fetchDisputes();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi xử lý khiếu nại");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Quản lý Khiếu nại</h1>
                    <p className="text-gray-500 mt-1">Xem và xử lý các khiếu nại hoàn tiền vé từ khách hàng</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2 border-b border-gray-200">
                {[
                    { id: "open", label: "Chờ xử lý" },
                    { id: "resolved", label: "Đã xử lý" },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setStatusFilter(tab.id)}
                        className={`px-4 py-3 font-medium text-sm transition-colors relative ${
                            statusFilter === tab.id ? "text-primary-600" : "text-gray-500 hover:text-gray-700"
                        }`}
                    >
                        {tab.label}
                        {statusFilter === tab.id && (
                            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 rounded-t-full" />
                        )}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="flex justify-center items-center py-20">
                    <LoadingSpinner />
                </div>
            ) : disputes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <Flag className="w-12 h-12 text-gray-300 mb-4" />
                    <h3 className="text-lg font-bold text-gray-900 mb-1">Không có khiếu nại nào</h3>
                    <p className="text-gray-500">
                        Hiện tại không có khiếu nại nào ở trạng thái{" "}
                        {statusFilter === "open" ? "Chờ xử lý" : "Đã xử lý"}.
                    </p>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 text-sm">
                                    <th className="p-4 font-medium">Sự kiện bị khiếu nại</th>
                                    <th className="p-4 font-medium">Người gửi khiếu nại</th>
                                    <th className="p-4 font-medium max-w-md">Lý do khiếu nại</th>
                                    <th className="p-4 font-medium">Ngày tạo</th>
                                    <th className="p-4 font-medium text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {disputes.map((dispute) => (
                                    <tr key={dispute._id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="p-4 align-top">
                                            {dispute.eventId ? (
                                                <div className="flex items-center gap-3">
                                                    <div>
                                                        <p className="font-medium text-gray-900 line-clamp-1">
                                                            {dispute.eventId.name}
                                                        </p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400 italic">Sự kiện đã xóa</span>
                                            )}
                                        </td>
                                        <td className="p-4 align-top text-sm">
                                            {dispute.userId ? (
                                                <>
                                                    <p className="font-medium text-gray-900">
                                                        {dispute.userId.full_name}
                                                    </p>
                                                    <p className="text-gray-500">{dispute.userId.email}</p>
                                                </>
                                            ) : (
                                                <span className="text-gray-400 italic">User đã xóa</span>
                                            )}
                                        </td>
                                        <td className="p-4 align-top">
                                            <p className="text-sm text-gray-700 max-w-md">{dispute.reason}</p>
                                            {dispute.status === "resolved" && (
                                                <div className="mt-2 bg-gray-50 p-2 rounded text-xs text-gray-600 border border-gray-100">
                                                    <span className="font-bold">Admin phản hồi:</span>{" "}
                                                    {dispute.resolution}
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-4 align-top text-sm text-gray-500">
                                            {new Date(dispute.createdAt).toLocaleDateString("vi-VN")}
                                        </td>
                                        <td className="p-4 align-top text-right space-x-2 whitespace-nowrap">
                                            {dispute.eventId && (
                                                <Link
                                                    to={`/admin/events/${dispute.eventId._id}`}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                                                >
                                                    <Eye className="w-4 h-4" /> Xem sự kiện
                                                </Link>
                                            )}
                                            {statusFilter === "open" && (
                                                <button
                                                    onClick={() => openResolveModal(dispute._id)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 text-primary-700 border border-primary-200 rounded-lg text-sm font-medium hover:bg-primary-100 transition-colors"
                                                >
                                                    <CheckCircle className="w-4 h-4" /> Xử lý
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <Modal isOpen={isResolveModalOpen} onClose={() => setIsResolveModalOpen(false)}>
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600">
                            <CheckCircle className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900">Xử lý Khiếu nại</h3>
                            <p className="text-sm text-gray-500">Đưa ra quyết định và phản hồi khách hàng</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Nội dung phản hồi (bắt buộc)
                            </label>
                            <textarea
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                rows={4}
                                placeholder="Nhập lý do xử lý, ví dụ: 'Đã hoàn tiền vào ví Koncert của bạn...'"
                                value={resolutionText}
                                onChange={(e) => setResolutionText(e.target.value)}
                            />
                        </div>

                        <div className="p-4 bg-red-50 border border-red-100 rounded-xl space-y-2">
                            <label className="flex items-start gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="mt-1 w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                                    checked={isRefund}
                                    onChange={(e) => setIsRefund(e.target.checked)}
                                />
                                <div>
                                    <span className="font-semibold text-red-800 block">
                                        Kèm hoàn tiền vé cho người dùng này
                                    </span>
                                    <span className="text-xs text-red-600 leading-relaxed block mt-0.5">
                                        Tất cả vé đã mua của người dùng tại sự kiện này sẽ bị Hủy. Hệ thống sẽ tự động
                                        tính toán tổng số tiền và hoàn trả vào Ví Koncert của người dùng, đồng thời trừ
                                        tiền từ số dư của Ban tổ chức.
                                    </span>
                                </div>
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 mt-6">
                        <button
                            onClick={() => setIsResolveModalOpen(false)}
                            className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                            Hủy bỏ
                        </button>
                        <button
                            onClick={handleResolve}
                            disabled={submitting}
                            className="px-5 py-2.5 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                        >
                            {submitting ? "Đang xử lý..." : "Xác nhận xử lý"}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default DisputeManagement;
