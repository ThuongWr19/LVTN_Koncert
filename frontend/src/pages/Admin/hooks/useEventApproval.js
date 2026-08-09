import { useState, useEffect } from "react";
import { adminService } from "../../../services/adminService.js";
import toast from "react-hot-toast";

export const useEventApproval = (defaultTab) => {
	const [events, setEvents] = useState([]);
	const [statusFilter, setStatusFilter] = useState(defaultTab);
	const [timeFilter, setTimeFilter] = useState("");
	const [searchTerm, setSearchTerm] = useState("");
	const [error, setError] = useState(null);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [totalEvents, setTotalEvents] = useState(0);
    const [stats, setStats] = useState({
        total: 0,
        published: 0,
        pending: 0,
        locked: 0,
        cancelled: 0,
        cancelled_pending_refund: 0,
        completed: 0,
        pending_cancellation: 0
    });

	const [rejectModalOpen, setRejectModalOpen] = useState(false);
	const [suspendModalOpen, setSuspendModalOpen] = useState(false);
	const [detailModalOpen, setDetailModalOpen] = useState(false);
	const [cancellationModalOpen, setCancellationModalOpen] = useState(false);
	const [selectedEvent, setSelectedEvent] = useState(null);
	const [cancellationRequestInfo, setCancellationRequestInfo] = useState(null);
	const [rejectReason, setRejectReason] = useState("");
	const [suspendReason, setSuspendReason] = useState("");
	const [actionLoading, setActionLoading] = useState(false);

    const fetchEvents = async () => {
        try {
            setError(null);
            const response = await adminService.getEvents({
                page,
                limit,
                status: statusFilter,
                search: searchTerm,
                timeFilter,
            });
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
                if (response.data.pagination) {
                    setTotalPages(response.data.pagination.totalPages || 1);
                    setTotalEvents(response.data.pagination.total || 0);
                }
                if (response.data.stats) {
                    setStats(response.data.stats);
                }
            } else {
                setEvents([]);
                setError("Dữ liệu trả về không hợp lệ từ server.");
            }
        } catch (err) {
            setEvents([]);
            setError(err.response?.data?.message || "Lỗi khi tải dữ liệu sự kiện từ máy chủ.");
        }
    };

	useEffect(() => {
		fetchEvents();
	}, [page, limit, statusFilter, searchTerm, timeFilter]);

    // Bỏ filter ở client vì backend đã xử lý
	const filteredEvents = events;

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
			setEvents(events.map((e) => (e.id === selectedEvent.id ? { ...e, status: "rejected" } : e)));
            setRejectModalOpen(false);
		} catch (error) {
			console.error("Failed to reject", error);
		} finally {
            setSelectedEvent(null);
            setActionLoading(false);
        }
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
            setSuspendModalOpen(false);
		} catch (error) {
			console.error("Failed to suspend", error);
		} finally {
            setActionLoading(false);
        }
	};

	const handleUnlock = async (event) => {
		try {
			setActionLoading(true);
			await adminService.toggleLockEvent(event.id, false);
			setEvents(events.map((e) => (e.id === event.id ? { ...e, status: "published" } : e)));
			toast.success("Đã mở khóa sự kiện");
		} catch (error) {
			console.error("Failed to unlock", error);
		} finally {
			setActionLoading(false);
		}
	};

	const fetchCancellationRequest = async (eventId) => {
		try {
			const res = await adminService.getEventCancellationRequests();
			if (res.success && res.data?.requests) {
				const req = res.data.requests.find(r => r.eventId?._id === eventId && r.status === "pending");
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
		timeFilter,
		setTimeFilter,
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
		page,
		setPage,
		totalPages,
		totalEvents,
		stats,
		handleApprove,
		handleRejectClick,
		confirmReject,
		handleSuspendClick,
		confirmSuspend,
		handleUnlock,
	};
};
