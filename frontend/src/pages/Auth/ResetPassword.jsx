import { ShieldAlert, Lock, ShieldCheck, ArrowLeft } from "lucide-react";
import { Link, useLocation, Navigate } from "react-router-dom";
import { useResetPassword } from "./hooks/useResetPassword";
import Input from "../../components/common/Input";
import PasswordInput from "../../components/common/PasswordInput";
import Button from "../../components/common/Button";

const ResetPasswordPage = () => {
    const location = useLocation();
    const email = location.state?.email;

    const { formData, loading, message, handleChange, handleSubmit } = useResetPassword(email || "");

    if (!email) return <Navigate to="/forgot-password" replace />;

    return (
        <div className="bg-[#d9f8ef] flex items-center justify-center p-2 md:p-3 font-sans h-180">
            <div className="w-full md:w-1/2 p-8 flex flex-col justify-center bg-white relative">
                <Link
                    to="/forgot-password"
                    className="absolute top-8 left-8 flex items-center text-sm font-bold text-gray-500 hover:text-[#1F7A54] transition-colors"
                >
                    <ArrowLeft className="w-4 h-4 mr-1.5" /> Quay lại
                </Link>

                <div className="max-w-sm w-full mx-auto mt-8 md:mt-0">
                    <h2 className="text-center text-2xl font-black text-[#1F7A54] mb-6 tracking-wider">KONCERT</h2>
                    <h3 className="text-center text-xl font-bold text-gray-900 mb-2">Đặt lại mật khẩu</h3>
                    <p className="text-center text-gray-500 mb-8 text-sm leading-relaxed">
                        Mã xác thực đã được gửi đến email <br />{" "}
                        <span className="font-bold text-gray-800">{email}</span>
                    </p>
                    {message.text && (
                        <div
                            className={`p-3 rounded-xl mb-6 text-sm font-medium border ${message.type === "error" ? "bg-red-50 text-red-600 border-red-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"}`}
                        >
                            {message.text}
                        </div>
                    )}
                    <form className="space-y-4" onSubmit={handleSubmit}>
                        <Input
                            label="Mã xác nhận (OTP)"
                            icon={ShieldAlert}
                            type="text"
                            name="otpCode"
                            value={formData.otpCode}
                            onChange={handleChange}
                            required
                            placeholder="Nhập mã 6 chữ số"
                        />
                        <PasswordInput
                            label="Nhập mật khẩu mới"
                            icon={Lock}
                            name="newPassword"
                            value={formData.newPassword}
                            onChange={handleChange}
                            required
                            placeholder="••••••••"
                        />
                        <PasswordInput
                            label="Nhập lại mật khẩu mới"
                            icon={ShieldCheck}
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                            placeholder="••••••••"
                        />
                        <Button type="submit" disabled={loading}>
                            {loading ? "Đang xử lý..." : "Xác nhận đổi mật khẩu"}
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ResetPasswordPage;
