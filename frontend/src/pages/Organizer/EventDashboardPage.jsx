import { useState, useEffect } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import { 
    Ticket, 
    DollarSign, 
    CheckCircle2,
    Activity,
    CreditCard,
    ArrowLeft,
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
    BarChart,
    Bar,
    Cell
} from "recharts";
import { formatCurrency, formatDate } from "../../utils/formatters";
import eventService from "../../services/eventService";
import { exportMultipleSheetsToExcel } from "../../utils/excelUtils";
import { generateEventDashboardPDF } from "../../utils/pdfUtils";
import toast from "react-hot-toast";

export default function EventDashboardPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { orgRole } = useOutletContext() || {};
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const response = await eventService.getEventDashboardStats(id);
                if (response.data.success) {
                    setStats(response.data.data);
                }
            } catch (error) {
                console.error("Lỗi lấy dữ liệu Event Dashboard:", error);
            } finally {
                setLoading(false);
            }
        };

        if (id && orgRole !== "staff") fetchDashboardData();
        else setLoading(false);
    }, [id, orgRole]);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-full min-h-100">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    if (!stats) return <div className="text-center mt-10 text-gray-500">Không có dữ liệu cho sự kiện này.</div>;

    const handleExportExcel = () => {
        toast.loading("Đang xuất Excel...", { id: "export" });
        const sheetsData = [
            {
                sheetName: "Tổng quan",
                data: [
                    { "Chỉ số": "Doanh thu thuần dự kiến", "Giá trị": stats.metrics.netRevenue },
                    { "Chỉ số": "Số dư Escrow (Đang giữ)", "Giá trị": stats.metrics.escrowBalance || 0 },
                    { "Chỉ số": "Tổng thu (Gross)", "Giá trị": stats.metrics.grossRevenue },
                    { "Chỉ số": "Tổng vé phát hành", "Giá trị": stats.metrics.totalTicketsIssued },
                    { "Chỉ số": "Số vé đã bán", "Giá trị": stats.metrics.totalTicketsSold },
                    { "Chỉ số": "Số vé đã Check-in", "Giá trị": stats.metrics.checkedInTicketsCount }
                ]
            },
            {
                sheetName: "Theo Hạng Vé",
                data: stats.ticketClassDistribution.map(t => ({
                    "Hạng vé": t.name,
                    "Đã bán": t.sold,
                    "Doanh thu": (t.sold || 0) * (t.price || 0)
                }))
            },
            {
                sheetName: "Doanh thu 30 Ngày",
                data: stats.salesVelocity.map(s => ({
                    "Ngày": s.date,
                    "Doanh thu": s.revenue,
                    "Số đơn hàng": s.orders
                }))
            },
            {
                sheetName: "Khách Hàng Mới Nhất",
                data: stats.recentOrders.map(o => ({
                    "Khách hàng": o.userId?.full_name || o.userId?.email || 'N/A',
                    "Ngày mua": formatDate(o.createdAt),
                    "Tổng tiền": o.totalAmount
                }))
            }
        ];
        
        // We use recentOrders[0].eventId.name if available, otherwise just ID
        const eventName = stats.recentOrders?.[0]?.eventId?.name || id;
        exportMultipleSheetsToExcel(sheetsData, `BaoCao_SuKien_${eventName.replace(/\s+/g, '_')}`);
        toast.success("Xuất file Excel thành công", { id: "export" });
        setIsExportMenuOpen(false);
    };

    const handleExportPDF = () => {
        toast.loading("Đang tạo file báo cáo PDF...", { id: "export-pdf" });
        try {
            const eventName = stats.recentOrders?.[0]?.eventId?.name || id;
            generateEventDashboardPDF(stats, eventName);
            toast.success("Xuất báo cáo PDF thành công", { id: "export-pdf" });
        } catch (error) {
            toast.error("Lỗi khi xuất PDF", { id: "export-pdf" });
            console.error(error);
        }
        setIsExportMenuOpen(false);
    };

    const { metrics, ticketClassDistribution, salesVelocity, recentOrders } = stats;

    const sellThroughRate = metrics.totalTicketsIssued > 0 
        ? Math.round((metrics.totalTicketsSold / metrics.totalTicketsIssued) * 100) 
        : 0;

    const attendanceRate = metrics.totalTicketsSold > 0 
        ? Math.round((metrics.checkedInTicketsCount / metrics.totalTicketsSold) * 100) 
        : 0;

    const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

    return (
        <div className="space-y-6 animate-fade-in pb-10 bg-gray-50/30 min-h-screen">
            <div className="flex justify-between items-center bg-white p-5 rounded-xl border border-gray-100">
                <div>
                    <h1 className="text-xl font-bold text-gray-900 font-montserrat">Tổng quan Sự kiện</h1>
                    <p className="text-sm text-gray-500 mt-1">Các chỉ số hiệu suất và doanh thu</p>
                </div>
                
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <button 
                            onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                            className="flex items-center gap-2 bg-[#2EB87E] text-white px-4 py-2 rounded-lg shadow-sm hover:bg-[#259767] transition-colors font-medium text-sm"
                        >
                            <Download size={18} />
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
                    
                    <button 
                        onClick={() => navigate(`/organizer/events/${id}/scanner`)}
                        className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm"
                    >
                        <CheckCircle2 className="w-5 h-5" />
                        Soát vé
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between relative overflow-hidden">
                    <div className="flex items-center justify-between text-gray-500 mb-3 relative z-10">
                        <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4" />
                            <span className="text-xs font-medium uppercase tracking-wider">Doanh thu thuần dự kiến</span>
                        </div>
                    </div>
                    <p className="text-2xl font-semibold text-gray-900 relative z-10">
                        {formatCurrency(metrics.netRevenue)}
                    </p>
                    
                    {metrics.status === "cancelled_pending_refund" && (
                        <div className="absolute inset-0 bg-red-50/90 flex flex-col items-center justify-center z-20">
                            <span className="text-red-600 font-bold text-sm">Sự kiện bị hủy</span>
                            <span className="text-red-500 text-xs">Đang hoàn tiền</span>
                        </div>
                    )}
                    {metrics.status === "cancelled" && (
                        <div className="absolute inset-0 bg-gray-100/90 flex flex-col items-center justify-center z-20">
                            <span className="text-gray-600 font-bold text-sm">Đã hủy</span>
                        </div>
                    )}
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <CreditCard className="w-4 h-4" />
                        <span className="text-xs font-medium uppercase tracking-wider">Số dư Escrow (Đang giữ)</span>
                    </div>
                    <p className="text-2xl font-semibold text-[#2EB87E]">
                        {formatCurrency(metrics.escrowBalance || 0)}
                    </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <CreditCard className="w-4 h-4" />
                        <span className="text-xs font-medium uppercase tracking-wider">Tổng thu (Gross)</span>
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">
                        {formatCurrency(metrics.grossRevenue)}
                    </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <Ticket className="w-4 h-4" />
                        <span className="text-xs font-medium uppercase tracking-wider">Tiến độ Bán vé</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <p className="text-2xl font-semibold text-gray-900">
                            {sellThroughRate}%
                        </p>
                        <span className="text-sm text-gray-400 mb-1">({metrics.totalTicketsSold}/{metrics.totalTicketsIssued})</span>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-100 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="text-xs font-medium uppercase tracking-wider">Tiến độ Check-in</span>
                    </div>
                    <div className="flex items-end gap-2">
                        <p className="text-2xl font-semibold text-gray-900">
                            {attendanceRate}%
                        </p>
                        <span className="text-sm text-gray-400 mb-1">({metrics.checkedInTicketsCount} / {metrics.totalTicketsSold})</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gray-100 flex flex-col">
                    <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-6">Tốc độ bán vé (30 ngày)</h3>
                    <div className="h-72 w-full min-w-0">
                        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                            <AreaChart data={salesVelocity} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis 
                                    dataKey="date" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#9ca3af', fontSize: 11 }} 
                                    tickFormatter={(str) => {
                                        const d = new Date(str);
                                        return `${d.getDate()}/${d.getMonth()+1}`;
                                    }}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#9ca3af', fontSize: 11 }}
                                    tickFormatter={(val) => val >= 1000000 ? `${(val/1000000).toFixed(0)}M` : val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}
                                />
                                <Tooltip 
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    formatter={(value) => [formatCurrency(value), "Doanh thu"]}
                                    labelFormatter={(label) => formatDate(label)}
                                />
                                <Area 
                                    type="monotone" 
                                    dataKey="revenue" 
                                    stroke="#3b82f6" 
                                    strokeWidth={3}
                                    fill="url(#colorRevenue)" 
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-100 flex flex-col">
                    <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-6">Phân bổ hạng vé</h3>
                    <div className="flex-1 w-full min-w-0 min-h-62.5">
                        {ticketClassDistribution.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                                <BarChart layout="vertical" data={ticketClassDistribution} margin={{ top: 0, right: 0, left: 20, bottom: 0 }}>
                                    <XAxis type="number" hide />
                                    <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#4b5563', fontSize: 12 }} />
                                    <Tooltip 
                                        cursor={{fill: 'transparent'}}
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Bar dataKey="total" fill="#f3f4f6" radius={[0, 4, 4, 0]} barSize={20} />
                                    <Bar dataKey="sold" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={20} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-sm text-gray-400">Không có dữ liệu hạng vé</div>
                        )}
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Đơn hàng mới nhất</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600">
                        <thead className="bg-gray-50/50 text-xs text-gray-500 font-medium">
                            <tr>
                                <th className="px-5 py-3 font-medium">Khách hàng</th>
                                <th className="px-5 py-3 font-medium">Ngày mua</th>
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
                                        <td className="px-5 py-3">
                                            {formatDate(order.createdAt)}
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
        </div>
    );
}
