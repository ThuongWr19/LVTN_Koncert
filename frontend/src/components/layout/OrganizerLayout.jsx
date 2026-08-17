import { useState, useRef, useEffect } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import { LayoutDashboard, Calendar, Users, DollarSign, LogOut, User, Settings, Bell, Menu, X } from "lucide-react";
import { useDispatch } from "react-redux";
import { logout } from "../../store/slices/authSlice";
import authService from "../../services/authService";
import notificationService from "../../services/notificationService";
import organizerService from "../../services/organizerService";
import toaster from "react-hot-toast";
import { DEFAULT_AVATAR } from "../../utils/constants";

const OrganizerLayout = () => {
	const navigate = useNavigate();
	const dispatch = useDispatch();
	const [dropdownOpen, setDropdownOpen] = useState(false);
	const [isSidebarOpen, setIsSidebarOpen] = useState(false);
	const dropdownRef = useRef(null);
	const [unreadCount, setUnreadCount] = useState(0);
	const [orgRole, setOrgRole] = useState(null);
	const [isLoadingOrg, setIsLoadingOrg] = useState(true);

	useEffect(() => {
		let isMounted = true;
		
		const fetchOrgInfo = async () => {
			try {
				const response = await organizerService.getMyOrgInfo();
				if (isMounted && response.data.success) {
					setOrgRole(response.data.data.role);
				}
			} catch (error) {
				console.error("Error fetching org info:", error);
			} finally {
				if (isMounted) setIsLoadingOrg(false);
			}
		};

		const fetchUnreadCount = async () => {
			try {
				const response = await notificationService.getNotifications({ limit: 1, unreadOnly: true });
				if (isMounted && response.data.success) {
					setUnreadCount(response.data.data.unreadCount);
				}
			} catch (error) {
				console.error("Error fetching notifications:", error);
			}
		};

		fetchOrgInfo();
		fetchUnreadCount();
		const interval = setInterval(() => { if (isMounted) fetchUnreadCount(); }, 30000);

		const handleClickOutside = (event) => {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
				setDropdownOpen(false);
			}
		};
		document.addEventListener("mousedown", handleClickOutside);
		return () => {
			isMounted = false;
			clearInterval(interval);
			document.removeEventListener("mousedown", handleClickOutside);
		};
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

	const userStr = localStorage.getItem("user");
	const user = userStr ? JSON.parse(userStr) : null;

	return (
		<div className="flex h-screen bg-gray-50 relative overflow-hidden">
			<div 
				className={`fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity ${isSidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
				onClick={() => setIsSidebarOpen(false)}
			/>

			<aside className={`fixed md:static inset-y-0 left-0 w-64 bg-white border-r border-gray-200 flex flex-col justify-between z-50 transform transition-transform duration-300 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
				<div>
					<div className="flex items-center justify-between p-6">
						<Link to="/" className="block hover:bg-gray-50 transition-colors">
							<h1 className="text-xl font-bold text-[#1F7A54]">KONCERT</h1>
							<p className="text-xs text-gray-500 mt-1">Ban tổ chức</p>
						</Link>
						<button 
							className="md:hidden p-2 text-gray-400 hover:text-gray-600 bg-gray-50 rounded-lg"
							onClick={() => setIsSidebarOpen(false)}
						>
							<X className="w-5 h-5" />
						</button>
					</div>
					<nav className="mt-2 px-4 space-y-2">
						{(!isLoadingOrg && (orgRole === "owner" || orgRole === "manager")) && (
							<NavLink
								to="/organizer/dashboard"
								onClick={() => setIsSidebarOpen(false)}
								className={({ isActive }) => `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors
							${isActive ? "bg-[#1F7A54] text-[#FFF]" : "text-gray-600 hover:bg-gray-50"}`}>
								<LayoutDashboard className="w-5 h-5 mr-3" />
								Tổng quan
							</NavLink>
						)}

						<NavLink
							to="/organizer/events"
							onClick={() => setIsSidebarOpen(false)}
							className={({ isActive }) => `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors
                        ${isActive ? "bg-[#1F7A54] text-[#FFF]" : "text-gray-600 hover:bg-gray-50"}`}>
							<Calendar className="w-5 h-5 mr-3" />
							Sự kiện
						</NavLink>

						{(!isLoadingOrg && (orgRole === "owner" || orgRole === "manager")) && (
							<NavLink
								to="/organizer/profile"
								onClick={() => setIsSidebarOpen(false)}
								className={({ isActive }) => `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors
							${isActive ? "bg-[#1F7A54] text-[#FFF]" : "text-gray-600 hover:bg-gray-50"}`}>
								<User className="w-5 h-5 mr-3" />
								Hồ sơ BTC
							</NavLink>
						)}

						{(!isLoadingOrg && (orgRole === "owner" || orgRole === "manager")) && (
							<NavLink
								to="/organizer/staff"
								onClick={() => setIsSidebarOpen(false)}
								className={({ isActive }) => `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors
							${isActive ? "bg-[#1F7A54] text-[#FFF]" : "text-gray-600 hover:bg-gray-50"}`}>
								<Users className="w-5 h-5 mr-3" />
								Nhân sự
							</NavLink>
						)}

						{(!isLoadingOrg && orgRole === "owner") && (
							<NavLink
								to="/organizer/finance"
								onClick={() => setIsSidebarOpen(false)}
								className={({ isActive }) => `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors
							${isActive ? "bg-[#1F7A54] text-[#FFF]" : "text-gray-600 hover:bg-gray-50"}`}>
								<DollarSign className="w-5 h-5 mr-3" />
								Tài chính
							</NavLink>
						)}
					</nav>
				</div>

				<div className="p-4 border-t border-gray-200">
					<button
						onClick={handleLogout}
						className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors">
						<LogOut className="w-4 h-4 mr-2" />
						Đăng xuất
					</button>
				</div>
			</aside>

			<main className="flex-1 flex flex-col overflow-hidden">
				<header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4 md:px-8">
					<div className="flex items-center">
						<button 
							className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg mr-2"
							onClick={() => setIsSidebarOpen(true)}
						>
							<Menu className="w-6 h-6" />
						</button>
					</div>
					
					<div className="flex items-center gap-4 md:gap-6">
						<Link
							to="/account?tab=notifications"
							className="relative p-2 rounded-full text-gray-500 hover:bg-gray-100 hover:text-[#1F7A54] transition-colors group"
						>
							<Bell className="w-5 h-5" />
							{unreadCount > 0 && (
								<span className="absolute top-0 right-0 translate-x-1/4 -translate-y-1/4 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-5 h-5 flex items-center justify-center border-2 border-white shadow-sm">
									{unreadCount > 9 ? "9+" : unreadCount}
								</span>
							)}
						</Link>
						
						<div
							className="relative"
							ref={dropdownRef}>
							<button
								onClick={() => setDropdownOpen(!dropdownOpen)}
								className="flex items-center gap-2 text-sm font-bold text-gray-700 hover:text-[#1F7A54] transition-colors focus:outline-none">
								<img
									src={user?.avatarUrl || DEFAULT_AVATAR}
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

									<Link
										to="/"
										className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#1F7A54] transition-colors"
										onClick={() => setDropdownOpen(false)}>
										<LayoutDashboard size={16} />
										Trang chủ
									</Link>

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
					</div>
				</header>

				<div id="organizer-main-content" className="flex-1 overflow-auto p-4 md:p-6 bg-gray-50">
					<Outlet context={{ orgRole, isLoadingOrg }} />
				</div>
			</main>
		</div>
	);
};

export default OrganizerLayout;
