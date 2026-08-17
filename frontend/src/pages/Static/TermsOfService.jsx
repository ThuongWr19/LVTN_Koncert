import React from "react";
import { Link } from "react-router-dom";

const TermsOfService = () => {
    return (
        <div className="min-h-screen bg-gray-50 py-16">
            <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="bg-gray-900 px-8 py-12 text-center">
                    <h1 className="text-3xl md:text-4xl font-black text-white uppercase tracking-widest mb-4">
                        Điều khoản sử dụng
                    </h1>
                    <p className="text-gray-400 text-sm">Cập nhật lần cuối: 17/08/2026</p>
                </div>
                
                <div className="p-8 md:p-12 prose prose-lg max-w-none text-gray-600 leading-relaxed">
                    <h2>1. Giới thiệu chung</h2>
                    <p>
                        Chào mừng bạn đến với nền tảng bán vé sự kiện trực tuyến <strong>Koncert</strong>. Bằng việc truy cập và sử dụng trang web, bạn đồng ý tuân thủ và bị ràng buộc bởi các Điều khoản sử dụng này. Nếu bạn không đồng ý với bất kỳ phần nào của các điều khoản, vui lòng không sử dụng dịch vụ của chúng tôi.
                    </p>

                    <h2>2. Dịch vụ cung cấp</h2>
                    <p>
                        Koncert đóng vai trò là nền tảng trung gian kết nối Ban tổ chức sự kiện và người dùng mua vé. Chúng tôi cung cấp công nghệ để phát hành, quản lý vé và Sàn giao dịch bán lại vé (Secondary Market) an toàn.
                    </p>

                    <h2>3. Quy định đối với Người mua vé</h2>
                    <ul>
                        <li>Người mua vé phải cung cấp thông tin chính xác (Họ tên, Email, CCCD/CMND) để đảm bảo quyền lợi khi check-in tại sự kiện.</li>
                        <li>Vé sau khi thanh toán thành công sẽ không được hoàn trả, trừ trường hợp sự kiện bị hủy từ phía Ban tổ chức.</li>
                        <li>Trường hợp không thể tham gia, người dùng có thể sử dụng <strong>Sàn Giao Dịch</strong> của Koncert để đăng bán lại vé hoặc tặng vé cho bạn bè thông qua hệ thống của chúng tôi. Koncert không chịu trách nhiệm đối với các giao dịch mua bán vé bên ngoài hệ thống.</li>
                    </ul>

                    <h2>4. Quy định đối với Ban tổ chức</h2>
                    <ul>
                        <li>Ban tổ chức chịu trách nhiệm hoàn toàn về nội dung, tính pháp lý và việc xin giấy phép tổ chức sự kiện.</li>
                        <li>Trong trường hợp sự kiện bị hủy hoặc hoãn, Ban tổ chức phải thông báo cho Koncert ngay lập tức và chịu trách nhiệm hoàn tiền cho người mua vé.</li>
                        <li>Nguồn tiền thu được từ việc bán vé sẽ được Koncert giữ lại (Escrow) và đối soát chuyển cho Ban tổ chức sau khi sự kiện diễn ra thành công.</li>
                    </ul>

                    <h2>5. Sàn giao dịch (Resale Market)</h2>
                    <p>
                        Sàn giao dịch Koncert cho phép người dùng đăng bán lại vé đã mua với mức giá không được vượt quá quy định (ví dụ: tối đa 110% giá gốc) nhằm ngăn chặn tình trạng đầu cơ (scalping). Nền tảng sẽ thu một khoản phí giao dịch nhỏ dựa trên giá bán lại để duy trì hệ thống.
                    </p>

                    <h2>6. Miễn trừ trách nhiệm</h2>
                    <p>
                        Koncert không chịu trách nhiệm đối với những tổn thất hoặc thiệt hại phát sinh từ việc sự kiện bị hủy, hoãn, hoặc chất lượng sự kiện không như mong đợi. Mọi khiếu nại về nội dung sự kiện sẽ được giải quyết trực tiếp giữa Người mua và Ban tổ chức.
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

export default TermsOfService;
