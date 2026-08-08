const fs = require('fs');
const path = require('path');
const p = path.join(__dirname, 'EventAdvertisementPage.jsx');
let content = fs.readFileSync(p, 'utf8');

content = content.replace(/toast\.success\([^,]+, \{ duration: 5000 \}\);/g, 'toast.success("🎉 Thanh toán thành công! Sự kiện của bạn đã được đẩy lên trang nổi bật.", { duration: 5000 });');
content = content.replace(/<p className="text-gray-500 text-sm mb-4">[^<]+<strong className="text-primary-600">[^<]+<\/strong>[^<]+<\/p>/g, '<p className="text-gray-500 text-sm mb-4">Sử dụng App ngân hàng để quét mã QR bên dưới. Sự kiện sẽ <strong className="text-primary-600">tự động lên Top</strong> ngay sau khi chuyển khoản thành công.</p>');
content = content.replace(/<span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 font-bold rounded-full text-sm">\s*<Clock className="w-4 h-4" \/>[^<]+/g, '<span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 font-bold rounded-full text-sm">\n                                        <Clock className="w-4 h-4" /> Thời gian còn lại: {timeLeft}\n                                    ');
content = content.replace(/toast\.error\([^)]+\);/g, 'toast.error("Hết thời gian thanh toán. Đơn hàng đã tự động bị hủy.");');
content = content.replace(/<h2 className="text-2xl font-black text-gray-900 mb-2">[^<]+<\/h2>/g, '<h2 className="text-2xl font-black text-gray-900 mb-2">Thanh toán Gói {selectedPackage?.durationInDays} Ngày</h2>');

// the table headers
content = content.replace(/<th className="px-6 py-4 font-semibold">[^<]+<\/th>/g, function(match) {
    if (match.includes('H')) return '<th className="px-6 py-4 font-semibold">Mã Đơn Hàng</th>';
    if (match.includes('G')) return '<th className="px-6 py-4 font-semibold">Gói Quảng Cáo</th>';
    if (match.includes('S')) return '<th className="px-6 py-4 font-semibold">Số Tiền</th>';
    if (match.includes('Thanh')) return '<th className="px-6 py-4 font-semibold">Mã Thanh Toán</th>';
    if (match.includes('Tr')) return '<th className="px-6 py-4 font-semibold">Trạng Thái</th>';
    if (match.includes('Th')) return '<th className="px-6 py-4 font-semibold">Thời Hạn</th>';
    if (match.includes('T')) return '<th className="px-6 py-4 font-semibold text-right">Thao Tác</th>';
    return match;
});

// the table statuses
content = content.replace(/<span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">\s*[^<]+/g, '<span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">\n                                                        Chờ thanh toán\n                                                    ');
content = content.replace(/<span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">\s*[^<]+/g, '<span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">\n                                                        Đã hủy\n                                                    ');

fs.writeFileSync(p, content, 'utf8');
