import { useState, useEffect, useCallback } from "react";
import { Search, Lock, Unlock, X, Eye, UsersRound, ChevronLeft, ChevronRight, Banknote } from "lucide-react";
import { adminService } from "../../services/adminService";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { DEFAULT_AVATAR } from "../../utils/constants";
import { exportToExcel } from "../../utils/excelUtils";
import toast from "react-hot-toast";

const ACTION_LABELS = {
    publish_event: "Xuất bản sự kiện",
    create_event: "Tạo sự kiện mới",
    update_event: "Cập nhật sự kiện",
    delete_event: "Xóa sự kiện",
    login: "Đăng nhập hệ thống",
    logout: "Đăng xuất",
    register: "Đăng ký tài khoản",
    buy_ticket: "Mua vé",
    cancel_order: "Hủy đơn hàng",
    cancel_event: "Hủy sự kiện",
    resale_ticket: "Bán lại vé",
    update_profile: "Cập nhật hồ sơ",
    lock_user: "Khóa tài khoản",
    unlock_user: "Mở khóa tài khoản",
    approve_org: "Duyệt tổ chức",
    reject_org: "Từ chối tổ chức",
    request_org: "Gửi yêu cầu mở tổ chức",
    gift_ticket: "Tặng vé",
    approve_event: "Duyệt sự kiện",
    update_system_settings: "Cập nhật cấu hình hệ thống",
};

const TICKET_STATUS_MAP = {
    active: "Có hiệu lực",
    checked_in: "Đã check-in",
    cancelled: "Đã hủy",
    transferred: "Đã chuyển nhượng",
    listed: "Đang bán lại",
    locked: "Đã khóa",
};

const TICKET_STATUS_COLOR = {
    active: "bg-green-100 text-green-700",
    checked_in: "bg-blue-100 text-blue-700",
    cancelled: "bg-red-100 text-red-700",
    transferred: "bg-purple-100 text-purple-700",
    listed: "bg-yellow-100 text-yellow-700",
    locked: "bg-gray-100 text-gray-700",
};

const TX_TYPE_MAP = {
    deposit: "Nạp tiền",
    withdrawal: "Rút tiền",
    ticket_purchase: "Mua vé",
    ticket_sale: "Bán vé",
    resale_sale: "Bán lại vé",
    refund: "Hoàn tiền",
    refund_event_cancelled: "Hoàn tiền (sự kiện hủy)",
    system_addition: "Cộng tiền hệ thống",
    system_deduction: "Trừ tiền hệ thống",
    platform_fee: "Phí nền tảng",
    escrow_release: "Nhận tiền giữ chỗ",
    event_deposit: "Cọc sự kiện",
    deposit_refund: "Hoàn cọc sự kiện",
    mock_topup: "Nạp tiền (Test)",
    topup: "Nạp tiền",
};

const TX_STATUS_MAP = {
    pending: "Chờ xử lý",
    completed: "Hoàn thành",
    success: "Hoàn thành",
    failed: "Thất bại",
    cancelled: "Đã hủy",
};

const renderActivityDetails = (act) => {
    if (typeof act.details === "object" && act.details !== null) {
        return (
            <div className="mt-2 space-y-2 bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                {Object.entries(act.details).map(([key, value]) => {
                    let displayValue;
                    if (typeof value === "object" && value !== null) {
                        displayValue = (
                            <span className="text-gray-600 bg-gray-50 px-2 py-1 rounded text-xs break-all border border-gray-200 block mt-1">
                                {JSON.stringify(value)}
                            </span>
                        );
                    } else if (typeof value === "boolean") {
                        displayValue = (
                            <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider inline-block ${value ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                            >
                                {value ? "Bật" : "Tắt"}
                            </span>
                        );
                    } else {
                        displayValue = (
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100 inline-block">
                                {String(value)}
                            </span>
                        );
                    }
                    return (
                        <div key={key} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-xs">
                            <span className="font-bold text-gray-600 capitalize flex items-center gap-1.5 min-w-25">
                                <span className="w-1 h-1 rounded-full bg-emerald-400"></span>
                                {key.replace(/_/g, " ")}
                            </span>
                            {displayValue}
                        </div>
                    );
                })}
            </div>
        );
    }
    return <p className="text-xs text-gray-500 mt-1">{act.details || act.reason || "Không có chi tiết"}</p>;
};

