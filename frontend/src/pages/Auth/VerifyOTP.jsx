import { ShieldAlert } from "lucide-react";
import { useLocation, Navigate } from "react-router-dom";
import { useVerifyOtpController } from "../../controllers/useVerifyOtpController";

const VerifyOtpPage = () => {
	const location = useLocation();
	const email = location.state?.email;

	const { otpCode, setOtpCode, loading, message, handleVerify, handleResend } = useVerifyOtpController(email || "");

	if (!email) {
		return (
			<Navigate
				to="/signup"
				replace
			/>
		);
	}

	return (
		<div className="min-h-screen bg-gray-50 flex flex-col font-sans">
			<header className="w-full px-8 py-6 flex justify-between items-center bg-white/80 backdrop-blur-sm fixed top-0 z-10">
				<div className="text-2xl font-black text-gray-900 tracking-wider">KONCERT</div>
				<div className="text-sm font-semibold text-gray-600">
					Chưa nhận được mã?{" "}
					<button
						onClick={handleResend}
						className="text-emerald-700 hover:underline">
						Gửi lại OTP
					</button>
				</div>
			</header>

			<main className="grow flex items-center justify-center pt-24 pb-12 px-4 md:px-8 max-w-7xl mx-auto w-full">
				<div className="w-full max-w-md mx-auto">
					<div className="bg-white p-8 md:p-10 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-gray-100">
						<h2 className="text-3xl font-bold text-gray-900 mb-2">Xác thực OTP</h2>
						<p className="text-gray-500 mb-8 text-sm">
							Mã xác thực đã được gửi đến email <br />
							<span className="font-semibold text-gray-800">{email}</span>
						</p>

						{message.text && (
							<div
								className={`p-3 rounded-lg mb-6 text-sm font-medium border ${message.type === "error" ? "bg-red-50 text-red-600 border-red-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"}`}>
								{message.text}
							</div>
						)}

						<form
							className="space-y-5"
							onSubmit={handleVerify}>
							<div>
								<label className="block text-xs font-bold text-gray-700 mb-1.5">Mã OTP</label>
								<div className="relative">
									<ShieldAlert className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
									<input
										type="text"
										value={otpCode}
										onChange={(e) => setOtpCode(e.target.value)}
										required
										placeholder="Nhập mã OTP gồm 6 chữ số"
										className="w-full pl-11 pr-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm tracking-widest"
									/>
								</div>
							</div>

							<button
								type="submit"
								disabled={loading}
								className={`w-full text-white font-bold py-3.5 rounded-xl transition-colors mt-2 text-base shadow-lg ${loading ? "bg-gray-400" : "bg-[#1F7A54] hover:bg-emerald-800"}`}>
								{loading ? "Đang xử lý..." : "Xác thực"}
							</button>
						</form>
					</div>
				</div>
			</main>
		</div>
	);
};

export default VerifyOtpPage;
