import { User, Ticket, BookUser, ScrollText, Bell } from "lucide-react";

const Sidebar = ({ activeTabId, onTabChange }) => {
	const tabList = [
		{
			id: "profile",
			label: "Thông tin tài khoản",
			icon: User,
		},
		{
			id: "tickets",
			label: "Danh sách vé",
			icon: Ticket,
		},
		{
			id: "artists-follow",
			label: "Danh sách nghệ sĩ theo dõi",
			icon: BookUser,
		},
		{
			id: "transactions",
			label: "Lịch sử giao dịch",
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
						className={`text-sm flex items-center gap-4 p-3 hover:bg-emerald-600 hover:-translate-y-1 rounded-xl transition-all duration-200 ${isActiveTab ? "bg-emerald-700 text-white" : ""}`}>
						<Icon className="w-5 h-5" />
						{tab.label}
					</button>
				);
			})}
		</nav>
	);
};

export default Sidebar;
