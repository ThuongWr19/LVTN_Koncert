import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Save, Clock, Banknote, Mail, Phone, Power, Settings, ShieldAlert, Activity, CheckCircle2, Info } from "lucide-react";
import { adminService } from "../../../services/adminService";

const SystemSettingsPage = () => {
    const [settings, setSettings] = useState({
        ticketHoldTime: 15,
        paymentTime: 15,
        minWithdrawal: 500000,
        eventDepositFee: 500000,
        supportEmail: "support@koncert.vn",
        hotline: "1900 1234",
        maintenanceMode: false,
    });
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await adminService.getSettings();
                if (response?.success && response.data) {
                    setSettings({
                        ticketHoldTime: response.data.ticketHoldTime || 15,
                        paymentTime: response.data.paymentTime || 15,
                        minWithdrawal: response.data.minWithdrawalAmount || 500000,
                        eventDepositFee: response.data.eventDepositFee ?? 500000,
                        supportEmail: response.data.supportEmail || "support@koncert.vn",
                        hotline: response.data.hotline || "1900 1234",
                        maintenanceMode: response.data.maintenanceMode || false,
                    });
                }
            } catch (error) {
                console.error("Failed to fetch settings", error);
            }
        };
        fetchSettings();
    }, []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setSettings((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        setSaveSuccess(false);

        if (settings.ticketHoldTime < 5 || settings.ticketHoldTime > 30) {
            toast.error("Thời gian giữ vé phải từ 5 đến 30 phút.");
            setIsSaving(false);
            return;
        }

        if (settings.paymentTime < 5 || settings.paymentTime > 30) {
            toast.error("Thời gian chờ thanh toán phải từ 5 đến 30 phút.");
            setIsSaving(false);
            return;
        }

        try {
            const payload = {
                ticketHoldTime: Number(settings.ticketHoldTime),
                paymentTime: Number(settings.paymentTime),
                minWithdrawalAmount: Number(settings.minWithdrawal),
                eventDepositFee: Number(settings.eventDepositFee),
                supportEmail: settings.supportEmail,
                hotline: settings.hotline,
                maintenanceMode: settings.maintenanceMode,
            };

            const response = await adminService.updateSettings(payload);
            if (response?.success) {
                setSaveSuccess(true);
                toast.success("Đã cập nhật cấu hình hệ thống!");
                setTimeout(() => setSaveSuccess(false), 3000);
            }
        } catch (error) {
            console.error("Failed to update settings on backend", error);
            toast.error(error.response?.data?.message || "Lỗi khi cập nhật cấu hình.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6 max-w-6xl mx-auto pb-24 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <Settings className="w-7 h-7 text-[#1F7A54]" />
                        Cấu hình Hệ thống
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Quản lý các thông số vận hành chung, thông tin liên hệ và trạng thái bảo trì của toàn nền tảng.
                    </p>
                </div>
                
                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="inline-flex justify-center items-center px-6 py-2.5 bg-[#1F7A54] text-white rounded-xl font-medium hover:bg-[#155d3e] transition-all shadow-sm hover:shadow active:scale-95 disabled:opacity-70"
                >
                    {isSaving ? (
                        <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                    ) : saveSuccess ? (
                        <CheckCircle2 className="w-5 h-5 mr-2" />
                    ) : (
                        <Save className="w-5 h-5 mr-2" />
                    )}
                    {saveSuccess ? "Đã lưu" : "Lưu cấu hình"}
                </button>
            </div>

            <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                <div className="lg:col-span-2 space-y-6">
                    
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                            <Activity className="w-5 h-5 text-blue-500" />
                            <h3 className="font-bold text-gray-800">Cấu hình Giao dịch & Vé</h3>
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="flex items-center text-sm font-semibold text-gray-700">
                                        <Clock className="w-4 h-4 mr-2 text-blue-500" />
                                        Thời gian giữ vé (phút)
                                    </label>
                                    <input
                                        type="number"
                                        name="ticketHoldTime"
                                        min="5"
                                        max="30"
                                        className="w-full border border-gray-200 bg-gray-50 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all"
                                        value={settings.ticketHoldTime}
                                        onChange={handleChange}
                                    />
                                    <p className="text-xs text-gray-500">
                                        Khách hàng có từ 5-30 phút để chọn ghế và đặt hàng.
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <label className="flex items-center text-sm font-semibold text-gray-700">
                                        <Clock className="w-4 h-4 mr-2 text-indigo-500" />
                                        Thời gian chờ thanh toán (phút)
                                    </label>
                                    <input
                                        type="number"
                                        name="paymentTime"
                                        min="5"
                                        max="30"
                                        className="w-full border border-gray-200 bg-gray-50 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all"
                                        value={settings.paymentTime}
                                        onChange={handleChange}
                                    />
                                    <p className="text-xs text-gray-500">
                                        Khách hàng có từ 5-30 phút để thanh toán sau khi đặt đơn.
                                    </p>
                                </div>
                                
                                <div className="space-y-2">
                                    <label className="flex items-center text-sm font-semibold text-gray-700">
                                        <Banknote className="w-4 h-4 mr-2 text-green-500" />
                                        Hạn mức rút tối thiểu (VNĐ)
                                    </label>
                                    <input
                                        type="number"
                                        name="minWithdrawal"
                                        min="0"
                                        step="50000"
                                        className="w-full border border-gray-200 bg-gray-50 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all font-mono"
                                        value={settings.minWithdrawal}
                                        onChange={handleChange}
                                    />
                                    <p className="text-xs text-gray-500">
                                        Mức dư tối thiểu để Ban tổ chức có thể tạo lệnh rút tiền.
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <label className="flex items-center text-sm font-semibold text-gray-700">
                                        <Banknote className="w-4 h-4 mr-2 text-orange-500" />
                                        Phí ký quỹ tạo sự kiện (VNĐ)
                                    </label>
                                    <input
                                        type="number"
                                        name="eventDepositFee"
                                        min="0"
                                        step="50000"
                                        className="w-full border border-gray-200 bg-gray-50 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all font-mono"
                                        value={settings.eventDepositFee}
                                        onChange={handleChange}
                                    />
                                    <p className="text-xs text-gray-500">
                                        Phí ký quỹ (tạm giữ) khi Ban tổ chức muốn xuất bản một sự kiện.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                            <ShieldAlert className="w-5 h-5 text-purple-500" />
                            <h3 className="font-bold text-gray-800">Thông tin Hỗ trợ Khách hàng</h3>
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="flex items-center text-sm font-semibold text-gray-700">
                                        <Mail className="w-4 h-4 mr-2 text-purple-500" />
                                        Email hỗ trợ
                                    </label>
                                    <input
                                        type="email"
                                        name="supportEmail"
                                        className="w-full border border-gray-200 bg-gray-50 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all"
                                        value={settings.supportEmail}
                                        onChange={handleChange}
                                    />
                                    <p className="text-xs text-gray-500">Hộp thư CSKH chính thức.</p>
                                </div>
                                
                                <div className="space-y-2">
                                    <label className="flex items-center text-sm font-semibold text-gray-700">
                                        <Phone className="w-4 h-4 mr-2 text-orange-500" />
                                        Hotline
                                    </label>
                                    <input
                                        type="text"
                                        name="hotline"
                                        className="w-full border border-gray-200 bg-gray-50 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all font-mono"
                                        value={settings.hotline}
                                        onChange={handleChange}
                                    />
                                    <p className="text-xs text-gray-500">Số điện thoại trực tuyến CSKH.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

                <div className="space-y-6">
                    <div className={`rounded-2xl border transition-all duration-500 ${settings.maintenanceMode ? "bg-red-50 border-red-200 shadow-lg shadow-red-500/10" : "bg-white border-gray-100 shadow-sm hover:shadow-md"}`}>
                        <div className="p-8 flex flex-col items-center text-center space-y-5">
                            <div className={`p-4 rounded-full transition-colors duration-500 ${settings.maintenanceMode ? "bg-red-500 text-white shadow-lg shadow-red-500/30 animate-pulse" : "bg-red-50 text-red-500"}`}>
                                <Power className="w-8 h-8" />
                            </div>
                            <div>
                                <h3 className={`font-bold text-lg ${settings.maintenanceMode ? "text-red-700" : "text-gray-800"}`}>
                                    Chế độ Bảo trì
                                </h3>
                                <p className={`text-sm mt-2 leading-relaxed ${settings.maintenanceMode ? "text-red-600/90 font-medium" : "text-gray-500"}`}>
                                    {settings.maintenanceMode 
                                        ? "Hệ thống đang bảo trì. Ứng dụng người dùng đã bị ngắt kết nối."
                                        : "Bật chế độ này sẽ tạm ngưng toàn bộ nền tảng đối với người dùng."}
                                </p>
                            </div>
                            
                            <label className="inline-flex items-center cursor-pointer pt-2 group">
                                <input
                                    type="checkbox"
                                    name="maintenanceMode"
                                    className="sr-only peer"
                                    checked={settings.maintenanceMode}
                                    onChange={handleChange}
                                />
                                <div className="relative w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-7 peer-checked:after:border-white after:content-[''] after:absolute after:top-1 after:left-1 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600 group-hover:after:scale-90"></div>
                            </label>
                        </div>
                    </div>

                    <div className="bg-linear-to-br from-[#1F7A54]/10 to-emerald-50 rounded-2xl p-6 border border-[#1F7A54]/20">
                        <h4 className="font-bold text-[#1F7A54] flex items-center gap-2 mb-2">
                            <Info className="w-5 h-5" />
                            Lưu ý quan trọng
                        </h4>
                        <p className="text-sm text-[#1F7A54]/80 leading-relaxed">
                            Mọi thay đổi trên trang cấu hình này sẽ lập tức có tác dụng trên toàn bộ hệ thống Koncert. Hãy cẩn trọng khi sửa đổi các thông số liên quan đến thời gian và thanh toán.
                        </p>
                    </div>
                </div>

            </form>
        </div>
    );
};

export default SystemSettingsPage;
