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
		<nav className="w-screen flex flex-row flex-wrap justify-center lg:justify-start lg:flex-col p-2 gap-2 max-h-fit lg:w-72 border-3 border-gray-300 rounded-2xl m-5 sticky top-20 z-49 bg-white">
			{tabList.map((tab) => {
				const Icon = tab.icon;
				const isActiveTab = activeTabId === tab.id;
				return (
					<button
						key={tab.id}
						onClick={() => onTabChange(tab.id)}
						className={`relative text-sm flex items-center gap-4 p-3 hover:bg-emerald-600 hover:-translate-y-1 rounded-xl transition-all duration-200 ${isActiveTab ? "bg-emerald-700 text-white" : ""}`}>
						<div className="relative">
							<Icon className="w-5 h-5" />
							{tab.id === "notifications" && unreadCount > 0 && (
								<span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full min-w-[16px] h-[16px] flex items-center justify-center border-2 border-white shadow-sm">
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
