import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    CheckSquare,
    DollarSign,
    Download,
    LogOut,
    Bell,
    HelpCircle,
    Settings,
    Building2,
    MapPin,
    Activity,
    FileText,
    Power,
} from "lucide-react";

const AdminLayout = () => {
    const navigate = useNavigate();

    const handleLogout = () => {
        // Handle logout
        localStorage.removeItem("accessToken");
        navigate("/signin");
    };

    return (
        <div className="flex h-screen bg-gray-50 text-gray-900 font-sans">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-gray-200 flex flex-col justify-between h-full">
                <div>
                    <div className="p-6">
                        <h1 className="text-2xl font-bold text-[#1F7A54] leading-tight">KONCERT</h1>
                        <h2 className="text-xl font-bold text-[#1F7A54]">Admin</h2>
                        <p className="text-xs text-gray-500 mt-1">System Control Panel</p>
                    </div>

                    <nav className="mt-4 px-4 space-y-2">
                        <NavLink
                            to="/admin/dashboard"
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`
                            }
                        >
                            <LayoutDashboard className="w-5 h-5 mr-3" />
                            Bảng điều khiển
                        </NavLink>
                        <NavLink
                            to="/admin/users"
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`
                            }
                        >
                            <Users className="w-5 h-5 mr-3" />
                            Người dùng
                        </NavLink>
                        <NavLink
                            to="/admin/organizers"
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`
                            }
                        >
                            <Building2 className="w-5 h-5 mr-3" />
                            Ban tổ chức
                        </NavLink>
                        <NavLink
                            to="/admin/events"
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`
                            }
                        >
                            <CheckSquare className="w-5 h-5 mr-3" />
                            Sự kiện
                        </NavLink>
                        <NavLink
                            to="/admin/artists"
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`
                            }
                        >
                            <Users className="w-5 h-5 mr-3" />
                            Nghệ sĩ
                        </NavLink>
                        <NavLink
                            to="/admin/venues"
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`
                            }
                        >
                            <MapPin className="w-5 h-5 mr-3" />
                            Địa điểm & Danh mục
                        </NavLink>
                        <NavLink
                            to="/admin/fees"
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`
                            }
                        >
                            <DollarSign className="w-5 h-5 mr-3" />
                            Phí nền tảng
                        </NavLink>
                        <NavLink
                            to="/admin/audit-logs"
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`
                            }
                        >
                            <Activity className="w-5 h-5 mr-3" />
                            Nhật ký hệ thống
                        </NavLink>
                        <NavLink
                            to="/admin/settings"
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`
                            }
                        >
                            <Settings className="w-5 h-5 mr-3" />
                            Cấu hình
                        </NavLink>
                    </nav>
                </div>

                <div className="p-4 border-t border-gray-200 space-y-2">
                    <button className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                        <Download className="w-4 h-4 mr-2" />
                        Tải báo cáo
                    </button>
                    <button
                        onClick={handleLogout}
                        className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                        <LogOut className="w-4 h-4 mr-2" />
                        Đăng xuất
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col overflow-hidden">
                {/* Header */}
                <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-8">
                    <div className="flex-1"></div>
                    <div className="flex items-center space-x-6">
                        <div className="flex items-center space-x-4 border-l pl-6 border-gray-200">
                            <button className="text-gray-500 hover:text-gray-700">
                                <Bell className="w-5 h-5" />
                            </button>
                            <button className="text-gray-500 hover:text-gray-700">
                                <HelpCircle className="w-5 h-5" />
                            </button>
                            <button className="text-gray-500 hover:text-gray-700">
                                <Settings className="w-5 h-5" />
                            </button>
                            <div className="w-8 h-8 rounded-full bg-[#1F7A54] flex items-center justify-center text-white text-sm font-bold">
                                AD
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <div className="flex-1 overflow-auto p-8 bg-gray-50">
                    <div className="max-w-7xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 p-6 min-h-full">
                        <Outlet />
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AdminLayout;
