import { User, Ticket, BookUser, ScrollText, Bell, Wallet } from "lucide-react";
import { useState, useEffect } from "react";
import notificationService from "../../../services/notificationService";

const Sidebar = ({ activeTabId, onTabChange }) => {
	const [unreadCount, setUnreadCount] = useState(0);

	useEffect(() => {
		let isMounted = true;
		const fetchUnreadCount = async () => {
			try {
				const response = await notificationService.getNotifications({ limit: 1, unreadOnly: true });
				if (isMounted && response.data.success) {
					setUnreadCount(response.data.data.unreadCount);
				}
			} catch (error) {
				console.error("Failed to fetch unread count:", error);
			}
		};
		
		fetchUnreadCount();
		const interval = setInterval(() => { if (isMounted) fetchUnreadCount(); }, 30000);
		const handleNotificationRead = () => { if (isMounted) fetchUnreadCount(); };
		window.addEventListener("notification-read", handleNotificationRead);
		
		return () => {
			isMounted = false;
			clearInterval(interval);
			window.removeEventListener("notification-read", handleNotificationRead);
		};
	}, []);
	const tabList = [
		{
			id: "profile",
			label: "Thông tin tài khoản",
			icon: User,
		},
		{
			id: "wallet",
			label: "Ví của tôi",
			icon: Wallet,
		},
		{
			id: "tickets",
			label: "Danh sách vé",
			icon: Ticket,
		},
		{
			id: "artists-follow",
			label: "Đang theo dõi",
			icon: BookUser,
		},
		{
			id: "transactions",
			label: "Lịch sử mua vé",
			icon: ScrollText,
		},
		{
			id: "notifications",
			label: "Thông báo",
			icon: Bell,
		},
	];
	return (
		<nav className="w-[calc(100vw-2.5rem)] lg:w-72 flex flex-row lg:flex-col overflow-x-auto lg:overflow-visible p-2 gap-2 max-h-fit border border-gray-200 shadow-sm rounded-2xl mx-5 mt-5 lg:mx-5 lg:mt-5 sticky top-20 z-40 bg-white hide-scrollbar">
			{tabList.map((tab) => {
				const Icon = tab.icon;
				const isActiveTab = activeTabId === tab.id;
				return (
					<button
						key={tab.id}
						onClick={() => onTabChange(tab.id)}
						className={`relative text-sm flex items-center shrink-0 gap-3 px-4 py-3 hover:bg-emerald-50 hover:text-emerald-700 rounded-xl transition-all duration-200 font-semibold ${isActiveTab ? "bg-emerald-600 text-white hover:bg-emerald-700 hover:text-white" : "text-gray-600"}`}>
						<div className="relative">
							<Icon className="w-5 h-5" />
							{tab.id === "notifications" && unreadCount > 0 && (
								<span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full min-w-4 h-4 flex items-center justify-center border-2 border-white shadow-sm">
									{unreadCount > 99 ? "99+" : unreadCount}
								</span>
							)}
						</div>
						{tab.label}
					</button>
				);
			})}
		</nav>
	);
};

export default Sidebar;
