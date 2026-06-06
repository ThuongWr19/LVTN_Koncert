import React, { useState, useEffect } from 'react';
import { Users, Building, CheckSquare, Clock, XCircle, FileText, PieChart as PieChartIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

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
                if (response?.success && response.data) {
                    const data = response.data;

                    let pendingEventsList = [];
                    try {
                        const eventsRes = await adminService.getEvents({ status: 'pending', limit: 5 });
                        if (eventsRes?.success && eventsRes.data?.events) {
                            pendingEventsList = eventsRes.data.events.map(event => ({
                                id: event._id,
                                name: event.name,
                                organizer: event.orgId?.name || "N/A",
                                date: event.startDate ? new Date(event.startDate).toISOString().split("T")[0] : "N/A"
                            }));
                        }
                    } catch (e) {
                        console.warn("Failed to fetch pending events list", e);
                    }

                    setStats({
                        users: {
                            total: data.users?.total || 0,
                            clients: data.users?.customers || 0,
                            organizers: data.users?.organizers || 0
                        },
                        events: {
                            pending: data.events?.pending || 0,
                            active: data.events?.published || 0,
                            suspended: data.events?.locked || 0
                        },
                        organizerRequests: data.organizations?.pendingRequests || 0,
                        recentPendingEvents: pendingEventsList
                    });
                } else {
                    throw new Error("No data");
                }
            } catch (error) {
                console.warn("Failed to fetch real stats, setting to zero", error);
                setStats({
                    users: { total: 0, clients: 0, organizers: 0 },
                    events: { pending: 0, active: 0, suspended: 0 },
                    organizerRequests: 0,
                    recentPendingEvents: []
                });
            }
        };
        fetchStats();
    }, []);

    const pieData = [
        { name: 'Khách hàng', value: stats.users.clients },
        { name: 'Ban tổ chức', value: stats.users.organizers },
    ];
    const COLORS = ['#3B82F6', '#A855F7'];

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
                <div className="lg:col-span-1 bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col min-h-[300px]">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Tỷ lệ Người dùng</h3>
                    <div className="flex-1 w-full min-h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(value) => [`${value} người`, 'Số lượng']}
                                />
                                <Legend verticalAlign="bottom" height={36}/>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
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
