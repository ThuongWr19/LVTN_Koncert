import { useState, useRef, useEffect } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    CheckSquare,
    DollarSign,
    LogOut,
    Bell,
    Settings,
    Building2,
    MapPin,
    Activity,
    User,
    UserCircle,
    UserCog,
    UserX,
    Banknote,
    Menu,
    X,
    Ban,
    Flag,
    Megaphone,
    Gift,
    BarChart,
    AlertCircle,
    Ticket,
} from "lucide-react";
import { useDispatch } from "react-redux";
import { logout } from "../../store/slices/authSlice";
import authService from "../../services/authService";
import notificationService from "../../services/notificationService";
import toaster from "react-hot-toast";
import { DEFAULT_AVATAR } from "../../utils/constants";
const AdminLayout = () => {

    const [dropdownOpen,setDropdownOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const dropdownRef = useRef(null);
    const [unreadCount, setUnreadCount] = useState(0);
    const navigate = useNavigate();
    const dispatch = useDispatch();

    useEffect(() => {
        let isMounted = true;
        const fetchUnreadCount = async () => {
            try {
                const response = await notificationService.getNotifications({limit:1, unreadOnly: true});
                if(isMounted && response.data.success){
                    setUnreadCount(response.data.data.unreadCount)
                }
            } catch (error) {
            console.error("Lỗi lấy thông báo:", error);
            }
        }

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
        } catch (error) {
            console.error("Lỗi đăng xuất:", error);
        } finally {
            localStorage.removeItem("accessToken");
            localStorage.removeItem("user");
            dispatch(logout()); 
            navigate("/signin"); 
            toaster.success("Đăng xuất thành công!");
        }
    };

    

    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    return (
        <div className="flex h-screen bg-[#F8FAFC] text-gray-900 font-sans overflow-hidden relative">
            <div 
                className={`fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity ${isSidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                onClick={() => setIsSidebarOpen(false)}
            />

            <aside className={`fixed md:static inset-y-0 left-0 w-64 bg-white border-r border-gray-100 flex flex-col justify-between h-full shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-50 transform transition-transform duration-300 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
                <div className="flex flex-col h-full overflow-y-auto overflow-x-hidden">
                    <div className="flex items-center justify-between p-6">
                        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                            <div>
                                <h1 className="text-xl font-black text-gray-900 tracking-tight">KONCERT</h1>
                                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Admin Panel</p>
                            </div>
                        </Link>
                        <button 
                            className="md:hidden p-2 text-gray-400 hover:text-gray-600 bg-gray-50 rounded-lg"
                            onClick={() => setIsSidebarOpen(false)}
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <nav className="mt-2 px-3 space-y-1">
                        <NavLink
                            to= "/admin/dashboard"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({isActive}) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    
                                    <LayoutDashboard className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Bảng điều khiển
                                </>
                            )}
                        </NavLink>

                        <div className="pt-4 pb-1">
                            <p className="px-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Quản trị cốt lõi</p>
                        </div>
                        <NavLink
                            to= "/admin/users"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({isActive}) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    
                                    <Users className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Người dùng
                                </>
                            )}
                        </NavLink>
                        <NavLink
                            to= "/admin/organizers"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({isActive}) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    
                                    <Building2 className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Ban tổ chức
                                </>
                            )}
                        </NavLink>
                        <NavLink
                            to= "/admin/events"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({isActive}) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    
                                    <CheckSquare className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Sự kiện
                                </>
                            )}
                        </NavLink>

                        <NavLink
                            to="/admin/orders"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <Banknote className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Đơn hàng
                                </>
                            )}
                        </NavLink>

                        <NavLink
                            to="/admin/resale"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <Ticket className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Sàn chuyển nhượng
                                </>
                            )}
                        </NavLink>
                        
                        <NavLink
                            to="/admin/reports"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <Flag className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Báo cáo vi phạm
                                </>
                            )}
                        </NavLink>

                        <NavLink
                            to="/admin/disputes"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <AlertCircle className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Khiếu nại
                                </>
                            )}
                        </NavLink>

                         <NavLink
                            to="/admin/artists"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <Users className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Nghệ sĩ
                                </>
                            )}
                        </NavLink>
                        <NavLink
                            to="/admin/venue-category"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <MapPin className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Địa điểm
                                </>
                            )}
                        </NavLink>
                        
                        <div className="pt-4 pb-1">
                            <p className="px-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Cấu hình & Báo cáo</p>
                        </div>
                        
                        <NavLink
                            to="/admin/platform-fees"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <DollarSign className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Phí nền tảng
                                </>
                            )}
                        </NavLink>
                        <NavLink
                            to="/admin/advertisements"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <Megaphone className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Gói quảng cáo B2B
                                </>
                            )}
                        </NavLink>
                        <NavLink
                            to="/admin/vouchers"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <Gift className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Mã Giảm Giá
                                </>
                            )}
                        </NavLink>
                        <NavLink
                            to="/admin/audit-logs"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <Activity className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Nhật ký hệ thống
                                </>
                            )}
                        </NavLink>
                        <NavLink
                            to="/admin/finance"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <Banknote className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Quản lý tài chính
                                </>
                            )}
                        </NavLink>
                        <NavLink
                            to="/admin/system-settings"
                            onClick={() => setIsSidebarOpen(false)}
                            className={({ isActive }) => `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative ${isActive ? "bg-emerald-50/80 text-emerald-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
                        >
                            {({ isActive }) => (
                                <>
                                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                                    <Settings className={`w-5 h-5 mr-3 transition-colors ${isActive ? "text-emerald-600" : "text-gray-400 group-hover:text-gray-600"}`} strokeWidth={isActive ? 2.5 : 2} />
                                    Cài đặt
                                </>
                            )}
                        </NavLink>
                    </nav>
                </div>

                

                <div className="p-4 border-t border-gray-100 bg-white">
                    <button onClick={handleLogout} className="flex items-center justify-center w-full px-4 py-2.5 text-sm font-bold text-gray-500 hover:bg-red-50 hover:text-red-600 rounded-xl transition-colors group">
                        <LogOut  className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                        Đăng xuất
                    </button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">

                <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-100 h-16 flex items-center justify-between px-4 sm:px-8 shrink-0 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
                    <div className="flex items-center">
                        <button 
                            className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg mr-2"
                            onClick={() => setIsSidebarOpen(true)}
                        >
                            <Menu className="w-6 h-6" />
                        </button>
                    </div>

                    <div className="flex items-center gap-4 sm:gap-6">
                                <Link to="/account?tab=notifications" className="relative p-2 rounded-full text-gray-400 hover:bg-emerald-50 hover:text-emerald-600 transition-colors group">
                                    <Bell className="w-5 h-5" />
                                    {unreadCount > 0 && (
                                        <>
                                            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
                                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-ping opacity-75"></span>
                                        </>
                                    )}
                                </Link>
                                <div className="relative" ref={dropdownRef}>
                                    <button onClick={()=> setDropdownOpen(!dropdownOpen)} className="flex items-center gap-2 text-sm font-bold text-gray-700 hover:text-[#1F7A54] transition-colors focus:outline-none">
                                        <img
                                            src={user?.avatarUrl || DEFAULT_AVATAR} 
                                            alt="Avatar"
                                            className="w-10 h-10 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center border border-emerald-200 object-cover"
                                        />
                                        <span className="hidden sm:block">{user?.fullname || "Admin"}</span>
                                    </button>

                                    {dropdownOpen && (
                                        <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.1)] border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 origin-top-right">
                                            <div className="px-4 py-3 border-b border-gray-50 mb-1 bg-gray-50/50">
                                                <p className="text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-1">Tài khoản quản trị</p>
                                                <p className="text-sm font-black text-gray-800 truncate">{user?.email}</p>
                                            </div>
                                            <Link to="/account" onClick={() => setDropdownOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-emerald-50 hover:text-emerald-600 transition-colors">
                                                <User size={16} />
                                                Hồ sơ cá nhân
                                            </Link>
                                            <div className="border-t border-gray-100 mt-1 pt-1">
                                                <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 w-full text-left transition-colors">
                                                    <LogOut size={16} />
                                                    Đăng xuất
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                    </header>

                <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 bg-[#F8FAFC]">
                    <div className="max-w-7xl mx-auto w-full">
                        
                        <Outlet/>
                    </div>
                </div>
            </main>
        </div>
    )
}

export default AdminLayout;