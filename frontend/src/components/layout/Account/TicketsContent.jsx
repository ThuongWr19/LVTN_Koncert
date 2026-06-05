import { useState, useEffect, useCallback } from "react";
import { Ticket, CalendarDays, MapPin, Clock, QrCode, Send, XCircle } from "lucide-react";
import ticketService from "../../../services/ticketService";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import Modal from "../../common/Modal";

const TicketsContent = () => {
	const [tickets, setTickets] = useState([]);
	const [loading, setLoading] = useState(true);

	const { user } = useSelector((state) => state.auth);

	const [selectedTicketId, setSelectedTicketId] = useState(null);
	const [isProcessing, setIsProcessing] = useState(false);

	const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
	const [cancelReason, setCancelReason] = useState("");

	const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
	const [giftEmail, setGiftEmail] = useState("");

	const [isConfirmCloseModalOpen, setIsConfirmCloseModalOpen] = useState(false);

	const fetchTickets = useCallback(async () => {
		try {
			const response = await ticketService.getMyTickets();
			if (response.data.success) setTickets(response.data.data);
		} catch (error) {
			console.error("Lỗi lấy vé:", error);
			toast.error("Không thể tải danh sách vé.");
		}
	}, []);

	useEffect(() => {
		let isMounted = true;

		const initFetch = async () => {
			try {
				const response = await ticketService.getMyTickets();
				if (isMounted && response.data.success) setTickets(response.data.data);
			} catch (error) {
				console.error("Lỗi lấy vé:", error);
				if (isMounted) toast.error("Không thể tải danh sách vé.");
			} finally {
				if (isMounted) setLoading(false);
			}
		};

		initFetch();

		return () => {
			isMounted = false;
		};
	}, []);

	const openCancelModal = (ticketId) => {
		if (selectedTicketId !== ticketId) setCancelReason("");
		setSelectedTicketId(ticketId);
		setIsCancelModalOpen(true);
	};

	const openGiftModal = (ticketId) => {
		setSelectedTicketId(ticketId);
		setGiftEmail("");
		setIsGiftModalOpen(true);
	};

	const closeModals = () => {
		if (isCancelModalOpen && cancelReason.trim() !== "") {
			setIsConfirmCloseModalOpen(true);
			return;
		}
		executeClose();
	};

	const executeClose = () => {
		setIsConfirmCloseModalOpen(false);
		setIsCancelModalOpen(false);
		setIsGiftModalOpen(false);
		setGiftEmail("");
	};

	const confirmCancelTicket = async () => {
		setIsProcessing(true);
		try {
			const reason = cancelReason.trim() !== "" ? cancelReason : "Khách hàng đổi ý";
			const response = await ticketService.cancelTicket(selectedTicketId, reason);
			if (response.data.success) {
				toast.success(response.data.message);
				fetchTickets();

				setCancelReason("");
				setSelectedTicketId(null);
				setIsCancelModalOpen(false);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Không thể hủy vé.");
		} finally {
			setIsProcessing(false);
		}
	};

	const confirmGiftTicket = async () => {
		if (!giftEmail || !giftEmail.includes("@")) return toast.error("Vui lòng nhập địa chỉ email hợp lệ");

		setIsProcessing(true);
		try {
			const response = await ticketService.giftTicket(selectedTicketId, giftEmail);
			if (response.data.success) {
				toast.success("Đã gửi lời mời tặng vé!");
				fetchTickets();

				setGiftEmail("");
				setSelectedTicketId(null);
				setIsGiftModalOpen(false);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi tặng vé.");
		} finally {
			setIsProcessing(false);
		}
	};

	const showQR = async (ticketId) => {
		try {
			const res = await ticketService.getTicketDetail(ticketId);
			if (res.data.success) window.open(res.data.data.qrCodeUrl, "_blank");
		} catch (error) {
			toast.error(error.response?.data?.message || "Không thể lấy mã QR.");
		}
	};

	const formatDate = (isoString) => {
		if (!isoString) return { day: "--/--/----", time: "--:--" };
		const date = new Date(isoString);
		return {
			day: date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }),
			time: date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
		};
	};

	const renderBarcode = () => (
		<div className="flex h-12 w-full justify-center items-center gap-0.5 opacity-80 overflow-hidden">
			{Array.from({ length: 45 }).map((_, i) => (
				<div
					key={i}
					className={`bg-gray-800 h-full ${Math.random() > 0.6 ? "w-0.75" : "w-px"}`}></div>
			))}
		</div>
	);

	return <div>TicketsContent</div>;
};

export default TicketsContent;
