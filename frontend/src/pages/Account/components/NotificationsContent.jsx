import { useState, useEffect } from "react";
import { Bell, CheckCheck, ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import notificationService from "../../../services/notificationService";
import organizerService from "../../../services/organizerService";
import { formatDateTime } from "../../../utils/formatters";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import toast from "react-hot-toast";

const NotificationsContent = () => {
	const [notifications, setNotifications] = useState([]);
	const [loading, setLoading] = useState(true);
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [unreadCount, setUnreadCount] = useState(0);
	const [filterUnread, setFilterUnread] = useState(false);

	const [rejectModalOpen, setRejectModalOpen] = useState(false);
	const [rejectingOrgId, setRejectingOrgId] = useState(null);
	const [rejectingNotifId, setRejectingNotifId] = useState(null);
	const [rejectReason, setRejectReason] = useState("");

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
			window.dispatchEvent(new CustomEvent("notification-read"));
		} catch (error) {
			console.error("Lỗi đánh dấu đã đọc", error);
		}
	};

	const handleMarkAllAsRead = async () => {
		try {
			await notificationService.markAllAsRead();
			setNotifications((prev) => prev.map((noti) => ({ ...noti, isRead: true })));
			setUnreadCount(0);
			window.dispatchEvent(new CustomEvent("notification-read"));
		} catch (error) {
			console.error("Lỗi đánh dấu đã đọc tất cả", error);
		}
	};

	const handleAcceptInvite = async (orgId, notifId) => {
		try {
			const res = await organizerService.acceptInvite(orgId);
			if (res.data.success) {
				toast.success("Chấp nhận lời mời thành công! Hãy đăng nhập lại để cập nhật quyền.");
				handleMarkAsRead(notifId);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi chấp nhận lời mời");
		}
	};

	const handleRejectInviteClick = (orgId, notifId) => {
		setRejectingOrgId(orgId);
		setRejectingNotifId(notifId);
		setRejectReason("");
		setRejectModalOpen(true);
	};

	const confirmRejectInvite = async () => {
		if (!rejectingOrgId) return;
		try {
			const res = await organizerService.rejectInvite(rejectingOrgId, rejectReason);
			if (res.data.success) {
				toast.success("Đã từ chối lời mời!");
				handleMarkAsRead(rejectingNotifId);
				setRejectModalOpen(false);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi từ chối lời mời");
		}
	};

	return (
		<div className="w-full bg-white/50 backdrop-blur-sm rounded-2xl p-6 sm:p-8 shadow-[0_2px_20px_rgba(0,0,0,0.04)] border border-gray-100">
			<div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-6">
				<div>
					<h2 className="text-2xl font-black tracking-tight text-gray-900 flex items-center gap-3">
						<Bell className="w-6 h-6 text-[#1F7A54]" />
						Thông báo
					</h2>
					<p className="text-sm text-gray-500 mt-2 font-medium">Các thông báo từ hệ thống và sự kiện bạn quan tâm.</p>
				</div>
				<div className="flex flex-nowrap whitespace-nowrap items-center gap-3">
					<div className="flex p-1 bg-gray-100/80 backdrop-blur-sm rounded-xl shrink-0">
						<button
							onClick={() => {
								setFilterUnread(false);
								setPage(1);
							}}
							className={`text-sm font-bold px-4 py-2 rounded-lg transition-all duration-300 ${
								!filterUnread ? "bg-white text-[#1F7A54] shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
							}`}>
							Tất cả
						</button>
						<button
							onClick={() => {
								setFilterUnread(true);
								setPage(1);
							}}
							className={`text-sm font-bold px-4 py-2 rounded-lg transition-all duration-300 flex items-center gap-2 ${
								filterUnread ? "bg-white text-[#1F7A54] shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
							}`}>
							Chưa đọc
							{unreadCount > 0 && (
								<span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-black">
									{unreadCount > 99 ? "99+" : unreadCount}
								</span>
							)}
						</button>
					</div>

					{unreadCount > 0 && (
						<button
							onClick={handleMarkAllAsRead}
							className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm group">
							<CheckCheck className="w-4 h-4 text-gray-400 group-hover:text-[#1F7A54] transition-colors" /> 
							Đánh dấu tất cả đã đọc
						</button>
					)}
				</div>
			</div>

			{/* Danh sách thông báo */}
			{loading ? (
				<div className="flex justify-center py-20">
					<LoadingSpinner size="lg" />
				</div>
			) : notifications.length === 0 ? (
				<div className="flex flex-col items-center justify-center py-20 px-4 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
					<div className="w-20 h-20 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
						<Bell className="w-10 h-10 text-gray-300" />
					</div>
					<h3 className="text-lg font-bold text-gray-800 mb-1">Chưa có thông báo nào</h3>
					<p className="text-sm text-gray-500 text-center max-w-sm">Khi có sự kiện mới từ nghệ sĩ bạn theo dõi hoặc thông báo hệ thống, chúng sẽ xuất hiện ở đây.</p>
				</div>
			) : (
				<div className="space-y-4">
					{notifications.map((notif) => (
						<div
							key={notif._id}
							className={`relative overflow-hidden bg-white rounded-2xl border p-5 sm:p-6 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 group ${!notif.isRead ? "border-emerald-200 bg-emerald-50/30 shadow-sm" : "border-gray-100"}`}>
							
							{!notif.isRead && (
								<div className="absolute top-0 left-0 w-1.5 h-full bg-[#1F7A54]"></div>
							)}

							<div className="flex justify-between items-start gap-4">
								<div className="flex-1">
									<h3 className={`text-base font-extrabold ${!notif.isRead ? "text-gray-900" : "text-gray-700"}`}>
										{notif.title}
									</h3>
									<p className={`mt-2 text-sm leading-relaxed ${!notif.isRead ? "text-gray-800 font-medium" : "text-gray-500"}`}>
										{notif.content}
									</p>
									{notif.title === "Lời mời tham gia tổ chức" && notif.metadata?.orgId && !notif.isRead && (
										<div className="flex gap-3 mt-4">
											<button 
												onClick={() => handleAcceptInvite(notif.metadata.orgId, notif._id)}
												className="px-4 py-2 bg-[#1F7A54] text-white text-sm font-bold rounded-lg hover:bg-[#155d3e] transition-colors shadow-sm"
											>
												Chấp nhận
											</button>
											<button 
												onClick={() => handleRejectInviteClick(notif.metadata.orgId, notif._id)}
												className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-bold rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
											>
												Từ chối
											</button>
										</div>
									)}
									<p className="text-xs text-gray-400 mt-3 font-semibold tracking-wide">
										{formatDateTime(notif.createdAt)}
									</p>
								</div>
								
								{!notif.isRead && (
									<button
										onClick={() => handleMarkAsRead(notif._id)}
										className="shrink-0 flex items-center justify-center w-10 h-10 text-[#1F7A54] bg-emerald-100/50 hover:bg-[#1F7A54] hover:text-white rounded-full transition-all duration-300 shadow-sm"
										title="Đánh dấu đã đọc">
										<Check className="w-5 h-5" />
									</button>
								)}
							</div>
						</div>
					))}
				</div>
			)}

			{totalPages > 1 && !loading && (
				<div className="flex items-center justify-center gap-3 mt-10">
					<button
						onClick={() => setPage((p) => Math.max(1, p - 1))}
						disabled={page === 1}
						className="p-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40 disabled:hover:bg-white transition-all">
						<ChevronLeft className="w-5 h-5" />
					</button>
					<span className="px-4 py-2 text-sm font-bold text-gray-700 bg-gray-100 rounded-xl">
						{page} / {totalPages}
					</span>
					<button
						onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
						disabled={page === totalPages}
						className="p-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40 disabled:hover:bg-white transition-all">
						<ChevronRight className="w-5 h-5" />
					</button>
				</div>
			)}

			{rejectModalOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
					<div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
						<div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
							<h3 className="text-lg font-bold text-gray-900">Từ chối Lời mời</h3>
							<button onClick={() => setRejectModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
								<X className="w-5 h-5" />
							</button>
						</div>
						<div className="p-6">
							<label className="block text-sm font-medium text-gray-700 mb-2">Lý do từ chối (tùy chọn)</label>
							<textarea
								value={rejectReason}
								onChange={(e) => setRejectReason(e.target.value)}
								className="w-full border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-shadow"
								rows="3"
								placeholder="Nhập lý do để Ban tổ chức biết (ví dụ: Không có thời gian, Nhầm người...)"
							></textarea>
						</div>
						<div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
							<button
								onClick={() => setRejectModalOpen(false)}
								className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
							>
								Hủy
							</button>
							<button
								onClick={confirmRejectInvite}
								className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors shadow-sm"
							>
								Xác nhận từ chối
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default NotificationsContent;
