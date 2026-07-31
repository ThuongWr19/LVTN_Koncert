import { Link, useNavigate, createSearchParams, useSearchParams, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useState, useRef, useEffect } from "react";
import { logout } from "../../store/slices/authSlice";
import {
    Search,
    User,
    LogOut,
    Settings,
    LayoutDashboard,
    Bell,
    ChevronDown,
    Ticket,
    BookUser,
    ScrollText,
    Wallet,
    Menu,
    X,
} from "lucide-react";
import toaster from "react-hot-toast";
import authService from "../../services/authService";
import { USER_ROLES, DEFAULT_AVATAR } from "../../utils/constants";
import notificationService from "../../services/notificationService";

const Navbar = () => {
    const { isAuthenticated, user } = useSelector((state) => state.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const dropdownRef = useRef(null);
    const [unreadCount, setUnreadCount] = useState(0);
    const [searchParams] = useSearchParams();
    const [searchTerm, setSearchTerm] = useState(searchParams.get("keyword") || "");
    const currentKeyword = searchParams.get("keyword") || "";
    const [prevKeyword, setPrevKeyword] = useState(currentKeyword);

    if (currentKeyword !== prevKeyword) {
        setPrevKeyword(currentKeyword);
        setSearchTerm(currentKeyword);
    }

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
                console.error("Error fetching notifications:", error);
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
        if (keyword) {
            navigate({ pathname: "/search", search: createSearchParams({ keyword }).toString() });
        } else {
            navigate("/search");
        }
    };

    const handleLogout = async () => {
        try {
            await authService.logout();
        } catch (error) {
            console.error("Error logging out:", error);
        } finally {
            localStorage.removeItem("accessToken");
            localStorage.removeItem("user");
            dispatch(logout());
            setDropdownOpen(false);
            navigate("/");
            toaster.success("Đăng xuất thành công!");
        }
    };

    return (
        <>
            <nav className="sticky top-0 z-50 w-full bg-[#0a1913]/95 backdrop-blur-xl border-b border-white/5 font-sans transition-all duration-300 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 md:px-8 h-20 flex items-center justify-between gap-6">
                    <Link
                        to="/"
                        className="text-2xl font-black tracking-widest text-white shrink-0 flex items-center gap-3 group"
                    >
                        <span className="group-hover:text-emerald-100 transition-colors">KONCERT</span>
                    </Link>

                    <form
                        onSubmit={handleSearch}
                        className="flex-1 max-w-xl hidden md:flex items-center group relative"
                    >
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Search className="w-4 h-4 text-gray-400 group-focus-within:text-emerald-400 transition-colors" />
                        </div>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Tìm kiếm sự kiện, nghệ sĩ, địa điểm..."
                            className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:bg-white/10 focus:border-emerald-500/50 rounded-full py-2.5 pl-11 pr-24 outline-none text-sm text-white placeholder-gray-400 transition-all shadow-inner"
                        />
                        <button
                            type="submit"
                            className="absolute right-1.5 top-1.5 bottom-1.5 bg-emerald-500 hover:bg-emerald-400 text-white rounded-full px-5 text-sm font-bold transition-all shadow-sm active:scale-95"
                        >
                            Tìm
                        </button>
                    </form>

                    <div className="flex items-center justify-end gap-3 sm:gap-4 shrink-0">
                        {isAuthenticated ? (
                            <>
                                <Link
                                    to="/account?tab=notifications"
                                    className="relative p-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 transition-all group"
                                >
                                    <Bell className="w-5 h-5 text-gray-300 group-hover:text-white transition-colors" />
                                    {unreadCount > 0 && (
                                        <span className="absolute top-0 right-0 translate-x-1/4 -translate-y-1/4 bg-red-500 text-white text-[10px] font-black rounded-full min-w-5 h-5 flex items-center justify-center border-2 border-[#0a1913] shadow-sm">
                                            {unreadCount > 9 ? "9+" : unreadCount}
                                        </span>
                                    )}
                                </Link>

                                <div className="relative" ref={dropdownRef}>
                                    <button
                                        onClick={() => setDropdownOpen(!dropdownOpen)}
                                        className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 transition-all focus:outline-none group"
                                    >
                                        <img
                                            src={user?.avatarUrl || DEFAULT_AVATAR}
                                            alt=""
                                            className="w-8 h-8 rounded-full object-cover ring-2 ring-emerald-500/30 group-hover:ring-emerald-400/50 transition-all"
                                        />
                                        <span className="hidden sm:block text-sm font-semibold text-gray-200 group-hover:text-white transition-colors">
                                            {user?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "User"}
                                        </span>
                                        <ChevronDown
                                            className={`w-4 h-4 text-gray-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
                                        />
                                    </button>

                                    {dropdownOpen && (
                                        <div className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-4 border border-gray-100 ring-1 ring-black/5">
                                            <div className="px-5 py-3 border-b border-gray-100/80 mb-2">
                                                <p className="text-xs text-gray-500 font-medium mb-0.5">
                                                    Đăng nhập với tên
                                                </p>
                                                <p className="text-sm font-bold text-gray-900 truncate">
                                                    {user?.email}
                                                </p>
                                            </div>

                                            {user?.role === USER_ROLES.ADMIN && (
                                                <Link
                                                    to="/admin"
                                                    className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                                                    onClick={() => setDropdownOpen(false)}
                                                >
                                                    <LayoutDashboard size={18} className="text-gray-400" /> Dashboard
                                                    Admin
                                                </Link>
                                            )}
                                            {user?.role === USER_ROLES.ORGANIZER && (
                                                <Link
                                                    to="/organizer"
                                                    className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                                                    onClick={() => setDropdownOpen(false)}
                                                >
                                                    <LayoutDashboard size={18} className="text-gray-400" /> Dashboard
                                                    Organizer
                                                </Link>
                                            )}

                                            <Link
                                                to="/account?tab=profile"
                                                className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                                                onClick={() => setDropdownOpen(false)}
                                            >
                                                <User size={18} className="text-gray-400" /> Thông tin tài khoản
                                            </Link>

                                            <Link
                                                to="/account?tab=wallet"
                                                className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                                                onClick={() => setDropdownOpen(false)}
                                            >
                                                <Wallet size={18} className="text-gray-400" /> Ví của tôi
                                            </Link>

                                            <Link
                                                to="/account?tab=tickets"
                                                className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                                                onClick={() => setDropdownOpen(false)}
                                            >
                                                <Ticket size={18} className="text-gray-400" /> Danh sách vé
                                            </Link>

                                            <Link
                                                to="/account?tab=transactions"
                                                className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                                                onClick={() => setDropdownOpen(false)}
                                            >
                                                <ScrollText size={18} className="text-gray-400" /> Lịch sử giao dịch
                                            </Link>

                                            <div className="border-t border-gray-100/80 mt-2 pt-2">
                                                <button
                                                    onClick={handleLogout}
                                                    className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 w-full text-left transition-colors group"
                                                >
                                                    <LogOut
                                                        size={18}
                                                        className="text-red-400 group-hover:text-red-600 transition-colors"
                                                    />{" "}
                                                    Đăng xuất
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/signin"
                                    state={{ redirect: location.pathname + location.search }}
                                    className="text-sm font-bold text-gray-300 hover:text-white transition-colors px-2"
                                >
                                    Đăng nhập
                                </Link>
                                <Link
                                    to="/signup"
                                    className="hidden sm:flex items-center justify-center bg-linear-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-sm font-bold py-2 px-5 rounded-full transition-all shadow-lg hover:shadow-emerald-500/25 hover:-translate-y-0.5 border border-emerald-400/20"
                                >
                                    Đăng ký
                                </Link>
                            </>
                        )}
                        {isAuthenticated && (
                            <>
                                <Link
                                    to="/resale"
                                    className="hidden lg:flex items-center justify-center bg-linear-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-sm font-bold py-2 px-5 rounded-full transition-all shadow-lg hover:shadow-emerald-500/25 hover:-translate-y-0.5 border border-emerald-400/20 mr-2"
                                >
                                    Sàn chuyển nhượng
                                </Link>
                                {user?.role !== "organizer" && user?.role !== "admin" && (
                                    <button
                                        className="hidden lg:flex items-center justify-center bg-linear-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-sm font-bold py-2 px-5 rounded-full transition-all shadow-lg hover:shadow-emerald-500/25 hover:-translate-y-0.5 border border-emerald-400/20"
                                        onClick={() => navigate("/become")}
                                    >
                                        Đăng ký BTC
                                    </button>
                                )}
                            </>
                        )}

                        <button
                            onClick={() => setIsMobileMenuOpen(true)}
                            className="md:hidden p-2 text-gray-300 hover:text-white rounded-lg transition-colors"
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                    </div>
                </div>
            </nav>

            <div
                className={`fixed inset-0 bg-black/60 z-60 transition-opacity md:hidden ${isMobileMenuOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                onClick={() => setIsMobileMenuOpen(false)}
            />

            <div
                className={`fixed inset-y-0 right-0 w-[85vw] max-w-sm bg-[#0a1913] border-l border-white/10 z-70 transform transition-transform duration-300 md:hidden flex flex-col ${isMobileMenuOpen ? "translate-x-0" : "translate-x-full"}`}
            >
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                    <Link
                        to="/"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="text-xl font-black tracking-widest text-white"
                    >
                        KONCERT
                    </Link>
                    <button
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="p-2 text-gray-400 hover:text-white rounded-full bg-white/5"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 flex-1 overflow-y-auto">
                    <form
                        onSubmit={(e) => {
                            setIsMobileMenuOpen(false);
                            handleSearch(e);
                        }}
                        className="relative mb-6"
                    >
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="w-4 h-4 text-gray-400" />
                        </div>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Tìm kiếm sự kiện..."
                            className="w-full bg-white/5 border border-white/10 focus:bg-white/10 focus:border-emerald-500/50 rounded-xl py-3 pl-10 pr-4 outline-none text-sm text-white placeholder-gray-400 transition-all"
                        />
                    </form>

                    {isAuthenticated && (
                        <div className="space-y-3 mb-6">
                            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Tính năng</p>
                            <Link
                                to="/resale"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="flex items-center px-4 py-3 bg-white/5 rounded-xl text-white font-medium hover:bg-white/10 transition-colors"
                            >
                                Sàn chuyển nhượng
                            </Link>
                            {user?.role !== "organizer" && user?.role !== "admin" && (
                                <button
                                    onClick={() => {
                                        setIsMobileMenuOpen(false);
                                        navigate("/become");
                                    }}
                                    className="w-full flex items-center justify-center px-4 py-3 bg-emerald-500/20 text-emerald-400 rounded-xl font-medium hover:bg-emerald-500/30 transition-colors border border-emerald-500/30"
                                >
                                    Đăng ký làm Ban Tổ Chức
                                </button>
                            )}
                        </div>
                    )}

                    {!isAuthenticated && (
                        <div className="flex flex-col gap-3 mt-6">
                            <Link
                                to="/signin"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="w-full flex items-center justify-center px-4 py-3 bg-white/5 text-white rounded-xl font-medium hover:bg-white/10 transition-colors"
                            >
                                Đăng nhập
                            </Link>
                            <Link
                                to="/signup"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="w-full flex items-center justify-center px-4 py-3 bg-emerald-500 text-white rounded-xl font-medium hover:bg-emerald-600 transition-colors"
                            >
                                Đăng ký
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default Navbar;
