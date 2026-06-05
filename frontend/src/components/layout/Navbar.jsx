import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useState, useRef, useEffect } from "react";
import { logout } from "../../store/slices/authSlice";
import { User, LogOut, Settings, LayoutDashboard } from "lucide-react";
import toaster from "react-hot-toast";
import authService from "../../services/authService";

const Navbar = () => {
	const { isAuthenticated, user } = useSelector((state) => state.auth);
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const [dropdownOpen, setDropdownOpen] = useState(false);
	const dropdownRef = useRef(null);
	const [count, setCount] = useState(0);

	useEffect(() => {
		const handleClickOutside = (event) => {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
				setDropdownOpen(false);
			}
		};
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, []);

	const handleLogout = async () => {
		try {
			await authService.logout();
		} catch (err) {
			console.error(err);
		} finally {
			localStorage.removeItem("accessToken");
			localStorage.removeItem("user");
			dispatch(logout());
			navigate("/");
			toaster.success("Đăng xuất thành công!");
		}
	};

	return (
		<nav className="w-full bg-white/90 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-100 font-sans">
			<div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between">
				<Link
					to="/"
					className="text-2xl font-black text-gray-900 tracking-wider">
					KONCERT
				</Link>

				<div className="hidden md:flex items-center gap-8 text-sm font-bold text-gray-600">
					<Link
						to="/"
						className="text-[#1F7A54] relative group">
						Khám phá
						<span className="absolute -bottom-1 left-0 w-full h-0.5 bg-[#1F7A54]"></span>
					</Link>
					<Link
						to="/"
						className="hover:text-[#1F7A54] transition-colors">
						Đang diễn ra
					</Link>
					<Link
						to="#"
						className="hover:text-[#1F7A54] transition-colors">
						Địa điểm
					</Link>
					<Link
						to="#"
						className="hover:text-[#1F7A54] transition-colors">
						Hỗ trợ
					</Link>
				</div>

				<div className="flex items-center gap-6">
					{isAuthenticated ? (
						<div
							className="relative"
							ref={dropdownRef}>
							<button
								onClick={() => setDropdownOpen(!dropdownOpen)}
								className="flex items-center gap-2 text-sm font-bold text-gray-700 hover:text-[#1F7A54] transition-colors focus:outline-none">
								<img
									src={user?.avatarUrl ? user?.avatarUrl : "../public/user-avatar.png"}
									alt=""
									className="w-10 h-10 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center border border-emerald-200 object-cover"
								/>

								<span className="hidden sm:block">{user?.full_name || "User"}</span>
							</button>

							{dropdownOpen && (
								<div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2">
									<div className="px-4 py-2 border-b border-gray-100 mb-1">
										<p className="text-xs text-gray-500 font-medium">Đăng nhập dưới tên</p>
										<p className="text-sm font-bold text-gray-800 truncate">{user?.email}</p>
									</div>

									{user?.role === "admin" && (
										<Link
											to="/admin"
											className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#1F7A54] transition-colors"
											onClick={() => setDropdownOpen(false)}>
											<LayoutDashboard size={16} />
											Dashboard Admin
										</Link>
									)}
									{user?.role === "organizer" && (
										<Link
											to="/organizer"
											className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#1F7A54] transition-colors"
											onClick={() => setDropdownOpen(false)}>
											<LayoutDashboard size={16} />
											Dashboard Organizer
										</Link>
									)}

									<Link
										to="/account"
										className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#1F7A54] transition-colors"
										onClick={() => setDropdownOpen(false)}>
										<User size={16} />
										Hồ sơ cá nhân
									</Link>

									<Link
										to="/settings"
										className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#1F7A54] transition-colors"
										onClick={() => setDropdownOpen(false)}>
										<Settings size={16} />
										Cài đặt
									</Link>

									<div className="border-t border-gray-100 mt-1 pt-1">
										<button
											onClick={handleLogout}
											className="flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left transition-colors">
											<LogOut size={16} />
											Đăng xuất
										</button>
									</div>
								</div>
							)}
						</div>
					) : (
						<Link
							to="/signin"
							className="text-sm font-bold text-gray-700 hover:text-[#1F7A54] hidden sm:block">
							Đăng nhập
						</Link>
					)}

					{user?.role !== "organizer" && user?.role !== "admin" && (
						<button
							className="bg-[#1F7A54] hover:bg-emerald-800 text-white text-sm font-bold py-2.5 px-6 rounded-full transition-colors shadow-sm"
							onClick={() => {
								setCount((count) => count + 1);
								toaster.success(`Gia tri: ${count}`);
							}}>
							Đăng ký BTC
						</button>
					)}
				</div>
			</div>
		</nav>
	);
};

export default Navbar;
