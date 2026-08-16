import pdfMake from 'pdfmake';
import path from 'path';
import { fileURLToPath } from 'url';
import { createCanvas } from 'canvas';
import JsBarcode from 'jsbarcode';
import moment from 'moment';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cấu hình font Roboto mặc định của pdfmake (hỗ trợ Tiếng Việt cơ bản)
const fonts = {
    Roboto: {
        normal: path.join(__dirname, '../../node_modules/pdfmake/fonts/Roboto/Roboto-Regular.ttf'),
        bold: path.join(__dirname, '../../node_modules/pdfmake/fonts/Roboto/Roboto-Medium.ttf'),
        italics: path.join(__dirname, '../../node_modules/pdfmake/fonts/Roboto/Roboto-Italic.ttf'),
        bolditalics: path.join(__dirname, '../../node_modules/pdfmake/fonts/Roboto/Roboto-MediumItalic.ttf')
    }
};

// Không dùng new PdfPrinter nữa, cấu hình font qua instance mặc định
pdfMake.setFonts(fonts);

/**
 * Khởi tạo Barcode định dạng Base64 PNG
 */
const generateBarcodeBase64 = (text) => {
    try {
        const canvas = createCanvas(300, 100);
        JsBarcode(canvas, text, {
            format: "CODE128",
            displayValue: true,
            fontSize: 18,
            margin: 10,
            width: 2,
            height: 60
        });
        return canvas.toDataURL("image/png");
    } catch (error) {
        console.error("Error generating barcode:", error);
        return null;
    }
};

/**
 * Format tiền tệ VNĐ
 */
const formatCurrency = (value) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
};

/**
 * Service: Xuất file PDF Vé điện tử
 */
export const generateTicketPdf = (ticket) => {
    return new Promise((resolve, reject) => {
        try {
            const barcodeImage = generateBarcodeBase64(ticket.ticketCode || "UNKNOWN");
            
            // Xây dựng template PDF cho Vé
            const docDefinition = {
                pageSize: 'A5',
                pageOrientation: 'portrait',
                content: [
                    {
                        text: 'VÉ ĐIỆN TỬ - KONCERT',
                        style: 'header',
                        alignment: 'center'
                    },
                    {
                        text: ticket.eventId?.name || 'Sự kiện không xác định',
                        style: 'subheader',
                        alignment: 'center',
                        margin: [0, 5, 0, 15]
                    },
                    {
                        table: {
                            widths: ['35%', '65%'],
                            body: [
                                [{ text: 'Mã vé:', style: 'label' }, { text: ticket.ticketCode || 'N/A', style: 'value', bold: true }],
                                [{ text: 'Hạng vé:', style: 'label' }, { text: ticket.ticketTypeId?.name || 'N/A', style: 'value' }],
                                [{ text: 'Khách hàng:', style: 'label' }, { text: ticket.userId?.full_name || ticket.userId?.email || 'N/A', style: 'value' }],
                                [{ text: 'Trạng thái:', style: 'label' }, { text: ticket.status === 'used' ? 'Đã check-in' : 'Chưa sử dụng', style: 'value', color: ticket.status === 'used' ? 'red' : 'green' }],
                                [{ text: 'Thời gian mua:', style: 'label' }, { text: moment(ticket.createdAt).format('DD/MM/YYYY HH:mm'), style: 'value' }]
                            ]
                        },
                        layout: 'lightHorizontalLines',
                        margin: [0, 0, 0, 20]
                    },
                    {
                        text: 'Quét mã vạch dưới đây để check-in',
                        alignment: 'center',
                        italics: true,
                        margin: [0, 0, 0, 10]
                    },
                    barcodeImage ? {
                        image: barcodeImage,
                        alignment: 'center',
                        width: 250
                    } : {
                        text: 'Không thể tải mã vạch',
                        alignment: 'center',
                        color: 'red'
                    }
                ],
                styles: {
                    header: {
                        fontSize: 22,
                        bold: true,
                        margin: [0, 0, 0, 10]
                    },
                    subheader: {
                        fontSize: 16,
                        bold: true
                    },
                    label: {
                        bold: true,
                        color: '#555555'
                    },
                    value: {
                        fontSize: 12
                    }
                },
                defaultStyle: {
                    fontSize: 12,
                    font: 'Roboto'
                }
            };

            const pdfDoc = printer.createPdfKitDocument(docDefinition);
            
            // Collect chunks into a buffer to return, or we can just return the stream
            // Trả về stream để controller tự pipe vào response
            resolve(pdfDoc);
        } catch (error) {
            reject(error);
        }
    });
};

/**
 * Service: Xuất file PDF Hóa đơn (Invoice)
 */