const UserManagementPage = () => {
    const [users, setUsers] = useState([]);

    const [searchTerm, setSearchTerm] = useState("");
    const [roleFilter, setRoleFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");

    const [lockModalOpen, setLockModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [lockReason, setLockReason] = useState("");
    const [error, setError] = useState(null);

    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedUserDetails, setSelectedUserDetails] = useState(null);
    const [isLoadingDetails, setIsLoadingDetails] = useState(false);

    const [detailTab, setDetailTab] = useState("overview"); // overview, tickets, transactions
    const [userTickets, setUserTickets] = useState([]);
    const [userTransactions, setUserTransactions] = useState([]);
    const [loadingTabContent, setLoadingTabContent] = useState(false);
    const [tabPagination, setTabPagination] = useState({ page: 1, limit: 10, totalPages: 1, total: 0 });

    const [topupModalOpen, setTopupModalOpen] = useState(false);
    const [topupAmount, setTopupAmount] = useState("");
    const [topupReason, setTopupReason] = useState("");
    const [isToppingUp, setIsToppingUp] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const USERS_PER_PAGE = 10;

    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [selectedTicketHistory, setSelectedTicketHistory] = useState([]);
    const [isFetchingHistory, setIsFetchingHistory] = useState(false);
    const [selectedTicketCode, setSelectedTicketCode] = useState("");

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                setError(null);
                const response = await adminService.getUsers();

                if (response && response.success && response.data) {
                    const rawUsers = response.data.users || response.data || [];
                    const formattedUsers = Array.isArray(rawUsers)
                        ? rawUsers.map((u) => ({
                              id: u.userId || u._id,
                              name: u.fullName || u.email.split("@")[0],
                              email: u.email,
                              role: u.role === "customer" ? "Khách" : u.role === "organizer" ? "Ban Tổ Chức" : "Admin",
                              joinDate: formatDate(u.createdAt),
                              status: u.status === "active" ? "Active" : "Locked",
                              raw: u,
                          }))
                        : [];

                    setUsers(formattedUsers);
                } else {
                    setError("Dữ liệu trả về không hợp lệ từ server.");
                }
            } catch (err) {
                console.error("Lỗi lấy dữ liệu người dùng:", err);
                if (err.response && err.response.status === 403) {
                    setError("Lỗi 403: Bạn không có quyền Admin để xem danh sách này.");
                } else {
                    setError(err.response?.data?.message || "Lỗi tải dữ liệu người dùng.");
                }
            }
        };
        fetchUsers();
    }, []);

    const handleLockUnlock = async (user) => {
        if (user.status === "Active") {
            setSelectedUser(user);
            setLockReason("");
            setLockModalOpen(true);
        } else {
            try {
                await adminService.toggleLockUser(user.id, false, "Mở khóa");
                setUsers(users.map((u) => (u.id === user.id ? { ...u, status: "Active" } : u)));
            } catch (error) {
                console.error("Lỗi khi mở khóa", error);
            }
        }
    };

    const confirmLock = async () => {
        if (!lockReason.trim()) return;
        try {
            await adminService.toggleLockUser(selectedUser.id, true, lockReason);
            setUsers(users.map((u) => (u.id === selectedUser.id ? { ...u, status: "Locked" } : u)));
            setLockModalOpen(false);
        } catch (error) {
            console.error("Lỗi khi khóa tài khoản", error);
        }
    };

    const handleTopupClick = (user) => {
        setSelectedUser(user);
        setTopupAmount("");
        setTopupReason("");
        setTopupModalOpen(true);
    };

    const confirmTopup = async () => {
        if (!topupAmount || topupAmount <= 0) return;
        if (!topupReason.trim()) return;

        try {
            setIsToppingUp(true);
            const res = await adminService.topupUser(selectedUser.id, {
                amount: Number(topupAmount),
                reason: topupReason.trim(),
            });
            if (res.success) {
                toast.success(res.message || "Nạp tiền thành công!");
                setTopupModalOpen(false);
            }
        } catch (err) {
            console.error("Lỗi nạp tiền", err);
            toast.error(err.response?.data?.message || "Lỗi khi nạp tiền");
        } finally {
            setIsToppingUp(false);
        }
    };

    const handleViewDetails = async (user) => {
        setSelectedUser(user);
        setDetailModalOpen(true);
        setIsLoadingDetails(true);
        setDetailTab("overview");

        try {
            const res = await adminService.getUserDetails(user.id);
            if (res && res.success) {
                setSelectedUserDetails(res.data);
            }
        } catch (error) {
            console.error("Lỗi lấy chi tiết người dùng", error);
        } finally {
            setIsLoadingDetails(false);
        }
    };

    const fetchTabContent = useCallback(
        async (tab, page = 1) => {
            if (!selectedUser) return;
            setLoadingTabContent(true);
            try {
                if (tab === "tickets") {
                    const res = await adminService.getUserTickets(selectedUser.id, {
                        page,
                        limit: tabPagination.limit,
                    });
                    if (res.success) {
                        setUserTickets(res.data.tickets);
                        setTabPagination((prev) => ({
                            ...prev,
                            page: res.data.pagination.page,
                            totalPages: res.data.pagination.totalPages,
                            total: res.data.pagination.total,
                        }));
                    }
                } else if (tab === "transactions") {
                    const res = await adminService.getUserWalletTransactions(selectedUser.id, {
                        page,
                        limit: tabPagination.limit,
                    });
                    if (res.success) {
                        setUserTransactions(res.data.transactions);
                        setTabPagination((prev) => ({
                            ...prev,
                            page: res.data.pagination.page,
                            totalPages: res.data.pagination.totalPages,
                            total: res.data.pagination.total,
                        }));
                    }
                }
            } catch (err) {
                console.error("Lỗi tải data tab", err);
            } finally {
                setLoadingTabContent(false);
            }
        },
        [selectedUser, tabPagination.limit],
    );

    useEffect(() => {
        if (detailModalOpen && (detailTab === "tickets" || detailTab === "transactions")) {
            fetchTabContent(detailTab, tabPagination.page);
        }
    }, [detailTab, tabPagination.page, detailModalOpen, fetchTabContent]);

    const handleTabChange = (tab) => {
        setDetailTab(tab);
        setTabPagination((prev) => ({ ...prev, page: 1 }));
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, roleFilter, statusFilter]);

    const filteredUsers = users.filter((user) => {
        const matchesSearch =
            user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = roleFilter === "All" || user.role === roleFilter;
        const matchesStatus = statusFilter === "All" || user.status === statusFilter;
        return matchesSearch && matchesRole && matchesStatus;
    });

    const handleExport = () => {
        const dataToExport = filteredUsers.map((u, index) => ({
            STT: index + 1,
            "Tên người dùng": u.name,
            Email: u.email,
            "Vai trò": u.role,
            "Ngày tham gia": u.joinDate,
            "Trạng thái": u.status === "Active" ? "Hoạt động" : "Bị khóa",
        }));
        exportToExcel(dataToExport, "Danh_sach_nguoi_dung");
    };

    const handleViewHistory = async (ticket) => {
        try {
            setSelectedTicketCode(ticket.ticketCode);
            setHistoryModalOpen(true);
            setIsFetchingHistory(true);
            const res = await adminService.getTicketHistory(ticket._id);
            if (res.success) {
                setSelectedTicketHistory(res.data);
            }
        } catch (error) {
            toast.error("Không thể lấy lịch sử vé");
        } finally {
            setIsFetchingHistory(false);
        }
    };

    const totalPages = Math.ceil(filteredUsers.length / USERS_PER_PAGE);
    const startIndex = (currentPage - 1) * USERS_PER_PAGE;
    const paginatedUsers = filteredUsers.slice(startIndex, startIndex + USERS_PER_PAGE);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800"> Quản lý Người dùng</h2>
                    <p className="text-sm text-gray-500 mt-1">Quản lý tài khoản và phân quyền hệ thống</p>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg">
                    <p>{error}</p>
                </div>
            )}

            <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên hoặc email..."
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent transition-all"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="flex gap-4">
                    <select
                        className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54] bg-white cursor-pointer"
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                    >
                        <option value="All">Tất cả vai trò</option>
                        <option value="Khách">Khách</option>
                        <option value="Ban Tổ Chức">Ban tổ chức</option>
                        <option value="Admin">Admin</option>
                    </select>
                    <select
                        className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54] bg-white cursor-pointer"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="All">Tất cả trạng thái</option>
                        <option value="Active">Đang hoạt động</option>
                        <option value="Locked">Bị khóa</option>
                    </select>

                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors shadow-sm whitespace-nowrap"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                            />
                        </svg>
                        Xuất Excel
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mt-6">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4">Tên người dùng</th>
                                <th className="px-6 py-4">Email</th>
                                <th className="px-6 py-4">Vai trò</th>
                                <th className="px-6 py-4">Ngày tham gia</th>
                                <th className="px-6 py-4">Trạng thái</th>
                                <th className="px-6 py-4">Hành động</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y devide-gray-100">
                            {paginatedUsers.map((user) => (
                                <tr
                                    key={user.id}
                                    onClick={() => handleViewDetails(user)}
                                    className="border-b border-gray-50 last:border-0 hover:bg-gray-100 cursor-pointer transition-colors"
                                >
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <img
                                                src={user.raw?.avatarUrl || DEFAULT_AVATAR}
                                                alt="avatar"
                                                className="w-8 h-8 rounded-full border border-gray-50"
                                            />
                                            <span className="font-semibold text-gray-800">{user.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">{user.raw.email}</td>
                                    <td className="px-6 py-4">
                                        <span
                                            className={`whitespace-nowrap px-2.5 py-1 rounded-md text-xs font-medium border ${user.role === "Admin" ? "bg-purple-50 text-purple-700 border-purple-200" : user.role === "Ban Tổ Chức" ? "bg-blue-40 text-blue-700 border-purple-200" : "bg-gray-50 text-gray-700 border-gray-200"}`}
                                        >
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">{user.joinDate}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div
                                            className={`flex items-center gap-1.5 text-xs font-medium ${user.status === "Active" ? "text-emerald-600" : "text-red-600"}`}
                                        >
                                            <span
                                                className={`w-2 h-2 rounded-full ${user.status === "Active" ? "bg-emerald-500" : "bg-red-500"}`}
                                            ></span>
                                            {user.status === "Active" ? "Đang hoạt động" : "Bị khóa"}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right whitespace-nowrap">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                className="inline-flex items-center justify-center p-1.5 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 transition-colors"
                                                title="Nạp tiền"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleTopupClick(user);
                                                }}
                                            >
                                                <Banknote className="w-4 h-4" />
                                            </button>

                                            <button
                                                className={`inline-flex flex-row items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                                    user.status === "Active"
                                                        ? "bg-red-50 text-red-600 hover:bg-red-100"
                                                        : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                                }`}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleLockUnlock(user);
                                                }}
                                            >
                                                {user.status === "Active" ? (
                                                    <>
                                                        <Lock className="w-3.5 h-3.5" /> <span>Khóa</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Unlock className="w-3.5 h-3.5" /> <span>Mở khóa</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}

                            {paginatedUsers.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                                        Không tìm thấy người dùng nào phù hợp với bộ lọc hiện tại.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50/50">
                        <div className="text-sm text-gray-500 font-medium">
                            Hiển thị <span className="text-gray-900">{startIndex + 1}</span> đến{" "}
                            <span className="text-gray-900">
                                {Math.min(startIndex + USERS_PER_PAGE, filteredUsers.length)}
                            </span>{" "}
                            trong tổng số <span className="text-gray-900">{filteredUsers.length}</span> kết quả
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>

                            <div className="flex items-center gap-1">
                                {Array.from({ length: totalPages }).map((_, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setCurrentPage(idx + 1)}
                                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${currentPage === idx + 1 ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100"}`}
                                    >
                                        {idx + 1}
                                    </button>
                                ))}
                            </div>

                            <button
                                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
            {lockModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden transform transition-all">
                        <div className="flex justify-between items-center p-5 border-b border-gray-100 bg-gray-50">
                            <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                                <Lock className="text-red-500 w-5 h-5" /> Cảnh báo khóa tài khoản
                            </h3>
                            <button
                                onClick={() => setLockModalOpen(false)}
                                className="text-gray-400 hover:text-red-500 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <p className="text-sm text-gray-600">
                                Bạn sắp khóa tài khoản <strong>{selectedUser?.name}</strong>. Hành động này sẽ ngăn
                                người dùng đăng nhập. Vui lòng nhập lý do:
                            </p>
                            <textarea
                                className="w-full border border-gray-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 transition-all bg-gray-50 focus:bg-white"
                                rows="3"
                                placeholder="Nhập lý do vi phạm của người dùng này..."
                                value={lockReason}
                                onChange={(e) => setLockReason(e.target.value)}
                            ></textarea>
                        </div>

                        <div className="p-5 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                            <button
                                onClick={() => setLockModalOpen(false)}
                                className="px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-100 transition-all"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                onClick={confirmLock}
                                disabled={!lockReason.trim()}
                                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-red-600/30"
                            >
                                Xác nhận Khóa
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {detailModalOpen && selectedUser && (
                <div className="fixed inset-0 z-50 overflow-hidden">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
                        onClick={() => setDetailModalOpen(false)}
                    ></div>

                    <div className="fixed inset-y-0 right-0 max-w-2xl w-full bg-white shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out translate-x-0 animate-in slide-in-from-right-full">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50/50">
                            <h3 className="font-black text-xl text-gray-800 tracking-tight">Hồ sơ chi tiết</h3>
                            <button
                                onClick={() => setDetailModalOpen(false)}
                                className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-2 rounded-full transition-all"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6">
                            <div className="flex flex-col items-center mb-6">
                                <div className="relative">
                                    <img
                                        src={selectedUser.raw?.avatarUrl || DEFAULT_AVATAR}
                                        alt={selectedUser.name}
                                        className="w-32 h-32 rounded-full object-cover shadow-lg border-4 border-white"
                                    />
                                    <span
                                        className={`absolute bottom-2 right-2 w-5 h-5 rounded-full border-2 border-white ${selectedUser.status === "Active" ? "bg-green-500" : "bg-red-500"}`}
                                    ></span>
                                </div>

                                <h2 className="text-2xl font-black text-gray-900 mt-4">{selectedUser.name}</h2>
                                <p className="text-sm font-medium text-gray-500">{selectedUser.email}</p>

                                <div className="mt-4 flex items-center gap-2">
                                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-gray-100 text-gray-700">
                                        {selectedUser.role}
                                    </span>
                                </div>
                            </div>
                            <div className="space-y-6">
                                <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100">
                                    <h4 className="text-xs font-black text-gray-400 uppercase tracking-wider mb-4">
                                        Thông tin liên lạc
                                    </h4>
                                    <div className="space-y-4">
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Số điện thoại</p>
                                            <p className="text-sm font-bold text-gray-900 mt-1">
                                                {selectedUser.raw?.phone || "Chưa cập nhật"}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Ngày tham gia hệ thống</p>
                                            <p className="text-sm font-bold text-gray-900 mt-1">
                                                {selectedUser.joinDate}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-6 mt-6">
                                <div className="grid grid-cols-2 gap-4">
                                    {selectedUser.role === "Ban Tổ Chức" ? (
                                        <>
                                            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex flex-col items-center justify-center text-center hover:scale-105 transition-transform">
                                                <span className="text-xl font-black text-emerald-600">
                                                    {isLoadingDetails
                                                        ? "..."
                                                        : selectedUserDetails?.stats?.totalEvents || 0}
                                                </span>
                                                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider mt-1">
                                                    Sự kiện đã tạo
                                                </span>
                                            </div>
                                            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex flex-col items-center justify-center text-center hover:scale-105 transition-transform">
                                                <span className="text-xl font-black text-blue-600">
                                                    {isLoadingDetails
                                                        ? "..."
                                                        : selectedUserDetails?.stats?.totalTicketsSold || 0}
                                                </span>
                                                <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider mt-1">
                                                    Vé bán ra
                                                </span>
                                            </div>
                                            <div className="col-span-2 bg-linear-to-r from-amber-50 to-yellow-50 p-4 rounded-xl border border-amber-100 flex flex-col items-center justify-center text-center shadow-sm hover:shadow-md transition-all">
                                                <span className="text-2xl font-black text-amber-600">
                                                    {isLoadingDetails
                                                        ? "..."
                                                        : selectedUserDetails?.stats?.totalCommissionFromOrganizer
                                                          ? new Intl.NumberFormat("vi-VN", {
                                                                style: "currency",
                                                                currency: "VND",
                                                            }).format(
                                                                selectedUserDetails.stats.totalCommissionFromOrganizer,
                                                            )
                                                          : "0 ₫"}
                                                </span>
                                                <span className="text-xs font-bold text-amber-800 uppercase tracking-wider mt-1">
                                                    Tổng hoa hồng đã thu (Sàn)
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 flex flex-col items-center justify-center text-center hover:scale-105 transition-transform">
                                                <span className="text-xl font-black text-purple-600">
                                                    {isLoadingDetails
                                                        ? "..."
                                                        : selectedUserDetails?.stats?.totalTicketsBought || 0}
                                                </span>
                                                <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider mt-1">
                                                    Vé đã mua
                                                </span>
                                            </div>
                                            <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 flex flex-col items-center justify-center text-center hover:scale-105 transition-transform">
                                                <span className="text-xl font-black text-orange-600">
                                                    {isLoadingDetails
                                                        ? "..."
                                                        : selectedUserDetails?.stats?.totalSpent
                                                          ? new Intl.NumberFormat("vi-VN", {
                                                                style: "currency",
                                                                currency: "VND",
                                                            }).format(selectedUserDetails.stats.totalSpent)
                                                          : "0 ₫"}
                                                </span>
                                                <span className="text-[10px] font-bold text-orange-800 uppercase tracking-wider mt-1">
                                                    Tổng chi tiêu
                                                </span>
                                            </div>
                                            <div className="col-span-2 grid grid-cols-2 gap-4 mt-2">
                                                <div className="bg-teal-50 p-4 rounded-xl border border-teal-100 flex flex-col items-center justify-center text-center hover:scale-105 transition-transform">
                                                    <span className="text-xl font-black text-teal-600">
                                                        {isLoadingDetails
                                                            ? "..."
                                                            : selectedUserDetails?.stats?.totalResaleTicketsSold || 0}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider mt-1">
                                                        Vé bán lại
                                                    </span>
                                                </div>
                                                <div className="bg-rose-50 p-4 rounded-xl border border-rose-100 flex flex-col items-center justify-center text-center hover:scale-105 transition-transform">
                                                    <span className="text-xl font-black text-rose-600">
                                                        {isLoadingDetails
                                                            ? "..."
                                                            : selectedUserDetails?.stats?.totalCommissionFromResale
                                                              ? new Intl.NumberFormat("vi-VN", {
                                                                    style: "currency",
                                                                    currency: "VND",
                                                                }).format(
                                                                    selectedUserDetails.stats.totalCommissionFromResale,
                                                                )
                                                              : "0 ₫"}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider mt-1">
                                                        Hoa hồng thu được
                                                    </span>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="mt-6">
                                <div className="flex border-b border-gray-200">
                                    <button
                                        className={`py-2 px-4 text-sm font-semibold border-b-2 ${detailTab === "overview" ? "border-[#1F7A54] text-[#1F7A54]" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                                        onClick={() => handleTabChange("overview")}
                                    >
                                        Tổng quan
                                    </button>
                                    {selectedUser.role === "Khách" && (
                                        <button
                                            className={`py-2 px-4 text-sm font-semibold border-b-2 ${detailTab === "tickets" ? "border-[#1F7A54] text-[#1F7A54]" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                                            onClick={() => handleTabChange("tickets")}
                                        >
                                            Vé đã mua
                                        </button>
                                    )}
                                    <button
                                        className={`py-2 px-4 text-sm font-semibold border-b-2 ${detailTab === "transactions" ? "border-[#1F7A54] text-[#1F7A54]" : "border-transparent text-gray-500 hover:text-gray-700"}`}
                                        onClick={() => handleTabChange("transactions")}
                                    >
                                        Lịch sử Giao dịch
                                    </button>
                                </div>

                                <div className="py-4">
                                    {detailTab === "overview" && (
                                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                                            <h4 className="text-xs font-black text-gray-800 uppercase tracking-wider mb-4 flex items-center justify-between">
                                                Hoạt động gần đây
                                                <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                                                    Hệ thống
                                                </span>
                                            </h4>

                                            <div className="relative pl-4 space-y-6 before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-linear-to-b before:from-gray-200 before:via-gray-200 before:to-transparent">
                                                {isLoadingDetails ? (
                                                    <div className="flex justify-center p-4">
                                                        <span className="animate-spin w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full"></span>
                                                    </div>
                                                ) : selectedUserDetails?.recentActivities?.length > 0 ? (
                                                    selectedUserDetails.recentActivities.map((act, idx) => (
                                                        <div
                                                            key={act._id || idx}
                                                            className="relative flex items-start gap-4 hover:-translate-y-1 transition-transform"
                                                        >
                                                            <div
                                                                className={`absolute -left-5.25 flex items-center justify-center w-3 h-3 rounded-full border-2 border-white shadow mt-1 ${idx === 0 ? "bg-emerald-500" : "bg-gray-300"}`}
                                                            ></div>

                                                            <div className="w-full bg-gray-50 p-3 rounded-lg border border-gray-100">
                                                                <div className="flex items-center justify-between mb-1">
                                                                    <span className="font-bold text-sm text-gray-800">
                                                                        {ACTION_LABELS[act.action] || act.action}
                                                                    </span>
                                                                </div>
                                                                {renderActivityDetails(act)}
                                                                <span className="text-[10px] font-medium text-gray-400 mt-2 block">
                                                                    {new Date(act.created_at).toLocaleString("vi-VN")}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <p className="text-sm text-gray-500 italic relative z-10 bg-white py-2">
                                                        Chưa có dữ liệu hoạt động nào trong hệ thống.
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {detailTab === "tickets" && (
                                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-sm text-left">
                                                    <thead className="bg-[#1F7A54] text-white">
                                                        <tr>
                                                            <th className="px-4 py-3 text-left font-semibold rounded-tl-lg">
                                                                Mã vé
                                                            </th>
                                                            <th className="px-4 py-3 text-left font-semibold">
                                                                Sự kiện
                                                            </th>
                                                            <th className="px-4 py-3 text-left font-semibold">
                                                                Loại vé
                                                            </th>
                                                            <th className="px-4 py-3 text-left font-semibold">
                                                                Trạng thái
                                                            </th>
                                                            <th className="px-4 py-3 text-center font-semibold rounded-tr-lg w-20"></th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {loadingTabContent ? (
                                                            <tr>
                                                                <td colSpan="5" className="text-center py-8">
                                                                    <span className="animate-spin inline-block w-6 h-6 border-2 border-[#1F7A54] border-t-transparent rounded-full"></span>
                                                                </td>
                                                            </tr>
                                                        ) : userTickets.length === 0 ? (
                                                            <tr>
                                                                <td
                                                                    colSpan="5"
                                                                    className="text-center py-8 text-gray-500"
                                                                >
                                                                    Chưa có vé.
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            userTickets.map((ticket) => (
                                                                <tr
                                                                    key={ticket._id}
                                                                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                                                                >
                                                                    <td className="px-4 py-3 font-mono text-gray-800">
                                                                        {ticket.ticketCode}
                                                                    </td>
                                                                    <td className="px-4 py-3 text-gray-600">
                                                                        {ticket.eventId?.name}
                                                                    </td>
                                                                    <td className="px-4 py-3 text-gray-600">
                                                                        {ticket.ticketTypeId?.name}
                                                                    </td>
                                                                    <td className="px-4 py-3">
                                                                        <span
                                                                            className={`px-2 py-1 rounded text-xs font-semibold ${TICKET_STATUS_COLOR[ticket.status] || "bg-gray-100 text-gray-700"}`}
                                                                        >
                                                                            {TICKET_STATUS_MAP[ticket.status] ||
                                                                                ticket.status}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-4 py-3 text-center">
                                                                        <button
                                                                            onClick={() => handleViewHistory(ticket)}
                                                                            className="text-gray-500 hover:text-[#1F7A54] p-1 rounded-md hover:bg-green-50 transition-colors"
                                                                            title="Xem lịch sử vé"
                                                                        >
                                                                            <Eye size={18} />
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                            {tabPagination.totalPages > 1 && (
                                                <div className="flex justify-center gap-1 p-3 border-t border-gray-100">
                                                    {Array.from({ length: tabPagination.totalPages }).map((_, i) => (
                                                        <button
                                                            key={i}
                                                            onClick={() =>
                                                                setTabPagination((prev) => ({ ...prev, page: i + 1 }))
                                                            }
                                                            className={`w-6 h-6 rounded text-xs ${tabPagination.page === i + 1 ? "bg-[#1F7A54] text-white" : "bg-gray-100 hover:bg-gray-200"}`}
                                                        >
                                                            {i + 1}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {detailTab === "transactions" && (
                                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-sm text-left">
                                                    <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200 text-xs uppercase">
                                                        <tr>
                                                            <th className="px-4 py-3">Ngày</th>
                                                            <th className="px-4 py-3">Loại GD</th>
                                                            <th className="px-4 py-3 text-right">Số tiền</th>
                                                            <th className="px-4 py-3">Trạng thái</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {loadingTabContent ? (
                                                            <tr>
                                                                <td colSpan="4" className="text-center py-8">
                                                                    <span className="animate-spin inline-block w-6 h-6 border-2 border-[#1F7A54] border-t-transparent rounded-full"></span>
                                                                </td>
                                                            </tr>
                                                        ) : userTransactions.length === 0 ? (
                                                            <tr>
                                                                <td
                                                                    colSpan="4"
                                                                    className="text-center py-8 text-gray-500"
                                                                >
                                                                    Chưa có giao dịch nào.
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            userTransactions.map((tx) => (
                                                                <tr
                                                                    key={tx._id}
                                                                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                                                                >
                                                                    <td className="px-4 py-3 text-gray-500 text-xs">
                                                                        {formatDate(tx.createdAt)}
                                                                    </td>
                                                                    <td className="px-4 py-3 text-gray-700">
                                                                        {TX_TYPE_MAP[tx.type] || tx.type}
                                                                    </td>
                                                                    <td className="px-4 py-3 text-right font-bold text-[#1F7A54]">
                                                                        {formatCurrency(tx.amount)}
                                                                    </td>
                                                                    <td className="px-4 py-3">
                                                                        <span
                                                                            className={`px-2 py-1 rounded text-xs font-semibold ${tx.status === "completed" || tx.status === "success" ? "bg-green-100 text-green-700" : tx.status === "pending" ? "bg-yellow-100 text-yellow-700" : tx.status === "failed" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"}`}
                                                                        >
                                                                            {TX_STATUS_MAP[tx.status] || tx.status}
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                            {tabPagination.totalPages > 1 && (
                                                <div className="flex justify-center gap-1 p-3 border-t border-gray-100">
                                                    {Array.from({ length: tabPagination.totalPages }).map((_, i) => (
                                                        <button
                                                            key={i}
                                                            onClick={() =>
                                                                setTabPagination((prev) => ({ ...prev, page: i + 1 }))
                                                            }
                                                            className={`w-6 h-6 rounded text-xs ${tabPagination.page === i + 1 ? "bg-[#1F7A54] text-white" : "bg-gray-100 hover:bg-gray-200"}`}
                                                        >
                                                            {i + 1}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-6 border-t border-gray-100 bg-white space-y-3">
                            <button
                                onClick={() => setDetailModalOpen(false)}
                                className="w-full py-3 text-sm font-bold text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {historyModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md flex flex-col max-h-[85vh] overflow-hidden">
                        <div className="flex items-center justify-between p-4 border-b">
                            <h2 className="text-lg font-bold text-gray-800">
                                Lịch sử vé: <span className="text-[#1F7A54] font-mono">{selectedTicketCode}</span>
                            </h2>
                            <button
                                onClick={() => setHistoryModalOpen(false)}
                                className="text-gray-500 hover:bg-gray-100 p-1.5 rounded-full transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-4 overflow-y-auto bg-gray-50 flex-1">
                            {isFetchingHistory ? (
                                <div className="flex justify-center items-center py-10">
                                    <span className="animate-spin inline-block w-8 h-8 border-4 border-[#1F7A54] border-t-transparent rounded-full"></span>
                                </div>
                            ) : selectedTicketHistory.length === 0 ? (
                                <div className="text-center py-10 text-gray-500">Không có dữ liệu lịch sử</div>
                            ) : (
                                <div className="relative border-l-2 border-[#1F7A54] ml-3 pl-6 space-y-6">
                                    {selectedTicketHistory.map((history, idx) => (
                                        <div key={idx} className="relative">
                                            <div className="absolute -left-7.75 bg-white border-2 border-[#1F7A54] w-4 h-4 rounded-full mt-1.5"></div>
                                            <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-100">
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className="font-semibold text-gray-800 capitalize">
                                                        {history.action.replace(/_/g, " ")}
                                                    </span>
                                                    <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                                                        {formatDate(history.createdAt)}
                                                    </span>
                                                </div>
                                                {history.performedBy && (
                                                    <div className="text-sm text-gray-600">
                                                        Thực hiện bởi:{" "}
                                                        <span className="font-medium text-gray-800">
                                                            {history.performedBy.full_name}
                                                        </span>
                                                    </div>
                                                )}
                                                {history.reason && (
                                                    <div className="text-sm text-gray-500 mt-1 italic">
                                                        Lý do: {history.reason}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="p-4 border-t flex justify-end bg-white">
                            <button
                                onClick={() => setHistoryModalOpen(false)}
                                className="px-5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-lg transition-colors"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {topupModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden transform transition-all">
                        <div className="flex justify-between items-center p-5 border-b border-gray-100 bg-gray-50">
                            <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                                <Banknote className="text-[#1F7A54] w-5 h-5" /> Nạp tiền cho người dùng
                            </h3>
                            <button
                                onClick={() => setTopupModalOpen(false)}
                                className="text-gray-400 hover:text-red-500 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <p className="text-sm text-gray-600">
                                Đang nạp tiền cho tài khoản: <strong>{selectedUser?.name}</strong>
                            </p>
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">
                                    Số tiền (VNĐ) <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    className="w-full border border-gray-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F7A54] transition-all bg-gray-50 focus:bg-white"
                                    placeholder="Ví dụ: 100000"
                                    value={topupAmount}
                                    onChange={(e) => setTopupAmount(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">
                                    Lý do nạp tiền <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    className="w-full border border-gray-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F7A54] transition-all bg-gray-50 focus:bg-white"
                                    rows="2"
                                    placeholder="Nhập lý do nạp tiền bắt buộc..."
                                    value={topupReason}
                                    onChange={(e) => setTopupReason(e.target.value)}
                                ></textarea>
                            </div>
                        </div>

                        <div className="p-5 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                            <button
                                onClick={() => setTopupModalOpen(false)}
                                className="px-4 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-100 transition-all"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                onClick={confirmTopup}
                                disabled={isToppingUp || !topupAmount || !topupReason.trim()}
                                className="px-4 py-2 text-sm font-semibold text-white bg-[#1F7A54] rounded-xl hover:bg-[#165a3d] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-[#1F7A54]/30"
                            >
                                {isToppingUp ? "Đang xử lý..." : "Xác nhận nạp"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
export default UserManagementPage;
