import React, { useState, useEffect } from 'react';
import { Search, CheckCircle, XCircle, Ban, X, Eye } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';

const EventApprovalPage = () => {
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const defaultTab = queryParams.get('tab') || 'Pending';
    
    const [events, setEvents] = useState([]);
    const [statusFilter, setStatusFilter] = useState(defaultTab);
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState(null);
    
    // Modal states
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [suspendModalOpen, setSuspendModalOpen] = useState(false);
    const [detailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [rejectReason, setRejectReason] = useState('');
    const [suspendReason, setSuspendReason] = useState('');

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                setError(null);
                const response = await adminService.getEvents();
                console.log("API Response getEvents:", response);
                if (response && response.success && response.data) {
                    // backend returns { events: [], pagination: {} }
                    const rawEvents = response.data.events || response.data || [];
                    console.log("rawEvents:", rawEvents);
                    const formattedEvents = Array.isArray(rawEvents) ? rawEvents.map(e => ({
                        id: e._id,
                        banner: e.imageUrl || 'https://via.placeholder.com/150',
                        name: e.name,
                        organizer: e.orgId?.name || 'Không xác định',
                        creator: e.createdBy?.email || 'Không xác định',
                        startDate: e.startDate ? new Date(e.startDate).toLocaleDateString('vi-VN') : 'N/A',
                        status: e.status || 'unknown',
                        raw: e // keep full event data for details modal
                    })) : [];
                    console.log("formattedEvents:", formattedEvents);
                    setEvents(formattedEvents);
                } else {
                    console.log("Response format invalid or unsuccessful", response);
                    setEvents([]);
                    setError("Dữ liệu trả về không hợp lệ từ server.");
                }
            } catch (err) {
                console.error("Failed to fetch events from backend", err);
                setEvents([]);
                if (err.response && err.response.status === 403) {
                    setError("Lỗi 403: Tài khoản của bạn không có quyền Admin để xem danh sách này.");
                } else {
                    setError(err.response?.data?.message || "Lỗi khi tải dữ liệu sự kiện từ máy chủ.");
                }
            }
        };
        fetchEvents();
    }, []);

    const filteredEvents = events.filter(ev => {
        const matchesSearch = ev.name.toLowerCase().includes(searchTerm.toLowerCase()) || ev.organizer.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'All' || ev.status.toLowerCase() === statusFilter.toLowerCase();
        return matchesSearch && matchesStatus;
    });

    const handleApprove = async (event) => {
        try {
            // true for approve
            await adminService.approveEvent(event.id, true);
            setEvents(events.map(e => e.id === event.id ? { ...e, status: 'published' } : e));
        } catch (error) {
            console.error("Failed to approve event on backend", error);
        }
    };

    const handleRejectClick = (event) => {
        setSelectedEvent(event);
        setRejectModalOpen(true);
        setRejectReason('');
    };

    const confirmReject = async () => {
        if (!rejectReason.trim()) return;
        try {
            // false for reject, with reason
            await adminService.approveEvent(selectedEvent.id, false, rejectReason);
            setEvents(events.map(e => e.id === selectedEvent.id ? { ...e, status: 'draft' } : e)); // based on backend logic targetStatus = approved ? "published" : "draft"
        } catch (error) {
            console.error("Failed to reject event on backend", error);
        }
        setRejectModalOpen(false);
        setSelectedEvent(null);
    };

    const handleSuspendClick = (event) => {
        setSelectedEvent(event);
        setSuspendModalOpen(true);
        setSuspendReason('');
    };

    const confirmSuspend = async () => {
        if (!suspendReason.trim()) return;
        try {
            await adminService.toggleLockEvent(selectedEvent.id, true, suspendReason);
            setEvents(events.map(e => e.id === selectedEvent.id ? { ...e, status: 'locked' } : e));
            
            // Cập nhật selectedEvent để Modal hiển thị trạng thái mới ngay lập tức
            if (detailModalOpen) {
                setSelectedEvent(prev => ({ ...prev, status: 'locked', raw: { ...prev.raw, lockedReason: suspendReason }}));
            } else {
                setSuspendModalOpen(false);
                setSelectedEvent(null);
            }
        } catch (error) {
            console.error("Failed to suspend event on backend", error);
        }
        setSuspendModalOpen(false);
    };

    const handleUnlock = async (event) => {
        try {
            await adminService.toggleLockEvent(event.id, false);
            setEvents(events.map(e => e.id === event.id ? { ...e, status: 'published' } : e));
            if (detailModalOpen) {
                setSelectedEvent(prev => ({ ...prev, status: 'published' }));
            }
        } catch (error) {
            console.error("Failed to unlock event on backend", error);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">🎤 Quản lý Sự kiện</h2>
                <p className="text-sm text-gray-500 mt-1">Kiểm duyệt và quản lý các sự kiện trên nền tảng</p>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input 
                        type="text" 
                        placeholder="Tìm kiếm theo tên sự kiện, ban tổ chức..." 
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
                    {['All', 'pending', 'published', 'locked', 'cancelled'].map(status => (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                                statusFilter.toLowerCase() === status.toLowerCase() 
                                ? 'bg-white text-gray-900 shadow-sm' 
                                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
                            }`}
                        >
                            {status === 'All' ? 'Tất cả' : 
                             status === 'pending' ? 'Chờ duyệt' : 
                             status === 'published' ? 'Đang diễn ra' : 
                             status === 'locked' ? 'Bị khóa' : 'Đã hủy'}
                        </button>
                    ))}
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg border border-red-200">
                    <p className="font-medium">Không thể tải dữ liệu:</p>
                    <p className="text-sm mt-1">{error}</p>
                </div>
            )}

            {/* Data Table */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4">Sự kiện</th>
                                <th className="px-6 py-4">Ban tổ chức</th>
                                <th className="px-6 py-4">Người tạo</th>
                                <th className="px-6 py-4">Ngày bắt đầu</th>
                                <th className="px-6 py-4">Trạng thái</th>
                                <th className="px-6 py-4 text-right">Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredEvents.map((event) => (
                                <tr key={event.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center">
                                            <img src={event.banner} alt={event.name} className="w-12 h-12 rounded-lg object-cover mr-3" />
                                            <div>
                                                <div className="font-medium text-gray-800">{event.name}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600">{event.organizer}</td>
                                    <td className="px-6 py-4 text-gray-600">{event.creator}</td>
                                    <td className="px-6 py-4 text-gray-600">{event.startDate}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                                            event.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                            event.status === 'published' ? 'bg-green-100 text-green-700' :
                                            event.status === 'locked' ? 'bg-red-100 text-red-700' :
                                            'bg-gray-100 text-gray-700'
                                        }`}>
                                            {event.status === 'pending' ? 'Chờ duyệt' : 
                                             event.status === 'published' ? 'Đang diễn ra' : 
                                             event.status === 'locked' ? 'Bị khóa' : 'Đã hủy'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right space-x-2">
                                        <button 
                                            onClick={() => {
                                                setSelectedEvent(event);
                                                setDetailModalOpen(true);
                                            }}
                                            className="inline-flex items-center p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                                            title="Xem chi tiết"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                        
                                        {event.status === 'pending' && (
                                            <>
                                                <button 
                                                    onClick={() => handleApprove(event)}
                                                    className="inline-flex items-center px-3 py-1.5 bg-[#1F7A54] text-white rounded-lg text-xs font-medium hover:bg-[#155d3e] transition-colors"
                                                >
                                                    <CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Duyệt
                                                </button>
                                                <button 
                                                    onClick={() => handleRejectClick(event)}
                                                    className="inline-flex items-center px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors border border-red-200"
                                                >
                                                    Từ chối
                                                </button>
                                            </>
                                        )}
                                        
                                        {event.status === 'published' && (
                                            <button 
                                                onClick={() => handleSuspendClick(event)}
                                                className="inline-flex items-center px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors"
                                            >
                                                <Ban className="w-3.5 h-3.5 mr-1.5" /> Đình chỉ
                                            </button>
                                        )}

                                        {event.status === 'locked' && (
                                            <button 
                                                onClick={() => handleUnlock(event)}
                                                className="inline-flex items-center px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-200 transition-colors"
                                            >
                                                Mở khóa
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {filteredEvents.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                                        Không tìm thấy sự kiện nào.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Reject Modal */}
            {rejectModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
                        <div className="flex justify-between items-center p-4 border-b border-gray-100">
                            <h3 className="font-semibold text-lg text-gray-800">Từ chối sự kiện</h3>
                            <button onClick={() => setRejectModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-sm text-gray-600">
                                Vui lòng nhập lý do từ chối sự kiện <strong>{selectedEvent?.name}</strong>. Lý do này sẽ được gửi đến Ban tổ chức.
                            </p>
                            <textarea 
                                className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                                rows="3"
                                placeholder="Nhập lý do từ chối..."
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
                                Xác nhận từ chối
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Suspend Modal */}
            {suspendModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
                        <div className="flex justify-between items-center p-4 border-b border-gray-100">
                            <h3 className="font-semibold text-lg text-gray-800">Đình chỉ sự kiện</h3>
                            <button onClick={() => setSuspendModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-sm text-gray-600">
                                Bạn đang đình chỉ sự kiện <strong>{selectedEvent?.name}</strong>. Sự kiện này sẽ bị ẩn khỏi hệ thống. Vui lòng nhập lý do:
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

            {/* Event Details Modal */}
            {detailModalOpen && selectedEvent && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="flex justify-between items-center p-4 border-b border-gray-100">
                            <h3 className="font-semibold text-lg text-gray-800">Chi tiết Sự kiện</h3>
                            <button onClick={() => setDetailModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1">
                            <div className="flex flex-col md:flex-row gap-6">
                                <div className="w-full md:w-1/3 flex flex-col items-center">
                                    <img 
                                        src={selectedEvent.banner} 
                                        alt={selectedEvent.name} 
                                        className="w-48 h-48 rounded-xl object-cover shadow-sm border border-gray-200" 
                                    />
                                    <div className="mt-4 text-center">
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center justify-center ${
                                            selectedEvent.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                            selectedEvent.status === 'published' ? 'bg-green-100 text-green-700' :
                                            selectedEvent.status === 'locked' ? 'bg-red-100 text-red-700' :
                                            'bg-gray-100 text-gray-700'
                                        }`}>
                                            {selectedEvent.status === 'pending' && <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 mr-1.5"></span>}
                                            {selectedEvent.status === 'published' && <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5"></span>}
                                            {selectedEvent.status === 'locked' && <span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5"></span>}
                                            {selectedEvent.status === 'pending' ? 'Chờ duyệt' : 
                                             selectedEvent.status === 'published' ? 'Đang diễn ra' : 
                                             selectedEvent.status === 'locked' ? 'Bị khóa' : 'Đã hủy'}
                                        </span>
                                    </div>
                                    <div className="mt-3 w-full space-y-2">
                                        <div className="flex justify-between items-center text-sm bg-gray-50 px-3 py-2 rounded-lg">
                                            <span className="text-gray-500 font-medium">Hình thức:</span>
                                            <span className="text-gray-800 font-medium">{selectedEvent.raw?.eventType === 'recurring' ? 'Định kỳ' : 'Sự kiện đơn'}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm bg-gray-50 px-3 py-2 rounded-lg">
                                            <span className="text-gray-500 font-medium">Loại hình:</span>
                                            <span className="text-gray-800 font-medium">{selectedEvent.raw?.isHybrid ? 'Trực tiếp & Online' : 'Trực tiếp'}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="w-full md:w-2/3 space-y-4">
                                    <div>
                                        <h4 className="text-xl font-bold text-gray-900">{selectedEvent.name}</h4>
                                        <p className="text-sm text-gray-500 mt-1">Được tạo bởi: <span className="text-gray-800">{selectedEvent.creator}</span></p>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Ban tổ chức</p>
                                            <p className="text-sm font-semibold text-gray-800 mt-0.5">{selectedEvent.organizer}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Chế độ hiển thị</p>
                                            <p className="text-sm font-semibold text-gray-800 mt-0.5">{selectedEvent.raw?.visibility === 'unlisted' ? 'Không công khai' : 'Công khai'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Thời gian bắt đầu</p>
                                            <p className="text-sm font-semibold text-gray-800 mt-0.5">{selectedEvent.raw?.startDate ? new Date(selectedEvent.raw.startDate).toLocaleString('vi-VN') : 'N/A'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Thời gian kết thúc</p>
                                            <p className="text-sm font-semibold text-gray-800 mt-0.5">{selectedEvent.raw?.endDate ? new Date(selectedEvent.raw.endDate).toLocaleString('vi-VN') : 'N/A'}</p>
                                        </div>
                                    </div>

                                    <div>
                                        <h5 className="font-semibold text-gray-800 mb-2">Mô tả sự kiện</h5>
                                        <div className="text-sm text-gray-600 bg-white border border-gray-200 rounded-lg p-4 max-h-40 overflow-y-auto whitespace-pre-line">
                                            {selectedEvent.raw?.description || 'Không có mô tả.'}
                                        </div>
                                    </div>

                                    {selectedEvent.raw?.lockedReason && (
                                        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                            <p className="text-xs text-red-600 font-medium">Lý do khóa / từ chối:</p>
                                            <p className="text-sm text-red-700 mt-1">{selectedEvent.raw.lockedReason}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end space-x-3">
                            <button 
                                onClick={() => setDetailModalOpen(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                Đóng
                            </button>
                            {selectedEvent.status === 'pending' && (
                                <>
                                    <button 
                                        onClick={() => { handleRejectClick(selectedEvent); }}
                                        className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                                    >
                                        Từ chối
                                    </button>
                                    <button 
                                        onClick={() => { handleApprove(selectedEvent); setSelectedEvent(prev => ({ ...prev, status: 'published' })); }}
                                        className="px-4 py-2 text-sm font-medium text-white bg-[#1F7A54] rounded-lg hover:bg-[#155d3e]"
                                    >
                                        Duyệt sự kiện
                                    </button>
                                </>
                            )}
                            {selectedEvent.status === 'published' && (
                                <button 
                                    onClick={() => { handleSuspendClick(selectedEvent); }}
                                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
                                >
                                    Đình chỉ sự kiện
                                </button>
                            )}
                            {selectedEvent.status === 'locked' && (
                                <button 
                                    onClick={() => { handleUnlock(selectedEvent); }}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                                >
                                    Mở khóa sự kiện
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EventApprovalPage;
