import { useState, useEffect } from 'react';
import { Building2, FileText, CheckCircle, XCircle, Search, Ban, X, ChevronLeft, ChevronRight, Eye, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { exportToExcel } from '../../utils/excelUtils';

const EVENT_STATUS_MAP = {
    pending: "Chờ duyệt",
    published: "Đang diễn ra",
    locked: "Bị khóa",
    cancelled: "Đã hủy",
    cancelled_pending_refund: "Đang hoàn tiền",
    completed: "Đã kết thúc",
    draft: "Bản nháp"
};

const EVENT_STATUS_COLOR = {
    pending: "bg-yellow-100 text-yellow-800",
    published: "bg-green-100 text-green-800",
    locked: "bg-red-100 text-red-800",
    cancelled: "bg-gray-100 text-gray-800",
    cancelled_pending_refund: "bg-orange-100 text-orange-800",
    completed: "bg-blue-100 text-blue-800",
    draft: "bg-gray-100 text-gray-800"
};

const OrganizerManagementPage = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('requests'); 
    const [requests, setRequests] = useState([]);
    const [activeOrganizers, setActiveOrganizers] = useState([]);
    const [orgStats, setOrgStats] = useState({ total: 0, active: 0, suspended: 0, debtCount: 0, debtTotal: 0 });
    const [isDebtFilter, setIsDebtFilter] = useState(false);
    const [totalPages, setTotalPages] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [suspendModalOpen, setSuspendModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [selectedOrg, setSelectedOrg] = useState(null);
    const [rejectReason, setRejectReason] = useState('');
    const [suspendReason, setSuspendReason] = useState('');

    const [detailsModalOpen, setDetailsModalOpen] = useState(false);
    const [selectedOrgDetails, setSelectedOrgDetails] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);

    useEffect(() => {
        const fetchRequests = async () => {
            try {
                const response = await adminService.getOrganizerRequests({ status: 'pending' });
                if (response && response.success && response.data) {
                    const rawRequests = response.data.requests || response.data || [];
                    const formattedRequests = Array.isArray(rawRequests) ? rawRequests.map(r => ({
                        id: r._id,
                        name: r.orgName,
                        taxId: r.taxCode || 'N/A',
                        representative: r.userId?.full_name || 'Không xác định',
                        docs: r.verificationDocument || [],
                        status: r.status,
                        raw: r
                    })).filter(r => r.status === 'pending') : [];
                    setRequests(formattedRequests);
                } else {
                    setRequests([]);
                }
            } catch (error) {
                console.error("Failed to fetch organizer requests", error);
                setRequests([]);
            }
        };
        fetchRequests();
    }, []);

    useEffect(() => {
        const fetchOrganizations = async () => {
            try {
                const response = await adminService.getAllOrganizations({ page: currentPage, limit: ITEMS_PER_PAGE, keyword: searchTerm, debt: isDebtFilter ? 'true' : undefined });
                if (response && response.success && response.data) {
                    const rawOrgs = response.data.organizers || response.data || [];
                    const formattedOrgs = Array.isArray(rawOrgs) ? rawOrgs.map(o => ({
                        id: o.id,
                        name: o.name,
                        taxId: o.taxCode || 'N/A',
                        representative: o.representative,
                        eventsCount: o.eventsCount,
                        status: o.status === 'approved' ? 'Active' : o.status === 'locked' ? 'Suspended' : o.status,
                        raw: o
                    })) : [];
                    setActiveOrganizers(formattedOrgs);
                    if (response.data.stats) {
                        setOrgStats(response.data.stats);
                    }
                    if (response.data.pagination) {
                        setTotalPages(response.data.pagination.totalPages);
                    }
                } else {
                    setActiveOrganizers([]);
                }
            } catch (error) {
                console.error("Failed to fetch active organizations", error);
                setActiveOrganizers([]);
            }
        };

        const timeoutId = setTimeout(() => {
            fetchOrganizations();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [currentPage, searchTerm, isDebtFilter]);

    const handleApprove = async (req) => {
        try {
            await adminService.approveOrganizerRequest(req.id || req._id);
            setRequests(requests.filter(r => (r.id || r._id) !== (req.id || req._id)));
            setActiveOrganizers([...activeOrganizers, {
                id: req.id,
                name: req.name,
                taxId: req.taxId,
                representative: req.representative,
                eventsCount: 0,
                status: 'Active'
            }]);
        } catch (error) {
            console.error("Failed to approve organizer request", error);
        }
    };

    const handleRejectClick = (req) => {
        setSelectedRequest(req);
        setRejectModalOpen(true);
        setRejectReason('');
    };

    const confirmReject = async () => {
        if (!rejectReason.trim()) return;
        try {
            await adminService.rejectOrganizerRequest(selectedRequest.id || selectedRequest._id, rejectReason);
        } catch (error) {
            console.warn("Failed to reject organizer request", error);
        }
        setRequests(requests.filter(r => (r.id || r._id) !== (selectedRequest.id || selectedRequest._id)));
        setRejectModalOpen(false);
        setSelectedRequest(null);
    };

    const handleSuspendClick = (org) => {
        setSelectedOrg(org);
        setSuspendModalOpen(true);
        setSuspendReason('');
    };

    const confirmSuspend = async () => {
        if (!suspendReason.trim()) return;
        try {
            await adminService.toggleLockOrganization(selectedOrg.id || selectedOrg._id, true, suspendReason);
            setActiveOrganizers(activeOrganizers.map(o => (o.id || o._id) === (selectedOrg.id || selectedOrg._id) ? { ...o, status: 'Suspended' } : o));
        } catch (error) {
            console.error("Failed to suspend organization", error);
        }
        setSuspendModalOpen(false);
        setSelectedOrg(null);
    };

    const handleRestore = async (org) => {
        try {
            await adminService.toggleLockOrganization(org.id || org._id, false, 'Mở khóa tổ chức');
            setActiveOrganizers(activeOrganizers.map(o => (o.id || o._id) === (org.id || org._id) ? { ...o, status: 'Active' } : o));
        } catch (error) {
            console.error("Failed to restore organization", error);
        }
    };

    const handleViewDetails = (org) => {
        navigate(`/admin/organizers/${org.id || org._id}`);
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    const paginatedOrganizers = activeOrganizers;
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, orgStats.total);

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">Quản lý Ban tổ chức</h2>
                <p className="text-sm text-gray-500 mt-1">Quản lý hồ sơ và hoạt động của các đối tác tổ chức sự kiện</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Tổng tổ chức</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{orgStats.total}</h3>
                    </div>

                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Đang hoạt động</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{orgStats.active}</h3>
                    </div>

                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Chờ duyệt</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{requests.length}</h3>
                    </div>

                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Bị đình chỉ</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{orgStats.suspended}</h3>
                    </div>
                </div>
                <div 
                    onClick={() => setIsDebtFilter(!isDebtFilter)}
                    className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-between hover:shadow-md transition-colors cursor-pointer ${isDebtFilter ? 'bg-red-50 border-red-300' : 'bg-white border-gray-100'}`}
                >
                    <div>
                        <p className="text-xs font-bold text-red-500 uppercase tracking-wider">Đang nợ</p>
                        <h3 className="text-2xl font-black text-red-600 mt-1">{orgStats.debtCount || 0}</h3>
                    </div>
                    <div className="text-xs font-medium text-red-500 mt-2">
                        Tổng âm: {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Math.abs(orgStats.debtTotal || 0))}
                    </div>
                </div>
            </div>

            <div className="flex gap-2 bg-gray-100 p-1 rounded-lg w-fit">
                <button
                    onClick={() => setActiveTab('requests')}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${activeTab === 'requests' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'}`}
                >
                    Yêu cầu xét duyệt
                    {requests.length > 0 && (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-5 text-center">
                            {requests.length > 99 ? "99+" : requests.length}
                        </span>
                    )}
                </button>
                <button
                    onClick={() => setActiveTab('active')}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'active' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'}`}
                >
                    Tổ chức hoạt động
                </button>
            </div>

            {activeTab === 'requests' && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                                <tr>
                                    <th className="px-6 py-4">Tên tổ chức</th>
                                    <th className="px-6 py-4">Mã số thuế</th>
                                    <th className="px-6 py-4">Người đại diện</th>
                                    <th className="px-6 py-4">Hồ sơ pháp lý</th>
                                    <th className="px-6 py-4 text-right">Hành động</th>
                                </tr>
                            </thead>
                            <tbody>
                                {requests.map((req) => (
                                    <tr key={req.id || req._id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 font-medium text-gray-800 flex items-center">
                                            <Building2 className="w-4 h-4 mr-2 text-gray-400" />
                                            {req.name}
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">{req.taxId}</td>
                                        <td className="px-6 py-4 text-gray-600">{req.representative}</td>
                                        <td className="px-6 py-4">
                                            {req.docs && req.docs.length > 0 ? (
                                                <div className="flex flex-col gap-2">
                                                    {req.docs.map((doc, idx) => (
                                                        <a key={idx} href={doc} target="_blank" rel="noreferrer" className="inline-flex items-center text-primary-600 hover:underline">
                                                            <FileText className="w-4 h-4 mr-1" /> Xem file {idx + 1}
                                                        </a>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">Không có</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right space-x-2">
                                            <button
                                                onClick={() => handleApprove(req)}
                                                className="inline-flex items-center px-3 py-1.5 bg-[#1F7A54] text-white rounded-lg text-xs font-medium hover:bg-[#155d3e] transition-colors"
                                            >
                                                <CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Duyệt
                                            </button>
                                            <button
                                                onClick={() => handleRejectClick(req)}
                                                className="inline-flex items-center px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors border border-red-200"
                                            >
                                                <XCircle className="w-3.5 h-3.5 mr-1.5" /> Từ chối
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {requests.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-16 text-center">
                                            <div className="flex flex-col items-center justify-center space-y-3">
                                                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center border border-gray-100">
                                                    <Building2 className="w-8 h-8 text-gray-300" />
                                                </div>
                                                <p className="text-sm font-bold text-gray-500">Không có yêu cầu xét duyệt nào</p>
                                                <p className="text-xs text-gray-400">Các yêu cầu từ Ban tổ chức sẽ hiển thị tại đây.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'active' && (
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                        <div className="relative w-full max-w-md">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                            <Search className="text-gray-400 w-5 h-5" />
                        </div>
                        <input
                            type="text"
                            placeholder="Tìm kiếm tổ chức..."
                            className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all shadow-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        </div>
                        <button 
                            onClick={() => {
                                const dataToExport = paginatedOrganizers.map((o, index) => ({
                                    "STT": index + 1,
                                    "Tên tổ chức": o.name,
                                    "Mã số thuế": o.taxId,
                                    "Người đại diện": o.representative,
                                    "Số sự kiện": o.eventsCount,
                                    "Trạng thái": o.status === "Active" ? "Hoạt động" : o.status === "Suspended" ? "Bị đình chỉ" : o.status
                                }));
                                exportToExcel(dataToExport, "Danh_sach_ban_to_chuc");
                            }}
                            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors shadow-sm whitespace-nowrap"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Xuất Excel
                        </button>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                                    <tr>
                                        <th className="px-6 py-4">Tên tổ chức</th>
                                        <th className="px-6 py-4">Mã số thuế</th>
                                        <th className="px-6 py-4">Người đại diện</th>
                                        <th className="px-6 py-4">Số sự kiện</th>
                                        <th className="px-6 py-4">Trạng thái</th>
                                        <th className="px-6 py-4 text-right">Hành động</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedOrganizers.map((org) => (
                                            <tr 
                                                key={org.id || org._id} 
                                                onClick={() => handleViewDetails(org)}
                                                className="border-b border-gray-100 last:border-0 hover:bg-gray-100 cursor-pointer transition-colors"
                                            >
                                                <td className="px-6 py-4 font-medium text-gray-800">{org.name}</td>
                                                <td className="px-6 py-4 text-gray-600">{org.taxId}</td>
                                                <td className="px-6 py-4 text-gray-600">{org.representative}</td>
                                                <td className="px-6 py-4 text-gray-600">{org.eventsCount}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${org.status === 'Active' || org.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                        {org.status === 'Active' || org.status === 'approved' ? 'Hoạt động' : 'Bị đình chỉ'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right space-x-2">
                                                    {org.status === 'Active' || org.status === 'approved' ? (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleSuspendClick(org); }}
                                                            className="inline-flex items-center px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors"
                                                        >
                                                            <Ban className="w-3.5 h-3.5 mr-1.5" /> Đình chỉ
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleRestore(org); }}
                                                            className="inline-flex items-center px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-200 transition-colors"
                                                        >
                                                            Phục hồi
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    {paginatedOrganizers.length === 0 && (
                                        <tr>
                                            <td colSpan="6" className="px-6 py-16 text-center">
                                                <div className="flex flex-col items-center justify-center space-y-3">
                                                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center border border-gray-100">
                                                        <Search className="w-8 h-8 text-gray-300" />
                                                    </div>
                                                    <p className="text-sm font-bold text-gray-500">Không tìm thấy tổ chức nào</p>
                                                    <p className="text-xs text-gray-400">Thử thay đổi từ khóa tìm kiếm của bạn.</p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {paginatedOrganizers.length > 0 && (
                            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-white">
                                <span className="text-sm text-gray-500">
                                    Hiển thị <span className="font-bold text-gray-900">{startIndex + 1}</span> - <span className="font-bold text-gray-900">{endIndex}</span> trong <span className="font-bold text-gray-900">{orgStats.total}</span> tổ chức
                                </span>
                                
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {rejectModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
                        <div className="flex justify-between items-center p-4 border-b border-gray-100">
                            <h3 className="font-semibold text-lg text-gray-800">Từ chối xét duyệt</h3>
                            <button onClick={() => setRejectModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-sm text-gray-600">
                                Bạn đang từ chối hồ sơ của <strong>{selectedRequest?.name}</strong>. Vui lòng nhập lý do từ chối (sẽ được gửi qua email):
                            </p>
                            <textarea
                                className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                                rows="3"
                                placeholder="Ví dụ: Hồ sơ pháp lý không hợp lệ, mờ, hoặc thiếu thông tin..."
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                            ></textarea>
                        </div>
                        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end space-x-3">
                            <button
                                onClick={() => setRejectModalOpen(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                onClick={confirmReject}
                                disabled={!rejectReason.trim()}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Gửi thông báo từ chối
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            {suspendModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
                        <div className="flex justify-between items-center p-4 border-b border-gray-100">
                            <h3 className="font-semibold text-lg text-gray-800">Đình chỉ Tổ chức</h3>
                            <button onClick={() => setSuspendModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-sm text-gray-600">
                                Bạn đang đình chỉ quyền hoạt động của tổ chức <strong>{selectedOrg?.name}</strong>. Mọi sự kiện thuộc tổ chức này cũng sẽ bị khóa. Vui lòng nhập lý do:
                            </p>
                            <textarea
                                className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                                rows="3"
                                placeholder="Nhập lý do đình chỉ..."
                                value={suspendReason}
                                onChange={(e) => setSuspendReason(e.target.value)}
                            ></textarea>
                        </div>
                        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end space-x-3">
                            <button
                                onClick={() => setSuspendModalOpen(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                Hủy bỏ
                            </button>
                            <button
                                onClick={confirmSuspend}
                                disabled={!suspendReason.trim()}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Xác nhận đình chỉ
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {detailsModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="flex justify-between items-center p-4 border-b border-gray-100">
                            <h3 className="font-semibold text-lg text-gray-800">Chi tiết Ban tổ chức</h3>
                            <button onClick={() => setDetailsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                            {detailsLoading ? (
                                <div className="flex justify-center py-12">
                                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1F7A54]"></div>
                                </div>
                            ) : selectedOrgDetails ? (
                                <div className="space-y-6">
                                    <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl">
                                        <div className="w-16 h-16 bg-white border border-gray-200 rounded-lg flex items-center justify-center text-xl font-bold text-gray-500 uppercase">
                                            {selectedOrgDetails.organization?.name?.charAt(0)}
                                        </div>
                                        <div>
                                            <h4 className="text-xl font-bold text-gray-900">{selectedOrgDetails.organization?.name}</h4>
                                            <p className="text-gray-500 text-sm">MST: {selectedOrgDetails.organization?.taxCode}</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="border border-gray-100 rounded-xl p-5 shadow-sm">
                                            <h5 className="font-semibold text-gray-900 mb-4">Thông tin Người đại diện</h5>
                                            <div className="space-y-3 text-sm">
                                                <div className="flex justify-between border-b border-gray-50 pb-2">
                                                    <span className="text-gray-500">Họ và tên:</span>
                                                    <span className="font-medium">{selectedOrgDetails.owner?.full_name || "N/A"}</span>
                                                </div>
                                                <div className="flex justify-between border-b border-gray-50 pb-2">
                                                    <span className="text-gray-500">Email:</span>
                                                    <span className="font-medium">{selectedOrgDetails.owner?.email || "N/A"}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-gray-500">Điện thoại:</span>
                                                    <span className="font-medium">{selectedOrgDetails.owner?.phone || "N/A"}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="border border-gray-100 rounded-xl p-5 shadow-sm bg-[#1F7A54]/5">
                                            <h5 className="font-semibold text-gray-900 mb-4">Thống kê</h5>
                                            <div className="space-y-3">
                                                <div className="bg-white p-3 rounded-lg flex justify-between items-center shadow-sm">
                                                    <span className="text-gray-600 font-medium text-sm">Tổng sự kiện</span>
                                                    <span className="font-bold text-[#1F7A54] text-xl">{selectedOrgDetails.stats?.eventsCount || 0}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border border-gray-100 rounded-xl p-5 shadow-sm">
                                        <h5 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                            <FileText className="w-4 h-4" /> Sự kiện đã tạo
                                        </h5>
                                        {selectedOrgDetails.events?.length > 0 ? (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-sm text-left">
                                                    <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200 text-xs uppercase">
                                                        <tr>
                                                            <th className="px-4 py-3">Tên sự kiện</th>
                                                            <th className="px-4 py-3">Ngày diễn ra</th>
                                                            <th className="px-4 py-3">Trạng thái</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {selectedOrgDetails.events.map(ev => (
                                                            <tr 
                                                                key={ev._id} 
                                                                onClick={() => navigate(`/admin/events/${ev._id}`)}
                                                                className="border-b border-gray-50 last:border-0 hover:bg-gray-100 cursor-pointer transition-colors"
                                                            >
                                                                <td className="px-4 py-3 font-medium text-[#1F7A54] hover:underline">{ev.name}</td>
                                                                <td className="px-4 py-3 text-gray-500">{new Date(ev.startDate).toLocaleDateString("vi-VN")}</td>
                                                                <td className="px-4 py-3">
                                                                    <span className={`px-2 py-1 rounded text-xs font-semibold ${EVENT_STATUS_COLOR[ev.status] || 'bg-gray-100 text-gray-800'}`}>
                                                                        {EVENT_STATUS_MAP[ev.status] || ev.status}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <p className="text-gray-500 text-sm italic">Chưa có sự kiện nào.</p>
                                        )}
                                    </div>

                                    <div className="border border-gray-100 rounded-xl p-5 shadow-sm">
                                        <h5 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                            <Activity className="w-4 h-4" /> Lịch sử hoạt động (Audit Logs)
                                        </h5>
                                        {selectedOrgDetails.auditLogs?.length > 0 ? (
                                            <div className="space-y-3">
                                                {selectedOrgDetails.auditLogs.map(log => (
                                                    <div key={log._id} className="flex gap-3 text-sm pb-3 border-b border-gray-50 last:border-0 last:pb-0">
                                                        <div className="min-w-30 text-gray-500 text-xs">
                                                            {new Date(log.createdAt).toLocaleString("vi-VN")}
                                                        </div>
                                                        <div>
                                                            <span className="font-medium text-gray-800">{log.action}</span>
                                                            <span className="text-gray-500 ml-2">- {log.reason}</span>
                                                            <div className="text-xs text-gray-400 mt-1">
                                                                Thực hiện bởi: {log.actor_id?.full_name || "Admin"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-gray-500 text-sm italic">Chưa có lịch sử hoạt động.</p>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <p className="text-center text-red-500">Không tìm thấy thông tin.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrganizerManagementPage;
