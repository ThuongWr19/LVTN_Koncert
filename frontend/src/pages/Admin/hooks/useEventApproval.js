import { useState, useEffect } from "react";
import { adminService } from "../../../services/adminService.js";

export const useEventApproval = (defaultTab) => {
	// 1. Quản lý State dữ liệu
	const [events, setEvents] = useState([]);
	const [statusFilter, setStatusFilter] = useState(defaultTab);
	const [searchTerm, setSearchTerm] = useState("");
	const [error, setError] = useState(null);

	// 2. Quản lý State Modal
	const [rejectModalOpen, setRejectModalOpen] = useState(false);
	const [suspendModalOpen, setSuspendModalOpen] = useState(false);
	const [detailModalOpen, setDetailModalOpen] = useState(false);
	const [selectedEvent, setSelectedEvent] = useState(null);
	const [rejectReason, setRejectReason] = useState("");
	const [suspendReason, setSuspendReason] = useState("");

	// 3. Logic Gọi API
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

	// 4. Logic Lọc dữ liệu
	const filteredEvents = events.filter((ev) => {
		const matchesSearch = ev.name.toLowerCase().includes(searchTerm.toLowerCase()) || ev.organizer.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus = statusFilter === "All" || ev.status.toLowerCase() === statusFilter.toLowerCase();
		return matchesSearch && matchesStatus;
	});

	// 5. Các hàm hành động (Actions)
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
			await adminService.approveEvent(selectedEvent.id, false, rejectReason);
			setEvents(events.map((e) => (e.id === selectedEvent.id ? { ...e, status: "draft" } : e)));
		} catch (error) {
			console.error("Failed to reject", error);
		}
		setRejectModalOpen(false);
		setSelectedEvent(null);
	};

	const handleSuspendClick = (event) => {
		setSelectedEvent(event);
		setSuspendModalOpen(true);
		setSuspendReason("");
	};

	const confirmSuspend = async () => {
		if (!suspendReason.trim()) return;
		try {
			await adminService.toggleLockEvent(selectedEvent.id, true, suspendReason);
			setEvents(events.map((e) => (e.id === selectedEvent.id ? { ...e, status: "locked" } : e)));
			if (detailModalOpen) {
				setSelectedEvent((prev) => ({ ...prev, status: "locked", raw: { ...prev.raw, lockedReason: suspendReason } }));
			} else {
				setSuspendModalOpen(false);
				setSelectedEvent(null);
			}
		} catch (error) {
			console.error("Failed to suspend", error);
		}
		setSuspendModalOpen(false);
	};

	const handleUnlock = async (event) => {
		try {
			await adminService.toggleLockEvent(event.id, false);
			setEvents(events.map((e) => (e.id === event.id ? { ...e, status: "published" } : e)));
			if (detailModalOpen) {
				setSelectedEvent((prev) => ({ ...prev, status: "published" }));
			}
		} catch (error) {
			console.error("Failed to unlock", error);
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

	// 6. Trả dữ liệu ra cho Giao diện sử dụng
	return {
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
		handleApprove,
		handleRejectClick,
		confirmReject,
		handleSuspendClick,
		confirmSuspend,
		handleUnlock,
		handleToggleFeatured,
	};
};
