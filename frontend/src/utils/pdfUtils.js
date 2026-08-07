import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
import { formatCurrency, formatDate } from "./formatters";

// Initialize fonts
if (pdfFonts && pdfFonts.pdfMake) {
    pdfMake.vfs = pdfFonts.pdfMake.vfs;
}

export const generateAdminDashboardPDF = (stats) => {
    // Construct the document definition
    const docDefinition = {
        content: [
            { text: 'BÁO CÁO THỐNG KÊ TỔNG QUAN - ADMIN', style: 'header', alignment: 'center' },
            { text: `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`, alignment: 'center', margin: [0, 0, 0, 20] },
            
            { text: '1. Chỉ số kinh doanh', style: 'subheader' },
            {
                table: {
                    widths: ['*', '*'],
                    body: [
                        [{ text: 'Chỉ số', style: 'tableHeader' }, { text: 'Giá trị', style: 'tableHeader' }],
                        ['Tổng giao dịch (GMV)', formatCurrency(stats.revenueInfo.gmv)],
                        ['Doanh thu thuần của sàn', formatCurrency(stats.revenueInfo.net)],
                        ['Tiền chờ đối soát', formatCurrency(stats.revenueInfo.payout)]
                    ]
                },
                layout: 'lightHorizontalLines',
                margin: [0, 0, 0, 20]
            },

            { text: '2. Thông tin nền tảng', style: 'subheader' },
            {
                table: {
                    widths: ['*', '*'],
                    body: [
                        [{ text: 'Chỉ số', style: 'tableHeader' }, { text: 'Giá trị', style: 'tableHeader' }],
                        ['Tổng người dùng', stats.users.total.toString()],
                        ['Khách hàng', stats.users.clients.toString()],
                        ['Ban tổ chức', stats.users.organizers.toString()],
                        ['Sự kiện đang diễn ra', stats.events.active.toString()],
                        ['Sự kiện chờ duyệt', stats.events.pending.toString()],
                        ['Yêu cầu làm BTC', stats.organizerRequests.toString()]
                    ]
                },
                layout: 'lightHorizontalLines',
                margin: [0, 0, 0, 20]
            },

            { text: '3. Doanh thu 6 tháng gần nhất', style: 'subheader' },
            {
                table: {
                    widths: ['*', '*', '*'],
                    body: [
                        [{ text: 'Tháng', style: 'tableHeader' }, { text: 'Doanh thu', style: 'tableHeader' }, { text: 'Vé bán', style: 'tableHeader' }],
                        ...stats.revenueData.map(item => [item.name, formatCurrency(item.revenue), item.tickets.toString()])
                    ]
                },
                layout: 'lightHorizontalLines',
                margin: [0, 0, 0, 20]
            },
            
            { text: '4. Công việc chờ xử lý gần đây', style: 'subheader' },
            {
                table: {
                    widths: ['auto', '*', 'auto', 'auto'],
                    body: [
                        [{ text: 'Loại', style: 'tableHeader' }, { text: 'Tên/Nội dung', style: 'tableHeader' }, { text: 'Người gửi', style: 'tableHeader' }, { text: 'Ngày', style: 'tableHeader' }],
                        ...(stats.recentPendingTasks.length > 0 
                            ? stats.recentPendingTasks.map(t => {
                                const typeName = t.type === "event" ? "Sự kiện"
                                    : t.type === "artist" ? "Nghệ sĩ"
                                    : t.type === "withdrawal" ? "Rút tiền"
                                    : "Ban tổ chức";
                                return [typeName, t.name, t.requester, formatDate(t.date)];
                            }) 
                            : [['-', 'Không có công việc chờ xử lý', '-', '-']])
                    ]
                },
                layout: 'lightHorizontalLines'
            }
        ],
        styles: {
            header: {
                fontSize: 18,
                bold: true,
                margin: [0, 0, 0, 10]
            },
            subheader: {
                fontSize: 14,
                bold: true,
                margin: [0, 10, 0, 5]
            },
            tableHeader: {
                bold: true,
                fillColor: '#f3f4f6'
            }
        },
        defaultStyle: {
            fontSize: 11
        }
    };

    pdfMake.createPdf(docDefinition).download('BaoCao_Admin_Dashboard.pdf');
};

