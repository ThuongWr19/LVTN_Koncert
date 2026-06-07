import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Calendar, Users, DollarSign, Download, LogOut, Bell, Settings } from "lucide-react";

const OrganizerLayout = () => {
	const navigate = useNavigate();
	const handleLogout = () => {
		localStorage.removeItem("accessToken");
		navigate("/signin");
	};
    return (
    <div className="flex h-screen bg-gray-50 text-gray-900 front-sans">
        <aside className="">

        </aside>

    </div>
    )

};

export default OrganizerLayout;
