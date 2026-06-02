import { useState } from "react";
import { Mail, Lock, Eye, EyeOff, User, Phone, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useRegisterController } from "../controllers/useRegisterController";
import SocialLogin from "../components/common/SocialLogin";

const RegisterPage = () => {
	const { formData, loading, message, handleChange, handleRegister } = useRegisterController();
	const [showPassword, setShowPassword] = useState(false);

	return (
		<div className=" bg-[#d9f8ef] flex items-center justify-center p-2 md:p-3 font-sans">
			<div className="bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row w-full max-w-5xl min-h-150">
				<div className="relative w-full md:w-1/2 hidden md:block">
					<div
						className="absolute inset-0 bg-cover bg-center"
						style={{
							backgroundImage: "url('/home-3.jpg')",
						}}></div>
					<div className="absolute inset-0 bg-linear-to-t from-[#064e3b] via-[#064e3b]/40 to-transparent"></div>

					<div className="absolute bottom-0 left-0 p-12 text-white">
						<span className="bg-[#1F7A54] text-white px-3 py-1.5 rounded-full text-[10px] font-bold tracking-widest mb-4 inline-block">TRẢI NGHIỆM ĐỈNH CAO</span>
						<h1 className="text-4xl font-extrabold mb-4 leading-tight">
							Săn vé cực chill, quẩy
							<br />
							cực phiêu.
						</h1>
						<p className="text-gray-200 text-sm leading-relaxed max-w-sm">
							Tham gia cộng đồng sự kiện lớn nhất, khám phá những đêm nhạc sôi động và đặt vé chỉ trong vài giây cùng Koncert.
						</p>
					</div>
				</div>

				<div className="w-full md:w-1/2 p-8 md:p-3 flex flex-col justify-center bg-white">
					<div className="max-w-sm w-full mx-auto">
						<h2 className="text-center text-2xl font-black text-[#1F7A54] mb-6 tracking-wider">KONCERT</h2>
						<h3 className="text-center text-xl font-bold text-gray-900 mb-1">Tạo tài khoản mới</h3>
						<p className="text-center text-gray-500 mb-8 text-sm">Điền thông tin của bạn để bắt đầu đặt vé ngay.</p>

						{message.text && (
							<div
								className={`p-3 rounded-lg mb-6 text-sm font-medium border ${
									message.type === "error" ? "bg-red-50 text-red-600 border-red-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"
								}`}>
								{message.text}
							</div>
						)}

						<SocialLogin />

						<div className="relative mb-8">
							<div className="absolute inset-0 flex items-center">
								<div className="w-full border-t border-gray-200"></div>
							</div>
							<div className="relative flex justify-center text-xs">
								<span className="px-4 bg-white text-gray-400">Hoặc đăng ký bằng Email</span>
							</div>
						</div>

						<form
							className="space-y-4"
							onSubmit={handleRegister}>
							<div>
								<label className="block text-xs font-bold text-gray-700 mb-1.5">Họ và tên</label>
								<div className="relative">
									<User className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
									<input
										type="text"
										name="full_name"
										value={formData.full_name}
										onChange={handleChange}
										required
										placeholder="Nguyễn Văn A"
										className="w-full pl-11 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
									/>
								</div>
							</div>

							<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
								<div>
									<label className="block text-xs font-bold text-gray-700 mb-1.5">Email</label>
									<div className="relative">
										<Mail className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
										<input
											type="email"
											name="email"
											value={formData.email}
											onChange={handleChange}
											required
											placeholder="example@gmail.com"
											className="w-full pl-11 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
										/>
									</div>
								</div>
								<div>
									<label className="block text-xs font-bold text-gray-700 mb-1.5">Số điện thoại</label>
									<div className="relative">
										<Phone className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
										<input
											type="text"
											name="phone"
											value={formData.phone}
											onChange={handleChange}
											required
											placeholder="09xx xxx xxx"
											className="w-full pl-11 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
										/>
									</div>
								</div>
							</div>

							<div>
								<label className="block text-xs font-bold text-gray-700 mb-1.5">Mật khẩu</label>
								<div className="relative">
									<Lock className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
									<input
										type={showPassword ? "text" : "password"}
										name="password"
										value={formData.password}
										onChange={handleChange}
										required
										placeholder="••••••••"
										className="w-full pl-11 pr-10 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
									/>
									<button
										type="button"
										onClick={() => setShowPassword(!showPassword)}
										className="absolute right-3.5 top-3 text-gray-400 hover:text-gray-600">
										{showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
									</button>
								</div>
							</div>

							{/* Nhập lại mật khẩu */}
							<div>
								<label className="block text-xs font-bold text-gray-700 mb-1.5">Nhập lại mật khẩu</label>
								<div className="relative">
									<ShieldCheck className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
									<input
										type={showPassword ? "text" : "password"}
										name="confirmPassword"
										value={formData.confirmPassword}
										onChange={handleChange}
										required
										placeholder="••••••••"
										className="w-full pl-11 pr-10 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
									/>
								</div>
							</div>

							{/* Điều khoản */}
							<div className="flex items-start mt-2">
								<input
									type="checkbox"
									id="terms"
									required
									className="mt-1 w-4 h-4 text-[#1F7A54] bg-gray-100 border-gray-300 rounded focus:ring-[#1F7A54] cursor-pointer"
								/>
								<label
									htmlFor="terms"
									className="ml-2 text-xs text-gray-600 cursor-pointer leading-tight">
									Tôi đồng ý với <span className="font-bold text-[#1F7A54] hover:underline">Điều khoản dịch vụ</span> và{" "}
									<span className="font-bold text-[#1F7A54] hover:underline">Chính sách bảo mật</span>
								</label>
							</div>

							{/* Nút Submit */}
							<button
								type="submit"
								disabled={loading}
								className={`w-full text-white font-bold py-3 rounded-xl transition-colors mt-6 text-sm shadow-md ${loading ? "bg-gray-400" : "bg-[#1F7A54] hover:bg-emerald-800"}`}>
								{loading ? "Đang xử lý..." : "Đăng ký ngay"}
							</button>
						</form>

						{/* Chuyển hướng đến Login */}
						<p className="mt-8 text-center text-xs text-gray-600">
							Đã có tài khoản?{" "}
							<Link
								to="/signin"
								className="font-bold text-[#1F7A54] hover:underline">
								Đăng nhập
							</Link>
						</p>
					</div>
				</div>
			</div>
		</div>
	);
};

export default RegisterPage;