export const generateOrganizerDashboardPDF = (stats) => {
    const attendanceRate = stats.metrics.totalTicketsSold > 0 
        ? Math.round((stats.metrics.checkedInTicketsCount / stats.metrics.totalTicketsSold) * 100) 
        : 0;

    const docDefinition = {
        content: [
            { text: 'BÁO CÁO THỐNG KÊ - BAN TỔ CHỨC', style: 'header', alignment: 'center' },
            { text: `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`, alignment: 'center', margin: [0, 0, 0, 20] },
            
            { text: '1. Hiệu suất kinh doanh', style: 'subheader' },
            {
                table: {
                    widths: ['*', '*'],
                    body: [
                        [{ text: 'Chỉ số', style: 'tableHeader' }, { text: 'Giá trị', style: 'tableHeader' }],
                        ['Doanh thu thuần', formatCurrency(stats.metrics.netRevenue)],
                        ['Tổng thu (Gross)', formatCurrency(stats.metrics.grossRevenue)],
                        ['Vé đã bán', stats.metrics.totalTicketsSold.toString()],
                        ['Tỷ lệ Check-in', `${attendanceRate}% (${stats.metrics.checkedInTicketsCount} vé)`],
                        ['Sự kiện hoạt động', stats.metrics.activeEventsCount.toString()]
                    ]
                },
                layout: 'lightHorizontalLines',
                margin: [0, 0, 0, 20]
            },

            { text: '2. Top Sự Kiện', style: 'subheader' },
            {
                table: {
                    widths: ['*', 'auto', 'auto'],
                    body: [
                        [{ text: 'Tên sự kiện', style: 'tableHeader' }, { text: 'Tổng vé', style: 'tableHeader' }, { text: 'Doanh thu', style: 'tableHeader' }],
                        ...(stats.topEvents.length > 0 
                            ? stats.topEvents.map(e => [e.name, e.totalTickets.toString(), formatCurrency(e.totalRevenue)])
                            : [['-', '-', '-']])
                    ]
                },
                layout: 'lightHorizontalLines',
                margin: [0, 0, 0, 20]
            },

            { text: '3. Tóm tắt doanh thu 30 ngày qua', style: 'subheader' },
            {
                table: {
                    widths: ['*', '*'],
                    body: [
                        [{ text: 'Ngày', style: 'tableHeader' }, { text: 'Doanh thu', style: 'tableHeader' }],
                        ...(stats.revenueByDay.filter(r => r.net > 0).length > 0 
                            ? stats.revenueByDay.filter(r => r.net > 0).map(r => [r.date, formatCurrency(r.net)])
                            : [['-', 'Không có doanh thu']])
                    ]
                },
                layout: 'lightHorizontalLines',
                margin: [0, 0, 0, 20]
            },

            { text: '4. Đơn hàng gần nhất', style: 'subheader' },
            {
                table: {
                    widths: ['*', '*', 'auto'],
                    body: [
                        [{ text: 'Khách hàng', style: 'tableHeader' }, { text: 'Sự kiện', style: 'tableHeader' }, { text: 'Tổng tiền', style: 'tableHeader' }],
                        ...(stats.recentOrders.length > 0 
                            ? stats.recentOrders.map(o => [o.userId?.full_name || o.userId?.email || 'N/A', o.eventId?.name || 'N/A', formatCurrency(o.totalAmount)])
                            : [['-', '-', '-']])
                    ]
                },
                layout: 'lightHorizontalLines'
            }
        ],
        styles: {
            header: {
                fontSize: 18,
                bold: true,
                margin: [0, 0, 0, 10]
            },
            subheader: {
                fontSize: 14,
                bold: true,
                margin: [0, 10, 0, 5]
            },
            tableHeader: {
                bold: true,
                fillColor: '#f3f4f6'
            }
        },
        defaultStyle: {
            fontSize: 11
        }
    };

    pdfMake.createPdf(docDefinition).download('BaoCao_Organizer_Dashboard.pdf');
};

