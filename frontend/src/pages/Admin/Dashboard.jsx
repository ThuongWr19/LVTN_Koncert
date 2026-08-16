import { useState, useEffect, useRef } from "react";
import { Users, CheckSquare, Clock, FileText, Calendar, ArrowUpRight, ArrowDownRight, Activity, DollarSign, Download, FileSpreadsheet, FileIcon, Ticket } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, Line, XAxis, YAxis, CartesianGrid, Area, ComposedChart, BarChart, Bar, Legend } from "recharts";
import { useNavigate } from "react-router-dom";

import { adminService } from "../../services/adminService";
import artistService from "../../services/artistService";
import { formatDate } from "../../utils/formatters";
import { DEFAULT_AVATAR } from "../../utils/constants";
import { exportMultipleSheetsToExcel } from "../../utils/excelUtils";
import { generateAdminDashboardPDF } from "../../utils/pdfUtils";
import toast from "react-hot-toast";

const COLORS = ["#10B981", "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316"];

const CustomLegend = (props) => {
    const { payload } = props;
    return (
        <ul className="max-h-32 overflow-y-auto px-2 text-sm flex flex-col gap-1.5 mt-4 custom-scrollbar">
            {payload.map((entry, index) => (
                <li key={`item-${index}`} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                    <span className="truncate text-gray-600" title={entry.value}>
                        {entry.value}
                    </span>
                </li>
            ))}
        </ul>
    );
};

const formatCurrency = (value) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
};

