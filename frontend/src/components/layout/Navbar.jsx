import { Link, useNavigate, createSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useState, useRef, useEffect } from "react";
import { logout } from "../../store/slices/authSlice";
import { Search, User, LogOut, Settings, LayoutDashboard, Bell } from "lucide-react";
import toaster from "react-hot-toast";
import authService from "../../services/authService";
import { USER_ROLES, DEFAULT_AVATAR } from "../../utils/constants";
import notificationService from "../../services/notificationService";

const Navbar = () => {
    const { isAuthenticated, user } = useSelector((state) => state.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const [unreadCount, setUnreadCount] = useState(0);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        let isMounted = true;

        const fetchUnreadCount = async () => {
            if (!isAuthenticated) return;
            try {
                const response = await notificationService.getNotifications({ limit: 1, unreadOnly: true });
                if (isMounted && response.data.success) {
                    setUnreadCount(response.data.data.unreadCount);
                }
            } catch (error) {
                console.error("Lỗi lấy số thông báo chưa đọc:", error);
            }
        };

        fetchUnreadCount();

        const interval = setInterval(() => {
            if (isMounted) fetchUnreadCount();
        }, 30000);

        const handleNotificationRead = () => {
            if (isMounted) fetchUnreadCount();
        };
        window.addEventListener("notification-read", handleNotificationRead);

        return () => {
            isMounted = false;
            clearInterval(interval);
            window.removeEventListener("notification-read", handleNotificationRead);
        };
    }, [isAuthenticated]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();

        const keyword = searchTerm.trim();

        if (keyword) navigate({ pathname: "/search", search: createSearchParams({ keyword: keyword }).toString() });
    };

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
        <nav className="mx-auto rounded-b-2xl w-6xl bg-linear-to-r from-emerald-800 to-emerald-500 backdrop-blur-sm sticky top-0 z-50 font-sans">
            <div className="max-w-7xl mx-auto px-4 md:px-8 py-2 flex items-center justify-between gap-5">
                <Link to="/" className="text-2xl font-black text-white tracking-wider w-1/4">
                    KONCERT
                </Link>

                <form
                    onSubmit={handleSearch}
                    className="flex items-center bg-gray-100 rounded-full pl-4 overflow-hidden transition-colors"
                >
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Tìm sự kiện, nghệ sĩ..."
                        className="bg-transparent border-none outline-none text-sm text-gray-700 w-64 py-2.5"
                    />

                    <button
                        type="submit"
                        className="bg-[#1F7A54] text-white hover:bg-[#155A3E] transition-colors h-full px-3 py-2.5 flex items-center gap-3 text-sm"
                    >
                        <Search className="w-5 h-5" /> Tìm kiếm
                    </button>
                </form>

                <div className="w-1/4 flex items-center gap-6">
                    {isAuthenticated ? (
                        <>
                            <Link
                                to="/account?tab=notifications"
                                className="relative text-white-500 hover:text-white hover:bg-emerald-500 rounded-full p-2 transition-colors "
                            >
                                <Bell className="w-5 h-5 text-white" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-1 right-0 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center ">
                                        {unreadCount > 9 ? "9+" : unreadCount}
                                    </span>
                                )}
                            </Link>

                            <div className="relative" ref={dropdownRef}>
                                <button
                                    onClick={() => setDropdownOpen(!dropdownOpen)}
                                    className="flex items-center gap-2 text-sm font-bold text-white-700 hover:text-[#1F7A54] transition-colors focus:outline-none"
                                >
                                    <img
                                        src={user?.avatarUrl || DEFAULT_AVATAR}
                                        alt=""
                                        className="w-10 h-10 bg-emerald-100 text-white rounded-full flex items-center justify-center border border-emerald-200 object-cover"
                                    />

                                    <span className="hidden sm:block text-white">{user?.full_name || "User"}</span>
                                </button>

                                {dropdownOpen && (
                                    <div className="absolute -right-3 mt-2 w-48 bg-white rounded-xl shadow-lg py-2 z-50 animate-in fade-in slide-in-from-top-2">
                                        <div className="px-4 py-2 border-b border-gray-300 mb-1">
                                            <p className="text-xs text-white-500 font-medium">Đăng nhập dưới tên</p>
                                            <p className="text-sm font-bold text-white-800 truncate">{user?.email}</p>
                                        </div>

                                        {user?.role === USER_ROLES.ADMIN && (
                                            <Link
                                                to="/admin"
                                                className="flex items-center gap-3 px-4 py-2 text-sm text-white-700 hover:bg-gray-200 hover:text-[#1F7A54] transition-colors"
                                                onClick={() => setDropdownOpen(false)}
                                            >
                                                <LayoutDashboard size={16} />
                                                Dashboard Admin
                                            </Link>
                                        )}
                                        {user?.role === USER_ROLES.ORGANIZER && (
                                            <Link
                                                to="/organizer"
                                                className="flex items-center gap-3 px-4 py-2 text-sm text-white-700 hover:bg-gray-200 hover:text-[#1F7A54] transition-colors"
                                                onClick={() => setDropdownOpen(false)}
                                            >
                                                <LayoutDashboard size={16} />
                                                Dashboard Organizer
                                            </Link>
                                        )}

                                        <Link
                                            to="/account"
                                            className="flex items-center gap-3 px-4 py-2 text-sm text-white-700 hover:bg-gray-200 hover:text-[#1F7A54] transition-colors"
                                            onClick={() => setDropdownOpen(false)}
                                        >
                                            <User size={16} />
                                            Hồ sơ cá nhân
                                        </Link>

                                        <Link
                                            to="/settings"
                                            className="flex items-center gap-3 px-4 py-2 text-sm text-white-700 hover:bg-gray-200 hover:text-[#1F7A54] transition-colors"
                                            onClick={() => setDropdownOpen(false)}
                                        >
                                            <Settings size={16} />
                                            Cài đặt
                                        </Link>

                                        <div className="border-t border-gray-300 mt-1 pt-1">
                                            <button
                                                onClick={handleLogout}
                                                className="flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-100 w-full text-left transition-colors"
                                            >
                                                <LogOut size={16} />
                                                Đăng xuất
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <Link
                            to="/signin"
                            className="text-sm font-bold text-white-700 hover:text-[#1F7A54] hidden sm:block"
                        >
                            Đăng nhập
                        </Link>
                    )}

                    {user?.role !== "organizer" && user?.role !== "admin" && (
                        <button
                            className="bg-[#1F7A54] hover:bg-emerald-800 text-white text-sm font-bold py-2.5 px-6 rounded-full transition-colors shadow-sm"
                            onClick={() => {
                                navigate("/become");
                            }}
                        >
                            Đăng ký BTC
                        </button>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
