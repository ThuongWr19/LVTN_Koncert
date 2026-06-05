import React, { useState, useEffect } from 'react';
import { Save, Clock, Banknote, Mail, Phone, Power } from 'lucide-react';
import { adminService } from '../../services/adminService';

const SystemSettingsPage = () => {
    const [settings, setSettings] = useState({
        ticketHoldTime: 15,
        minWithdrawal: 500000,
        supportEmail: 'support@koncert.vn',
        hotline: '1900 1234',
        maintenanceMode: false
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
                        minWithdrawal: response.data.minWithdrawalAmount || 500000,
                        supportEmail: response.data.supportEmail || 'support@koncert.vn',
                        hotline: response.data.hotline || '1900 1234',
                        maintenanceMode: response.data.maintenanceMode || false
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
        setSettings(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        setSaveSuccess(false);

        // Validate
        if (settings.ticketHoldTime < 5 || settings.ticketHoldTime > 30) {
            alert("Thời gian giữ vé phải từ 5 đến 30 phút.");
            setIsSaving(false);
            return;
        }

        try {
            const payload = {
                ticketHoldTime: Number(settings.ticketHoldTime),
                minWithdrawalAmount: Number(settings.minWithdrawal),
                supportEmail: settings.supportEmail,
                hotline: settings.hotline,
                maintenanceMode: settings.maintenanceMode
            };
            
            const response = await adminService.updateSettings(payload);
            if (response?.success) {
                setSaveSuccess(true);
                setTimeout(() => setSaveSuccess(false), 3000);
            }
        } catch (error) {
            console.error("Failed to update settings on backend", error);
            alert(error.response?.data?.message || "Lỗi khi cập nhật cấu hình.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">⚙️ Cấu hình Hệ thống</h2>
                <p className="text-sm text-gray-500 mt-1">Cài đặt các thông số vận hành chung của toàn nền tảng</p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                    <h3 className="font-semibold text-gray-800">Thông số cấu hình</h3>
                </div>
                
                <form onSubmit={handleSave} className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Time */}
                        <div className="space-y-2">
                            <label className="flex items-center text-sm font-medium text-gray-700">
                                <Clock className="w-4 h-4 mr-2 text-blue-500" />
                                Thời gian giữ vé (phút)
                            </label>
                            <input 
                                type="number" 
                                name="ticketHoldTime"
                                min="5"
                                max="30"
                                className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" 
                                value={settings.ticketHoldTime}
                                onChange={handleChange}
                            />
                            <p className="text-xs text-gray-500">Giới hạn từ 5 - 30 phút. Thời gian khách hàng có để hoàn tất thanh toán trước khi vé bị hủy.</p>
                        </div>

                        {/* Money */}
                        <div className="space-y-2">
                            <label className="flex items-center text-sm font-medium text-gray-700">
                                <Banknote className="w-4 h-4 mr-2 text-green-500" />
                                Số tiền rút tối thiểu (VNĐ)
                            </label>
                            <input 
                                type="number" 
                                name="minWithdrawal"
                                min="0"
                                step="50000"
                                className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" 
                                value={settings.minWithdrawal}
                                onChange={handleChange}
                            />
                            <p className="text-xs text-gray-500">Mức tiền tối thiểu Ban tổ chức được phép yêu cầu rút về tài khoản ngân hàng.</p>
                        </div>

                        {/* Email */}
                        <div className="space-y-2">
                            <label className="flex items-center text-sm font-medium text-gray-700">
                                <Mail className="w-4 h-4 mr-2 text-purple-500" />
                                Email hỗ trợ
                            </label>
                            <input 
                                type="email" 
                                name="supportEmail"
                                className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" 
                                value={settings.supportEmail}
                                onChange={handleChange}
                            />
                            <p className="text-xs text-gray-500">Email hiển thị cho khách hàng liên hệ khi gặp sự cố.</p>
                        </div>

                        {/* Hotline */}
                        <div className="space-y-2">
                            <label className="flex items-center text-sm font-medium text-gray-700">
                                <Phone className="w-4 h-4 mr-2 text-red-500" />
                                Hotline hệ thống
                            </label>
                            <input 
                                type="text" 
                                name="hotline"
                                className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" 
                                value={settings.hotline}
                                onChange={handleChange}
                            />
                            <p className="text-xs text-gray-500">Số điện thoại tổng đài CSKH.</p>
                        </div>
                    </div>

                    {/* Maintenance Mode */}
                    <div className="pt-6 mt-6 border-t border-gray-100">
                        <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-100">
                            <div className="flex items-center space-x-3">
                                <div className={`p-2 rounded-full ${settings.maintenanceMode ? 'bg-red-500 text-white' : 'bg-red-100 text-red-500'}`}>
                                    <Power className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold text-gray-800">Chế độ Bảo trì Hệ thống</h4>
                                    <p className="text-xs text-gray-600 mt-0.5">Khi bật, toàn bộ ứng dụng người dùng sẽ bị tạm ngưng để bảo trì. Cần hết sức lưu ý.</p>
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    name="maintenanceMode"
                                    className="sr-only peer"
                                    checked={settings.maintenanceMode}
                                    onChange={handleChange}
                                />
                                <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                            </label>
                        </div>
                    </div>

                    <div className="pt-6 border-t border-gray-100 flex items-center justify-between">
                        {saveSuccess ? (
                            <span className="text-green-600 text-sm font-medium animate-pulse">Lưu cấu hình thành công!</span>
                        ) : (
                            <span></span>
                        )}
                        <button 
                            type="submit"
                            disabled={isSaving}
                            className="inline-flex justify-center items-center px-6 py-2.5 bg-[#1F7A54] text-white rounded-lg font-medium hover:bg-[#155d3e] transition-colors disabled:opacity-70"
                        >
                            {isSaving ? (
                                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                            ) : (
                                <Save className="w-5 h-5 mr-2" />
                            )}
                            Lưu cấu hình
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default SystemSettingsPage;
