import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from "html5-qrcode";
import ticketService from "../../services/ticketService";
import eventService from "../../services/eventService";
import organizerService from "../../services/organizerService";
import { toast } from "react-hot-toast";
import { ArrowLeft, CheckCircle2, XCircle, Users, LayoutDashboard, QrCode } from "lucide-react";

export default function EventScannerPage() {
    const { id: eventId } = useParams();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth);
    const userId = user?._id || user?.userId;

    const [event, setEvent] = useState(null);
    const [gates, setGates] = useState([]);
    const [selectedGate, setSelectedGate] = useState("");
    const [isScanning, setIsScanning] = useState(false);
    const [userRole, setUserRole] = useState(null);

    const [manualCode, setManualCode] = useState("");

    const [scanResult, setScanResult] = useState(null);
    const [scanMessage, setScanMessage] = useState("");
    const [ticketData, setTicketData] = useState(null);
    const [recentScans, setRecentScans] = useState(() => {
        try {
            const saved = localStorage.getItem(`event_scanner_history_${eventId}`);
            if (saved) {
                const parsed = JSON.parse(saved);
                return parsed.map(item => ({
                    ...item,
                    time: new Date(item.time)
                }));
            }
        } catch (error) {
            console.error("Lỗi đọc lịch sử quét:", error);
        }
        return [];
    });
    const [showHistory, setShowHistory] = useState(false);

    useEffect(() => {
        try {
            localStorage.setItem(`event_scanner_history_${eventId}`, JSON.stringify(recentScans));
        } catch (error) {
            console.error("Lỗi lưu lịch sử quét:", error);
        }
    }, [recentScans, eventId]);

    const closeScanResult = () => {
        setScanResult(null);
        setScanMessage("");
        setTicketData(null);
    };

    const scannerRef = useRef(null);

    const fetchEventData = useCallback(async () => {
        try {
            const [res, membersRes] = await Promise.all([
                eventService.getEventById(eventId),
                organizerService.getOrgMembers().catch(() => ({ data: { success: false } }))
            ]);

            if (res.data.success) {
                const eventData = res.data.data.event || res.data.data;
                setEvent(eventData);

                let role = "staff";
                if (membersRes.data && membersRes.data.success) {
                    const members = membersRes.data.data.members || [];
                    const currentMember = members.find(m => m.userId === userId || m._id === userId);
                    if (currentMember) {
                        role = currentMember.role;
                    }
                }
                setUserRole(role);

                let availableGates = eventData.gates && eventData.gates.length > 0 ? eventData.gates : ["Cổng Chính"];

                if (role === "staff") {
                    const userAssignments = eventData.assignedStaff?.filter(a => a.staffId === userId) || [];
                    if (eventData.assignedStaff && eventData.assignedStaff.length > 0) {
                        availableGates = userAssignments.map(a => a.gate);
                    }
                }

                setGates(availableGates);
                if (availableGates.length === 1) {
                    setSelectedGate(availableGates[0]);
                }
            }
        } catch (error) {
            console.log(error);
            toast.error("Không thể tải thông tin sự kiện");
        }
    }, [eventId, userId]);

    useEffect(() => {
        fetchEventData();
    }, [fetchEventData]);

    const handleStartScan = () => {
        if (!selectedGate) {
            toast.error("Vui lòng chọn cổng kiểm soát");
            return;
        }
        setIsScanning(true);
    };

    const playBeep = useCallback((isSuccess) => {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gainNode = ctx.createGain();

            osc.connect(gainNode);
            gainNode.connect(ctx.destination);

            if (isSuccess) {
                osc.type = "sine";
                osc.frequency.setValueAtTime(800, ctx.currentTime);
                gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
                osc.start();
                osc.stop(ctx.currentTime + 0.2);
            } else {
                osc.type = "sawtooth";
                osc.frequency.setValueAtTime(200, ctx.currentTime);
                gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
                osc.start();
                osc.stop(ctx.currentTime + 0.4);
            }
        } catch (e) {
            console.error("Audio beep failed");
        }
    }, []);

    const handleCheckin = useCallback(async (ticketCode) => {
        try {
            const res = await ticketService.checkinTicket({
                ticketCode,
                eventId,
                gateId: selectedGate
            });

            if (res.data.success) {
                const info = res.data.data;
                setScanResult("success");
                setScanMessage("Vé Hợp Lệ");
                setTicketData(info);

                setRecentScans(prev => [{
                    code: ticketCode,
                    status: "success",
                    time: new Date(),
                    info: `${info.buyerName} - ${info.seat}`
                }, ...prev].slice(0, 10));

                playBeep(true);
            }
        } catch (error) {
            const errorMsg = error.response?.data?.message || "Lỗi soát vé";
            setScanResult("error");
            setScanMessage(errorMsg);
            setTicketData(null);

            setRecentScans(prev => [{
                code: ticketCode,
                status: "error",
                time: new Date(),
                info: errorMsg
            }, ...prev].slice(0, 10));

            playBeep(false);
        }
    }, [eventId, selectedGate, playBeep]);

    const lastScannedCode = useRef("");
    const lastScanTime = useRef(0);

    const onScanSuccess = useCallback(async (decodedText, decodedResult) => {
        const now = Date.now();
        if (decodedText === lastScannedCode.current && (now - lastScanTime.current) < 3000) {
            return;
        }

        lastScannedCode.current = decodedText;
        lastScanTime.current = now;

        handleCheckin(decodedText);
    }, [handleCheckin]);

    const onScanFailure = useCallback((error) => {
    }, []);

    useEffect(() => {
        if (isScanning && !scannerRef.current) {
            scannerRef.current = new Html5QrcodeScanner(
                "qr-reader",
                {
                    fps: 10,
                    qrbox: { width: 250, height: 250 },
                    formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE]
                },
                false
            );

            scannerRef.current.render(onScanSuccess, onScanFailure);
        }

        return () => {
            if (scannerRef.current) {
                scannerRef.current.clear().catch(error => {
                    console.error("Failed to clear html5QrcodeScanner. ", error);
                });
                scannerRef.current = null;
            }
        };
    }, [isScanning, onScanSuccess, onScanFailure]);

    const handleManualSubmit = (e) => {
        e.preventDefault();
        if (!manualCode.trim()) return;
        handleCheckin(manualCode.trim());
        setManualCode("");
    };

    if (!event) {
        return <div className="flex h-screen items-center justify-center">Đang tải...</div>;
    }

    if (!isScanning) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 relative">

                <div className="bg-white p-6 md:p-8 rounded-2xl shadow-xl w-full max-w-md text-center">
                    <div className="mb-6 flex justify-center">
                        <div className="w-16 h-16 bg-[#2EB87E]/10 text-[#2EB87E] rounded-full flex items-center justify-center">
                            <QrCode className="w-8 h-8" />
                        </div>
                    </div>
                    <h1 className="font-montserrat text-xl md:text-2xl font-bold text-gray-900 mb-2">{event.name}</h1>
                    <p className="text-gray-500 mb-8 text-sm md:text-base">Hệ thống Soát vé Thông minh</p>

                    <div className="text-left mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Chọn cổng soát vé của bạn</label>
                        {gates.length === 0 ? (
                            <div className="p-4 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100 text-center">
                                Bạn chưa được phân công soát vé tại sự kiện này.
                            </div>
                        ) : (
                            <select
                                value={selectedGate}
                                onChange={(e) => setSelectedGate(e.target.value)}
                                disabled={gates.length === 1}
                                className="w-full border-gray-300 rounded-lg shadow-sm focus:border-[#2EB87E] focus:ring-[#2EB87E] text-gray-900 p-3 disabled:bg-gray-100 disabled:text-gray-500"
                            >
                                <option value="" disabled>-- Chọn Cổng --</option>
                                {gates.map((g, idx) => (
                                    <option key={idx} value={g}>{g}</option>
                                ))}
                            </select>
                        )}
                    </div>

                    <button
                        onClick={handleStartScan}
                        disabled={gates.length === 0}
                        className="w-full bg-[#2EB87E] hover:bg-[#259767] text-white font-bold py-3 px-4 rounded-xl transition-colors mb-4 shadow-lg shadow-[#2EB87E]/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Bắt đầu Soát vé
                    </button>

                    <button
                        onClick={() => navigate(`/organizer/events/${eventId}/dashboard`)}
                        className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-4 rounded-xl transition-colors"
                    >
                        Trở lại Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-900 flex flex-col md:flex-row relative overflow-hidden">
            <div className="flex-1 flex flex-col p-4 relative h-dvh">
                <div className="flex items-center justify-between text-white mb-4 z-10">
                    <button onClick={() => setIsScanning(false)} className="p-2 hover:bg-gray-800 rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div className="text-center font-montserrat flex-1">
                        <div className="font-bold line-clamp-1">{event.name}</div>
                        <div className="text-xs md:text-sm text-gray-400">Đang trực tại: {selectedGate}</div>
                    </div>
                    <button onClick={() => setShowHistory(true)} className="p-2 hover:bg-gray-800 rounded-full transition-colors md:hidden">
                        <LayoutDashboard className="w-6 h-6" />
                    </button>
                    <div className="w-10 hidden md:block"></div>
                </div>

                <div className="flex-1 bg-black rounded-2xl overflow-hidden relative border-2 border-gray-800 flex flex-col">
                    <div id="qr-reader" className="w-full h-full object-cover" style={{ border: 'none' }}></div>

                    {scanResult && (
                        <div 
                            className="absolute inset-0 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm z-20 animate-fade-in"
                            onClick={closeScanResult}
                        >
                            <div 
                                className={`w-full max-w-sm rounded-2xl p-6 text-center shadow-2xl transition-all transform scale-100 relative ${
                                    scanResult === "success" ? "bg-green-500 text-white shadow-[0_0_40px_rgba(34,197,94,0.4)]" :
                                    "bg-red-500 text-white shadow-[0_0_40px_rgba(239,68,68,0.4)]"
                                }`}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button 
                                    onClick={closeScanResult}
                                    className="absolute top-4 right-4 bg-black/20 hover:bg-black/40 rounded-full p-1 transition-colors"
                                >
                                    <XCircle className="w-6 h-6 text-white" />
                                </button>
                                
                                {scanResult === "success" && <CheckCircle2 className="w-16 h-16 mx-auto mb-2 mt-4" />}
                                {scanResult === "error" && <XCircle className="w-16 h-16 mx-auto mb-2 mt-4" />}

                                <h2 className="text-2xl font-bold font-montserrat tracking-wide mb-2 uppercase">
                                    {scanMessage}
                                </h2>

                                {scanResult === "success" && ticketData && (
                                    <div className="mt-4 bg-white/20 backdrop-blur-md rounded-xl p-4 text-left">
                                        <div className="text-xs opacity-90 uppercase tracking-wider mb-1">Khách Hàng</div>
                                        <div className="font-bold text-lg md:text-xl mb-3">{ticketData.buyerName}</div>

                                        <div className="flex gap-4">
                                            <div>
                                                <div className="text-xs opacity-90 uppercase tracking-wider mb-1">Loại Vé</div>
                                                <div className="font-bold text-base md:text-lg">{ticketData.ticketType}</div>
                                            </div>
                                            <div>
                                                <div className="text-xs opacity-90 uppercase tracking-wider mb-1">Vị Trí</div>
                                                <div className="font-bold text-base md:text-lg">{ticketData.seat}</div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <button
                                    onClick={closeScanResult}
                                    className="mt-6 w-full bg-black/20 hover:bg-black/40 text-white font-bold py-3 px-4 rounded-xl transition-colors"
                                >
                                    Tiếp tục quét
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-4 pb-4 md:pb-0 z-10">
                    <form onSubmit={handleManualSubmit} className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Nhập mã vé thủ công..."
                            value={manualCode}
                            onChange={(e) => setManualCode(e.target.value)}
                            className="flex-1 bg-gray-800 border-gray-700 text-white rounded-xl focus:ring-[#2EB87E] focus:border-[#2EB87E] p-3 md:p-4 text-sm md:text-base"
                        />
                        <button type="submit" className="bg-[#2EB87E] hover:bg-[#259767] text-white px-4 md:px-6 py-3 md:py-4 rounded-xl font-bold transition-colors whitespace-nowrap">
                            Kiểm tra
                        </button>
                    </form>
                </div>
            </div>

            <div className={`fixed inset-0 bg-black/60 z-30 transition-opacity md:hidden ${showHistory ? "opacity-100" : "opacity-0 pointer-events-none"}`} onClick={() => setShowHistory(false)}></div>
            
            <div className={`fixed md:static inset-y-0 right-0 w-full md:w-80 bg-gray-800 md:border-l border-gray-700 flex flex-col z-40 transform transition-transform duration-300 md:translate-x-0 ${showHistory ? "translate-x-0" : "translate-x-full"}`}>
                <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-900 md:bg-gray-800 pt-8 md:pt-4">
                    <h3 className="text-white font-semibold font-montserrat uppercase tracking-wider flex items-center gap-2">
                        <LayoutDashboard className="w-5 h-5" /> Lịch sử quét
                    </h3>
                    <button onClick={() => setShowHistory(false)} className="md:hidden p-2 text-gray-400 hover:text-white rounded-full bg-gray-800">
                        <XCircle className="w-6 h-6" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                    {recentScans.length === 0 ? (
                        <div className="text-gray-500 text-center text-sm mt-10">Chưa có lượt quét nào.</div>
                    ) : (
                        <div className="space-y-3">
                            {recentScans.map((scan, idx) => (
                                <div key={idx} className={`p-3 rounded-lg border ${scan.status === "success" ? "bg-green-900/20 border-green-800/50" : "bg-red-900/20 border-red-800/50"}`}>
                                    <div className="flex justify-between items-start mb-1">
                                        <span className={`text-xs font-bold ${scan.status === "success" ? "text-green-400" : "text-red-400"}`}>
                                            {scan.code}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                            {scan.time.toLocaleTimeString()}
                                        </span>
                                    </div>
                                    <div className="text-sm text-gray-300 line-clamp-1">{scan.info}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
