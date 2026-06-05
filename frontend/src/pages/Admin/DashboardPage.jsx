import React, { useState, useEffect } from 'react';
import { Users, Building, CheckSquare, Clock, XCircle, FileText, PieChart as PieChartIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';

const DashboardPage = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        users: { total: 0, clients: 0, organizers: 0 },
        events: { pending: 0, active: 0, suspended: 0 },
        organizerRequests: 0,
        recentPendingEvents: []
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await adminService.getDashboardStats();
                if (response && response.success && response.data) {
                    setStats(response.data);
                } else {
                    throw new Error("No data");
                }
            } catch (error) {
                console.warn("Failed to fetch real stats, using mock data", error);
                setStats({
                    users: { total: 1250, clients: 1100, organizers: 150 },
                    events: { pending: 12, active: 45, suspended: 3 },
                    organizerRequests: 5,
                    recentPendingEvents: [
                        { id: 1, name: "Lễ hội Âm nhạc Mùa Hè", organizer: "Vibe Nation", date: "2026-07-15" },
                        { id: 2, name: "Tech Conference 2026", organizer: "TechTalks", date: "2026-08-01" },
                        { id: 3, name: "Indie Rock Night", organizer: "Indie Space", date: "2026-06-20" },
                        { id: 4, name: "Gala Dinner Doanh Nghiệp", organizer: "Star Event", date: "2026-09-10" },
                        { id: 5, name: "Triển lãm Nghệ thuật Đương đại", organizer: "Art Life", date: "2026-07-05" }
                    ]
                });
            }
        };
        fetchStats();
    }, []);

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">📊 Tổng quan hệ thống</h2>
                <p className="text-sm text-gray-500 mt-1">Số liệu thống kê hoạt động của toàn sàn</p>
            </div>

            {/* Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {/* Card 1 */}
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium text-gray-500">Tổng người dùng</h3>
                        <Users className="w-5 h-5 text-blue-500" />
                    </div>
                    <p className="text-2xl font-bold text-gray-800">{stats.users.total}</p>
                    <div className="flex text-xs text-gray-500 mt-2 space-x-2">
                        <span>Khách: <span className="font-semibold text-gray-700">{stats.users.clients}</span></span>
                        <span>•</span>
                        <span>BTC: <span className="font-semibold text-gray-700">{stats.users.organizers}</span></span>
                    </div>
                </div>

                {/* Card 2 */}
                <div 
                    onClick={() => navigate('/admin/events?tab=pending')}
                    className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm cursor-pointer hover:border-yellow-400 hover:shadow-md transition-all group"
                >
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium text-gray-500 group-hover:text-yellow-600">Sự kiện chờ duyệt</h3>
                        <Clock className="w-5 h-5 text-yellow-500" />
                    </div>
                    <p className="text-2xl font-bold text-gray-800 group-hover:text-yellow-600">{stats.events.pending}</p>
                    <p className="text-xs text-gray-500 mt-2">Đang chờ xử lý</p>
                </div>

                {/* Card 3 */}
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium text-gray-500">Sự kiện hoạt động</h3>
                        <CheckSquare className="w-5 h-5 text-green-500" />
                    </div>
                    <p className="text-2xl font-bold text-gray-800">{stats.events.active}</p>
                    <p className="text-xs text-gray-500 mt-2">Đang public trên sàn</p>
                </div>

                {/* Card 4 */}
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium text-gray-500">Sự kiện đình chỉ</h3>
                        <XCircle className="w-5 h-5 text-red-500" />
                    </div>
                    <p className="text-2xl font-bold text-gray-800">{stats.events.suspended}</p>
                    <p className="text-xs text-gray-500 mt-2">Vi phạm / Bị khóa</p>
                </div>

                {/* Card 5 */}
                <div 
                    onClick={() => navigate('/admin/organizers')}
                    className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm cursor-pointer hover:border-purple-400 hover:shadow-md transition-all group"
                >
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium text-gray-500 group-hover:text-purple-600">Yêu cầu BTC</h3>
                        <FileText className="w-5 h-5 text-purple-500" />
                    </div>
                    <p className="text-2xl font-bold text-gray-800 group-hover:text-purple-600">{stats.organizerRequests}</p>
                    <p className="text-xs text-gray-500 mt-2">Đơn xin làm BTC</p>
                </div>
            </div>

            {/* Analysis Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center min-h-[300px]">
                    <PieChartIcon className="w-16 h-16 text-gray-300 mb-4" />
                    <p className="text-sm text-gray-500">Biểu đồ Tỷ lệ Người dùng</p>
                    <p className="text-xs text-gray-400">(Dữ liệu biểu đồ đang tải...)</p>
                </div>
                <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-800">Cần xử lý gấp: Sự kiện mới</h3>
                        <button onClick={() => navigate('/admin/events')} className="text-sm text-[#1F7A54] font-medium hover:underline">Xem tất cả</button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-600 font-medium">
                                <tr>
                                    <th className="px-4 py-3 rounded-tl-lg">Tên sự kiện</th>
                                    <th className="px-4 py-3">Ban tổ chức</th>
                                    <th className="px-4 py-3">Ngày bắt đầu</th>
                                    <th className="px-4 py-3 rounded-tr-lg text-right">Hành động</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.recentPendingEvents.map((event, index) => (
                                    <tr key={index} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3 font-medium text-gray-800">{event.name}</td>
                                        <td className="px-4 py-3 text-gray-600">{event.organizer}</td>
                                        <td className="px-4 py-3 text-gray-600">{event.date}</td>
                                        <td className="px-4 py-3 text-right">
                                            <button onClick={() => navigate('/admin/events')} className="px-3 py-1 bg-[#1F7A54] text-white rounded-md hover:bg-[#155d3e] transition-colors">Duyệt</button>
                                        </td>
                                    </tr>
                                ))}
                                {stats.recentPendingEvents.length === 0 && (
                                    <tr>
                                        <td colSpan="4" className="px-4 py-8 text-center text-gray-500">Không có sự kiện nào cần duyệt</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
