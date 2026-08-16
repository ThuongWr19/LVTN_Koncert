import { Mail, Lock } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useLogin } from "./hooks/useLogin";
import SocialLogin from "../../components/common/SocialLogin";
import Input from "../../components/common/Input";
import PasswordInput from "../../components/common/PasswordInput";
import Button from "../../components/common/Button";
import home3 from "../../assets/images/home-3.jpg";

const LoginPage = () => {
    const { formData, loading, error, handleChange, handleLogin } = useLogin();
    const location = useLocation();

    return (
        <div className=" bg-[#d9f8ef] flex items-center justify-center md:p-3 font-sans min-h-screen">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row w-full max-w-5xl min-h-80 border border-[#d9f8ef]-500">
                <div className="relative w-full md:w-1/2 hidden md:block">
                    <div
                        className="absolute inset-0 bg-cover bg-center"
                        style={{ backgroundImage: `url(${home3})` }}
                    ></div>
                    <div className="absolute inset-0 bg-linear-to-t from-[#064e3b] to-transparent"></div>

                    <div className="absolute bottom-0 left-0 p-12 text-white">
                        <h1 className="text-4xl font-extrabold mb-4 leading-tight">
                            Mở khoá trải nghiệm
                            <br />
                            âm nhạc tuyệt đỉnh.
                        </h1>
                        <p className="text-gray-200 text-sm leading-relaxed max-w-sm">
                            Tham gia cộng đồng Koncert để không bỏ lỡ bất kỳ sự kiện âm nhạc hot nhất nào đang diễn ra.
                        </p>
                    </div>
                </div>

                <div className="w-full md:w-1/2 p-8 md:p-10 flex flex-col justify-center bg-white">
                    <div className="max-w-sm w-full mx-auto">
                        <h2 className="text-center text-2xl font-black text-[#1F7A54] mb-6 tracking-wider">KONCERT</h2>
                        <h3 className="text-center text-xl font-bold text-gray-900 mb-1">Chào mừng quay trở lại</h3>
                        <p className="text-center text-gray-500 mb-8 text-sm">
                            Vui lòng đăng nhập vào tài khoản của bạn.
                        </p>

                        {error && (
                            <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-sm font-medium border border-red-100">
                                {error}
                            </div>
                        )}

                        <SocialLogin />

                        <div className="relative mb-8">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-200"></div>
                            </div>
                            <div className="relative flex justify-center text-xs">
                                <span className="px-4 bg-white text-gray-400">Hoặc đăng nhập với Email</span>
                            </div>
                        </div>

                        <form className="space-y-4" onSubmit={handleLogin}>
                            <Input
                                label="Địa chỉ Email"
                                icon={Mail}
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                required
                                placeholder="example@koncert.com"
                            />

                            <PasswordInput
                                label="Mật khẩu"
                                icon={Lock}
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                placeholder="***********"
                            />

                            <div className="flex items-center justify-between mt-4">
                                <div className="flex items-center">
                                    <input
                                        type="checkbox"
                                        id="remember"
                                        className="w-4 h-4 text-[#1F7A54] bg-gray-100 border-gray-300 rounded focus:ring-[#1F7A54] cursor-pointer"
                                    />
                                    <label htmlFor="remember" className="ml-2 text-xs text-gray-600 cursor-pointer">
                                        Ghi nhớ đăng nhập
                                    </label>
                                </div>
                                <Link
                                    to="/forgot-password"
                                    className="text-xs font-bold text-[#1F7A54] hover:underline"
                                >
                                    Quên mật khẩu?
                                </Link>
                            </div>

                            <Button type="submit" disabled={loading}>
                                {loading ? "Đang kiểm tra..." : "Đăng nhập"}
                            </Button>
                        </form>

                        <p className="mt-8 text-center text-xs text-gray-600">
                            Chưa có tài khoản?{" "}
                            <Link
                                to="/signup"
                                state={{ redirect: location.state?.redirect }}
                                className="font-bold text-[#1F7A54] hover:underline"
                            >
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
