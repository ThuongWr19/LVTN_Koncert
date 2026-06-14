import { Mail, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { useForgotPassword } from "./hooks/useForgotPassword";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";

const ForgotPasswordPage = () => {
    const { email, setEmail, loading, message, handleSubmit } = useForgotPassword();

    return (
        <div className="bg-[#d9f8ef] flex items-center justify-center p-2 md:p-3 font-sans h-180">
            <div className="w-full md:w-1/2 p-8 flex flex-col justify-center bg-white relative">
                <Link
                    to="/signin"
                    className="absolute top-8 left-8 flex items-center text-sm font-bold text-gray-500 hover:text-[#1F7A54] transition-colors"
                >
                    <ArrowLeft className="w-4 h-4 mr-1.5" /> Quay lại
                </Link>

                <div className="max-w-sm w-full mx-auto mt-8 md:mt-0">
                    <h2 className="text-center text-2xl font-black text-[#1F7A54] mb-6 tracking-wider">KONCERT</h2>
                    <h3 className="text-center text-xl font-bold text-gray-900 mb-2">Quên mật khẩu?</h3>
                    <p className="text-center text-gray-500 mb-8 text-sm leading-relaxed">
                        Vui lòng nhập địa chỉ email đã đăng ký. Chúng tôi sẽ gửi cho bạn mã OTP 6 chữ số để đặt lại mật
                        khẩu.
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
                            label="Địa chỉ Email"
                            icon={Mail}
                            type="email"
                            name="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            placeholder="example@koncert.com"
                        />
                        <Button type="submit" disabled={loading}>
                            {loading ? "Đang gửi yêu cầu..." : "Gửi mã xác nhận"}
                        </Button>
                    </form>
                    <p className="mt-8 text-center text-xs text-gray-600">
                        bạn chưa có tài khoản?{" "}
                        <Link to="/signup" className="font-bold text-[#1F7A54] hover:underline">
                            Đăng ký ngay
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ForgotPasswordPage;