const StatCard = ({ title, value, icon: Icon, trend, trendUp, onClick, colorClass, bgClass, isLoading, children }) => (
    <div 
        onClick={onClick}
        className={`relative overflow-hidden bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-1 ${onClick ? 'cursor-pointer' : ''} group`}
    >
        <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-10 transition-transform duration-500 group-hover:scale-150 ${bgClass}`} />
        <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">

                {trend && (
                    <div className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${trendUp ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                        {trendUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        <span>{trend}</span>
                    </div>
                )}
            </div>
            <div>
                <h3 className="text-3xl font-black text-gray-800 tracking-tight mb-1">
                    {isLoading ? <div className="h-9 w-20 bg-gray-200 animate-pulse rounded"></div> : value}
                </h3>
                <p className="text-sm font-medium text-gray-500">{title}</p>
            </div>
            {children && <div className="mt-4">{children}</div>}
        </div>
    </div>
);

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white p-4 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-gray-100 min-w-55 animate-in fade-in zoom-in-95 duration-200">
                <p className="text-sm text-gray-500 font-semibold mb-3 pb-2 border-b border-gray-50 flex items-center gap-2">
                    <Calendar size={14} className="text-gray-400" /> {label}
                </p>
                <div className="space-y-3">
                    {payload.map((entry, index) => (
                        <div key={index} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="relative flex items-center justify-center w-5 h-5">
                                    <span className="absolute w-full h-full rounded-full opacity-20" style={{ backgroundColor: entry.color }}></span>
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
                                </div>
                                <span className="text-sm font-medium text-gray-600">{entry.name}</span>
                            </div>
                            <span className="text-sm font-black text-gray-900 ml-4">
                                {entry.name === "Tổng Giao Dịch" 
                                    ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(entry.value)
                                    : `${new Intl.NumberFormat('vi-VN').format(entry.value)} vé`}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    return null;
};

const DashboardPage = () => {
    const navigate = useNavigate();
    const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

    const [isLoading, setIsLoading] = useState(true);
    const [taskFilter, setTaskFilter] = useState("all");
    const [biStats, setBiStats] = useState(null);
    const [stats, setStats] = useState({
        users: { total: 0, clients: 0, organizers: 0 },
        events: { pending: 0, active: 0, suspended: 0 },
        organizerRequests: 0,
        recentPendingTasks: [],
        revenueData: [],
        revenueInfo: { gmv: 0, net: 0, payout: 0, breakdown: { tickets: 0, ads: 0 } },
        topLists: { events: [], organizers: [] }
    });

    useEffect(() => {
        const fetchStats = async () => {
            setIsLoading(true);
            try {
                const [dashboardRes, biRes] = await Promise.all([
                    adminService.getDashboardStats(),
                    adminService.getBiDashboard()
                ]);

                if (biRes?.success) {
                    setBiStats(biRes.data);
                }

                if (dashboardRes?.success && dashboardRes.data) {
                    const data = dashboardRes.data;
                    
                    let pendingTasks = [];
                    try {
                        const eventsRes = await adminService.getEvents({ status: "pending", limit: 3 });
                        if (eventsRes?.success && eventsRes.data?.events) {
                            pendingTasks.push(...eventsRes.data.events.map((event) => ({
                                type: "event",
                                id: event._id,
                                name: event.name,
                                requester: event.orgId?.name || "N/A",
                                date: event.createdAt ? new Date(event.createdAt).toISOString().split("T")[0] : "N/A",
                                link: "/admin/events?tab=pending"
                            })));
                        }
                    } catch (e) { console.warn(e); }

                    try {
                        const orgRes = await adminService.getOrganizerRequests();
                        if (orgRes?.success && orgRes.data && Array.isArray(orgRes.data.requests)) {
                            pendingTasks.push(...orgRes.data.requests.filter(org => org.status === 'pending').slice(0,3).map(org => ({
                                type: "organizer",
                                id: org._id,
                                name: org.orgName,
                                requester: "Đăng ký mới",
                                date: org.createdAt ? new Date(org.createdAt).toISOString().split("T")[0] : "N/A",
                                link: "/admin/organizers"
                            })));
                        }
                    } catch (e) { console.warn(e); }

                    try {
                        const artistRes = await artistService.getArtistRequests({ limit: 3, page: 1, status: "pending" });
                        if (artistRes?.success && artistRes.data && Array.isArray(artistRes.data.requests)) {
                            pendingTasks.push(...artistRes.data.requests.filter(art => art.status === 'pending').slice(0,3).map(art => ({
                                type: "artist",
                                id: art._id,
                                name: art.name,
                                requester: "Nghệ sĩ mới",
                                date: art.createdAt ? new Date(art.createdAt).toISOString().split("T")[0] : "N/A",
                                link: "/admin/artists"
                            })));
                        }
                    } catch (e) { console.warn(e); }

                    try {
                        const withdrawalRes = await adminService.getWithdrawals({ limit: 3, page: 1, status: "pending" });
                        if (withdrawalRes?.success && withdrawalRes.data && Array.isArray(withdrawalRes.data.withdrawals)) {
                            pendingTasks.push(...withdrawalRes.data.withdrawals.slice(0, 3).map(w => ({
                                type: "withdrawal",
                                id: w._id,
                                name: `Rút ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(w.amount)}`,
                                requester: w.userId?.fullName || w.userId?.email || "Người dùng",
                                date: w.createdAt ? new Date(w.createdAt).toISOString().split("T")[0] : "N/A",
                                link: "/admin/finance"
                            })));
                        }
                    } catch (e) { console.warn(e); }

                    try {
                        const cancellationRes = await adminService.getEventCancellationRequests();
                        if (cancellationRes?.success && cancellationRes.data?.requests) {
                            pendingTasks.push(...cancellationRes.data.requests.filter(req => req.status === 'pending').slice(0, 3).map(req => ({
                                type: "cancellation",
                                id: req._id,
                                name: `Hủy sự kiện: ${req.eventId?.name || "Không rõ"}`,
                                requester: req.eventId?.orgId?.name || "Ban tổ chức",
                                date: req.createdAt ? new Date(req.createdAt).toISOString().split("T")[0] : "N/A",
                                link: "/admin/events?tab=pending_cancellation"
                            })));
                        }
                    } catch (e) { console.warn(e); }

                    pendingTasks.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

                    setStats({
                        users: {
                            total: data.users?.total || 0,
                            clients: data.users?.customers || 0,
                            organizers: data.users?.organizers || 0,
                            admins: data.users?.admins || 0,
                            newThisMonth: data.users?.newThisMonth || 0,
                        },
                        events: {
                            total: data.events?.total || 0,
                            pending: data.events?.pending || 0,
                            active: data.events?.published || 0,
                            suspended: data.events?.locked || 0,
                            newThisMonth: data.events?.newThisMonth || 0,
                        },
                        organizerRequests: data.organizations?.pendingRequests || 0,
                        recentPendingTasks: pendingTasks.slice(0, 5),
                        revenueData: data.revenueByMonth || [],
                        revenueInfo: data.revenue || { gmv: 0, net: 0, payout: 0, breakdown: { tickets: 0, ads: 0 } },
                        topLists: data.topLists || { events: [], organizers: [] }
                    });
                }
            } catch (error) {
                console.warn("Lỗi lấy dữ liệu:", error);
            } finally {
                setIsLoading(false); 
            }
        };
        fetchStats();
    }, []);

    const handleExportExcel = () => {
        toast.loading("Đang xuất Excel...", { id: "export" });
        const sheetsData = [
            {
                sheetName: "Tổng Quan",
                data: [
                    { "Chỉ số": "Tổng Giao Dịch (GMV)", "Giá trị": stats.revenueInfo.gmv },
                    { "Chỉ số": "Doanh Thu Thuần Của Sàn", "Giá trị": stats.revenueInfo.net },
                    { "Chỉ số": "Tiền Chờ Đối Soát", "Giá trị": stats.revenueInfo.payout },
                    { "Chỉ số": "Tổng Người Dùng", "Giá trị": stats.users.total },
                    { "Chỉ số": "Sự Kiện Chờ Duyệt", "Giá trị": stats.events.pending },
                    { "Chỉ số": "Sự Kiện Đang Diễn Ra", "Giá trị": stats.events.active },
                    { "Chỉ số": "Yêu Cầu Từ BTC", "Giá trị": stats.organizerRequests }
                ]
            },
            {
                sheetName: "Doanh Thu Theo Tháng",
                data: stats.revenueData.map(r => ({
                    "Tháng": r.month,
                    "Tổng Giao Dịch": r.gmv,
                    "Doanh Thu Thuần": r.netRevenue
                }))
            },
            {
                sheetName: "Yêu Cầu Chờ Xử Lý",
                data: stats.recentPendingTasks.map((t, i) => ({
                    "STT": i + 1,
                    "Tên yêu cầu": t.name,
                    "Loại": t.type,
                    "Người yêu cầu": t.requester,
                    "Ngày yêu cầu": t.date
                }))
            }
        ];

        // Thêm dữ liệu BI
        if (biStats) {
            if (biStats.revenueByEvent && biStats.revenueByEvent.length > 0) {
                sheetsData.push({
                    sheetName: "Top Sự Kiện BI",
                    data: biStats.revenueByEvent.map((e) => ({ "Tên Sự Kiện": e.eventName, "Doanh Thu": e.revenue }))
                });
            }
            if (biStats.ticketSalesByType && biStats.ticketSalesByType.length > 0) {
                sheetsData.push({
                    sheetName: "Phân Bổ Vé BI",
                    data: biStats.ticketSalesByType.map((t) => ({
                        "Hạng Vé": t.ticketTypeName || "Khác",
                        "Số Lượng": t.quantity,
                        "Doanh Thu": t.revenue,
                    }))
                });
            }
        }

        exportMultipleSheetsToExcel(sheetsData, "BaoCao_Admin_Dashboard_Complete");
        toast.success("Xuất file Excel thành công", { id: "export" });
        setIsExportMenuOpen(false);
    };

    const handleExportPDF = () => {
        toast.loading("Đang tạo file báo cáo PDF...", { id: "export-pdf" });
        try {
            generateAdminDashboardPDF(stats);
            toast.success("Xuất báo cáo PDF thành công", { id: "export-pdf" });
        } catch (error) {
            toast.error("Lỗi khi xuất PDF", { id: "export-pdf" });
            console.error(error);
        }
        setIsExportMenuOpen(false);
    };

    // Dữ liệu cho PieChart vé
    const pieData = biStats?.ticketSalesByType?.map((item) => ({ name: item.ticketTypeName || "Unknown", value: item.quantity })) || [];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
                        Bảng Điều Khiển Tổng Quan
                    </h1>
                    
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 text-sm font-medium text-gray-600">
                        <Calendar size={16} className="text-[#1F7A54]" />
                        Báo cáo: Toàn thời gian
                    </div>
                    
                    <div className="relative">
                        <button 
                            onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                            className="flex items-center gap-2 bg-[#1F7A54] text-white px-4 py-2 rounded-xl shadow-sm hover:bg-[#155d3e] transition-colors text-sm font-medium"
                        >
                            <Download size={16} />
                            Xuất Báo Cáo
                        </button>
                        
                        {isExportMenuOpen && (
                            <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50 animate-in fade-in slide-in-from-top-2">
                                <button 
                                    onClick={handleExportExcel}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
                                >
                                    <FileSpreadsheet size={16} className="text-green-600" />
                                    Xuất ra Excel
                                </button>
                                <button 
                                    onClick={handleExportPDF}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left"
                                >
                                    <FileIcon size={16} className="text-red-500" />
                                    Xuất ra PDF
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div id="dashboard-content" className="space-y-8 p-1 -m-1">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard
                    title="Tổng Giao Dịch (GMV)"
                    value={new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(stats.revenueInfo.gmv)}
                    colorClass="text-blue-600"
                    bgClass="bg-blue-50"
                    isLoading={isLoading}
                    trend={stats.revenueInfo.gmvGrowth === 'new' ? 'Mới' : (stats.revenueInfo.gmvGrowth != null ? `${Math.abs(stats.revenueInfo.gmvGrowth).toFixed(1)}%` : null)}
                    trendUp={stats.revenueInfo.gmvGrowth === 'new' || stats.revenueInfo.gmvGrowth >= 0}
                >
                    <div className="text-xs text-gray-400 mt-2 text-center">Toàn thời gian</div>
                </StatCard>
                <StatCard
                    title="Doanh Thu Thuần Của Sàn"
                    value={new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(stats.revenueInfo.net)}
                    colorClass="text-emerald-600"
                    bgClass="bg-emerald-50"
                    isLoading={isLoading}
                    trend={stats.revenueInfo.netGrowth === 'new' ? 'Mới' : (stats.revenueInfo.netGrowth != null ? `${Math.abs(stats.revenueInfo.netGrowth).toFixed(1)}%` : null)}
                    trendUp={stats.revenueInfo.netGrowth === 'new' || stats.revenueInfo.netGrowth >= 0}
                >
                    <div className="flex flex-col gap-1.5 pt-3 border-t border-gray-100">
                        <div className="flex justify-between text-xs">
                            <span className="text-gray-500">Từ bán vé:</span>
                            <span className="font-semibold text-gray-700">
                                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(stats.revenueInfo.breakdown?.tickets || 0)}
                            </span>
                        </div>
                        <div className="flex justify-between text-xs">
                            <span className="text-gray-500">Từ gói quảng cáo:</span>
                            <span className="font-semibold text-gray-700">
                                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(stats.revenueInfo.breakdown?.ads || 0)}
                            </span>
                        </div>
                    </div>
                </StatCard>
                <StatCard
                    title="Tiền Chờ Đối Soát (Giải ngân)"
                    value={new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(stats.revenueInfo.payout)}
                    colorClass="text-amber-600"
                    bgClass="bg-amber-50"
                    isLoading={isLoading}
                >
                    <div className="text-xs text-gray-400 mt-2 text-center">Toàn thời gian</div>
                </StatCard>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Tổng Người Dùng"
                    value={stats.users.total}
                    colorClass="text-blue-600"
                    bgClass="bg-blue-50"
                    isLoading={isLoading}
                    trend={`+${stats.users.newThisMonth || 0}`}
                    trendUp={true}
                />
                <StatCard
                    title="Tổng Sự Kiện"
                    value={stats.events.total}
                    colorClass="text-amber-600"
                    bgClass="bg-amber-50"
                    isLoading={isLoading}
                    trend={`+${stats.events.newThisMonth || 0}`}
                    trendUp={true}
                />
                <StatCard
                    title="Sự Kiện Đang Diễn Ra"
                    value={stats.events.active}
                    colorClass="text-emerald-600"
                    bgClass="bg-emerald-50"
                    isLoading={isLoading}
                    onClick={() => navigate("/admin/events?tab=published")}
                />
                <StatCard
                    title="Yêu Cầu Làm BTC"
                    value={stats.organizerRequests}
                    colorClass="text-purple-600"
                    bgClass="bg-purple-50"
                    isLoading={isLoading}
                    onClick={() => navigate("/admin/organizers")}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-lg font-bold text-gray-800">Hoạt động kinh doanh</h3>
                            <p className="text-xs text-gray-500 mt-1">Biểu đồ tổng quan giao dịch 6 tháng gần nhất</p>
                        </div>
                        <div className="flex items-center gap-4 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100">
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span> Tổng Giao Dịch
                            </span>
                            <div className="w-px h-3 bg-gray-300"></div>
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                                <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></span> Vé Bán
                            </span>
                        </div>
                    </div>
                    <div className="w-full h-80">
                        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                            <ComposedChart data={stats.revenueData} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.4}/>
                                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.05}/>
                                    </linearGradient>
                                    <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4}/>
                                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.05}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                                <XAxis 
                                    dataKey="name" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fontSize: 12, fill: '#64748b', fontWeight: 500 }} 
                                    dy={10} 
                                />
                                <YAxis 
                                    yAxisId="left" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} 
                                    tickFormatter={(val) => new Intl.NumberFormat('vi-VN', { notation: "compact", compactDisplay: "short" }).format(val)}
                                />
                                <YAxis 
                                    yAxisId="right" 
                                    orientation="right" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} 
                                    allowDecimals={false}
                                />
                                <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc', opacity: 0.4 }} />
                                
                                <Area 
                                    yAxisId="left" 
                                    type="linear" 
                                    dataKey="gmv" 
                                    name="Tổng Giao Dịch" 
                                    stroke="#10B981" 
                                    strokeWidth={3} 
                                    fillOpacity={1} 
                                    fill="url(#colorRevenue)" 
                                    activeDot={{ r: 6, strokeWidth: 0, fill: '#10B981', style: { filter: 'drop-shadow(0px 4px 6px rgba(16,185,129,0.4))' } }}
                                />
                                <Line 
                                    yAxisId="right" 
                                    type="linear" 
                                    dataKey="tickets" 
                                    name="Vé Bán" 
                                    stroke="#3B82F6" 
                                    strokeWidth={3} 
                                    dot={{ r: 4, fill: '#fff', strokeWidth: 2 }} 
                                    activeDot={{ r: 6, strokeWidth: 0, fill: '#3B82F6', style: { filter: 'drop-shadow(0px 4px 6px rgba(59,130,246,0.4))' } }} 
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Tỉ Lệ Người Dùng</h3>
                        <p className="text-xs text-gray-500 mt-1">Phân bố vai trò trên nền tảng</p>
                    </div>
                    <div className="flex-1 w-full min-h-62.5 mt-4 relative">
                        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                            <PieChart>
                                <Pie
                                    data={[
                                        { name: "Khách hàng", value: stats.users.clients },
                                        { name: "Ban tổ chức", value: stats.users.organizers },
                                        { name: "Admin", value: stats.users.admins || 0 },
                                    ]}
                                    cx="50%" cy="50%" innerRadius={70} outerRadius={90} paddingAngle={5} dataKey="value" stroke="none"
                                >
                                    
                                    <Cell fill="#14B8A6" /> 
                                    <Cell fill="#3B82F6" /> 
                                    <Cell fill="#8B5CF6" /> 
                                </Pie>
                                <RechartsTooltip 
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    itemStyle={{ color: '#1f2937', fontWeight: 500 }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-3xl font-black text-gray-800">{stats.users.total}</span>
                            <span className="text-xs text-gray-500 font-medium">Tài khoản</span>
                        </div>
                    </div>
                    <div className="flex justify-center gap-6 mt-4">
                        {[
                            { name: "Khách hàng", value: stats.users.clients },
                            { name: "Ban tổ chức", value: stats.users.organizers },
                            { name: "Admin", value: stats.users.admins || 0 },
                        ].map((entry, index) => (
                            <div key={entry.name} className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: ["#14B8A6", "#3B82F6", "#8B5CF6"][index] }}></span>
                                <div className="text-sm">
                                    <p className="font-medium text-gray-700 whitespace-nowrap">{entry.name}</p>
                                    <p className="text-xs text-gray-500 whitespace-nowrap">{entry.value} ({stats.users.total ? Math.round((entry.value/stats.users.total)*100) : 0}%)</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mt-6">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                            Công việc chờ xử lý
                        </h3>
                    </div>
                    <div>
                        <select 
                            value={taskFilter}
                            onChange={(e) => setTaskFilter(e.target.value)}
                            className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        >
                            <option value="all">Tất cả</option>
                            <option value="organizer">Đăng ký BTC</option>
                            <option value="artist">Nghệ sĩ mới</option>
                            <option value="withdrawal">Rút tiền</option>
                            <option value="cancellation">Hủy sự kiện</option>
                        </select>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-400 uppercase font-semibold bg-white border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4">Phân loại</th>
                                <th className="px-6 py-4">Tên yêu cầu / Nội dung</th>
                                <th className="px-6 py-4">Người gửi</th>
                                <th className="px-6 py-4">Ngày tạo</th>
                                <th className="px-6 py-4 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {isLoading ? (
                                <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-400">Đang tải dữ liệu...</td></tr>
                            ) : stats.recentPendingTasks.filter(t => taskFilter === "all" || t.type === taskFilter).length > 0 ? (
                                stats.recentPendingTasks.filter(t => taskFilter === "all" || t.type === taskFilter).map((task, index) => (
                                    <tr key={index} className="hover:bg-gray-50/80 transition-colors group">
                                        <td className="px-6 py-5">
                                            {task.type === "event" ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                                                    Sự kiện
                                                </span>
                                            ) : task.type === "artist" ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-orange-50 text-orange-700 border border-orange-100">
                                                    Nghệ sĩ
                                                </span>
                                            ) : task.type === "withdrawal" ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                                                    Rút tiền
                                                </span>
                                            ) : task.type === "cancellation" ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-100">
                                                    Hủy sự kiện
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-purple-50 text-purple-700 border border-purple-100">
                                                    Ban tổ chức
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-5 font-semibold text-gray-800">{task.name}</td>
                                        <td className="px-6 py-5 text-gray-500">{task.requester}</td>
                                        <td className="px-6 py-5 text-gray-500">{formatDate(task.date)}</td>
                                        <td className="px-6 py-5 text-right">
                                            <button
                                                onClick={() => navigate(task.link)}
                                                className="px-4 py-1.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100 flex items-center gap-1 ml-auto"
                                            >
                                                Xử lý <ArrowUpRight size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                                        Không có yêu cầu nào cần xử lý lúc này.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Phân Tích Chuyên Sâu BI */}
            {biStats && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 border-t border-gray-100 mt-6">
                    <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold text-gray-900 mb-6">Top Doanh Thu Theo Sự Kiện</h3>
                        <div className="h-87.5" style={{ height: 350 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={biStats.revenueByEvent || []}
                                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                    <XAxis
                                        dataKey="eventName"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: "#6B7280", fontSize: 12 }}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: "#6B7280", fontSize: 12 }}
                                        tickFormatter={(value) => `${(value / 1000000).toFixed(0)}M`}
                                    />
                                    <RechartsTooltip
                                        cursor={{ fill: "#F3F4F6" }}
                                        formatter={(value) => formatCurrency(value)}
                                        contentStyle={{
                                            borderRadius: "12px",
                                            border: "none",
                                            boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                        }}
                                    />
                                    <Bar
                                        dataKey="revenue"
                                        name="Doanh thu"
                                        fill="#10B981"
                                        radius={[6, 6, 0, 0]}
                                        maxBarSize={60}
                                        cursor="pointer"
                                        onClick={(data) => {
                                            if (data && data.eventId) navigate(`/admin/events/${data.eventId}`);
                                        }}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    
                    <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold text-gray-900 mb-6">Phân Bổ Hạng Vé Bán Ra</h3>
                        <div className="h-87.5 flex items-center justify-center" style={{ height: 350 }}>
                            {pieData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={pieData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={100}
                                            fill="#8884d8"
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {pieData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <RechartsTooltip
                                            contentStyle={{
                                                borderRadius: "12px",
                                                border: "none",
                                                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                            }}
                                        />
                                        <Legend content={<CustomLegend />} />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="text-gray-400">Chưa có dữ liệu vé</div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="text-lg font-bold text-gray-800">Top 5 Sự kiện doanh thu cao</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-400 uppercase font-semibold bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3">Xếp hạng</th>
                                    <th className="px-6 py-3">Sự kiện</th>
                                    <th className="px-6 py-3 text-right">Doanh thu</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {biStats?.revenueByEvent?.length > 0 ? (
                                    biStats.revenueByEvent.slice(0, 5).map((evt, i) => (
                                        <tr 
                                            key={i} 
                                            className="hover:bg-gray-50/80 transition-colors cursor-pointer group"
                                            onClick={() => evt.eventId && navigate(`/admin/events/${evt.eventId}`)}
                                        >
                                            <td className="py-4 px-6">
                                                <span
                                                    className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${i < 3 ? "bg-amber-100 text-amber-600" : "bg-gray-100 text-gray-500"}`}
                                                >
                                                    #{i + 1}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 font-medium text-gray-800 group-hover:text-emerald-600 transition-colors">{evt.eventName}</td>
                                            <td className="px-6 py-4 text-right font-semibold text-emerald-600">
                                                {formatCurrency(evt.revenue)}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan="3" className="px-6 py-8 text-center text-gray-500">Chưa có dữ liệu</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="text-lg font-bold text-gray-800">Top 5 Ban tổ chức</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-400 uppercase font-semibold bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3">Ban tổ chức</th>
                                    <th className="px-6 py-3 text-right">Doanh thu</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {stats.topLists?.organizers?.length > 0 ? (
                                    stats.topLists.organizers.map((org, i) => (
                                        <tr key={i} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 font-medium text-gray-800">{org.name}</td>
                                            <td className="px-6 py-4 text-right font-semibold text-emerald-600">
                                                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(org.totalRevenue)}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan="2" className="px-6 py-8 text-center text-gray-500">Chưa có dữ liệu</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            </div>
        </div>
    );
};

export default DashboardPage;
