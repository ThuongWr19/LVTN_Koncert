import React from "react";
import { Link } from "react-router-dom";
import { Shield, Zap, Heart, Ticket } from "lucide-react";

const AboutUs = () => {
    return (
        <div className="min-h-screen bg-white">
            <div className="bg-[#1F7A54] py-20 text-center">
                <h1 className="text-4xl md:text-5xl font-black text-white tracking-wider mb-4 uppercase">
                    Về Chúng Tôi
                </h1>
                <p className="text-emerald-100 max-w-2xl mx-auto text-lg">
                    Sứ mệnh của Koncert là kết nối những trái tim yêu âm nhạc và tạo ra những trải nghiệm giải trí không thể nào quên.
                </p>
            </div>

            <div className="max-w-4xl mx-auto px-6 py-16">
                <div className="prose prose-lg max-w-none text-gray-600 leading-relaxed">
                    <h2 className="text-3xl font-black text-gray-900 mb-6">Koncert là gì?</h2>
                    <p>
                        <strong>Koncert</strong> là một nền tảng quản lý và phân phối vé sự kiện toàn diện, được xây dựng với mục tiêu mang lại sự tiện lợi tối đa cho cả Ban tổ chức lẫn Khán giả.
                    </p>
                    <p>
                        Chúng tôi hiểu rằng một sự kiện thành công không chỉ dừng lại ở sân khấu hoành tráng, mà còn bắt đầu từ khoảnh khắc khán giả sở hữu được tấm vé trên tay một cách dễ dàng và minh bạch nhất.
                    </p>

                    <h2 className="text-2xl font-black text-gray-900 mt-12 mb-6">Giá trị cốt lõi</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 not-prose">
                        <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100">
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Minh bạch & An toàn</h3>
                            <p className="text-gray-600 text-sm">Hệ thống thanh toán bảo mật, cam kết chống vé giả và bảo vệ quyền lợi người mua vé thông qua tính năng Sàn giao dịch (Resale) chính thống.</p>
                        </div>
                        <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100">
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Nhanh chóng & Mượt mà</h3>
                            <p className="text-gray-600 text-sm">Hạ tầng công nghệ mạnh mẽ đảm bảo trải nghiệm mua vé không bị gián đoạn, ngay cả trong những sự kiện "cháy vé" có lượng truy cập khổng lồ.</p>
                        </div>
                        <div className="p-6 bg-purple-50 rounded-2xl border border-purple-100">
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Tận tâm phục vụ</h3>
                            <p className="text-gray-600 text-sm">Đội ngũ hỗ trợ 24/7 luôn sẵn sàng giải đáp và xử lý mọi sự cố phát sinh của cả Ban tổ chức lẫn Khán giả tham gia sự kiện.</p>
                        </div>
                        <div className="p-6 bg-orange-50 rounded-2xl border border-orange-100">
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Giải pháp toàn diện</h3>
                            <p className="text-gray-600 text-sm">Cung cấp bộ công cụ quản lý sự kiện từ A-Z cho Ban tổ chức: thiết kế sơ đồ ghế, phát hành vé, soát vé QR code và báo cáo doanh thu trực tiếp.</p>
                        </div>
                    </div>

                    <h2 className="text-2xl font-black text-gray-900 mt-12 mb-6">Liên hệ với chúng tôi</h2>
                    <p>
                        Nếu bạn có bất kỳ thắc mắc nào hoặc muốn hợp tác cùng Koncert trong sự kiện sắp tới, đừng ngần ngại liên hệ với chúng tôi:
                    </p>
                    <ul className="list-disc pl-5">
                        <li><strong>Email:</strong> support@koncert.vn</li>
                        <li><strong>Hotline:</strong> 1900 1234 (Từ 8:00 - 22:00 hàng ngày)</li>
                        <li><strong>Trụ sở chính:</strong> Khu công nghệ cao, TP. Hồ Chí Minh</li>
                    </ul>
                </div>
                <div className="mt-12 text-center">
                    <Link to="/" className="inline-block px-8 py-3 bg-[#1F7A54] text-white font-bold rounded-xl hover:bg-[#165a3d] transition-colors">
                        Khám phá sự kiện ngay
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default AboutUs;
