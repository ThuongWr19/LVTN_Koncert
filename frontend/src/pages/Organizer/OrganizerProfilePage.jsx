import { useState, useEffect } from "react";
import {
    User,
    Building2,
    Phone,
    Mail,
    MapPin,
    FileText,
    Landmark,
    Wallet,
    Upload,
    AlertCircle,
    Save,
} from "lucide-react";
import toast from "react-hot-toast";
import organizerService from "../../services/organizerService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { DEFAULT_AVATAR } from "../../utils/constants";

const OrganizerProfilePage = () => {
    const [activeTab, setActiveTab] = useState("basic"); // basic | bank
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [basicInfo, setBasicInfo] = useState({
        name: "",
        taxCode: "",
        address: "",
        email: "",
        phone: "",
        description: "",
    });

    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(DEFAULT_AVATAR);

    const [bankInfo, setBankInfo] = useState({ bankName: "", accountNumber: "", accountHolder: "" });

    const fetchOrgInfo = async () => {
        try {
            setLoading(true);
            const res = await organizerService.getMyOrgInfo();
            if (res.data.success) {
                const data = res.data.data;
                setBasicInfo({
                    name: data.name || "",
                    taxCode: data.taxCode || "",
                    address: data.address || "",
                    email: data.email || "",
                    phone: data.phone || "",
                    description: data.description || "",
                });
                if (data.logoUrl) {
                    setLogoPreview(data.logoUrl);
                }
                if (data.bankAccount) {
                    setBankInfo({
                        bankName: data.bankAccount.bankName || "",
                        accountNumber: data.bankAccount.accountNumber || "",
                        accountHolder: data.bankAccount.accountHolder || "",
                    });
                }
            }
        } catch (error) {
            console.error(error);
            toast.error("Không thể tải thông tin hồ sơ");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrgInfo();
    }, []);

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setLogoFile(file);
            setLogoPreview(URL.createObjectURL(file));
        }
    };

    const handleBasicInfoSubmit = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            const formData = new FormData();
            formData.append("name", basicInfo.name);
            formData.append("taxCode", basicInfo.taxCode);
            formData.append("address", basicInfo.address);
            formData.append("email", basicInfo.email);
            formData.append("phone", basicInfo.phone);
            formData.append("description", basicInfo.description);
            if (logoFile) {
                formData.append("logo", logoFile);
            }

            const res = await organizerService.updateMyOrganization(formData);
            if (res.data.success) {
                toast.success("Cập nhật thông tin thành công");
                fetchOrgInfo();
            }
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || "Lỗi khi cập nhật thông tin");
        } finally {
            setSaving(false);
        }
    };

    const handleBankInfoSubmit = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            const res = await organizerService.configBankAccount(bankInfo);
            if (res.data.success) {
                toast.success("Cập nhật thông tin ngân hàng thành công");
                fetchOrgInfo();
            }
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || "Lỗi khi cập nhật tài khoản ngân hàng");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-100">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-900">Hồ sơ BTC</h1>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="flex border-b border-gray-200">
                    <button
                        onClick={() => setActiveTab("basic")}
                        className={`flex-1 py-4 px-6 text-center font-medium transition-colors ${
                            activeTab === "basic"
                                ? "text-[#1F7A54] border-b-2 border-[#1F7A54] bg-green-50/30"
                                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                        }`}
                    >
                        <Building2 className="w-5 h-5 mx-auto mb-1" />
                        Thông tin cơ bản
                    </button>
                    <button
                        onClick={() => setActiveTab("bank")}
                        className={`flex-1 py-4 px-6 text-center font-medium transition-colors ${
                            activeTab === "bank"
                                ? "text-[#1F7A54] border-b-2 border-[#1F7A54] bg-green-50/30"
                                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                        }`}
                    >
                        <Landmark className="w-5 h-5 mx-auto mb-1" />
                        Tài khoản ngân hàng
                    </button>
                </div>

                <div className="p-6">
                    {activeTab === "basic" && (
                        <form onSubmit={handleBasicInfoSubmit} className="space-y-6">
                            <div className="flex flex-col items-center sm:flex-row sm:items-start gap-6 pb-6 border-b border-gray-100">
                                <div className="relative group">
                                    <div className="w-32 h-32 rounded-xl overflow-hidden border-2 border-gray-200 bg-gray-50">
                                        <img
                                            src={logoPreview}
                                            alt="Logo BTC"
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                                e.target.src = DEFAULT_AVATAR;
                                            }}
                                        />
                                    </div>
                                    <label className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-xl">
                                        <Upload className="w-6 h-6 mb-1" />
                                        <span className="text-xs font-medium">Thay đổi</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handleLogoChange}
                                        />
                                    </label>
                                </div>
                                <div className="flex-1 text-center sm:text-left">
                                    <h3 className="text-lg font-medium text-gray-900">Logo Tổ Chức</h3>
                                    <p className="text-sm text-gray-500 mt-1">
                                        Nên sử dụng ảnh vuông (tỷ lệ 1:1), định dạng JPG, PNG hoặc GIF. Kích thước tối
                                        đa 5MB.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Tên tổ chức <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Building2 className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={basicInfo.name}
                                            onChange={(e) => setBasicInfo({ ...basicInfo, name: e.target.value })}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1F7A54] focus:border-[#1F7A54] sm:text-sm"
                                            placeholder="Nhập tên tổ chức"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Mã số thuế / CMND / CCCD
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FileText className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            value={basicInfo.taxCode}
                                            onChange={(e) => setBasicInfo({ ...basicInfo, taxCode: e.target.value })}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1F7A54] focus:border-[#1F7A54] sm:text-sm"
                                            placeholder="Nhập mã số thuế"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Email liên hệ
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Mail className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="email"
                                            value={basicInfo.email}
                                            onChange={(e) => setBasicInfo({ ...basicInfo, email: e.target.value })}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1F7A54] focus:border-[#1F7A54] sm:text-sm"
                                            placeholder="contact@company.com"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Số điện thoại liên hệ
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Phone className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            value={basicInfo.phone}
                                            onChange={(e) => setBasicInfo({ ...basicInfo, phone: e.target.value })}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1F7A54] focus:border-[#1F7A54] sm:text-sm"
                                            placeholder="0123 456 789"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Địa chỉ trụ sở</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <MapPin className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="text"
                                        value={basicInfo.address}
                                        onChange={(e) => setBasicInfo({ ...basicInfo, address: e.target.value })}
                                        className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1F7A54] focus:border-[#1F7A54] sm:text-sm"
                                        placeholder="Nhập địa chỉ"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả tổ chức</label>
                                <textarea
                                    rows={4}
                                    value={basicInfo.description}
                                    onChange={(e) => setBasicInfo({ ...basicInfo, description: e.target.value })}
                                    className="block w-full p-3 border border-gray-300 rounded-lg focus:ring-[#1F7A54] focus:border-[#1F7A54] sm:text-sm"
                                    placeholder="Giới thiệu đôi nét về ban tổ chức của bạn..."
                                />
                            </div>

                            <div className="flex justify-end pt-4">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center px-6 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#1F7A54] hover:bg-[#165a3e] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1F7A54] disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {saving ? (
                                        <LoadingSpinner size="sm" className="mr-2" />
                                    ) : (
                                        <Save className="w-5 h-5 mr-2" />
                                    )}
                                    Lưu thay đổi
                                </button>
                            </div>
                        </form>
                    )}

                    {activeTab === "bank" && (
                        <form onSubmit={handleBankInfoSubmit} className="space-y-6">
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex gap-3">
                                <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-sm font-medium text-yellow-800">Lưu ý quan trọng</h4>
                                    <p className="text-sm text-yellow-700 mt-1">
                                        Thông tin tài khoản ngân hàng này sẽ được sử dụng để nhận tiền từ việc bán vé
                                        (sau khi trừ phí nền tảng). Vui lòng đảm bảo thông tin chính xác.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Ngân hàng <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Landmark className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={bankInfo.bankName}
                                            onChange={(e) => setBankInfo({ ...bankInfo, bankName: e.target.value })}
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1F7A54] focus:border-[#1F7A54] sm:text-sm"
                                            placeholder="VD: Vietcombank"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Số tài khoản <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Wallet className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={bankInfo.accountNumber}
                                            onChange={(e) =>
                                                setBankInfo({ ...bankInfo, accountNumber: e.target.value })
                                            }
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1F7A54] focus:border-[#1F7A54] sm:text-sm"
                                            placeholder="Nhập số tài khoản"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Tên chủ tài khoản <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <User className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={bankInfo.accountHolder}
                                            onChange={(e) =>
                                                setBankInfo({
                                                    ...bankInfo,
                                                    accountHolder: e.target.value.toUpperCase(),
                                                })
                                            }
                                            className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1F7A54] focus:border-[#1F7A54] sm:text-sm"
                                            placeholder="NGUYEN VAN A"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end pt-4">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center px-6 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#1F7A54] hover:bg-[#165a3e] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1F7A54] disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {saving ? (
                                        <LoadingSpinner size="sm" className="mr-2" />
                                    ) : (
                                        <Save className="w-5 h-5 mr-2" />
                                    )}
                                    Lưu tài khoản
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OrganizerProfilePage;
