import { useState } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { FaFacebook } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useRegisterController } from "../controllers/useRegisterController";

const RegisterPage = () => {
  const { formData, loading, message, handleChange, handleRegister } =
    useRegisterController();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <header className="w-full px-8 py-6 flex justify-between items-center bg-white/80 backdrop-blur-sm fixed top-0 z-10">
        <div className="text-2xl font-black text-gray-900 tracking-wider">
          KONCERT
        </div>
        <div className="text-sm font-semibold text-gray-600">
          Bạn đã có tài khoản?{" "}
          <Link to="/login" className="text-emerald-700 hover:underline">
            Đăng nhập
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex items-center justify-center pt-24 pb-12 px-4 md:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col lg:flex-row w-full gap-12 lg:gap-24 items-center">
          {/* Left Column */}
          <div className="w-full lg:w-1/2 flex flex-col items-start">
            <span className="bg-[#D1E7DD] text-[#0F5132] px-4 py-1.5 rounded-full text-xs font-bold tracking-widest mb-6">
              TRẢI NGHIỆM ĐỈNH CAO
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-6">
              Săn vé cực chill, quẩy
              <br />
              cực phiêu.
            </h1>
            <p className="text-lg text-gray-600 mb-10 max-w-md">
              Tham gia cộng đồng sự kiện lớn nhất, khám phá những đêm nhạc sôi
              động và đặt vé chỉ trong vài giây.
            </p>

            <div className="relative w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
              <div
                className="aspect-video w-full bg-cover bg-center"
                style={{
                  backgroundImage:
                    "url('https://images.unsplash.com/photo-1540039155733-d7696d4eb98b?q=80&w=1000&auto=format&fit=crop')",
                }}
              ></div>
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-900/90 to-transparent"></div>
              <div className="absolute bottom-0 left-0 p-6 text-white">
                <p className="text-xs font-bold tracking-widest mb-1 opacity-80">
                  ĐANG DIỄN RA
                </p>
                <h3 className="text-2xl font-bold">Lễ hội Ánh sáng 2024</h3>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-1/2 max-w-md mx-auto lg:mx-0">
            <div className="bg-white p-8 md:p-10 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-gray-100">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                Đăng ký tài khoản
              </h2>
              <p className="text-gray-500 mb-8 text-sm">
                Điền thông tin của bạn để bắt đầu đặt vé ngay.
              </p>

              {message.text && (
                <div
                  className={`p-3 rounded-lg mb-6 text-sm font-medium border ${message.type === "error" ? "bg-red-50 text-red-600 border-red-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"}`}
                >
                  {message.text}
                </div>
              )}

              <form className="space-y-5" onSubmit={handleRegister}>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Họ và tên
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
                    <input
                      type="text"
                      name="full_name"
                      value={formData.full_name}
                      onChange={handleChange}
                      required
                      placeholder="Nguyễn Văn A"
                      className="w-full pl-11 pr-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-5">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        placeholder="example@gmail.com"
                        className="w-full pl-11 pr-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Số điện thoại
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
                      <input
                        type="text"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        required
                        placeholder="09xx xxx xxx"
                        className="w-full pl-11 pr-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      placeholder="••••••••"
                      className="w-full pl-11 pr-10 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Nhập lại mật khẩu
                  </label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                      placeholder="••••••••"
                      className="w-full pl-11 pr-10 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                    />
                  </div>
                </div>

                <div className="flex items-start mt-4">
                  <input
                    type="checkbox"
                    id="terms"
                    required
                    className="mt-1 w-4 h-4 text-emerald-600 bg-gray-100 border-gray-300 rounded focus:ring-emerald-500 cursor-pointer"
                  />
                  <label
                    htmlFor="terms"
                    className="ml-2 text-sm text-gray-600 cursor-pointer"
                  >
                    Tôi đồng ý với{" "}
                    <span className="font-bold text-emerald-700">
                      Điều khoản dịch vụ
                    </span>{" "}
                    và{" "}
                    <span className="font-bold text-emerald-700">
                      Chính sách bảo mật
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full text-white font-bold py-3.5 rounded-xl transition-colors mt-2 text-base shadow-lg ${loading ? "bg-gray-400" : "bg-[#1F7A54] hover:bg-emerald-800"}`}
                >
                  {loading ? "Đang xử lý..." : "Đăng ký ngay"}
                </button>
              </form>

              <div className="mt-8">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-4 bg-white text-gray-500 font-bold tracking-wider">
                      HOẶC ĐĂNG KÝ BẰNG
                    </span>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <button className="flex items-center justify-center w-full py-2.5 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-semibold text-gray-700 text-sm">
                    <FcGoogle className="h-5 w-5 mr-2" /> Google
                  </button>
                  <button className="flex items-center justify-center w-full py-2.5 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-semibold text-gray-700 text-sm">
                    <FaFacebook className="h-5 w-5 text-[#1877F2] mr-2" />{" "}
                    Facebook
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      
    </div>
  );
};

export default RegisterPage;
