import { Mail, Lock, User, Phone, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useRegister } from "./hooks/useRegister";
import SocialLogin from "../../components/common/SocialLogin";
import Input from "../../components/common/Input";
import PasswordInput from "../../components/common/PasswordInput";
import Button from "../../components/common/Button";
import home3 from "../../assets/images/home-3.jpg";

const RegisterPage = () => {
    const { formData, loading, message, handleChange, handleRegister } = useRegister();

    return (
        <div className=" bg-[#d9f8ef] flex items-center justify-center font-sans h-screen">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row w-full max-w-5xl min-h-150">
                <div className="relative w-full md:w-1/2 hidden md:block">
                    <div
                        className="absolute inset-0 bg-cover bg-center"
                        style={{ backgroundImage: `url(${home3})` }}
                    ></div>
                    <div className="absolute inset-0 bg-linear-to-t from-[#064e3b] via-[#064e3b]/40 to-transparent"></div>

                    <div className="absolute bottom-0 left-0 p-8 text-white">
                        <span className="bg-[#1F7A54] text-white px-3 py-1.5 rounded-full text-[10px] font-bold tracking-widest mb-4 inline-block">
                            TRẢI NGHIỆM ĐỈNH CAO
                        </span>
                        <h1 className="text-4xl font-extrabold mb-4 leading-tight">
                            Săn vé cực chill, quẩy
                            <br />
                            cực phiêu.
                        </h1>
                        <p className="text-gray-200 text-sm leading-relaxed max-w-sm">
                            Tham gia cộng đồng sự kiện lớn nhất, khám phá những đêm nhạc sôi động và đặt vé chỉ trong
                            vài giây cùng Koncert.
                        </p>
                    </div>
                </div>

                <div className="w-full md:w-1/2 p-8 md:p-3 flex flex-col justify-center bg-white">
                    <div className="max-w-sm w-full mx-auto">
                        <h2 className="text-center text-2xl font-black text-[#1F7A54] mb-6 tracking-wider">KONCERT</h2>
                        <h3 className="text-center text-xl font-bold text-gray-900 mb-1">Tạo tài khoản mới</h3>
                        <p className="text-center text-gray-500 mb-8 text-sm">
                            Điền thông tin của bạn để bắt đầu đặt vé ngay.
                        </p>

                        {message.text && (
                            <div
                                className={`p-3 rounded-lg mb-6 text-sm font-medium border ${
                                    message.type === "error"
                                        ? "bg-red-50 text-red-600 border-red-100"
                                        : "bg-emerald-50 text-emerald-600 border-emerald-100"
                                }`}
                            >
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

                        <form className="space-y-4" onSubmit={handleRegister}>
                            <Input
                                label="Họ và tên"
                                icon={User}
                                type="full_name"
                                name="full_name"
                                value={formData.full_name}
                                onChange={handleChange}
                                required
                                placeholder="Nguyễn Văn A"
                            />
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
                            <Input
                                label="Số điện thoại"
                                icon={Phone}
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                                placeholder="09xx xxx xxx"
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

                            <PasswordInput
                                label="Nhập lại Mật khẩu"
                                icon={ShieldCheck}
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                required
                                placeholder="***********"
                            />

                            <div className="flex justify-center mt-5 text-center">
                                <input
                                    type="checkbox"
                                    id="terms"
                                    required
                                    className=" w-4 h-4 text-[#1F7A54] bg-gray-100 border-gray-300 rounded focus:ring-[#1F7A54] cursor-pointer"
                                />
                                <label
                                    htmlFor="terms"
                                    className="ml-2 text-xs text-gray-600 cursor-pointer leading-tight"
                                >
                                    Tôi đồng ý với{" "}
                                    <span className="font-bold text-[#1F7A54] hover:underline">Điều khoản dịch vụ</span>{" "}
                                    và{" "}
                                    <span className="font-bold text-[#1F7A54] hover:underline">Chính sách bảo mật</span>
                                </label>
                            </div>

                            <Button type="submit" disabled={loading}>
                                {loading ? "Đang xử lý." : "Đăng ký ngay"}
                            </Button>
                        </form>
                        <p className="mt-8 text-center text-xs text-gray-600">
                            Đã có tài khoản?{" "}
                            <Link to="/signin" className="font-bold text-[#1F7A54] hover:underline">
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