export const generateEventDashboardPDF = (stats, eventName) => {
    const sellThroughRate = stats.metrics.totalTicketsIssued > 0 
        ? Math.round((stats.metrics.totalTicketsSold / stats.metrics.totalTicketsIssued) * 100) 
        : 0;

    const attendanceRate = stats.metrics.totalTicketsSold > 0 
        ? Math.round((stats.metrics.checkedInTicketsCount / stats.metrics.totalTicketsSold) * 100) 
        : 0;

    const docDefinition = {
        content: [
            { text: `BÁO CÁO THỐNG KÊ SỰ KIỆN`, style: 'header', alignment: 'center' },
            { text: `Sự kiện: ${eventName || 'N/A'}`, style: 'subheader', alignment: 'center', margin: [0, 0, 0, 5] },
            { text: `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`, alignment: 'center', margin: [0, 0, 0, 20] },
            
            { text: '1. Chỉ số tổng quan', style: 'subheader' },
            {
                table: {
                    widths: ['*', '*'],
                    body: [
                        [{ text: 'Chỉ số', style: 'tableHeader' }, { text: 'Giá trị', style: 'tableHeader' }],
                        ['Doanh thu thuần dự kiến', formatCurrency(stats.metrics.netRevenue)],
                        ['Số dư Escrow (Đang giữ)', formatCurrency(stats.metrics.escrowBalance || 0)],
                        ['Tổng thu (Gross)', formatCurrency(stats.metrics.grossRevenue)],
                        ['Tiến độ Bán vé', `${sellThroughRate}% (${stats.metrics.totalTicketsSold}/${stats.metrics.totalTicketsIssued})`],
                        ['Tiến độ Check-in', `${attendanceRate}% (${stats.metrics.checkedInTicketsCount}/${stats.metrics.totalTicketsSold})`]
                    ]
                },
                layout: 'lightHorizontalLines',
                margin: [0, 0, 0, 20]
            },

            { text: '2. Thống kê theo hạng vé', style: 'subheader' },
            {
                table: {
                    widths: ['*', 'auto', 'auto'],
                    body: [
                        [{ text: 'Hạng vé', style: 'tableHeader' }, { text: 'Đã bán', style: 'tableHeader' }, { text: 'Doanh thu', style: 'tableHeader' }],
                        ...(stats.ticketClassDistribution && stats.ticketClassDistribution.length > 0 
                            ? stats.ticketClassDistribution.map(t => [t.name || '-', (t.sold || 0).toString(), formatCurrency((t.sold || 0) * (t.price || 0))])
                            : [['-', '-', '-']])
                    ]
                },
                layout: 'lightHorizontalLines',
                margin: [0, 0, 0, 20]
            },

            { text: '3. Doanh thu 30 ngày qua (Sự kiện)', style: 'subheader' },
            {
                table: {
                    widths: ['*', '*', '*'],
                    body: [
                        [{ text: 'Ngày', style: 'tableHeader' }, { text: 'Doanh thu', style: 'tableHeader' }, { text: 'Số đơn hàng', style: 'tableHeader' }],
                        ...(stats.salesVelocity && stats.salesVelocity.length > 0 
                            ? stats.salesVelocity.map(s => [s.date || '-', formatCurrency(s.revenue || 0), (s.orders || 0).toString()])
                            : [['-', '-', '-']])
                    ]
                },
                layout: 'lightHorizontalLines',
                margin: [0, 0, 0, 20]
            },

            { text: '4. Đơn hàng mới nhất', style: 'subheader' },
            {
                table: {
                    widths: ['*', 'auto', 'auto'],
                    body: [
                        [{ text: 'Khách hàng', style: 'tableHeader' }, { text: 'Ngày mua', style: 'tableHeader' }, { text: 'Tổng tiền', style: 'tableHeader' }],
                        ...(stats.recentOrders && stats.recentOrders.length > 0 
                            ? stats.recentOrders.map(o => [o.userId?.full_name || o.userId?.email || 'N/A', formatDate(o.createdAt), formatCurrency(o.totalAmount)])
                            : [['-', '-', '-']])
                    ]
                },
                layout: 'lightHorizontalLines'
            }
        ],
        styles: {
            header: {
                fontSize: 18,
                bold: true,
                margin: [0, 0, 0, 10]
            },
            subheader: {
                fontSize: 14,
                bold: true,
                margin: [0, 10, 0, 5]
            },
            tableHeader: {
                bold: true,
                fillColor: '#f3f4f6'
            }
        },
        defaultStyle: {
            fontSize: 11
        }
    };

    pdfMake.createPdf(docDefinition).download(`BaoCao_SuKien_${eventName ? eventName.replace(/\s+/g, '_') : 'Dashboard'}.pdf`);
};
