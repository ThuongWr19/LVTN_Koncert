import Footer from "../components/layout/Footer";

import { FiSearch, FiMapPin } from "react-icons/fi";

const HomePage = () => {
	return (
		<div className="min-h-screen bg-[#F9FAFB] flex flex-col">
			<main className="grow">
				<section className="relative w-full pt-16 pb-24 md:pt-24 md:pb-32 overflow-hidden bg-linear-to-br from-white to-[#E8F5F1]">
					<div className="max-w-6xl mx-auto px-4 md:px-8 relative z-10">
						<div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-8">
							<div className="w-full lg:w-1/2 flex flex-col items-start">
								<h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 leading-[1.1] mb-6 tracking-tight">
									Sống trọn <br />
									<span className="text-[#1F7A54]">từng khoảnh khắc</span> <br />
									đỉnh cao.
								</h1>

								<p className="text-lg text-gray-600 mb-10 max-w-md leading-relaxed">Khám phá hàng ngàn sự kiện âm nhạc, hội thảo và giải trí. Đặt vé nhanh chóng, an toàn và chuyên nghiệp cùng Koncert.</p>

								<div className="bg-white p-3 rounded-2xl shadow-xl flex flex-col md:flex-row items-center w-full max-w-xl gap-3 border border-gray-100">
									<div className="grow flex items-center px-4 w-full border-b md:border-b-0 md:border-r border-gray-200 py-2 md:py-0">
										<FiSearch className="w-5 h-5 text-gray-400 mr-3" />
										<input
											type="text"
											placeholder="Tìm sự kiện, nghệ sĩ..."
											className="w-full bg-transparent border-none outline-none text-sm text-gray-700 placeholder-gray-400"
										/>
									</div>
									<div className="flex items-center px-4 w-full md:w-auto py-2 md:py-0">
										<FiMapPin className="w-5 h-5 text-gray-400 mr-2" />
										<select className="bg-transparent border-none outline-none text-sm font-bold text-gray-700 cursor-pointer appearance-none">
											<option>Hà Nội</option>
											<option>TP.HCM</option>
										</select>
									</div>
									<button className="w-full md:w-auto bg-[#1F7A54] hover:bg-emerald-800 text-white font-bold py-3 px-8 rounded-xl transition-colors whitespace-nowrap">Tìm kiếm</button>
								</div>
							</div>

							<div className="w-full lg:w-1/2 relative h-125 hidden md:block">
								<div className="absolute top-0 right-0 w-[60%] h-[80%] rounded-3xl overflow-hidden shadow-2xl z-10 border-4 border-white">
									<div
										className="w-full h-full bg-cover bg-center"
										style={{
											backgroundImage: "url('https://images.unsplash.com/photo-1540039155733-d7696d4eb98b?q=80&w=800')",
										}}></div>
									<div className="absolute inset-0 bg-[#064e3b]/30 mix-blend-multiply"></div>
								</div>

								<div className="absolute bottom-0 left-[10%] w-[50%] h-[60%] rounded-3xl overflow-hidden shadow-2xl z-20 border-4 border-white">
									<div
										className="w-full h-full bg-cover bg-center"
										style={{
											backgroundImage: "url('https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=800')",
										}}></div>
								</div>

								<div className="absolute top-[20%] left-0 w-[40%] h-[30%] rounded-2xl overflow-hidden shadow-lg z-0 border-4 border-white">
									<div
										className="w-full h-full bg-cover bg-center"
										style={{
											backgroundImage: "url('https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=500')",
										}}></div>
									<div className="absolute inset-0 bg-emerald-900/40 mix-blend-multiply"></div>
								</div>
							</div>
						</div>
					</div>
				</section>

				<section className="py-20 bg-white">
					<div className="max-w-7xl mx-auto px-4 md:px-8">
						<h2 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">Sự kiện nổi bật</h2>
						<p className="text-gray-500 mb-10 text-sm max-w-xl">Những trải nghiệm được săn đón nhất trong tuần này. Cơ hội sở hữu những tấm vé cuối cùng.</p>

						<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
							<div className="lg:col-span-2 relative rounded-4xl overflow-hidden group cursor-pointer aspect-4/3 lg:aspect-auto h-100 lg:h-150">
								<div
									className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
									style={{
										backgroundImage: "url('https://images.unsplash.com/photo-1507676184212-d0330a15233c?q=80&w=1200')",
									}}></div>
								<div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-transparent"></div>

								<div className="absolute top-6 left-6 flex gap-2">
									<span className="bg-red-500 text-white text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest flex items-center">
										<span className="w-1.5 h-1.5 bg-white rounded-full mr-1.5 animate-pulse"></span>
										HOT
									</span>
									<span className="bg-white/20 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider">Sắp hết vé</span>
								</div>

								<div className="absolute bottom-8 left-8 right-8 flex flex-col md:flex-row justify-between items-end gap-4">
									<div className="text-white">
										<h3 className="text-3xl md:text-5xl font-black mb-3 leading-tight">Symphony Under the Stars 2024</h3>
										<div className="flex items-center text-sm text-gray-300 font-medium">
											<span>20 Th10, 2024</span>
											<span className="mx-2">•</span>
											<span>Nhà hát Lớn HN</span>
										</div>
									</div>
									<div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
										<div className="text-white text-xl md:text-2xl font-bold">Từ 1.200.000đ</div>
										<button className="bg-[#1F7A54] hover:bg-emerald-600 text-white text-sm font-bold px-6 py-3 rounded-xl transition-colors">Đặt ngay</button>
									</div>
								</div>
							</div>

							<div className="flex flex-col gap-6">
								<div className="relative rounded-4xl overflow-hidden group cursor-pointer h-72">
									<div
										className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
										style={{
											backgroundImage: "url('https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=800')",
										}}></div>
									<div className="absolute inset-0 bg-linear-to-t from-black/90 to-transparent"></div>
									<div className="absolute bottom-6 left-6 right-6 text-white">
										<span className="bg-emerald-500/80 backdrop-blur-sm text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider mb-3 inline-block">Âm nhạc</span>
										<h4 className="text-2xl font-bold mb-1">Pop Wave Festival</h4>
										<p className="text-xs text-gray-300">SVĐ Mỹ Đình • 15 Th11</p>
									</div>
								</div>

								<div className="relative rounded-4xl overflow-hidden group cursor-pointer h-72">
									<div
										className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
										style={{
											backgroundImage: "url('https://images.unsplash.com/photo-1582192730841-2a682d7375f9?q=80&w=800')",
										}}></div>
									<div className="absolute inset-0 bg-linear-to-t from-black/90 to-transparent"></div>
									<div className="absolute bottom-6 left-6 right-6 text-white">
										<span className="bg-gray-600/80 backdrop-blur-sm text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider mb-3 inline-block">Hội thảo</span>
										<h4 className="text-2xl font-bold mb-1">Tech Innovators Summit</h4>
										<p className="text-xs text-gray-300">GEM Center • 05 Th12</p>
									</div>
								</div>
							</div>
						</div>
					</div>
				</section>

				<section className="py-20 bg-[#F9FAFB]">
					<div className="max-w-7xl mx-auto px-4 md:px-8">
						<div className="flex justify-center mb-10">
							<h2 className="text-3xl font-black text-gray-900 tracking-tight">Địa điểm hàng đầu</h2>
						</div>

						<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
							{[
								{
									name: "Trung tâm Triển lãm",
									events: "12 sự kiện sắp tới",
									img: "https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?q=80&w=600",
								},
								{
									name: "SVĐ Quốc gia",
									events: "5 sự kiện sắp tới",
									icon: "M",
								},
								{ name: "Club 1900", events: "8 sự kiện sắp tới", icon: "C" },
								{
									name: "Nhà hát Lớn",
									events: "15 sự kiện sắp tới",
									icon: "T",
								},
							].map((venue, i) => (
								<div
									key={i}
									className="cursor-pointer group">
									<div className="w-full aspect-4/3 rounded-2xl overflow-hidden mb-4 bg-gray-200 flex items-center justify-center relative">
										{venue.img ? (
											<div
												className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
												style={{ backgroundImage: `url('${venue.img}')` }}></div>
										) : (
											<div className="w-16 h-16 rounded-full bg-emerald-100/50 flex items-center justify-center transition-transform duration-500 group-hover:scale-110">
												<span className="text-2xl font-bold text-emerald-700/30">{venue.icon}</span>
											</div>
										)}
									</div>
									<h4 className="text-lg font-bold text-gray-900">{venue.name}</h4>
									<p className="text-sm text-gray-500">{venue.events}</p>
								</div>
							))}
						</div>
					</div>
				</section>

				<section className="py-12 md:py-24 bg-[#F9FAFB]">
					<div className="max-w-7xl mx-auto px-4 md:px-8">
						<div className="bg-[#2B6A4E] rounded-[40px] p-8 md:p-16 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl relative overflow-hidden">
							<div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-600/30 rounded-full blur-3xl pointer-events-none"></div>

							<div className="w-full md:w-1/2 relative z-10 text-center md:text-left">
								<h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4 leading-tight">Không bỏ lỡ nhịp đập nào</h2>
								<p className="text-emerald-50 text-base md:text-lg opacity-90 max-w-md mx-auto md:mx-0">Nhận thông tin sớm nhất về các sự kiện hot và mã giảm giá độc quyền dành riêng cho thành viên Koncert.</p>
							</div>
							<div className="w-full md:w-1/2 relative z-10 max-w-md">
								<div className="flex flex-col sm:flex-row gap-3 bg-white/10 p-2 rounded-2xl border border-white/20 backdrop-blur-sm">
									<input
										type="email"
										placeholder="Email của bạn"
										className="grow bg-transparent border-none outline-none text-white placeholder-emerald-100/70 px-4 py-3"
									/>
									<button className="bg-white text-[#2B6A4E] font-bold py-3 px-8 rounded-xl hover:bg-gray-100 transition-colors whitespace-nowrap">Đăng ký ngay</button>
								</div>
							</div>
						</div>
					</div>
				</section>
			</main>

			<Footer />
		</div>
	);
};

export default HomePage;
