import { useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { Link } from "react-router-dom";
import { useLoginController } from "../controllers/useLoginController";
import SocialLogin from "../components/common/SocialLogin";

const LoginPage = () => {
	const { formData, loading, error, handleChange, handleLogin } = useLoginController();
	const [showPassword, setShowPassword] = useState(false);

	return (
		<div className=" bg-[#d9f8ef] flex items-center justify-center p-2 md:p-3 font-sans">
			<div className="bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row w-full max-w-5xl min-h-150">
				<div className="relative w-full md:w-1/2 hidden md:block">
					<div
						className="absolute inset-0 bg-cover bg-center"
						style={{
							backgroundImage: "url('../../public/home-3.jpg')",
						}}></div>
					<div className="absolute inset-0 bg-linear-to-t from-[#064e3b] to-transparent"></div>

					<div className="absolute bottom-0 left-0 p-12 text-white">
						<h1 className="text-4xl font-extrabold mb-4 leading-tight">
							Mở khoá trải nghiệm
							<br />
							âm nhạc tuyệt đỉnh.
						</h1>
						<p className="text-gray-200 text-sm leading-relaxed max-w-sm">Tham gia cộng đồng Koncert để không bỏ lỡ bất kỳ sự kiện âm nhạc hot nhất nào đang diễn ra.</p>
					</div>
				</div>

				<div className="w-full md:w-1/2 p-8 md:p-1 flex flex-col justify-center bg-white">
					<div className="max-w-sm w-full mx-auto">
						<h2 className="text-center text-2xl font-black text-[#1F7A54] mb-6 tracking-wider">KONCERT</h2>
						<h3 className="text-center text-xl font-bold text-gray-900 mb-1">Chào mừng quay trở lại</h3>
						<p className="text-center text-gray-500 mb-8 text-sm">Vui lòng đăng nhập vào tài khoản của bạn.</p>

						{error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-sm font-medium border border-red-100">{error}</div>}

						<SocialLogin />

						<div className="relative mb-8">
							<div className="absolute inset-0 flex items-center">
								<div className="w-full border-t border-gray-200"></div>
							</div>
							<div className="relative flex justify-center text-xs">
								<span className="px-4 bg-white text-gray-400">Hoặc đăng nhập với Email</span>
							</div>
						</div>

						<form
							className="space-y-5"
							onSubmit={handleLogin}>
							<div>
								<label className="block text-xs font-bold text-gray-700 mb-1.5">Địa chỉ Email</label>
								<div className="relative">
									<Mail className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
									<input
										type="email"
										name="email"
										value={formData.email}
										onChange={handleChange}
										required
										placeholder="example@Koncert.com"
										className="w-full pl-11 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
									/>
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

							<div className="flex items-center justify-between mt-4">
								<div className="flex items-center">
									<input
										type="checkbox"
										id="remember"
										className="w-4 h-4 text-[#1F7A54] bg-gray-100 border-gray-300 rounded focus:ring-[#1F7A54] cursor-pointer"
									/>
									<label
										htmlFor="remember"
										className="ml-2 text-xs text-gray-600 cursor-pointer">
										Ghi nhớ đăng nhập
									</label>
								</div>
								<a
									href="#"
									className="text-xs font-bold text-[#1F7A54] hover:underline">
									Quên mật khẩu?
								</a>
							</div>

							<button
								type="submit"
								disabled={loading}
								className={`w-full text-white font-bold py-3 rounded-xl transition-colors mt-6 text-sm shadow-md ${loading ? "bg-gray-400" : "bg-[#1F7A54] hover:bg-emerald-800"}`}>
								{loading ? "Đang kiểm tra..." : "Đăng Nhập"}
							</button>
						</form>

						<p className="mt-8 text-center text-xs text-gray-600">
							Chưa có tài khoản?{" "}
							<Link
								to="/signup"
								className="font-bold text-[#1F7A54] hover:underline">
								Đăng ký ngay
							</Link>
						</p>
					</div>
				</div>
			</div>
		</div>
	);
};

export default LoginPage;
