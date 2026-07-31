import React, { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { DollarSign, CreditCard, Clock, CheckCircle, Upload, Plus, AlertCircle, FileText, X } from "lucide-react";
import organizerService from "../../services/organizerService";
import toast from "react-hot-toast";
import { formatCurrency, formatDate } from "../../utils/formatters";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Modal from "../../components/common/Modal";

const FinancePage = () => {
    const { orgRole, isLoadingOrg } = useOutletContext();
    const [loading, setLoading] = useState(true);
    const [walletData, setWalletData] = useState(null);
    const [withdrawals, setWithdrawals] = useState([]);
    const [activeTab, setActiveTab] = useState("transactions"); // 'transactions' or 'withdrawals'
    
    // Modals state
    const [isBankModalOpen, setIsBankModalOpen] = useState(false);
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [isProofModalOpen, setIsProofModalOpen] = useState(false);
    const [proofImage, setProofImage] = useState("");

    // Form states
    const [bankForm, setBankForm] = useState({ bankName: "", accountNumber: "", accountHolder: "" });
    const [withdrawAmount, setWithdrawAmount] = useState("");

    useEffect(() => {
        if (!isLoadingOrg && orgRole === "owner") {
            fetchFinanceData();
        }
    }, [isLoadingOrg, orgRole]);

    const fetchFinanceData = async () => {
        try {
            setLoading(true);
            const [walletRes, withdrawalsRes] = await Promise.all([
                organizerService.getWalletInfo(),
                organizerService.getWithdrawalRequests()
            ]);
            
            if (walletRes.data.success) {
                setWalletData(walletRes.data.data);
                if (walletRes.data.data.bankAccountInfo) {
                    setBankForm(walletRes.data.data.bankAccountInfo);
                }
            }
            if (withdrawalsRes.data.success) {
                setWithdrawals(withdrawalsRes.data.data.requests);
            }
        } catch (error) {
            console.error(error);
            toast.error("Không thể tải dữ liệu tài chính");
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateBank = async (e) => {
        e.preventDefault();
        try {
            const res = await organizerService.updateBankInfo(bankForm);
            if (res.data.success) {
                toast.success("Cập nhật thông tin ngân hàng thành công");
                setIsBankModalOpen(false);
                fetchFinanceData();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi cập nhật ngân hàng");
        }
    };

    const handleWithdraw = async (e) => {
        e.preventDefault();
        const amount = Number(withdrawAmount);
        if (amount < 100000) {
            return toast.error("Số tiền rút tối thiểu là 100,000đ");
        }
        if (amount > walletData?.walletBalance) {
            return toast.error("Số dư không đủ");
        }

        try {
            const res = await organizerService.createWithdrawalRequest({ amount });
            if (res.data.success) {
                toast.success("Đã gửi yêu cầu rút tiền thành công");
                setIsWithdrawModalOpen(false);
                setWithdrawAmount("");
                fetchFinanceData();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi tạo yêu cầu rút tiền");
        }
    };

    const viewProof = (url) => {
        setProofImage(url);
        setIsProofModalOpen(true);
    };

    if (isLoadingOrg) return <LoadingSpinner />;

    if (orgRole !== "owner") {
        return (
            <div className="flex flex-col items-center justify-center h-full space-y-4 bg-gray-50">
                <AlertCircle className="w-16 h-16 text-red-500" />
                <h2 className="text-2xl font-bold text-gray-800">Không có quyền truy cập</h2>
                <p className="text-gray-500">Chỉ Chủ sở hữu (Owner) mới được phép truy cập trang Quản lý Tài chính.</p>
            </div>
        );
    }

    if (loading) return <LoadingSpinner />;

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 h-full overflow-y-auto">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Quản lý tài chính</h2>
                    <p className="text-gray-500 mt-1">Theo dõi doanh thu, số dư và yêu cầu rút tiền</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setIsBankModalOpen(true)}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
                    >
                        <CreditCard className="w-5 h-5" />
                        Cấu hình ngân hàng
                    </button>
                    <button
                        onClick={() => setIsWithdrawModalOpen(true)}
                        className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg font-medium hover:bg-[#186042] transition-colors flex items-center gap-2"
                    >
                        <DollarSign className="w-5 h-5" />
                        Rút tiền
                    </button>
                </div>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-3 text-gray-500 mb-2">
                        <span className="font-medium">Số dư khả dụng</span>
                    </div>
                    <h3 className="text-3xl font-bold text-gray-900">{formatCurrency(walletData?.walletBalance || 0)}</h3>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-3 text-gray-500 mb-2">
                        <span className="font-medium">Đang chờ xử lý</span>
                    </div>
                    <h3 className="text-3xl font-bold text-gray-900">{formatCurrency(walletData?.pendingAmount || 0)}</h3>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-3 text-gray-500 mb-2">
                        <span className="font-medium">Đã rút thành công</span>
                    </div>
                    <h3 className="text-3xl font-bold text-gray-900">{formatCurrency(walletData?.totalWithdrawn || 0)}</h3>
                </div>
            </div>

            {/* Content Tabs */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-12">
                <div className="border-b border-gray-200 flex">
                    <button
                        className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === "transactions" ? "border-b-2 border-[#1F7A54] text-[#1F7A54]" : "text-gray-500 hover:text-gray-700"}`}
                        onClick={() => setActiveTab("transactions")}
                    >
                        Lịch sử giao dịch ví
                    </button>
                    <button
                        className={`px-6 py-4 font-medium text-sm transition-colors ${activeTab === "withdrawals" ? "border-b-2 border-[#1F7A54] text-[#1F7A54]" : "text-gray-500 hover:text-gray-700"}`}
                        onClick={() => setActiveTab("withdrawals")}
                    >
                        Lịch sử rút tiền
                    </button>
                </div>

                <div className="p-0">
                    {activeTab === "transactions" && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">Thời gian</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">Loại giao dịch</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">Số tiền</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">Trạng thái</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 w-1/3">Mô tả</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {walletData?.transactions?.length > 0 ? (
                                        walletData.transactions.map((tx) => (
                                            <tr key={tx._id} className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-4 text-sm text-gray-600">{formatDate(tx.createdAt)}</td>
                                                <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                                                    {tx.type === "ticket_sale" && "Bán vé"}
                                                    {tx.type === "withdrawal" && "Rút tiền"}
                                                    {tx.type === "refund" && "Hoàn tiền"}
                                                </td>
                                                <td className={`px-6 py-4 text-sm font-bold text-right ${tx.amount > 0 ? "text-green-600" : "text-red-600"}`}>
                                                    {tx.amount > 0 ? "+" : ""}{formatCurrency(tx.amount)}
                                                </td>
                                                <td className="px-6 py-4 text-sm">
                                                    {tx.status === "success" && <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">Thành công</span>}
                                                    {tx.status === "pending" && <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">Đang xử lý</span>}
                                                    {tx.status === "failed" && <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">Thất bại</span>}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-500">{tx.description}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                                Không có giao dịch nào
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === "withdrawals" && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">Thời gian</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">Số tiền rút</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">Ngân hàng nhận</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600">Trạng thái</th>
                                        <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">Biên lai</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {withdrawals?.length > 0 ? (
                                        withdrawals.map((req) => (
                                            <tr key={req._id} className="border-b border-gray-100 hover:bg-gray-50">
                                                <td className="px-6 py-4 text-sm text-gray-600">{formatDate(req.createdAt)}</td>
                                                <td className="px-6 py-4 text-sm font-bold text-gray-900 text-right">{formatCurrency(req.amount)}</td>
                                                <td className="px-6 py-4 text-sm text-gray-700">
                                                    <div className="font-medium">{req.bankName}</div>
                                                    <div className="text-xs text-gray-500">{req.accountNumber} - {req.accountName}</div>
                                                </td>
                                                <td className="px-6 py-4 text-sm">
                                                    {req.status === "approved" && <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">Đã duyệt</span>}
                                                    {req.status === "pending" && <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">Đang xử lý</span>}
                                                    {req.status === "rejected" && (
                                                        <div className="flex flex-col gap-1 w-fit">
                                                            <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">Từ chối</span>
                                                            <span className="text-xs text-red-500" title={req.adminNote}>Lý do: {req.adminNote}</span>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-right">
                                                    {req.proofImageUrl ? (
                                                        <button 
                                                            onClick={() => viewProof(req.proofImageUrl)}
                                                            className="text-[#1F7A54] hover:underline flex items-center justify-end gap-1 ml-auto"
                                                        >
                                                            <FileText className="w-4 h-4" /> Xem
                                                        </button>
                                                    ) : (
                                                        <span className="text-gray-400">-</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                                Chưa có yêu cầu rút tiền nào
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            <Modal isOpen={isBankModalOpen} onClose={() => setIsBankModalOpen(false)} title="Cấu hình tài khoản ngân hàng">
                <form onSubmit={handleUpdateBank} className="space-y-4">
                    <div className="p-3 bg-blue-50 text-blue-700 rounded-lg text-sm flex gap-2">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <p>Thông tin này sẽ được sử dụng để Admin chuyển khoản khi bạn tạo yêu cầu rút tiền. Vui lòng nhập chính xác.</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tên ngân hàng (VD: Vietcombank)</label>
                        <input
                            type="text"
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent outline-none"
                            value={bankForm.bankName || ""}
                            onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Số tài khoản</label>
                        <input
                            type="text"
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent outline-none"
                            value={bankForm.accountNumber || ""}
                            onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tên chủ tài khoản</label>
                        <input
                            type="text"
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent outline-none"
                            value={bankForm.accountHolder || ""}
                            onChange={(e) => setBankForm({ ...bankForm, accountHolder: e.target.value.toUpperCase() })}
                        />
                    </div>
                    <div className="flex justify-end gap-3 mt-6">
                        <button type="button" onClick={() => setIsBankModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                            Hủy
                        </button>
                        <button type="submit" className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg hover:bg-[#186042]">
                            Lưu thông tin
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal isOpen={isWithdrawModalOpen} onClose={() => setIsWithdrawModalOpen(false)} title="Tạo yêu cầu rút tiền">
                {!walletData?.bankAccountInfo?.accountNumber ? (
                    <div className="text-center py-6">
                        <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-gray-900">Chưa cấu hình ngân hàng</h3>
                        <p className="text-gray-500 mt-2 mb-4">Bạn cần cập nhật thông tin tài khoản ngân hàng trước khi có thể rút tiền.</p>
                        <button 
                            onClick={() => { setIsWithdrawModalOpen(false); setIsBankModalOpen(true); }}
                            className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg hover:bg-[#186042]"
                        >
                            Cấu hình ngay
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleWithdraw} className="space-y-4">
                        <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex justify-between text-sm mb-2">
                                <span className="text-gray-500">Số dư khả dụng:</span>
                                <span className="font-bold text-gray-900">{formatCurrency(walletData?.walletBalance || 0)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Tài khoản nhận:</span>
                                <span className="font-medium text-gray-900 text-right">
                                    {walletData.bankAccountInfo.bankName}<br/>
                                    {walletData.bankAccountInfo.accountNumber}<br/>
                                    {walletData.bankAccountInfo.accountHolder}
                                </span>
                            </div>
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Số tiền muốn rút (VNĐ)</label>
                            <input
                                type="number"
                                required
                                min="100000"
                                max={Math.max(100000, walletData?.walletBalance || 0)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent outline-none font-bold text-lg"
                                value={withdrawAmount}
                                onChange={(e) => setWithdrawAmount(e.target.value)}
                                placeholder="Nhập số tiền..."
                            />
                            <p className="text-xs text-gray-500 mt-1">Tối thiểu: 100,000đ</p>
                        </div>
                        <div className="flex justify-end gap-3 mt-6">
                            <button type="button" onClick={() => setIsWithdrawModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                                Hủy
                            </button>
                            <button 
                                type="submit" 
                                disabled={!walletData?.walletBalance || walletData.walletBalance < 100000}
                                className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg hover:bg-[#186042] disabled:bg-gray-300 disabled:cursor-not-allowed"
                            >
                                Xác nhận rút
                            </button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Proof Image Viewer */}
            {isProofModalOpen && (
                <div className="fixed inset-0 z-[99] bg-black bg-opacity-75 flex items-center justify-center p-4">
                    <div className="relative bg-white rounded-xl overflow-hidden max-w-3xl w-full">
                        <button 
                            onClick={() => setIsProofModalOpen(false)}
                            className="absolute top-4 right-4 p-2 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70 transition-all z-10"
                        >
                            <X className="w-6 h-6" />
                        </button>
                        <div className="p-4 border-b border-gray-200">
                            <h3 className="font-bold text-lg">Biên lai chuyển khoản</h3>
                        </div>
                        <div className="p-4 flex justify-center bg-gray-100 min-h-[400px]">
                            <img src={proofImage} alt="Proof" className="max-h-[70vh] object-contain" />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FinancePage;