export const generateInvoicePdf = (order) => {
    return new Promise((resolve, reject) => {
        try {
            const barcodeImage = generateBarcodeBase64(order.orderId || order._id.toString());
            
            // Tính toán chi tiết
            const subTotal = order.totalAmount || 0;
            const discount = order.discountAmount || 0;
            const finalTotal = subTotal - discount;

            // Xây dựng template PDF cho Hóa đơn
            const docDefinition = {
                pageSize: 'A4',
                pageOrientation: 'portrait',
                content: [
                    {
                        columns: [
                            {
                                text: 'HÓA ĐƠN BÁN VÉ',
                                style: 'title',
                                width: '*'
                            },
                            {
                                text: `Mã HĐ: ${order.orderId || order._id}\nNgày tạo: ${moment(order.createdAt).format('DD/MM/YYYY')}`,
                                alignment: 'right',
                                width: 'auto'
                            }
                        ]
                    },
                    {
                        canvas: [{ type: 'line', x1: 0, y1: 5, x2: 515, y2: 5, lineWidth: 1 }],
                        margin: [0, 10, 0, 20]
                    },
                    {
                        columns: [
                            {
                                text: [
                                    { text: 'Thông tin khách hàng:\n', bold: true },
                                    `${order.userId?.full_name || 'Khách hàng'}\n`,
                                    `${order.userId?.email || 'N/A'}\n`,
                                    `${order.userId?.phone || ''}`
                                ]
                            },
                            {
                                text: [
                                    { text: 'Thông tin sự kiện:\n', bold: true },
                                    `${order.eventId?.name || 'Sự kiện Koncert'}\n`,
                                    `Trạng thái đơn hàng: ${order.status}`
                                ],
                                alignment: 'right'
                            }
                        ],
                        margin: [0, 0, 0, 20]
                    },
                    {
                        table: {
                            headerRows: 1,
                            widths: ['*', 'auto', 'auto', 'auto'],
                            body: [
                                [
                                    { text: 'Mô tả', style: 'tableHeader' }, 
                                    { text: 'Đơn giá', style: 'tableHeader', alignment: 'right' }, 
                                    { text: 'SL', style: 'tableHeader', alignment: 'center' }, 
                                    { text: 'Thành tiền', style: 'tableHeader', alignment: 'right' }
                                ],
                                // Nếu có orderItems thì map ra, nếu không thì hiện tổng
                                ...(order.orderItems && order.orderItems.length > 0 ? 
                                    order.orderItems.map(item => [
                                        item.ticketTypeId?.name || 'Vé sự kiện',
                                        { text: formatCurrency(item.price), alignment: 'right' },
                                        { text: item.quantity.toString(), alignment: 'center' },
                                        { text: formatCurrency(item.price * item.quantity), alignment: 'right' }
                                    ]) : 
                                    [
                                        ['Vé sự kiện (Tổng)', { text: formatCurrency(subTotal), alignment: 'right' }, { text: '1', alignment: 'center' }, { text: formatCurrency(subTotal), alignment: 'right' }]
                                    ]
                                )
                            ]
                        },
                        layout: 'lightHorizontalLines',
                        margin: [0, 0, 0, 20]
                    },
                    {
                        columns: [
                            barcodeImage ? {
                                image: barcodeImage,
                                width: 150
                            } : { text: '' },
                            {
                                table: {
                                    widths: ['*', 'auto'],
                                    body: [
                                        ['Tổng phụ:', { text: formatCurrency(subTotal), alignment: 'right' }],
                                        ['Giảm giá:', { text: formatCurrency(discount), alignment: 'right' }],
                                        [{ text: 'Tổng thanh toán:', bold: true }, { text: formatCurrency(finalTotal), alignment: 'right', bold: true, fontSize: 14 }]
                                    ]
                                },
                                layout: 'noBorders'
                            }
                        ]
                    },
                    {
                        text: 'Cảm ơn quý khách đã sử dụng dịch vụ của Koncert!',
                        alignment: 'center',
                        italics: true,
                        margin: [0, 40, 0, 0]
                    }
                ],
                styles: {
                    title: {
                        fontSize: 24,
                        bold: true,
                        color: '#333333'
                    },
                    tableHeader: {
                        bold: true,
                        fontSize: 13,
                        color: 'black',
                        fillColor: '#f3f4f6'
                    }
                },
                defaultStyle: {
                    fontSize: 11,
                    font: 'Roboto'
                }
            };

            const pdfDoc = pdfMake.createPdf(docDefinition);
            const stream = pdfDoc.getStream();
            resolve(stream);
        } catch (error) {
            reject(error);
        }
    });
};
