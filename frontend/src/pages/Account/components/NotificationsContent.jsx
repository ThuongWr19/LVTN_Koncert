import { useState, useEffect } from "react";
import { Bell, CheckCheck, ChevronLeft, ChevronRight, Check } from "lucide-react";
import notificationService from "../../../services/notificationService";
import { formatDateTime } from "../../../utils/formatters";
import LoadingSpinner from "../../../components/common/LoadingSpinner";

const NotificationsContent = () => {
	const [notifications, setNotifications] = useState([]);
	const [loading, setLoading] = useState(true);
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [unreadCount, setUnreadCount] = useState(0);
	const [filterUnread, setFilterUnread] = useState(false);

	useEffect(() => {
		let isMounted = true;

		const loadNotifications = async () => {
			if (!isMounted) return;
			setLoading(true);
			try {
				const params = { page, limit: 10 };
				if (filterUnread) params.unreadOnly = true;
				const res = await notificationService.getNotifications(params);
				if (!isMounted) return;
				if (res.data.success) {
					setNotifications(res.data.data.notifications);
					setTotalPages(Math.ceil(res.data.data.total / 10));
					setUnreadCount(res.data.data.unreadCount);
				}
			} catch (error) {
				if (isMounted) console.error("Lỗi tải thông báo", error);
			} finally {
				if (isMounted) setLoading(false);
			}
		};

		loadNotifications();

		return () => {
			isMounted = false;
		};
	}, [page, filterUnread]);

	const handleMarkAsRead = async (id) => {
		try {
			await notificationService.markAsRead(id);
			setNotifications((prev) => prev.map((noti) => (noti._id === id ? { ...noti, isRead: true } : noti)));
			setUnreadCount((prev) => Math.max(0, prev - 1));
		} catch (error) {
			console.error("Lỗi đánh dấu đã đọc", error);
		}
	};

	const handleMarkAllAsRead = async () => {
		try {
			await notificationService.markAllAsRead();
			setNotifications((prev) => prev.map((noti) => ({ ...noti, isRead: true })));
			setUnreadCount(0);
		} catch (error) {
			console.error("Lỗi đánh dấu đã đọc tất cả", error);
		}
	};

	return (
		<div className="w-full">
			<div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
				<div>
					<h2 className="text-lg uppercase font-black tracking-wider text-gray-800">Thông báo</h2>
					<p className="text-base text-gray-700 mt-1">Các thông báo từ hệ thống và sự kiện bạn quan tâm.</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<button
						onClick={() => {
							setFilterUnread(false);
							setPage(1);
						}}
						className={`text-xs font-bold px-3 py-2 rounded-xl transition-all border ${
							!filterUnread ? "bg-[#1F7A54] border-[#1F7A54] text-white" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
						}`}>
						Tất cả
					</button>
					<button
						onClick={() => {
							setFilterUnread(true);
							setPage(1);
						}}
						className={`text-xs font-bold px-3 py-2 rounded-xl transition-all border ${
							filterUnread ? "bg-[#1F7A54] border-[#1F7A54] text-white" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
						}`}>
						Chưa đọc
					</button>
					{unreadCount > 0 && (
						<button
							onClick={handleMarkAllAsRead}
							className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border bg-white border-gray-200 text-gray-600 hover:bg-gray-50 transition-all">
							<CheckCheck className="w-3.5 h-3.5" /> Đánh dấu tất cả đã đọc
						</button>
					)}
				</div>
			</div>

			{/* Danh sách thông báo */}
			{loading ? (
				<div className="flex justify-center py-12">
					<LoadingSpinner size="lg" />
				</div>
			) : notifications.length === 0 ? (
				<div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500">
					<Bell className="w-12 h-12 mx-auto mb-3 text-gray-300" />
					<p>Không có thông báo nào</p>
				</div>
			) : (
				<div className="space-y-3">
					{notifications.map((notif) => (
						<div
							key={notif._id}
							className={`bg-white rounded-xl border p-4 transition-all hover:shadow-md ${!notif.isRead ? "border-[#1F7A54] bg-emerald-50/30" : "border-gray-200 hover:border-[#1F7A54] hover:-translate-y-1"}`}>
							<div className="flex justify-between items-start gap-3">
								<div className="flex-1">
									<h3 className="font-semibold text-gray-900">{notif.title}</h3>
									<p className="text-gray-600 text-sm mt-1">{notif.content}</p>
									<p className="text-xs text-gray-400 mt-2">{formatDateTime(notif.createdAt)}</p>
								</div>
								{!notif.isRead && (
									<button
										onClick={() => handleMarkAsRead(notif._id)}
										className="text-[#1F7A54] hover:bg-emerald-100 p-2 rounded-full transition-colors"
										title="Đánh dấu đã đọc">
										<Check className="w-4 h-4" />
									</button>
								)}
							</div>
						</div>
					))}
				</div>
			)}

			{totalPages > 1 && !loading && (
				<div className="flex justify-center gap-2 mt-8">
					<button
						onClick={() => setPage((p) => Math.max(1, p - 1))}
						disabled={page === 1}
						className="p-2 rounded-lg border disabled:opacity-50">
						<ChevronLeft className="w-5 h-5" />
					</button>
					<span className="px-4 py-2 text-sm">
						Trang {page} / {totalPages}
					</span>
					<button
						onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
						disabled={page === totalPages}
						className="p-2 rounded-lg border disabled:opacity-50">
						<ChevronRight className="w-5 h-5" />
					</button>
				</div>
			)}
		</div>
	);
};

export default NotificationsContent;
