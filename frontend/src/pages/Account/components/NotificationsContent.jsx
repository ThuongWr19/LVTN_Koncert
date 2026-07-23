import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import notificationService from "../../../services/notificationService";
import organizerService from "../../../services/organizerService";
import ticketService from "../../../services/ticketService";
import { formatDateTime } from "../../../utils/formatters";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import toast from "react-hot-toast";

const NotificationsContent = () => {
	const navigate = useNavigate();
	const [notifications, setNotifications] = useState([]);
	const [loading, setLoading] = useState(true);
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [unreadCount, setUnreadCount] = useState(0);
	const [filterUnread, setFilterUnread] = useState(false);

	const [viewingNotif, setViewingNotif] = useState(null);
	const [showRejectInput, setShowRejectInput] = useState(false);
	const [rejectReason, setRejectReason] = useState("");
	const [isProcessing, setIsProcessing] = useState(false);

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

	const handleDeleteNotification = async (id) => {
		try {
			await notificationService.deleteNotification(id);
			setNotifications((prev) => {
				const notif = prev.find((n) => n._id === id);
				if (notif && !notif.isRead) {
					setUnreadCount((count) => Math.max(0, count - 1));
					window.dispatchEvent(new CustomEvent("notification-read"));
				}
				return prev.filter((n) => n._id !== id);
			});
			toast.success("Đã xoá thông báo");
		} catch (error) {
			console.error("Lỗi xoá thông báo", error);
			toast.error("Không thể xoá thông báo");
		}
	};

	const handleAcceptInvite = async (orgId, notifId) => {
		setIsProcessing(true);
		try {
			const res = await organizerService.acceptInvite(orgId);
			if (res.data.success) {
				toast.success("Chấp nhận lời mời thành công! Hãy đăng nhập lại để cập nhật quyền.");
				if (notifId) {
					handleMarkAsRead(notifId);
					setNotifications((prev) => prev.map((noti) => noti._id === notifId ? { ...noti, metadata: { ...noti.metadata, status: "accepted" } } : noti));
				}
				setViewingNotif(null);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi chấp nhận lời mời");
		} finally {
			setIsProcessing(false);
		}
	};

	const confirmRejectInvite = async (orgId, notifId) => {
		setIsProcessing(true);
		try {
			const res = await organizerService.rejectInvite(orgId, rejectReason);
			if (res.data.success) {
				toast.success("Đã từ chối lời mời!");
				if (notifId) {
					handleMarkAsRead(notifId);
					setNotifications((prev) => prev.map((noti) => noti._id === notifId ? { ...noti, metadata: { ...noti.metadata, status: "rejected" } } : noti));
				}
				setViewingNotif(null);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi từ chối lời mời");
		} finally {
			setIsProcessing(false);
		}
	};

	const handleAcceptTicket = async (transferId, notifId) => {
		setIsProcessing(true);
		try {
			const res = await ticketService.acceptTicketTransfer(transferId);
			if (res.data.success) {
				toast.success(res.data.message);
				if (notifId) {
					handleMarkAsRead(notifId);
					setNotifications((prev) => prev.map((noti) => noti._id === notifId ? { ...noti, metadata: { ...noti.metadata, status: "accepted" } } : noti));
				}
				setViewingNotif(null);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi nhận vé");
		} finally {
			setIsProcessing(false);
		}
	};

	const handleRejectTicket = async (transferId, notifId) => {
		setIsProcessing(true);
		try {
			const res = await ticketService.rejectTicketTransfer(transferId);
			if (res.data.success) {
				toast.success(res.data.message);
				if (notifId) {
					handleMarkAsRead(notifId);
					setNotifications((prev) => prev.map((noti) => noti._id === notifId ? { ...noti, metadata: { ...noti.metadata, status: "rejected" } } : noti));
				}
				setViewingNotif(null);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi từ chối vé");
		} finally {
			setIsProcessing(false);
		}
	};

	if (viewingNotif) {
		return (
			<div className="w-full bg-white/50 backdrop-blur-sm rounded-2xl p-6 sm:p-8 shadow-[0_2px_20px_rgba(0,0,0,0.04)] border border-gray-100">
				<div className="mb-8 flex items-center gap-4 border-b border-gray-100 pb-6">
					<button
						onClick={() => {
							setViewingNotif(null);
							setShowRejectInput(false);
						}}
						className="p-2 bg-white rounded-xl hover:bg-gray-50 border border-gray-200 transition-colors shadow-sm"
					>
						<ChevronLeft className="w-5 h-5 text-gray-700" />
					</button>
					<div>
						<h2 className="text-2xl font-black tracking-tight text-gray-900 flex items-center gap-3">
							Chi tiết thông báo
						</h2>
					</div>
				</div>

				<div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
					<div className="mb-6 flex justify-center">
						<div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
							<Bell className="w-8 h-8 text-[#1F7A54]" />
						</div>
					</div>
					<h4 className="text-xl font-bold text-center text-gray-900 mb-2">{viewingNotif.title}</h4>
					<p className="text-gray-600 text-center mb-8">{viewingNotif.content}</p>

					{viewingNotif.title === "Lời mời tham gia tổ chức" && (
						<div className="bg-gray-50 rounded-xl p-5 mb-6 border border-gray-100">
							<h5 className="text-sm font-bold text-gray-700 mb-2">Thông tin Tổ chức:</h5>
							<p className="text-sm text-gray-600 mb-4">Bạn đã được mời tham gia vào ban tổ chức với tư cách thành viên. Bạn có thể xem hồ sơ tổ chức để biết thêm chi tiết trước khi quyết định.</p>
							<button
								onClick={() => {
									navigate(`/organizers/${viewingNotif.metadata.orgId}`);
								}}
								className="text-[#1F7A54] text-sm font-bold hover:underline flex items-center gap-1"
							>
								Xem hồ sơ tổ chức
							</button>
						</div>
					)}

					{viewingNotif.title === "Lời mời nhận vé tặng" && (
						<div className="bg-gray-50 rounded-xl p-5 mb-6 border border-gray-100">
							<h5 className="text-sm font-bold text-gray-700 mb-2">Lưu ý:</h5>
							<p className="text-sm text-gray-600">Bạn có 48 giờ kể từ lúc nhận được thông báo này để quyết định. Khi bạn chấp nhận, vé sẽ được tự động thêm vào danh sách vé của bạn.</p>
						</div>
					)}

					{showRejectInput ? (
						<div className="mb-6 bg-red-50/50 p-5 rounded-xl border border-red-100 animate-in fade-in slide-in-from-top-2">
							<label className="block text-sm font-bold text-red-800 mb-2">Lý do từ chối (tùy chọn)</label>
							<textarea
								value={rejectReason}
								onChange={(e) => setRejectReason(e.target.value)}
								className="w-full border border-red-200 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-shadow bg-white"
								rows="3"
								placeholder="Nhập lý do (ví dụ: Không có thời gian, Nhầm người...)"
							></textarea>
							<div className="flex justify-end gap-3 mt-4">
								<button
									onClick={() => setShowRejectInput(false)}
									disabled={isProcessing}
									className="px-4 py-2.5 text-sm font-bold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50"
								>
									Hủy
								</button>
								<button
									onClick={() => {
										if (viewingNotif.title === "Lời mời tham gia tổ chức") {
											confirmRejectInvite(viewingNotif.metadata.orgId, viewingNotif._id);
										} else {
											handleRejectTicket(viewingNotif.metadata.transferId, viewingNotif._id);
										}
									}}
									disabled={isProcessing}
									className="px-5 py-2.5 text-sm font-bold text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
								>
									{isProcessing && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>}
									Xác nhận từ chối
								</button>
							</div>
						</div>
					) : viewingNotif.metadata?.status ? (
						<div className="flex justify-center mt-6">
							<span className={`px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm ${viewingNotif.metadata.status === 'accepted' ? 'bg-emerald-100 text-[#1F7A54] border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-100'}`}>
								{viewingNotif.metadata.status === 'accepted' ? 'Đã chấp nhận' : 'Đã từ chối'}
							</span>
						</div>
					) : (
						<div className="flex justify-center gap-4">
							<button
								onClick={() => setShowRejectInput(true)}
								disabled={isProcessing}
								className="px-6 py-3 text-sm font-bold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50"
							>
								Từ chối
							</button>
							<button
								onClick={() => {
									if (viewingNotif.title === "Lời mời tham gia tổ chức") {
										handleAcceptInvite(viewingNotif.metadata.orgId, viewingNotif._id);
									} else {
										handleAcceptTicket(viewingNotif.metadata.transferId, viewingNotif._id);
									}
								}}
								disabled={isProcessing}
								className="px-6 py-3 text-sm font-bold text-white bg-[#1F7A54] rounded-xl hover:bg-[#155d3e] transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
							>
								{isProcessing && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>}
								{viewingNotif.title === "Lời mời tham gia tổ chức" ? "Chấp nhận tham gia" : "Chấp nhận nhận"}
							</button>
						</div>
					)}
				</div>
			</div>
		);
	}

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
							className={`text-sm font-bold px-4 py-2 rounded-lg transition-all duration-300 ${!filterUnread ? "bg-white text-[#1F7A54] shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
								}`}>
							Tất cả
						</button>
						<button
							onClick={() => {
								setFilterUnread(true);
								setPage(1);
							}}
							className={`text-sm font-bold px-4 py-2 rounded-lg transition-all duration-300 flex items-center gap-2 ${filterUnread ? "bg-white text-[#1F7A54] shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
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
									{(notif.title === "Lời mời tham gia tổ chức" && notif.metadata?.orgId) || (notif.title === "Lời mời nhận vé tặng" && notif.metadata?.transferId) ? (
										<div className="flex gap-3 mt-4">
											<button
												onClick={() => {
													setViewingNotif(notif);
													setShowRejectInput(false);
													setRejectReason("");
													if (!notif.isRead) {
														handleMarkAsRead(notif._id);
													}
												}}
												className="px-4 py-2 bg-[#1F7A54] text-white text-sm font-bold rounded-lg hover:bg-[#155d3e] transition-colors shadow-sm flex items-center gap-2"
											>
												{notif.title === "Lời mời tham gia tổ chức" ? "Xem chi tiết lời mời" : "Xem chi tiết vé tặng"}
											</button>
										</div>
									) : null}
									<p className="text-xs text-gray-400 mt-3 font-semibold tracking-wide">
										{formatDateTime(notif.createdAt)}
									</p>
								</div>

								<div className="flex flex-col gap-2 shrink-0">
									{!notif.isRead && (
										<button
											onClick={() => handleMarkAsRead(notif._id)}
											className="shrink-0 flex items-center justify-center w-10 h-10 text-[#1F7A54] bg-emerald-100/50 hover:bg-[#1F7A54] hover:text-white rounded-full transition-all duration-300 shadow-sm"
											title="Đánh dấu đã đọc">
											<Check className="w-5 h-5" />
										</button>
									)}
									<button
										onClick={() => handleDeleteNotification(notif._id)}
										className="shrink-0 flex items-center justify-center w-10 h-10 text-red-500 bg-red-50 hover:bg-red-500 hover:text-white rounded-full transition-all duration-300 shadow-sm"
										title="Xoá thông báo">
										<X className="w-5 h-5" />
									</button>
								</div>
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


		</div>
	);
};

export default NotificationsContent;
