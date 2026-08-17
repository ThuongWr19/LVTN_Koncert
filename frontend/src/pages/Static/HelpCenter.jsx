import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Search, ChevronDown, ChevronUp, Ticket, ShieldAlert, CreditCard } from "lucide-react";

const faqs = [
    {
        category: "Mua vé & Thanh toán",
        icon: <CreditCard className="w-5 h-5 text-blue-600" />,
        items: [
            {
                q: "Tôi có thể thanh toán bằng những hình thức nào?",
                a: "Koncert hiện hỗ trợ thanh toán qua Cổng thanh toán VNPay (Thẻ ATM nội địa, Thẻ tín dụng Visa/Mastercard/JCB) và thanh toán qua ví điện tử VNPay.",
            },
            {
                q: "Tại sao tài khoản của tôi đã bị trừ tiền nhưng chưa nhận được vé?",
                a: "Quá trình đồng bộ giữa ngân hàng và hệ thống có thể mất vài phút. Vui lòng kiểm tra email (bao gồm cả thư mục Spam) hoặc mục 'Vé của tôi' trong tài khoản. Nếu sau 30 phút vẫn chưa nhận được, vui lòng liên hệ bộ phận CSKH với mã giao dịch của bạn.",
            },
        ],
    },
    {
        category: "Sử dụng vé (Check-in)",
        icon: <Ticket className="w-5 h-5 text-emerald-600" />,
        items: [
            {
                q: "Tôi có cần in vé giấy không?",
                a: "Không cần thiết. Koncert sử dụng 100% vé điện tử. Bạn chỉ cần xuất trình mã QR Code trên điện thoại từ mục 'Vé của tôi' tại cổng soát vé.",
            },
            {
                q: "Mã QR của tôi có thời gian đếm ngược, điều đó nghĩa là gì?",
                a: "Để chống lại việc chụp màn hình làm giả vé, mã QR của Koncert tích hợp công nghệ TOTP, tự động làm mới sau mỗi 30 giây. Bạn cần mở ứng dụng/trang web lúc check-in thay vì chụp ảnh màn hình.",
            },
        ],
    },
    {
        category: "Sàn giao dịch & Hủy vé",
        icon: <ShieldAlert className="w-5 h-5 text-orange-600" />,
        items: [
            {
                q: "Tôi mua vé nhưng không đi được, tôi có thể hoàn tiền không?",
                a: "Theo quy định chung, vé đã mua không được hoàn trả. Tuy nhiên, bạn có thể sử dụng Sàn Giao Dịch (Resale) của Koncert để đăng bán lại vé cho người khác một cách hợp lệ và an toàn.",
            },
            {
                q: "Phí giao dịch khi bán lại vé là bao nhiêu?",
                a: "Nền tảng thu một khoản phí nhỏ (thường là 5-10% tùy sự kiện) trên giá bán lại thành công để duy trì hệ thống và đảm bảo an toàn giao dịch cho cả người mua lẫn người bán.",
            },
        ],
    },
];

const HelpCenter = () => {
    const [expanded, setExpanded] = useState({});

    const toggleFaq = (catIndex, itemIndex) => {
        const key = `${catIndex}-${itemIndex}`;
        setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <div className="min-h-screen bg-gray-50 pb-16">
            <div className="max-w-4xl mx-auto px-6 py-12">
                <h2 className="text-2xl font-black text-gray-900 mb-8 text-center uppercase tracking-widest">
                    Câu hỏi thường gặp
                </h2>

                <div className="space-y-8">
                    {faqs.map((category, catIdx) => (
                        <div
                            key={catIdx}
                            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
                        >
                            <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex items-center gap-3">
                                <h3 className="font-bold text-lg text-gray-900">{category.category}</h3>
                            </div>
                            <div className="divide-y divide-gray-50">
                                {category.items.map((item, itemIdx) => {
                                    const isExpanded = expanded[`${catIdx}-${itemIdx}`];
                                    return (
                                        <div key={itemIdx} className="p-6">
                                            <button
                                                onClick={() => toggleFaq(catIdx, itemIdx)}
                                                className="w-full flex items-start justify-between text-left focus:outline-none group"
                                            >
                                                <span className="font-semibold text-gray-800 group-hover:text-[#1F7A54] transition-colors pr-6">
                                                    {item.q}
                                                </span>
                                                {isExpanded ? (
                                                    <ChevronUp className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                                                ) : (
                                                    <ChevronDown className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                                                )}
                                            </button>
                                            {isExpanded && (
                                                <div className="mt-4 text-gray-600 leading-relaxed pr-8">{item.a}</div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="text-center mt-8">
                <p className="text-gray-500 mb-4">Không tìm thấy câu trả lời của bạn?</p>
                <a
                    href="mailto:support@koncert.vn"
                    className="inline-flex items-center justify-center px-6 py-2 border-2 border-[#1F7A54] text-[#1F7A54] font-bold rounded-lg hover:bg-emerald-50 transition-colors"
                >
                    Liên hệ Hỗ Trợ Trực Tiếp
                </a>
            </div>

            <div className="text-center mt-12">
                <Link to="/" className="text-gray-500 hover:text-gray-900 transition-colors underline">
                    Quay lại trang chủ
                </Link>
            </div>
        </div>
    );
};

export default HelpCenter;
