import { useState, useEffect } from "react";
import { 
    Ticket, 
    DollarSign, 
    CalendarDays, 
    Activity,
    CreditCard,
    CheckCircle2,
    TrendingUp,
    Download,
    FileSpreadsheet,
    FileIcon
} from "lucide-react";
import { 
    AreaChart, 
    Area, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar
} from "recharts";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { exportMultipleSheetsToExcel } from "../../utils/excelUtils";
import { generateOrganizerDashboardPDF } from "../../utils/pdfUtils";
import { useNavigate, useOutletContext } from "react-router-dom";
import organizerService from "../../services/organizerService";
import toast from "react-hot-toast";

export default function DashboardPage() {
    const { orgRole, isLoadingOrg } = useOutletContext();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (!isLoadingOrg && orgRole === "staff") {
            navigate("/organizer/events", { replace: true });
            return;
        }

        const fetchDashboardData = async () => {
            try {
                const response = await organizerService.getDashboardStats();
                if (response.data.success) {
                    setStats(response.data.data);
                }
            } catch (error) {
                console.error("Lỗi lấy dữ liệu Dashboard:", error);
            } finally {
                setLoading(false);
            }
        };

        if (!isLoadingOrg && (orgRole === "owner" || orgRole === "manager")) {
            fetchDashboardData();
        }
    }, [isLoadingOrg, orgRole, navigate]);

    const handleExportExcel = () => {
        toast.loading("Đang xuất Excel...", { id: "export" });
        const sheetsData = [
            {
                sheetName: "KPI",
                data: [
                    { "Chỉ số": "Doanh thu thuần", "Giá trị": stats.metrics.netRevenue },
                    { "Chỉ số": "Tổng thu (Gross)", "Giá trị": stats.metrics.grossRevenue },
                    { "Chỉ số": "Vé đã bán", "Giá trị": stats.metrics.totalTicketsSold },
                    { "Chỉ số": "Số vé đã Check-in", "Giá trị": stats.metrics.checkedInTicketsCount },
                    { "Chỉ số": "Sự Kiện Hoạt Động", "Giá trị": stats.metrics.activeEventsCount }
                ]
            },
            {
                sheetName: "Doanh Thu 30 Ngày",
                data: stats.revenueByDay.map(r => ({
                    "Ngày": r.date,
                    "Doanh Thu Thuần": r.net
                }))
            },
            {
                sheetName: "Top Sự Kiện",
                data: stats.topEvents.map(e => ({
                    "Tên sự kiện": e.name,
                    "Tổng vé": e.totalTickets,
                    "Tổng doanh thu": e.totalRevenue
                }))
            },
            {
                sheetName: "Giao Dịch Gần Đây",
                data: stats.recentOrders.map(o => ({
                    "Khách hàng": o.userId?.full_name || o.userId?.email,
                    "Sự kiện": o.eventId?.name,
                    "Tổng tiền": o.totalAmount
                }))
            }
        ];
        exportMultipleSheetsToExcel(sheetsData, "BaoCao_Organizer_Dashboard");
        toast.success("Xuất file Excel thành công", { id: "export" });
        setIsExportMenuOpen(false);
    };

    const handleExportPDF = () => {
        toast.loading("Đang tạo file báo cáo PDF...", { id: "export-pdf" });
        try {
            generateOrganizerDashboardPDF(stats);
            toast.success("Xuất báo cáo PDF thành công", { id: "export-pdf" });
        } catch (error) {
            toast.error("Lỗi khi xuất PDF", { id: "export-pdf" });
            console.error(error);
        }
        setIsExportMenuOpen(false);
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-full min-h-100">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    if (!stats) return <div className="text-center mt-10 text-gray-500">Không có dữ liệu.</div>;

    const { metrics, revenueByDay, upcomingEvents, recentOrders, topEvents, ticketStatusDistribution } = stats;

    const attendanceRate = metrics.totalTicketsSold > 0 
        ? Math.round((metrics.checkedInTicketsCount / metrics.totalTicketsSold) * 100) 
        : 0;

    const pieData = [
        { name: 'Đã Check-in', value: ticketStatusDistribution.checkedIn, color: '#10b981' },
        { name: 'Chưa Check-in', value: ticketStatusDistribution.sold - ticketStatusDistribution.checkedIn, color: '#3b82f6' },
        { name: 'Chờ thanh toán', value: ticketStatusDistribution.pending, color: '#f59e0b' } 
    ].filter(item => item.value > 0);

    return (
        <div className="space-y-6 animate-fade-in pb-10 bg-gray-50/30 min-h-screen relative">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-xl font-semibold text-gray-900 tracking-tight">Tổng quan tổ chức</h1>
                    <p className="mt-1 text-sm text-gray-500 font-light">
                        Hiệu suất kinh doanh và quản lý sự kiện
                    </p>
                </div>
                
                <div className="relative">
                    <button 
                        onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                        className="flex items-center gap-2 bg-[#2EB87E] text-white px-4 py-2 rounded-xl shadow-sm hover:bg-[#259767] transition-colors text-sm font-medium"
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

            <div id="dashboard-content" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <DollarSign className="w-4 h-4" />
                        <span className="text-xs font-medium uppercase tracking-wider">Doanh thu thuần</span>
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">
                        {formatCurrency(metrics.netRevenue)}
                    </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <span className="text-xs font-medium uppercase tracking-wider">Tổng thu (Gross)</span>
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">
                        {formatCurrency(metrics.grossRevenue)}
                    </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <span className="text-xs font-medium uppercase tracking-wider">Vé đã bán</span>
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">
                        {metrics.totalTicketsSold}
                    </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <span className="text-xs font-medium uppercase tracking-wider">Tỷ lệ Check-in</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <p className="text-2xl font-semibold text-gray-900">
                            {attendanceRate}%
                        </p>
                        <span className="text-sm text-gray-400 mb-1">({metrics.checkedInTicketsCount} vé)</span>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <span className="text-xs font-medium uppercase tracking-wider">SK Hoạt động</span>
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">
                        {metrics.activeEventsCount}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gray-100">
                    <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-6">Doanh thu 30 ngày</h3>
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                            <AreaChart data={revenueByDay} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis 
                                    dataKey="date" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#9ca3af', fontSize: 11 }} 
                                    tickFormatter={(str) => {
                                        const date = new Date(str);
                                        return `${date.getDate()}/${date.getMonth() + 1}`;
                                    }}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#9ca3af', fontSize: 11 }}
                                    tickFormatter={(val) => val === 0 ? '0' : `${(val / 1000000).toFixed(1)}tr`}
                                />
                                <Tooltip 
                                    formatter={(value) => [formatCurrency(value), "Doanh thu"]}
                                    labelFormatter={(label) => formatDate(label)}
                                    contentStyle={{ borderRadius: '8px', border: '1px solid #f3f4f6', boxShadow: 'none' }}
                                />
                                <Area 
                                    type="monotone" 
                                    dataKey="net" 
                                    stroke="#10b981" 
                                    strokeWidth={2} 
                                    fillOpacity={1} 
                                    fill="url(#colorNet)" 
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-100 flex flex-col">
                    <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-6">Trạng thái vé</h3>
                    <div className="flex-1 flex flex-col justify-center items-center">
                        {pieData.length > 0 ? (
                            <>
                                <div className="h-48 w-full">
                                    <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                                        <PieChart>
                                            <Pie
                                                data={pieData}
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={5}
                                                dataKey="value"
                                                stroke="none"
                                            >
                                                {pieData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip 
                                                formatter={(value) => [`${value} vé`, "Số lượng"]}
                                                contentStyle={{ borderRadius: '8px', border: '1px solid #f3f4f6' }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-gray-500">
                                    {pieData.map(entry => (
                                        <div key={entry.name} className="flex items-center gap-1.5">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></div>
                                            <span>{entry.name}</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="text-sm text-gray-400">Chưa có dữ liệu vé</div>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 overflow-hidden flex flex-col">
                    <div className="p-5 border-b border-gray-100">
                        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Đơn hàng gần nhất</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-600">
                            <thead className="bg-gray-50/50 text-xs text-gray-500 font-medium">
                                <tr>
                                    <th className="px-5 py-3 font-medium">Khách hàng</th>
                                    <th className="px-5 py-3 font-medium">Sự kiện</th>
                                    <th className="px-5 py-3 font-medium text-right">Tổng tiền</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {recentOrders.length > 0 ? (
                                    recentOrders.map((order) => (
                                        <tr key={order._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-5 py-3">
                                                <div className="font-medium text-gray-900">{order.userId?.full_name}</div>
                                                <div className="text-xs text-gray-500">{order.userId?.email}</div>
                                            </td>
                                            <td className="px-5 py-3 truncate max-w-50" title={order.eventId?.name}>
                                                {order.eventId?.name}
                                            </td>
                                            <td className="px-5 py-3 text-right font-medium text-gray-900">
                                                {formatCurrency(order.grossAmount)}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="3" className="px-5 py-8 text-center text-gray-400 text-sm">
                                            Chưa có đơn hàng nào
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                        <div className="p-5 border-b border-gray-100 flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-primary-500" />
                            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Top Sự Kiện</h3>
                        </div>
                        <div className="p-0">
                            {topEvents?.length > 0 ? (
                                <ul className="divide-y divide-gray-100">
                                    {topEvents.map((event, idx) => (
                                        <li key={event.eventId} className="p-5 flex items-center gap-4 hover:bg-gray-50/50 transition-colors cursor-pointer" onClick={() => navigate(`/organizer/events/${event.eventId}/dashboard`)}>
                                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${idx === 0 ? 'bg-amber-100 text-amber-700' : idx === 1 ? 'bg-gray-100 text-gray-700' : 'bg-orange-100 text-orange-700'}`}>
                                                {idx + 1}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-gray-900 truncate">{event.name}</p>
                                                <p className="text-xs text-gray-500 mt-0.5">{event.ticketsSold} vé bán ra</p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="p-6 text-center text-gray-400 text-sm">Chưa có dữ liệu</div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                        <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Sắp diễn ra</h3>
                            <button onClick={() => navigate("/organizer/events")} className="text-xs font-medium text-primary-600 hover:text-primary-700">Tất cả</button>
                        </div>
                        <div className="p-0">
                            {upcomingEvents.length > 0 ? (
                                <ul className="divide-y divide-gray-100">
                                    {upcomingEvents.map(event => (
                                        <li key={event._id} className="p-5 flex items-center justify-between hover:bg-gray-50/50 transition-colors">
                                            <div className="flex flex-col min-w-0">
                                                <p className="text-sm font-medium text-gray-900 truncate pr-4">{event.name}</p>
                                                <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-500">
                                                    <CalendarDays className="w-3 h-3" />
                                                    <span>{formatDate(event.startTime)}</span>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="p-6 text-center text-gray-400 text-sm">Không có sự kiện sắp tới</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            </div>
        </div>
    );
}
