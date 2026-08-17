import React from "react";
import { Link } from "react-router-dom";

const DataPolicy = () => {
    return (
        <div className="min-h-screen bg-gray-50 py-16">
            <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="bg-[#1F7A54] px-8 py-12 text-center">
                    <h1 className="text-3xl md:text-4xl font-black text-white uppercase tracking-widest mb-4">
                        Chính sách bảo mật
                    </h1>
                    <p className="text-emerald-100 text-sm">Cập nhật lần cuối: 17/08/2026</p>
                </div>
                
                <div className="p-8 md:p-12 prose prose-lg max-w-none text-gray-600 leading-relaxed">
                    <h2>1. Thu thập thông tin</h2>
                    <p>
                        Chúng tôi thu thập các thông tin cá nhân cơ bản khi bạn đăng ký tài khoản, mua vé hoặc đăng ký làm Ban tổ chức trên nền tảng Koncert. Các thông tin này bao gồm:
                    </p>
                    <ul>
                        <li>Họ và tên</li>
                        <li>Địa chỉ Email</li>
                        <li>Số điện thoại di động</li>
                        <li>CCCD / CMND (Đối với tính năng định danh và Sàn giao dịch)</li>
                        <li>Thông tin thanh toán (Được mã hóa và xử lý bởi đối tác thanh toán VNPay/Stripe, Koncert không lưu trữ trực tiếp thẻ của bạn)</li>
                    </ul>

                    <h2>2. Mục đích sử dụng thông tin</h2>
                    <p>Koncert sử dụng thông tin của bạn vào các mục đích sau:</p>
                    <ul>
                        <li>Phát hành vé điện tử (QR Code) và xác thực quyền sở hữu vé.</li>
                        <li>Cung cấp danh sách khách hàng (Guest list) cho Ban tổ chức để phục vụ công tác check-in tại cổng sự kiện.</li>
                        <li>Liên hệ thông báo khi có sự thay đổi về lịch trình sự kiện (hủy, dời ngày, đổi địa điểm).</li>
                        <li>Phát hiện và ngăn chặn các hành vi gian lận, làm giả vé hoặc đầu cơ vé trái phép.</li>
                    </ul>

                    <h2>3. Chia sẻ thông tin</h2>
                    <p>
                        Chúng tôi cam kết không bán, cho thuê hoặc chia sẻ dữ liệu cá nhân của bạn cho bên thứ ba vì mục đích thương mại. Thông tin của bạn chỉ được chia sẻ trong các trường hợp:
                    </p>
                    <ul>
                        <li><strong>Với Ban tổ chức sự kiện:</strong> Cung cấp danh sách người mua vé của chính sự kiện đó để họ kiểm soát ra vào.</li>
                        <li><strong>Với đối tác thanh toán:</strong> Để xử lý giao dịch mua vé của bạn.</li>
                        <li><strong>Yêu cầu của cơ quan pháp luật:</strong> Khi có yêu cầu bằng văn bản từ cơ quan chức năng có thẩm quyền.</li>
                    </ul>

                    <h2>4. Bảo mật dữ liệu</h2>
                    <p>
                        Koncert áp dụng các biện pháp bảo mật dữ liệu theo tiêu chuẩn quốc tế. Toàn bộ giao dịch đều được mã hóa bằng SSL/TLS. Mã vé (QR Code) được bảo vệ bằng cơ chế mã hóa và tích hợp TOTP (Time-based One-Time Password) để chống chụp màn hình làm giả.
                    </p>

                    <h2>5. Quyền lợi của bạn</h2>
                    <p>
                        Bạn có quyền yêu cầu xem, chỉnh sửa hoặc xóa thông tin cá nhân của mình khỏi hệ thống của chúng tôi bằng cách liên hệ với bộ phận hỗ trợ khách hàng (ngoại trừ các bản ghi giao dịch tài chính phải được lưu trữ theo quy định của pháp luật).
                    </p>
                </div>
            </div>
            
            <div className="text-center mt-8">
                <Link to="/" className="text-[#1F7A54] font-bold hover:underline">
                    &larr; Quay lại trang chủ
                </Link>
            </div>
        </div>
    );
};

export default DataPolicy;
