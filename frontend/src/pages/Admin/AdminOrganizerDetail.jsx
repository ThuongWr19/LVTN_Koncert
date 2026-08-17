import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    DollarSign,
    Wallet,
    Building2,
    CheckCircle2,
    XCircle,
    Lock,
    Unlock,
    Users,
    FileText,
    Activity,
    AlertTriangle,
    Ban,
    Settings,
    X,
    Percent,
} from "lucide-react";
import { adminService } from "../../services/adminService";
import toast from "react-hot-toast";

const MEMBER_STATUS_MAP = { active: "Hoạt động", pending: "Chờ duyệt", revoked: "Bị thu hồi", rejected: "Từ chối" };

const MEMBER_STATUS_COLOR = {
    active: "bg-green-100 text-green-800",
    pending: "bg-yellow-100 text-yellow-800",
    revoked: "bg-red-100 text-red-800",
    rejected: "bg-gray-100 text-gray-800",
};

const EVENT_STATUS_MAP = {
    pending: "Chờ duyệt",
    published: "Đang diễn ra",
    locked: "Bị khóa",
    cancelled: "Đã hủy",
    cancelled_pending_refund: "Đang hoàn tiền",
    completed: "Đã kết thúc",
    draft: "Bản nháp",
};

const EVENT_STATUS_COLOR = {
    pending: "bg-yellow-100 text-yellow-800",
    published: "bg-green-100 text-green-800",
    locked: "bg-red-100 text-red-800",
    cancelled: "bg-gray-100 text-gray-800",
    cancelled_pending_refund: "bg-orange-100 text-orange-800",
    completed: "bg-blue-100 text-blue-800",
    draft: "bg-gray-100 text-gray-800",
};

const WITHDRAWAL_STATUS_MAP = {
    pending: "Chờ xử lý",
    approved: "Đã duyệt",
    rejected: "Từ chối",
    completed: "Hoàn tất",
};

const WITHDRAWAL_STATUS_COLOR = {
    pending: "bg-yellow-100 text-yellow-800",
    approved: "bg-blue-100 text-blue-800",
    rejected: "bg-red-100 text-red-800",
    completed: "bg-green-100 text-green-800",
};

const DISPUTE_STATUS_MAP = { open: "Chờ xử lý", resolved: "Đã giải quyết" };

const DISPUTE_STATUS_COLOR = { open: "bg-yellow-100 text-yellow-800", resolved: "bg-green-100 text-green-800" };

const AUDIT_ACTION_MAP = {
    approve_organizer_request: "Duyệt yêu cầu tạo tổ chức",
    reject_organizer_request: "Từ chối yêu cầu tạo tổ chức",
    lock_organization: "Khóa tổ chức",
    unlock_organization: "Mở khóa tổ chức",
    update_bank_info: "Cập nhật tài khoản ngân hàng",
    update_platform_fee: "Cập nhật cấu hình phí",
    delete_platform_fee: "Xóa cấu hình phí",
    approve_withdrawal: "Duyệt lệnh rút tiền",
    reject_withdrawal: "Từ chối lệnh rút tiền",
};

const AdminOrganizerDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [org, setOrg] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("overview");

    const [eventPage, setEventPage] = useState(1);
    const [withdrawalPage, setWithdrawalPage] = useState(1);
    const [disputePage, setDisputePage] = useState(1);

    const [suspendModalOpen, setSuspendModalOpen] = useState(false);
    const [suspendReason, setSuspendReason] = useState("");

    const [feeModalOpen, setFeeModalOpen] = useState(false);
    const [feeType, setFeeType] = useState("PERCENTAGE");
    const [feeValue, setFeeValue] = useState("");

    const fetchData = useCallback(async () => {
        try {
            const res = await adminService.getOrganizerDetails(id, {
                eventPage,
                withdrawalPage,
                disputePage,
                limit: 10,
            });
            if (res.success) {
                setOrg(res.data);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi lấy thông tin tổ chức");
        } finally {
            setLoading(false);
        }
    }, [id, eventPage, withdrawalPage, disputePage]);

    useEffect(() => {
        fetchData();
    }, [id, eventPage, withdrawalPage, disputePage, fetchData]);

    const openFeeModal = () => {
        if (org?.customFee) {
            setFeeType(org.customFee.type.toUpperCase());
            setFeeValue(org.customFee.value);
        } else {
            setFeeType("PERCENTAGE");
            setFeeValue("");
        }
        setFeeModalOpen(true);
    };

    const handleSaveFee = async (e) => {
        e.preventDefault();
        if (!feeValue) {
            toast.error("Vui lòng nhập giá trị phí");
            return;
        }
        try {
            const payload = { type: feeType.toLowerCase(), value: Number(feeValue), applyTo: { orgId: id } };
            const res = await adminService.updatePlatformFee(payload);
            if (res?.success) {
                toast.success("Đã cập nhật phí riêng cho tổ chức");
                setFeeModalOpen(false);
                fetchData();
            }
        } catch (error) {
            toast.error("Lỗi khi cấu hình phí");
        }
    };

    const handleDeleteFee = async () => {
        if (!org?.customFee?._id) return;
        try {
            await adminService.deletePlatformFee(org.customFee._id);
            toast.success("Đã gỡ cấu hình phí riêng");
            setFeeModalOpen(false);
            fetchData();
        } catch (error) {
            toast.error("Lỗi khi gỡ cấu hình phí");
        }
    };

    const handleSuspendClick = () => {
        setSuspendModalOpen(true);
        setSuspendReason("");
    };

    const confirmSuspend = async () => {
        if (!suspendReason.trim()) return;
        try {
            await adminService.toggleLockOrganization(id, true, suspendReason);
            toast.success("Đã khóa tổ chức");
            fetchData();
        } catch (error) {
            toast.error("Lỗi khi khóa tổ chức");
        }
        setSuspendModalOpen(false);
    };

    const handleRestore = async () => {
        try {
            await adminService.toggleLockOrganization(id, false, "Mở khóa tổ chức");
            toast.success("Đã mở khóa tổ chức");
            fetchData();
        } catch (error) {
            toast.error("Lỗi khi mở khóa tổ chức");
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    if (!org || !org.organization) {
        return <div className="text-center text-red-500 mt-10">Không tìm thấy thông tin tổ chức</div>;
    }

    const {
        organization,
        owner,
        members,
        events,
        eventsPagination,
        withdrawals,
        withdrawalsPagination,
        disputes,
        disputesPagination,
        auditLogs,
        stats,
    } = org;

    return (
        <div className="space-y-6 pb-20">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate("/admin/organizers")}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{organization.name}</h1>
                        <p className="text-sm text-gray-500">MST: {organization.taxCode || "N/A"}</p>
                    </div>
                    <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                            organization.status === "approved"
                                ? "bg-green-100 text-green-700"
                                : organization.status === "locked"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-gray-100 text-gray-700"
                        }`}
                    >
                        {organization.status === "approved"
                            ? "Đang hoạt động"
                            : organization.status === "locked"
                              ? "Bị khóa"
                              : organization.status}
                    </span>
                </div>
                <div>
                    {organization.status === "approved" ? (
                        <button
                            onClick={handleSuspendClick}
                            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-medium transition-colors"
                        >
                            <Lock className="w-4 h-4" /> Khóa tổ chức
                        </button>
                    ) : (
                        <button
                            onClick={handleRestore}
                            className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-600 hover:bg-green-100 rounded-lg font-medium transition-colors"
                        >
                            <Unlock className="w-4 h-4" /> Mở khóa
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                    className={`bg-white p-6 rounded-2xl shadow-sm border ${organization.walletBalance < 0 ? "border-red-300" : "border-gray-100"}`}
                >
                    <div className="flex items-center gap-2 mb-2">
                        <Wallet className="w-5 h-5 text-gray-500" />
                        <p className="text-sm text-gray-500 font-medium">Số dư ví (Wallet Balance)</p>
                    </div>
                    <h3
                        className={`text-3xl font-bold mt-2 ${organization.walletBalance < 0 ? "text-red-600" : "text-gray-900"}`}
                    >
                        {formatCurrency(organization.walletBalance)}
                    </h3>
                    {organization.walletBalance < 0 && (
                        <div className="flex items-center gap-1 text-red-500 text-sm mt-2">
                            <AlertTriangle className="w-4 h-4" />
                            <span>Tổ chức đang nợ tiền hệ thống!</span>
                        </div>
                    )}
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                        <Building2 className="w-5 h-5 text-gray-500" />
                        <p className="text-sm text-gray-500 font-medium">Thông tin ngân hàng</p>
                    </div>
                    {organization.bankAccountInfo?.bankName ? (
                        <div className="mt-2 space-y-1">
                            <p className="text-lg font-bold text-gray-900">{organization.bankAccountInfo.bankName}</p>
                            <p className="text-gray-600">
                                STK: <span className="font-medium">{organization.bankAccountInfo.accountNumber}</span>
                            </p>
                            <p className="text-gray-600">
                                Chủ TK:{" "}
                                <span className="font-medium">{organization.bankAccountInfo.accountHolder}</span>
                            </p>
                        </div>
                    ) : (
                        <p className="text-gray-400 mt-2 italic">Chưa cập nhật thông tin ngân hàng</p>
                    )}
                </div>
            </div>

            <div className="border-b border-gray-200">
                <nav className="flex gap-6">
                    {["overview", "events", "withdrawals", "disputes", "members", "audit"].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                                activeTab === tab
                                    ? "border-primary-600 text-primary-600"
                                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                            }`}
                        >
                            {tab === "overview"
                                ? "Tổng quan"
                                : tab === "events"
                                  ? "Sự kiện"
                                  : tab === "withdrawals"
                                    ? "Rút tiền"
                                    : tab === "disputes"
                                      ? "Khiếu nại"
                                      : tab === "members"
                                        ? "Thành viên"
                                        : "Lịch sử"}
                        </button>
                    ))}
                </nav>
            </div>

            {activeTab === "overview" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4">
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <Users className="w-5 h-5" /> Thông tin liên hệ
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm text-gray-500">Chủ sở hữu</p>
                                    <p className="font-medium text-gray-900">{owner?.full_name}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">Email</p>
                                    <p className="font-medium text-gray-900">{owner?.email}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">Số điện thoại</p>
                                    <p className="font-medium text-gray-900">{owner?.phone || "N/A"}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="space-y-6">
                        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <Activity className="w-5 h-5" /> Thống kê
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                                    <span className="text-gray-600">Tổng số sự kiện</span>
                                    <span className="font-bold text-gray-900">{stats?.eventsCount || 0}</span>
                                </div>
                                {stats?.eventsByStatus && Object.keys(stats.eventsByStatus).length > 0 && (
                                    <div className="pl-4 py-2 bg-gray-50 rounded-lg space-y-2 mb-3">
                                        {Object.entries(stats.eventsByStatus).map(([status, count]) => (
                                            <div key={status} className="flex justify-between items-center text-sm">
                                                <span className="text-gray-500">
                                                    {EVENT_STATUS_MAP[status] || status}
                                                </span>
                                                <span className="font-medium text-gray-700">{count}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                                    <span className="text-gray-600">Tổng vé đã bán</span>
                                    <span className="font-bold text-gray-900">{stats?.totalTicketsSold || 0}</span>
                                </div>
                                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                                    <span className="text-gray-600">Tổng doanh thu </span>
                                    <span className="font-bold text-gray-900">
                                        {formatCurrency(stats?.totalGmv || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                                    <span className="text-gray-600">Phí nền tảng </span>
                                    <span className="font-bold text-gray-900">
                                        {formatCurrency(stats?.adminNetRevenue || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                                    <span className="text-gray-600">Đã giải ngân </span>
                                    <span className="font-bold text-gray-900">
                                        {formatCurrency(stats?.totalEscrowReleased || 0)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                                    <span className="text-gray-600">Đã rút tiền </span>
                                    <span className="font-bold text-gray-900">
                                        {formatCurrency(stats?.totalWithdrawn || 0)}
                                    </span>
                                </div>
                                {stats?.openDisputesCount > 0 && (
                                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
                                        <AlertTriangle className="w-5 h-5" />
                                        <span className="text-sm font-medium">
                                            Khiếu nại đang mở: {stats.openDisputesCount}
                                        </span>
                                    </div>
                                )}
                                <div className="mt-6 pt-4 border-t border-gray-200">
                                    <div className="flex justify-between items-center mb-3">
                                        <span className="text-gray-600 font-medium">Mức phí áp dụng:</span>
                                        {org?.customFee ? (
                                            <span className="px-2.5 py-1 bg-purple-100 text-purple-700 text-sm font-bold rounded-lg border border-purple-200">
                                                {org.customFee.type === "percentage"
                                                    ? `${org.customFee.value}%`
                                                    : `${org.customFee.value.toLocaleString()} đ`}{" "}
                                                (Riêng)
                                            </span>
                                        ) : (
                                            <span className="px-2.5 py-1 bg-gray-100 text-gray-600 text-sm font-bold rounded-lg border border-gray-200">
                                                Mặc định
                                            </span>
                                        )}
                                    </div>
                                    <button
                                        onClick={openFeeModal}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg text-sm font-medium transition-colors border border-gray-200"
                                    >
                                        <Settings className="w-4 h-4" /> Cấu hình phí riêng
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "events" && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-4">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4">Tên sự kiện</th>
                                <th className="px-6 py-4">Ngày diễn ra</th>
                                <th className="px-6 py-4">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {events?.map((ev) => (
                                <tr
                                    key={ev._id}
                                    className="hover:bg-gray-50 cursor-pointer"
                                    onClick={() => navigate(`/admin/events/${ev._id}`)}
                                >
                                    <td className="px-6 py-4 font-medium text-primary-600 hover:underline">
                                        {ev.name}
                                    </td>
                                    <td className="px-6 py-4 text-gray-500">
                                        {new Date(ev.startDate).toLocaleDateString("vi-VN")}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span
                                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${EVENT_STATUS_COLOR[ev.status] || "bg-gray-100 text-gray-800"}`}
                                        >
                                            {EVENT_STATUS_MAP[ev.status] || ev.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {(!events || events.length === 0) && (
                                <tr>
                                    <td colSpan="3" className="px-6 py-8 text-center text-gray-500">
                                        Chưa có sự kiện nào
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === "withdrawals" && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-4">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4">Mã rút tiền</th>
                                <th className="px-6 py-4">Ngày yêu cầu</th>
                                <th className="px-6 py-4">Số tiền</th>
                                <th className="px-6 py-4">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {withdrawals?.map((req) => (
                                <tr
                                    key={req._id}
                                    className="hover:bg-gray-50 cursor-pointer"
                                    onClick={() =>
                                        navigate("/admin/finance", {
                                            state: {
                                                selectedWithdrawal: {
                                                    ...req,
                                                    orgId: { _id: org.organization._id, name: org.organization.name },
                                                },
                                                openApproveModal: req.status === "pending",
                                            },
                                        })
                                    }
                                >
                                    <td className="px-6 py-4 font-medium text-gray-900">{req._id.substring(0, 8)}</td>
                                    <td className="px-6 py-4 text-gray-500">
                                        {new Date(req.createdAt).toLocaleDateString("vi-VN")}
                                    </td>
                                    <td className="px-6 py-4 font-bold text-gray-900">{formatCurrency(req.amount)}</td>
                                    <td className="px-6 py-4">
                                        <span
                                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${WITHDRAWAL_STATUS_COLOR[req.status] || "bg-gray-100"}`}
                                        >
                                            {WITHDRAWAL_STATUS_MAP[req.status] || req.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {(!withdrawals || withdrawals.length === 0) && (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                                        Không có yêu cầu rút tiền nào
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === "disputes" && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-4">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4">Loại</th>
                                <th className="px-6 py-4">Lý do</th>
                                <th className="px-6 py-4">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {disputes?.map((dispute) => (
                                <tr key={dispute._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium text-gray-900">{dispute.type}</td>
                                    <td className="px-6 py-4 text-gray-500">{dispute.reason}</td>
                                    <td className="px-6 py-4">
                                        <span
                                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${DISPUTE_STATUS_COLOR[dispute.status] || "bg-gray-100"}`}
                                        >
                                            {DISPUTE_STATUS_MAP[dispute.status] || dispute.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {(!disputes || disputes.length === 0) && (
                                <tr>
                                    <td colSpan="3" className="px-6 py-8 text-center text-gray-500">
                                        Không có khiếu nại nào
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === "members" && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-4">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4">Tên thành viên</th>
                                <th className="px-6 py-4">Email</th>
                                <th className="px-6 py-4">Vai trò</th>
                                <th className="px-6 py-4">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {members?.map((mem) => (
                                <tr key={mem._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium text-gray-900">{mem.userId?.full_name}</td>
                                    <td className="px-6 py-4 text-gray-500">{mem.userId?.email}</td>
                                    <td className="px-6 py-4">
                                        <span
                                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${mem.role === "owner" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}
                                        >
                                            {mem.role === "owner" ? "Owner" : mem.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span
                                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${MEMBER_STATUS_COLOR[mem.status] || "bg-gray-100 text-gray-800"}`}
                                        >
                                            {MEMBER_STATUS_MAP[mem.status] || mem.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === "audit" && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mt-4">
                    <div className="space-y-4">
                        {auditLogs?.map((log) => (
                            <div key={log._id} className="flex gap-4 pb-4 border-b border-gray-100 last:border-0">
                                <div className="text-sm text-gray-500 whitespace-nowrap">
                                    {new Date(log.created_at || log.createdAt).toLocaleString("vi-VN")}
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-900">
                                        {AUDIT_ACTION_MAP[log.action] || log.action}
                                    </p>
                                    <p className="text-sm text-gray-600 mt-1">{log.reason}</p>
                                    <p className="text-xs text-gray-400 mt-1">
                                        Thực hiện bởi: {log.actor_id?.full_name || "Admin"}
                                    </p>
                                </div>
                            </div>
                        ))}
                        {(!auditLogs || auditLogs.length === 0) && (
                            <p className="text-center text-gray-500">Chưa có lịch sử hoạt động</p>
                        )}
                    </div>
                </div>
            )}

            {suspendModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl relative animate-fadeIn">
                        <div className="flex items-center gap-3 text-red-600 mb-4">
                            <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center">
                                <Ban className="w-5 h-5" />
                            </div>
                            <h3 className="text-xl font-bold">Xác nhận khóa tổ chức</h3>
                        </div>
                        <p className="text-gray-600 mb-4">
                            Tổ chức này sẽ không thể tạo thêm sự kiện mới. Các sự kiện đang chờ duyệt sẽ bị hủy tự động.
                            Các sự kiện đang diễn ra sẽ bị khóa.
                        </p>
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Lý do khóa <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                value={suspendReason}
                                onChange={(e) => setSuspendReason(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-colors"
                                rows="3"
                                placeholder="Nhập lý do chi tiết để tổ chức có thể xem lại..."
                            />
                        </div>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setSuspendModalOpen(false)}
                                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                onClick={confirmSuspend}
                                disabled={!suspendReason.trim()}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Xác nhận khóa
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {feeModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="text-lg font-bold text-gray-800">Cấu hình phí riêng</h3>
                            <button
                                onClick={() => setFeeModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-full"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSaveFee} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Loại phí</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setFeeType("PERCENTAGE")}
                                        className={`flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg border ${feeType === "PERCENTAGE" ? "bg-[#1F7A54] text-white border-[#1F7A54]" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"}`}
                                    >
                                        <Percent className="w-4 h-4 mr-1.5" /> Phần trăm
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFeeType("FIXED")}
                                        className={`flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg border ${feeType === "FIXED" ? "bg-[#1F7A54] text-white border-[#1F7A54]" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"}`}
                                    >
                                        <DollarSign className="w-4 h-4 mr-1.5" /> Cố định
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Giá trị</label>
                                <input
                                    type="number"
                                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                    value={feeValue}
                                    onChange={(e) => setFeeValue(e.target.value)}
                                    placeholder={feeType === "PERCENTAGE" ? "VD: 5" : "VD: 10000"}
                                />
                            </div>
                            <div className="pt-4 flex gap-3">
                                {org?.customFee && (
                                    <button
                                        type="button"
                                        onClick={handleDeleteFee}
                                        className="w-1/3 inline-flex justify-center items-center px-4 py-2.5 bg-red-50 text-red-600 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
                                    >
                                        Xóa
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={!feeValue}
                                    className={`inline-flex justify-center items-center px-4 py-2.5 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e] transition-colors disabled:opacity-50 ${org?.customFee ? "w-2/3" : "w-full"}`}
                                >
                                    Lưu cấu hình
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminOrganizerDetail;
