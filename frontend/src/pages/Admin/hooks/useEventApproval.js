import { useState, useEffect } from "react";
import { adminService } from "../../../services/adminService.js";
import toast from "react-hot-toast";

export const useEventApproval = (defaultTab) => {
	const [events, setEvents] = useState([]);
	const [statusFilter, setStatusFilter] = useState(defaultTab);
	const [searchTerm, setSearchTerm] = useState("");
	const [error, setError] = useState(null);

	const [rejectModalOpen, setRejectModalOpen] = useState(false);
	const [suspendModalOpen, setSuspendModalOpen] = useState(false);
	const [detailModalOpen, setDetailModalOpen] = useState(false);
	const [cancellationModalOpen, setCancellationModalOpen] = useState(false);
	const [selectedEvent, setSelectedEvent] = useState(null);
	const [cancellationRequestInfo, setCancellationRequestInfo] = useState(null);
	const [rejectReason, setRejectReason] = useState("");
	const [suspendReason, setSuspendReason] = useState("");
	const [actionLoading, setActionLoading] = useState(false);

	useEffect(() => {
		const fetchEvents = async () => {
			try {
				setError(null);
				const response = await adminService.getEvents();
				if (response && response.success && response.data) {
					const rawEvents = response.data.events || response.data || [];
					const formattedEvents = Array.isArray(rawEvents)
						? rawEvents.map((e) => ({
								id: e._id,
								banner: e.imageUrl || "https://via.placeholder.com/150",
								name: e.name,
								organizer: e.orgId?.name || "Không xác định",
								creator: e.createdBy?.email || "Không xác định",
								startDate: e.startDate,
								status: e.status || "unknown",
								metrics: e.metrics || { totalTickets: 0, ticketsSold: 0, grossRevenue: 0 },
								raw: e,
							}))
						: [];
					setEvents(formattedEvents);
				} else {
					setEvents([]);
					setError("Dữ liệu trả về không hợp lệ từ server.");
				}
			} catch (err) {
				setEvents([]);
				setError(err.response?.data?.message || "Lỗi khi tải dữ liệu sự kiện từ máy chủ.");
			}
		};
		fetchEvents();
	}, []);

	const filteredEvents = events.filter((ev) => {
		const matchesSearch = ev.name.toLowerCase().includes(searchTerm.toLowerCase()) || ev.organizer.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus = statusFilter === "All" || ev.status.toLowerCase() === statusFilter.toLowerCase();
		return matchesSearch && matchesStatus;
	});

	const handleApprove = async (event) => {
		try {
			await adminService.approveEvent(event.id, true);
			setEvents(events.map((e) => (e.id === event.id ? { ...e, status: "published" } : e)));
		} catch (error) {
			console.error("Failed to approve", error);
		}
	};

	const handleRejectClick = (event) => {
		setSelectedEvent(event);
		setRejectModalOpen(true);
		setRejectReason("");
	};

	const confirmReject = async () => {
		if (!rejectReason.trim()) return;
		try {
			setActionLoading(true);
			await adminService.approveEvent(selectedEvent.id, false, rejectReason);
			setEvents(events.map((e) => (e.id === selectedEvent.id ? { ...e, status: "draft" } : e)));
		} catch (error) {
			console.error("Failed to reject", error);
		}
		setRejectModalOpen(false);
		setSelectedEvent(null);
		setActionLoading(false);
	};

	const handleSuspendClick = (event) => {
		setSelectedEvent(event);
		setSuspendModalOpen(true);
		setSuspendReason("");
	};

	const confirmSuspend = async () => {
		if (!suspendReason.trim()) return;
		try {
			setActionLoading(true);
			await adminService.toggleLockEvent(selectedEvent.id, true, suspendReason);
			setEvents(events.map((e) => (e.id === selectedEvent.id ? { ...e, status: "locked" } : e)));
			if (detailModalOpen) {
				setSelectedEvent((prev) => ({ ...prev, status: "locked", raw: { ...prev.raw, lockedReason: suspendReason } }));
			}
		} catch (error) {
			console.error("Failed to suspend", error);
		}
		setSuspendModalOpen(false);
		setActionLoading(false);
	};

	const handleUnlock = async (event) => {
		try {
			setActionLoading(true);
			await adminService.toggleLockEvent(event.id, false);
			setEvents(events.map((e) => (e.id === event.id ? { ...e, status: "published" } : e)));
			if (detailModalOpen) {
				setSelectedEvent((prev) => ({ ...prev, status: "published" }));
			}
			toast.success("Đã mở khóa sự kiện");
		} catch (error) {
			console.error("Failed to unlock", error);
		} finally {
			setActionLoading(false);
		}
	};

	const handleToggleFeatured = async (event) => {
		try {
			const newStatus = !event.raw?.isFeatured;
			await adminService.toggleEventFeatured(event.id, newStatus);
			setEvents(events.map((e) => (e.id === event.id ? { ...e, raw: { ...e.raw, isFeatured: newStatus } } : e)));
			if (detailModalOpen && selectedEvent?.id === event.id) {
				setSelectedEvent((prev) => ({ ...prev, raw: { ...prev.raw, isFeatured: newStatus } }));
			}
		} catch (error) {
			console.error("Failed to toggle featured", error);
		}
	};

	const fetchCancellationRequest = async (eventId) => {
		try {
			const res = await adminService.getEventCancellationRequests();
			if (res.success && res.data?.requests) {
				const req = res.data.requests.find(r => r.eventId?._id === eventId && r.status === 'pending');
				setCancellationRequestInfo(req || null);
			}
		} catch (error) {
			console.error("Failed to fetch cancellation request", error);
		}
	};

	const handleApproveCancellation = async (eventId) => {
		try {
			setActionLoading(true);
			const res = await adminService.approveEventCancellation(eventId);
			if (res.success) {
				toast.success("Đã duyệt yêu cầu hủy sự kiện");
				setCancellationModalOpen(false);
				setEvents(events.map((e) => (e.id === eventId ? { ...e, status: "cancelled" } : e)));
			}
		} catch (err) {
			toast.error(err.response?.data?.message || "Lỗi duyệt yêu cầu");
		} finally {
			setActionLoading(false);
		}
	};

	const confirmRejectCancellation = async () => {
		if (!rejectReason.trim()) {
			toast.error("Vui lòng nhập lý do từ chối");
			return;
		}
		
		try {
			setActionLoading(true);
			const res = await adminService.rejectEventCancellation(selectedEvent.id, rejectReason);
			if (res.success) {
				toast.success("Đã từ chối yêu cầu hủy sự kiện");
				setCancellationModalOpen(false);
				setRejectModalOpen(false);
				setEvents(events.map((e) => (e.id === selectedEvent.id ? { ...e, status: "published" } : e)));
			}
		} catch (err) {
			toast.error(err.response?.data?.message || "Lỗi từ chối yêu cầu");
		} finally {
			setActionLoading(false);
		}
	};

	return {
		events,
		filteredEvents,
		statusFilter,
		setStatusFilter,
		searchTerm,
		setSearchTerm,
		error,
		rejectModalOpen,
		setRejectModalOpen,
		suspendModalOpen,
		setSuspendModalOpen,
		detailModalOpen,
		setDetailModalOpen,
		selectedEvent,
		setSelectedEvent,
		rejectReason,
		setRejectReason,
		suspendReason,
		setSuspendReason,
		actionLoading,
		cancellationModalOpen,
		setCancellationModalOpen,
		cancellationRequestInfo,
		fetchCancellationRequest,
		handleApproveCancellation,
		confirmRejectCancellation,
		handleApprove,
		handleRejectClick,
		confirmReject,
		handleSuspendClick,
		confirmSuspend,
		handleUnlock,
		handleToggleFeatured,
	};
};
