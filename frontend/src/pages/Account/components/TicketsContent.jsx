import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
    Ticket,
    CalendarDays,
    MapPin,
    QrCode,
    Send,
    XCircle,
    AlertTriangle,
    Gift,
    Info,
    LayoutGrid,
    TableIcon,
    Search,
    Loader2Icon,
    ChevronLeft,
    Store,
    RotateCcw,
    Download,
    ChevronRight,
} from "lucide-react";
import ticketService from "../../../services/ticketService";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import Modal from "../../../components/common/Modal";
import { QRCodeSVG } from "qrcode.react";
import { authenticator } from "@otplib/preset-browser";
import { formatCurrency, formatDateTime } from "../../../utils/formatters";

const TicketsContent = () => {
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);

    const { user } = useSelector((state) => state.auth);

    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all"); // 'all', 'active', 'checked_in', 'cancelled', 'transfer', 'transferred'
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [viewMode, setViewMode] = useState("card");

    const [selectedTicketId, setSelectedTicketId] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
    const [giftEmail, setGiftEmail] = useState("");

    const [isConfirmCloseModalOpen, setIsConfirmCloseModalOpen] = useState(false);

    const [isQrModalOpen, setIsQrModalOpen] = useState(false);
    const [qrCodeUrl, setQrCodeUrl] = useState("");
    const [qrTicketDetail, setQrTicketDetail] = useState(null);
    const [showTotpQr, setShowTotpQr] = useState(false);
    const [totpCode, setTotpCode] = useState("");
    const [totpProgress, setTotpProgress] = useState(30);

    const [isResaleModalOpen, setIsResaleModalOpen] = useState(false);
    const [resalePrice, setResalePrice] = useState("");
    const [feeInfo, setFeeInfo] = useState({ fee: 0, sellerAmount: 0 });
    const [isCalculatingFee, setIsCalculatingFee] = useState(false);

    const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);

    const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
    const [disputeEventId, setDisputeEventId] = useState(null);
    const [disputeReason, setDisputeReason] = useState("");
    const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);

    const fetchTicketsDataOnly = useCallback(async () => {
        try {
            const params = {
                search: debouncedSearch || undefined,
                status: statusFilter !== "all" ? statusFilter : undefined,
                page: currentPage,
                limit: 6,
            };
            const response = await ticketService.getMyTickets(params);
            if (response.data.success) {
                setTickets(response.data.data);
                if (response.data.pagination) {
                    setTotalPages(response.data.pagination.totalPages || 1);
                }
            }
        } catch (error) {
            console.error("Lỗi làm mới vé ngầm:", error);
        }
    }, [debouncedSearch, statusFilter, currentPage]);

    useEffect(() => {
        let interval;
        if (showTotpQr && qrTicketDetail?.totpSecret) {
            const generateCode = () => {
                try {
                    const code = authenticator.generate(qrTicketDetail.totpSecret);
                    setTotpCode(`${qrTicketDetail.ticketCode}:${code}`);
                } catch (e) {
                    console.error("Lỗi tạo TOTP:", e);
                    setTotpCode(qrTicketDetail.ticketCode); // Fallback
                }
            };

            generateCode();
            interval = setInterval(() => {
                const epoch = Math.floor(Date.now() / 1000);
                const step = 30;
                const remaining = step - (epoch % step);
                setTotpProgress(remaining);

                if (remaining === step) {
                    generateCode();
                }
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [showTotpQr, qrTicketDetail]);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setCurrentPage(1);
        }, 500);
        return () => {
            clearTimeout(handler);
        };
    }, [searchTerm]);

    useEffect(() => {
        let isMounted = true;

        const loadData = async () => {
            setTimeout(() => {
                if (isMounted) setLoading(true);
            }, 0);

            try {
                const params = {
                    search: debouncedSearch || undefined,
                    status: statusFilter !== "all" ? statusFilter : undefined,
                    page: currentPage,
                    limit: 6,
                };
                const response = await ticketService.getMyTickets(params);
                if (isMounted && response.data.success) {
                    setTickets(response.data.data);
                    if (response.data.pagination) setTotalPages(response.data.pagination.totalPages || 1);
                }
            } catch (error) {
                console.error("Lỗi lấy vé:", error);
                toast.error("Không thể tải danh sách vé.");
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadData();

        return () => {
            isMounted = false;
        };
    }, [debouncedSearch, statusFilter, currentPage]);

    useEffect(() => {
        if (!resalePrice || isNaN(resalePrice) || resalePrice <= 0) {
            setFeeInfo({ fee: 0, sellerAmount: 0 });
            return;
        }
        const delay = setTimeout(async () => {
            setIsCalculatingFee(true);
            try {
                const response = await ticketService.estimateResaleFee(resalePrice);
                if (response.data?.success)
                    setFeeInfo({
                        fee: response.data.data.platformFeeAmount,
                        sellerAmount: response.data.data.sellerAmount,
                    });
            } catch (error) {
                console.error("Lỗi tính phí:", error);
                toast.error("Không thể tính phí.");
            } finally {
                setIsCalculatingFee(false);
            }
        }, 500);
        return () => clearTimeout(delay);
    }, [resalePrice]);

    const getGroupedTickets = () => {
        return tickets.reduce((acc, ticket) => {
            const eventName = ticket.event?.name || "Sự kiện không xác định";
            if (!acc[eventName]) {
                acc[eventName] = { eventInfo: ticket.event, ticketsList: [] };
            }
            acc[eventName].ticketsList.push(ticket);
            return acc;
        }, {});
    };

    const openGiftModal = (ticketId) => {
        setSelectedTicketId(ticketId);
        setGiftEmail("");
        setIsGiftModalOpen(true);
    };

    const openResaleModal = (ticketId) => {
        setSelectedTicketId(ticketId);
        setIsResaleModalOpen(true);
        setResalePrice("");
        setFeeInfo({ fee: 0, sellerAmount: 0 });
    };

    const selectedTicket = useMemo(() => {
        if (!selectedTicketId) return null;
        for (const ticket of tickets) {
            if (ticket._id === selectedTicketId) return ticket;
        }
        return null;
    }, [tickets, selectedTicketId]);

    const maxAllowedPrice = useMemo(() => {
        if (!selectedTicket) return 0;
        const purchasePrice = selectedTicket.purchasePrice || selectedTicket.ticketType?.price || 0;
        return Math.floor(purchasePrice * 1.1);
    }, [selectedTicket]);

    const openRevokeModal = (ticketId) => {
        setSelectedTicketId(ticketId);
        setIsRevokeModalOpen(true);
    };

    const openDisputeModal = (eventId) => {
        setDisputeEventId(eventId);
        setDisputeReason("");
        setIsDisputeModalOpen(true);
    };

    const handleCreateDispute = async () => {
        if (!disputeReason.trim()) return toast.error("Vui lòng nhập lý do khiếu nại");
        try {
            setIsSubmittingDispute(true);
            const res = await ticketService.createDispute(disputeEventId, disputeReason);
            if (res.data?.success || res.success) {
                toast.success("Đã gửi khiếu nại thành công. Admin sẽ xem xét và phản hồi.");
                setIsDisputeModalOpen(false);
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Lỗi khi gửi khiếu nại");
        } finally {
            setIsSubmittingDispute(false);
        }
    };

    const closeModals = () => {
        const hasGiftDraft = isGiftModalOpen && giftEmail.trim() !== "";

        if (hasGiftDraft) {
            setIsConfirmCloseModalOpen(true);
            return;
        }

        executeClose();
    };

    const executeClose = () => {
        setIsConfirmCloseModalOpen(false);
        setIsGiftModalOpen(false);
        setIsQrModalOpen(false);
        setGiftEmail("");
        setIsResaleModalOpen(false);
        setShowTotpQr(false);
        setTotpCode("");
    };

    const confirmGiftTicket = async () => {
        if (!giftEmail || !giftEmail.includes("@")) return toast.error("Vui lòng nhập địa chỉ email hợp lệ");

        setIsProcessing(true);
        try {
            const response = await ticketService.giftTicket(selectedTicketId, giftEmail);
            if (response.data.success) {
                toast.success("Đã gửi lời mời tặng vé!");
                fetchTicketsDataOnly();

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

    const isResellingRef = useRef(false);

    const confirmResaleTicket = async () => {
        if (isResellingRef.current) return;
        if (!resalePrice || resalePrice <= 0) return toast.error("Vui lòng nhập giá bán hợp lệ.");

        isResellingRef.current = true;
        setIsProcessing(true);
        try {
            const response = await ticketService.listTicketForResale(selectedTicketId, resalePrice);
            if (response.data.success) {
                toast.success("Đăng bán vé thành công!");
                fetchTicketsDataOnly();
                setIsResaleModalOpen(false);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi đăng bán vé.");
        } finally {
            setIsProcessing(false);
            isResellingRef.current = false;
        }
    };

    const confirmRevokeTransfer = async () => {
        setIsProcessing(true);
        try {
            const response = await ticketService.revokeTransfer(selectedTicketId);
            if (response.data.success) {
                toast.success("Thu hồi vé thành công!");
                fetchTicketsDataOnly();
                setIsRevokeModalOpen(false);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể thu hồi vé lúc này.");
        } finally {
            setIsProcessing(false);
        }
    };

    const showQR = async (ticketId) => {
        setIsProcessing(true);
        try {
            const res = await ticketService.getTicketDetail(ticketId);
            if (res.data.success) {
                setQrCodeUrl(res.data.data.qrCodeUrl);
                setQrTicketDetail(res.data.data);
                setShowTotpQr(false);
                setTotpCode("");
                setIsQrModalOpen(true);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể lấy mã QR.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDownloadPdf = async (ticket) => {
        setIsProcessing(true);
        try {
            const res = await ticketService.exportTicketPdf(ticket._id);
            const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `Ticket_${ticket.ticketCode || ticket._id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
            toast.success("Tải vé PDF thành công!");
        } catch (error) {
            console.error(error);
            toast.error("Không thể tải PDF. Vui lòng thử lại sau.");
        } finally {
            setIsProcessing(false);
        }
    };

    // const renderBarcode = () => (
    //     <div className="flex h-12 w-full justify-center items-center gap-0.5 opacity-80 overflow-hidden">
    //         {Array.from({ length: 45 }).map((_, i) => (
    //             <div key={i} className={`bg-gray-800 h-full ${Math.random() > 0.6 ? "w-0.75" : "w-px"}`}></div>
    //         ))}
    //     </div>
    // );

    // const handleTestBuyTicket = async () => {
    // 	try {
    // 		const payload = {
    // 			eventId: "6a1f0af29667d653f0b95eb7",
    // 			ticketTypeId: "6a1f0c609667d653f0b95eb8",
    // 			seat: "Ghế VIP - Hàng A",
    // 		};
    // 		const res = await ticketService.mockBuyTicket(payload);
    // 		if (res.data.success) {
    // 			toast.success("Đã tạo thành công 1 vé giả lập!");
    // 			fetchTicketsDataOnly();
    // 		}
    // 	} catch (error) {
    // 		toast.error("Lỗi tạo vé: " + error.response?.data?.message);
    // 	}
    // };

    const groupedTickets = getGroupedTickets();
    const hasNoTickets = Object.keys(groupedTickets).length === 0;

    return (
        <div className="w-full relative">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-lg uppercase font-black tracking-wider text-gray-800">Danh sách vé của tôi</h2>
                    <p className="text-base text-gray-700 mt-1">Quản lý những tấm vé bạn đã đặt mua trên Koncert</p>
                </div>
                <div className="flex items-center gap-1 bg-gray-200 p-1 rounded-xl self-start sm:self-auto">
                    <button
                        onClick={() => setViewMode("card")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === "card" ? "bg-white text-[#1F7A54] shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
                    >
                        <LayoutGrid /> Thẻ vé
                    </button>
                    <button
                        onClick={() => setViewMode("table")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === "table" ? "bg-white text-[#1F7A54] shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
                    >
                        <TableIcon /> Dạng bảng
                    </button>
                </div>
            </div>
            <div className="mb-6 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between w-full">
                <div className="relative max-w-md w-2/4">
                    <Search className="w-4 h-4 text-gray-400 absolute left-4 top-3.5" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Tìm kiếm mã vé, tên sự kiện, khu vực..."
                        className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1F7A54] focus:ring-1 focus:ring-[#1F7A54] transition-all shadow-sm"
                    />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 w-2/4 lg:w-auto pb-1 lg:pb-0">
                    {[
                        { key: "all", label: "Tất cả" },
                        { key: "active", label: "Hợp lệ" },
                        { key: "listed", label: "Đang đăng bán" },
                        { key: "checked_in", label: "Đã dùng" },
                        { key: "transferred", label: "Đang tặng" },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => {
                                setStatusFilter(tab.key);
                                setCurrentPage(1);
                            }}
                            className={`text-xs font-bold px-3 py-2 rounded-xl transition-all border ${statusFilter === tab.key ? "bg-[#1F7A54] border-[#1F7A54] text-white" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>
            {/* <button
				onClick={handleTestBuyTicket}
				className="bg-blue-600 text-white px-4 py-2 my-10 rounded-lg font-bold shadow-md hover:bg-blue-700">
				Tạo vé test
			</button> */}
            {loading ? (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    {[1, 2].map((i) => (
                        <div
                            key={i}
                            className="bg-gray-500 rounded-3xl h-30 animate-pulse border border-gray-100 shadow-sm flex justify-center items-center"
                        >
                            <Loader2Icon className="text-white w-10 h-10 animate-spin" />
                        </div>
                    ))}
                </div>
            ) : hasNoTickets ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 flex flex-col items-center justify-center text-center shadow-sm min-h-75">
                    <div className="w-14 h-14 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                        <Ticket className="w-7 h-7 text-gray-300" />
                    </div>
                    <h3 className="text-sm font-bold text-gray-900 mb-1">Không tìm thấy vé dữ liệu</h3>
                    <p className="text-xs text-gray-500 max-w-xs">
                        Hệ thống không tìm thấy tấm vé nào phù hợp với điều kiện lọc hiện tại của bạn.
                    </p>
                </div>
            ) : (
                <div className="space-y-10">
                    {Object.entries(groupedTickets).map(([eventName, group]) => {
                        const dateTimeStr = formatDateTime(group.eventInfo?.startDate);
                        const day = dateTimeStr !== "N/A" ? dateTimeStr.split(" ")[0] : "N/A";
                        const time = dateTimeStr !== "N/A" ? dateTimeStr.split(" ")[1] : "";
                        return (
                            <div key={eventName} className="space-y-4 border-l-4 border-[#1F7A54] pl-4">
                                <div className="mb-2 flex flex-col md:flex-row md:items-center justify-between gap-2">
                                    <div>
                                        <h3 className="text-base font-bold text-gray-900 uppercase tracking-tight">
                                            {eventName}
                                        </h3>
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mt-0.5">
                                            <span className="flex items-center gap-1">
                                                <MapPin className="w-3.5 h-3.5" />
                                                {group.eventInfo?.venue}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <CalendarDays className="w-3.5 h-3.5" />
                                                {day} lúc {time}
                                            </span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => openDisputeModal(group.eventInfo?._id)}
                                        className="text-xs font-bold px-3 py-1.5 bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 rounded-lg transition-colors w-fit"
                                    >
                                        Khiếu nại sự kiện
                                    </button>
                                </div>
                                {viewMode === "card" && (
                                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-3 gap-5">
                                        {group.ticketsList.map((ticket) => {
                                            const isActive = ticket.status === "active";
                                            const isEventEnded = ticket.event?.endDate ? new Date(ticket.event.endDate) < new Date() : false;
                                            return (
                                                <div
                                                    key={ticket._id}
                                                    className={`w-full z-10 bg-[#1F7A54] rounded-[1.25rem] p-2 shadow-sm transition-transform hover:-translate-y-1 ${!isActive && "opacity-80 grayscale-40"}`}
                                                >
                                                    <div className="bg-white rounded-xl px-4 py-4 h-full flex flex-col justify-between">
                                                        <div className="flex items-center justify-center text-center">
                                                            <div className="">
                                                                <h4
                                                                    className="font-semibold text-gray-800 text-sm md:text-base max-w-50 truncate"
                                                                    title={ticket.event?.name}
                                                                >
                                                                    {ticket.event?.name}
                                                                </h4>
                                                                <span className="text-[10px] text-gray-500 block mt-1">
                                                                    Khách:{" "}
                                                                    <span className="font-medium text-gray-700">
                                                                        {user?.full_name}
                                                                    </span>
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="relative border-b-2 border-dashed border-gray-400 my-4 -mx-4">
                                                            <div className="absolute rounded-full w-5 h-5 bg-[#1F7A54] -mt-2.5 -left-1.5"></div>
                                                            <div className="absolute rounded-full w-5 h-5 bg-[#1F7A54] -mt-2.5 -right-1.5"></div>
                                                        </div>

                                                        <div className="flex flex-wrap items-center justify-between gap-y-2 text-[11px] px-1 pb-2">
                                                            <div className="flex flex-col">
                                                                <span className="text-gray-400 mb-0.5">Hạng vé</span>
                                                                <div className="font-bold text-gray-800">
                                                                    {ticket.ticketType?.name || "Standard"}
                                                                </div>
                                                            </div>
                                                            <div className="flex flex-col items-end">
                                                                <span className="text-gray-400 mb-0.5">Ghế/Khu</span>
                                                                <div className="font-bold text-gray-800">
                                                                    {ticket.seat || "Tự do"}
                                                                </div>
                                                            </div>
                                                            <div className="flex flex-col items-start">
                                                                <span className="text-gray-400 mb-0.5">Mã vé</span>
                                                                <div className="font-bold text-[#1F7A54] tracking-wider">
                                                                    {ticket.ticketCode}
                                                                </div>
                                                            </div>
                                                            <span
                                                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${isActive ? "bg-emerald-300 text-[#063823]" : "bg-gray-400 text-gray-100"}`}
                                                            >
                                                                {ticket.status === "active"
                                                                    ? "Hợp lệ"
                                                                    : ticket.status === "transferred"
                                                                      ? "Đang tặng"
                                                                      : ticket.status === "listed"
                                                                        ? "Đang đăng bán"
                                                                        : "Đã dùng"}
                                                            </span>
                                                        </div>

                                                        {/* <div className="flex flex-col py-3 justify-center">
                                                            {renderBarcode()}
                                                        </div> */}

                                                        {isActive && !isEventEnded && (
                                                            <div className="flex gap-2 mt-1">
                                                                <button
                                                                    onClick={() => showQR(ticket._id)}
                                                                    className="flex-1 bg-gray-900 hover:bg-black text-white font-bold py-1.5 rounded-lg text-[11px] transition-colors flex items-center justify-center gap-1 shadow-sm"
                                                                >
                                                                    <QrCode className="w-3.5 h-3.5" /> QR
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDownloadPdf(ticket)}
                                                                    disabled={isProcessing}
                                                                    className="flex-1 bg-[#1F7A54] hover:bg-[#165a3d] text-white font-bold py-1.5 rounded-lg text-[11px] transition-colors flex items-center justify-center gap-1 shadow-sm disabled:opacity-70"
                                                                >
                                                                    <Download className="w-3.5 h-3.5" /> PDF
                                                                </button>
                                                                <button
                                                                    onClick={() => openGiftModal(ticket._id)}
                                                                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold py-1.5 px-3 rounded-lg transition-colors flex items-center justify-center shadow-sm"
                                                                    title="Tặng vé"
                                                                >
                                                                    <Send className="w-3.5 h-3.5" />
                                                                </button>
                                                                <button
                                                                    onClick={() => openResaleModal(ticket._id)}
                                                                    className="bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold py-1.5 px-3 rounded-lg transition-colors flex items-center justify-center shadow-sm"
                                                                    title="Đăng bán lại"
                                                                >
                                                                    <Store className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        )}
                                                        {["pending", "transferred", "listed"].includes(ticket.status) && !isEventEnded ? (
                                                            <button
                                                                onClick={() => openRevokeModal(ticket._id)}
                                                                className="w-full mt-2 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs font-bold hover:bg-red-200"
                                                            >
                                                                Thu hồi vé
                                                            </button>
                                                        ) : null}
                                                        {isEventEnded && (
                                                            <div className="w-full mt-2 py-1.5 bg-gray-100 text-gray-500 rounded-lg text-xs font-bold text-center">
                                                                Sự kiện đã kết thúc
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {viewMode === "table" && (
                                    <div className="overflow-x-auto bg-white rounded-xl border border-gray-400 shadow-sm max-w-5xl">
                                        <table className="w-full text-sm text-left text-gray-800">
                                            <thead className="text-xs text-gray-700 uppercase bg-gray-200 border-b border-gray-400 font-bold">
                                                <tr>
                                                    <th className="px-6 py-3.5">Mã vé</th>
                                                    <th className="px-6 py-3.5">Hạng vé</th>
                                                    <th className="px-6 py-3.5">Ghế / Khu vực</th>
                                                    <th className="px-6 py-3.5">Trạng thái</th>
                                                    <th className="px-6 py-3.5 text-right">Thao tác</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {group.ticketsList.map((ticket) => {
                                                    const isActive = ticket.status === "active";
                                                    const isEventEnded = ticket.event?.endDate ? new Date(ticket.event.endDate) < new Date() : false;
                                                    return (
                                                        <tr
                                                            key={ticket._id}
                                                            className="hover:bg-gray-50 transition-colors text-xs"
                                                        >
                                                            <td className="px-6 py-4 font-mono text-[#1F7A54]">
                                                                {ticket.ticketCode}
                                                            </td>
                                                            <td className="px-6 py-4 font-medium text-xs text-gray-900">
                                                                {ticket.ticketType?.name || "Standard"}
                                                            </td>
                                                            <td className="px-6 py-4 text-xs">
                                                                {ticket.seat || "Tự do"}
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <span
                                                                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${isActive ? "bg-emerald-100 text-[#1F7A54]" : "bg-gray-200 text-gray-500"}`}
                                                                >
                                                                    {ticket.status === "active"
                                                                        ? "Hợp lệ"
                                                                        : ticket.status === "transferred"
                                                                          ? "Đang tặng"
                                                                          : ticket.status === "listed"
                                                                            ? "Đang đăng bán"
                                                                            : "Đã dùng"}
                                                                </span>
                                                            </td>
                                                            <td className="px-6 py-4 text-right">
                                                                {isActive && !isEventEnded && (
                                                                    <div className="flex justify-end gap-2">
                                                                        <button
                                                                            onClick={() => showQR(ticket._id)}
                                                                            className="p-1.5 text-gray-700 hover:text-black bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                                                                            title="Xem chi tiết vé"
                                                                        >
                                                                            <QrCode className="w-4 h-4" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleDownloadPdf(ticket)}
                                                                            disabled={isProcessing}
                                                                            className="p-1.5 text-[#1F7A54] hover:text-[#165a3d] bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors disabled:opacity-70"
                                                                            title="Tải vé PDF"
                                                                        >
                                                                            <Download className="w-4 h-4" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => openGiftModal(ticket._id)}
                                                                            className="p-1.5 text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                                                                            title="Tặng bạn bè"
                                                                        >
                                                                            <Send className="w-4 h-4" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => openResaleModal(ticket._id)}
                                                                            className="bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold py-1.5 px-3 rounded-lg transition-colors flex items-center justify-center shadow-sm"
                                                                            title="Đăng bán lại"
                                                                        >
                                                                            <Store className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    </div>
                                                                )}
                                                                {["pending", "transferred", "listed"].includes(ticket.status) && !isEventEnded && (
                                                                    <button
                                                                        onClick={() => openRevokeModal(ticket._id)}
                                                                        className="w-full mt-1 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs font-bold hover:bg-red-200 transition-colors flex items-center justify-center gap-1 max-w-30"
                                                                    >
                                                                        Thu hồi vé
                                                                    </button>
                                                                )}

                                                                {!isActive && !["pending", "transferred", "listed"].includes(ticket.status) && !isEventEnded && (
                                                                    <span className="text-xs text-gray-400 italic">
                                                                        Không khả dụng
                                                                    </span>
                                                                )}
                                                                {isEventEnded && (
                                                                    <span className="text-xs text-gray-500 italic font-medium">Đã kết thúc</span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 pt-4 max-w-5xl">
                            <button
                                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="p-2 border border-gray-200 bg-white rounded-xl text-gray-600 hover:bg-gray-400 disabled:opacity-50 disabled:hover:bg-white transition-all shadow-sm"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            {Array.from({ length: totalPages }).map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => setCurrentPage(i + 1)}
                                    className={`w-9 h-9 text-xs font-bold rounded-xl border transition-all ${currentPage === i + 1 ? "bg-[#1F7A54] border-[#1F7A54] text-white shadow-sm" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                                >
                                    {i + 1}
                                </button>
                            ))}
                            <button
                                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="p-2 border border-gray-200 bg-white rounded-xl text-gray-600 hover:bg-gray-400 disabled:opacity-50 disabled:hover:bg-white transition-all shadow-sm"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </div>
            )}

            <Modal
                isOpen={isGiftModalOpen}
                onClose={closeModals}
                title="Tặng vé"
                icon={Gift}
                iconColor="text-[#1F7A54]"
                footer={
                    <>
                        <button
                            onClick={closeModals}
                            disabled={isProcessing}
                            className="px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-400 bg-gray-300 rounded-xl transition-colors"
                        >
                            Huỷ bỏ
                        </button>
                        <button
                            onClick={confirmGiftTicket}
                            disabled={isProcessing}
                            className="px-4 py-2.5 text-sm font-bold text-white bg-[#1F7A54] hover:bg-[#165a3d] rounded-xl transition-colors flex items-center gap-2"
                        >
                            {isProcessing ? "Đang gửi..." : "Gửi vé tặng"}
                        </button>
                    </>
                }
            >
                <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                    Nhập email của người bạn muốn tặng vé. Hệ thống sẽ gửi một email xác nhận đến họ. Họ có{" "}
                    <strong>48 giờ</strong> để chấp nhận món quà này trước khi vé được hoàn lại cho bạn.
                </p>
                <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">Email người nhận</label>
                    <input
                        type="email"
                        value={giftEmail}
                        onChange={(e) => setGiftEmail(e.target.value)}
                        placeholder="nguyenvana@gmail.com"
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#1F7A54] focus:ring-1 focus:ring-[#1F7A54] transition-all"
                    />
                </div>
            </Modal>
            <Modal
                isOpen={isQrModalOpen}
                onClose={executeClose}
                title="Chi tiết vé"
                icon={Ticket}
                iconColor="text-gray-900"
                footer={
                    <>
                        <button
                            onClick={executeClose}
                            className="px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-400 bg-gray-300 rounded-xl transition-colors"
                        >
                            Đóng
                        </button>
                    </>
                }
            >
                <div className="flex flex-col items-center justify-center p-4">
                    {!showTotpQr ? (
                        <div className="w-full bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                            <h3 className="font-bold text-lg text-gray-900 mb-4 border-b pb-2">Thông tin vé</h3>
                            <div className="space-y-3 text-sm text-gray-700">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Mã vé:</span>
                                    <span className="font-bold text-[#1F7A54]">{qrTicketDetail?.ticketCode}</span>
                                </div>
                                <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                                    <span className="text-gray-500 whitespace-nowrap">Sự kiện:</span>
                                    <div className="flex flex-col items-end text-right">
                                        <span className="font-semibold">{qrTicketDetail?.event?.name}</span>
                                        {qrTicketDetail?.event?.imageUrl && (
                                            <img
                                                src={qrTicketDetail.event.imageUrl}
                                                alt={qrTicketDetail.event.name}
                                                className="w-full max-w-50 h-auto object-cover rounded-lg mt-2 shadow-sm"
                                            />
                                        )}
                                        {qrTicketDetail?.event?._id && (
                                            <a
                                                href={`/events/${qrTicketDetail.event._id}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline mt-2 inline-flex items-center gap-1"
                                            >
                                                Xem chi tiết sự kiện
                                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                </svg>
                                            </a>
                                        )}
                                    </div>
                                </div>
                                {qrTicketDetail?.event?.startDate && (
                                    <div className="flex justify-between items-start gap-4">
                                        <span className="text-gray-500 whitespace-nowrap">Thời gian:</span>
                                        <span className="font-semibold text-right">
                                            {formatDateTime(qrTicketDetail.event.startDate)}
                                        </span>
                                    </div>
                                )}
                                {qrTicketDetail?.event?.venueId && (
                                    <div className="flex justify-between items-start gap-4">
                                        <span className="text-gray-500 whitespace-nowrap">Địa điểm:</span>
                                        <div className="text-right">
                                            <div className="font-semibold">{qrTicketDetail.event.venueId.name}</div>
                                            <div className="text-xs text-gray-500 mt-0.5">
                                                {qrTicketDetail.event.venueId.address}
                                            </div>
                                        </div>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Hạng vé:</span>
                                    <span className="font-semibold">{qrTicketDetail?.ticketType?.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Giá vé:</span>
                                    <span className="font-semibold">
                                        {formatCurrency(
                                            qrTicketDetail?.purchasePrice || qrTicketDetail?.ticketType?.price || 0,
                                        )}
                                        đ
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Khu vực / Ghế:</span>
                                    <span className="font-semibold">{qrTicketDetail?.seat}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Trạng thái:</span>
                                    <span
                                        className={`font-semibold ${qrTicketDetail?.status === "active" ? "text-green-600" : "text-red-500"}`}
                                    >
                                        {qrTicketDetail?.status === "active" ? "Hợp lệ" : "Không hợp lệ"}
                                    </span>
                                </div>
                            </div>

                            <button
                                onClick={() => setShowTotpQr(true)}
                                className="w-full mt-6 bg-[#1F7A54] hover:bg-[#165a3d] text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
                            >
                                <QrCode className="w-5 h-5" /> Hiển thị mã QR vé
                            </button>
                        </div>
                    ) : (
                        <div className="w-full flex flex-col items-center">
                            <p className="text-sm text-gray-500 mb-4 text-center leading-relaxed">
                                Vui lòng đưa mã QR này cho nhân viên soát vé tại cổng sự kiện để làm thủ tục Check-in.
                            </p>

                            <div className="bg-white p-4 rounded-2xl border-2 border-gray-100 shadow-sm flex items-center justify-center mb-4 relative">
                                {qrTicketDetail?.totpSecret ? (
                                    totpCode ? (
                                        <QRCodeSVG value={totpCode} size={200} level="M" />
                                    ) : (
                                        <div className="w-48 h-48 flex items-center justify-center text-gray-400">
                                            Đang tạo mã...
                                        </div>
                                    )
                                ) : (
                                    <img src={qrCodeUrl} alt="Ticket QR Code" className="w-48 h-48 object-contain" />
                                )}
                            </div>

                            {qrTicketDetail?.totpSecret && (
                                <div className="w-full max-w-xs mb-4">
                                    <div className="flex justify-between text-xs text-gray-500 mb-1 font-medium">
                                        <span>Mã tự động làm mới sau:</span>
                                        <span className="text-[#1F7A54] font-bold">{totpProgress}s</span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                        <div
                                            className="bg-[#1F7A54] h-1.5 rounded-full transition-all duration-1000 ease-linear"
                                            style={{ width: `${(totpProgress / 30) * 100}%` }}
                                        ></div>
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={() => setShowTotpQr(false)}
                                className="text-gray-500 font-medium text-sm hover:text-gray-800 underline"
                            >
                                Quay lại chi tiết
                            </button>
                        </div>
                    )}
                </div>
            </Modal>
            <Modal
                isOpen={isResaleModalOpen}
                onClose={() => setIsResaleModalOpen(false)}
                title="Đăng bán vé trên Sàn Giao Dịch"
                icon={Store}
                iconColor="text-blue-600"
                footer={
                    <>
                        <button
                            onClick={() => setIsResaleModalOpen(false)}
                            disabled={isProcessing}
                            className="px-4 py-2.5 text-sm font-bold text-gray-600 bg-gray-100 rounded-xl"
                        >
                            Huỷ bỏ
                        </button>
                        <button
                            onClick={confirmResaleTicket}
                            disabled={isProcessing || !resalePrice || resalePrice <= 0 || resalePrice > maxAllowedPrice}
                            className="px-4 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl flex items-center gap-2 disabled:bg-blue-300 disabled:cursor-not-allowed"
                        >
                            {isProcessing ? "Đang xử lý..." : "Xác nhận đăng bán"}
                        </button>
                    </>
                }
            >
                <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                    Nhập số tiền bạn muốn bán lại chiếc vé này. Xin lưu ý giá bán <strong>không được vượt quá</strong>{" "}
                    {formatCurrency(maxAllowedPrice)} (Giá lúc mua + 10%).
                </p>
                <div className="space-y-4">
                    <div>
                        <label className="text-xs font-bold text-gray-700 uppercase">Giá muốn bán (VNĐ)</label>
                        <input
                            type="number"
                            value={resalePrice}
                            onChange={(e) => setResalePrice(e.target.value)}
                            placeholder="Ví dụ: 500000"
                            className="w-full mt-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-500 focus:ring-1"
                        />
                    </div>
                    {resalePrice > 0 && (
                        <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
                            {isCalculatingFee ? (
                                <p>Đang tính toán phí...</p>
                            ) : (
                                <>
                                    <div className="flex justify-between items-center">
                                        <span>Phí sàn giao dịch:</span>
                                        <span className="font-semibold text-red-600">
                                            -{formatCurrency(feeInfo.fee)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center mt-1 border-t border-blue-200 pt-1">
                                        <span>Số tiền thực nhận vào ví:</span>
                                        <span className="font-bold text-green-700">
                                            {formatCurrency(feeInfo.sellerAmount)}
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </Modal>

            <Modal
                isOpen={isRevokeModalOpen}
                onClose={() => setIsRevokeModalOpen(false)}
                title="Xác nhận Thu hồi vé"
                icon={RotateCcw}
                iconColor="text-red-500"
                footer={
                    <>
                        <button
                            onClick={() => setIsRevokeModalOpen(false)}
                            disabled={isProcessing}
                            className="px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-200 bg-gray-100 rounded-xl transition-colors"
                        >
                            Trở lại
                        </button>
                        <button
                            onClick={confirmRevokeTransfer}
                            disabled={isProcessing}
                            className="px-4 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors flex items-center gap-2"
                        >
                            {isProcessing ? "Đang xử lý..." : "Xác nhận thu hồi"}
                        </button>
                    </>
                }
            >
                <p className="text-sm text-gray-600 leading-relaxed">
                    Bạn có chắc chắn muốn thu hồi lệnh đăng bán/tặng vé này không? Sau khi thu hồi, vé sẽ trở về trạng
                    thái <strong>Hợp lệ</strong> và bạn có thể sử dụng bình thường.
                </p>
            </Modal>

            <Modal
                isOpen={isConfirmCloseModalOpen}
                onClose={() => setIsConfirmCloseModalOpen(false)}
                title="Xác nhận thoảt"
                icon={Info}
                zIndex="z-[60]"
                iconColor="text-yellow-500"
                footer={
                    <>
                        <button
                            onClick={() => setIsConfirmCloseModalOpen(false)}
                            className="px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-200 bg-gray-100 rounded-xl transition-colors"
                        >
                            Trở lại viết tiếp
                        </button>
                        <button
                            onClick={executeClose}
                            className="px-4 py-2.5 text-sm font-bold text-white bg-yellow-500 hover:bg-yellow-600 rounded-xl transition-colors flex items-center gap-2"
                        >
                            Tiếp tục đóng
                        </button>
                    </>
                }
            >
                <p className="text-sm text-gray-600 leading-relaxed">
                    Bạn đang viết dở. Đóng cửa sổ này nội dung sẽ được <strong>lưu nháp</strong>. Bạn có chắc chắn muốn
                    đóng không?
                </p>
            </Modal>

            <Modal
                isOpen={isDisputeModalOpen}
                onClose={() => setIsDisputeModalOpen(false)}
                title="Khiếu nại Sự kiện"
                icon={AlertTriangle}
                iconColor="text-red-500"
                footer={
                    <>
                        <button
                            onClick={() => setIsDisputeModalOpen(false)}
                            className="px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-200 bg-gray-100 rounded-xl transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            onClick={handleCreateDispute}
                            disabled={isSubmittingDispute || !disputeReason.trim()}
                            className="px-4 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                            {isSubmittingDispute ? "Đang gửi..." : "Gửi khiếu nại"}
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                        Nếu bạn gặp vấn đề với sự kiện (ví dụ: sự kiện không diễn ra, sai cam kết...), bạn có thể gửi
                        yêu cầu khiếu nại. Quản trị viên sẽ xem xét để quyết định hoàn tiền.
                    </p>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Lý do khiếu nại <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={disputeReason}
                            onChange={(e) => setDisputeReason(e.target.value)}
                            className="w-full border border-gray-300 rounded-xl p-3 text-sm focus:outline-none focus:border-red-500"
                            rows="4"
                            placeholder="Mô tả chi tiết vấn đề bạn gặp phải..."
                        ></textarea>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default TicketsContent;
