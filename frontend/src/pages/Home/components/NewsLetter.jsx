const Newsletter = () => {
    return (
        <section className="py-12 md:py-24 bg-transparent">
            <div className="max-w-7xl mx-auto px-4 md:px-8">
                <div className="bg-[#2B6A4E] rounded-[40px] p-8 md:p-16 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl relative overflow-hidden">
                    <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-600/30 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="w-full md:w-1/2 relative z-10 text-center md:text-left">
                        <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4 leading-tight">
                            Không bỏ lỡ nhịp đập nào
                        </h2>
                        <p className="text-emerald-50 text-base md:text-lg opacity-90 max-w-md mx-auto md:mx-0">
                            Nhận thông tin sớm nhất về các sự kiện hot và mã giảm giá độc quyền dành riêng cho thành
                            viên Koncert.
                        </p>
                    </div>
                    <div className="w-full md:w-1/2 relative z-10 max-w-md">
                        <div className="flex flex-col sm:flex-row gap-3 bg-white/10 p-2 rounded-2xl border border-white/20 backdrop-blur-sm">
                            <input
                                type="email"
                                placeholder="Email của bạn"
                                className="grow bg-transparent border-none outline-none text-white placeholder-emerald-100/70 px-4 py-3"
                            />
                            <button className="bg-white text-[#2B6A4E] font-bold py-3 px-8 rounded-xl hover:bg-gray-100 transition-colors whitespace-nowrap">
                                Đăng ký ngay
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Newsletter;
