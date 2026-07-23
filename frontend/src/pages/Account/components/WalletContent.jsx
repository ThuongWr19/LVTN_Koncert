import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import userServices from "../../../services/userServices";
import { formatCurrency } from "../../../utils/formatters";

const WalletContent = () => {
	const [balance, setBalance] = useState(0);
	const [bankInfo, setBankInfo] = useState({ bankName: "", accountName: "", accountNumber: "" });
	const [transactions, setTransactions] = useState([]);
	const [loading, setLoading] = useState(true);

	const [withdrawAmount, setWithdrawAmount] = useState("");
	const [isWithdrawing, setIsWithdrawing] = useState(false);
	const [isSavingBank, setIsSavingBank] = useState(false);
	const [showWithdrawModal, setShowWithdrawModal] = useState(false);

	useEffect(() => {
		fetchWalletData();
	}, []);

	const fetchWalletData = async () => {
		try {
			const res = await userServices.getWallet();
			if (res.data.success) {
				setBalance(res.data.balance || 0);
				if (res.data.bankInfo) {
					setBankInfo(res.data.bankInfo);
				}
				setTransactions(res.data.transactions || []);
			}
		} catch (error) {
			toast.error("Lỗi khi tải thông tin ví");
		} finally {
			setLoading(false);
		}
	};

	const handleSaveBankInfo = async (e) => {
		e.preventDefault();
		if (!bankInfo.bankName || !bankInfo.accountName || !bankInfo.accountNumber) {
			toast.error("Vui lòng điền đủ thông tin ngân hàng");
			return;
		}
		setIsSavingBank(true);
		try {
			const res = await userServices.updateBankInfo(bankInfo);
			if (res.data.success) {
				toast.success("Lưu thông tin thành công");
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi khi lưu thông tin");
		} finally {
			setIsSavingBank(false);
		}
	};

	const handleWithdraw = async (e) => {
		e.preventDefault();
		const amount = parseInt(withdrawAmount);
		if (isNaN(amount) || amount < 100000) {
			toast.error("Số tiền rút tối thiểu là 100.000đ");
			return;
		}
		if (amount > balance) {
			toast.error("Số dư không đủ");
			return;
		}
		
		setIsWithdrawing(true);
		try {
			const res = await userServices.requestWithdrawal({ amount });
			if (res.data.success) {
				toast.success("Đã gửi yêu cầu rút tiền thành công!");
				setShowWithdrawModal(false);
				setWithdrawAmount("");
				fetchWalletData(); // Refresh data
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi khi rút tiền");
		} finally {
			setIsWithdrawing(false);
		}
	};

	if (loading) {
		return <div className="p-4 text-center">Đang tải thông tin ví...</div>;
	}

	return (
		<div className="flex flex-col gap-6 p-4">
			<h2 className="text-2xl font-bold border-b border-gray-300 pb-2">Ví của tôi</h2>

			{/* Balance Card */}
			<div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl p-6 text-white shadow-lg flex flex-col md:flex-row justify-between items-center gap-4">
				<div>
					<p className="text-sm opacity-80 mb-1">Số dư khả dụng</p>
					<h3 className="text-4xl font-bold">{formatCurrency(balance)}</h3>
				</div>
				<button 
					onClick={() => {
						if (!bankInfo.bankName || !bankInfo.accountNumber) {
							toast.error("Vui lòng cập nhật thông tin Ngân hàng ở bên dưới trước khi rút tiền.");
							return;
						}
						setShowWithdrawModal(true);
					}}
					className="px-6 py-3 bg-white text-indigo-600 font-bold rounded-full hover:bg-gray-100 transition-colors shadow-md"
				>
					Rút tiền
				</button>
			</div>

			{/* Bank Info */}
			<div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
				<h3 className="text-lg font-bold mb-4">Thông tin Ngân hàng nhận tiền</h3>
				<form onSubmit={handleSaveBankInfo} className="grid grid-cols-1 md:grid-cols-2 gap-4">
					<div className="flex flex-col gap-1">
						<label className="text-sm font-semibold">Tên Ngân hàng (VD: Vietcombank)</label>
						<input 
							type="text" 
							value={bankInfo.bankName}
							onChange={(e) => setBankInfo({...bankInfo, bankName: e.target.value})}
							className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
							placeholder="Ngân hàng..."
						/>
					</div>
					<div className="flex flex-col gap-1">
						<label className="text-sm font-semibold">Số Tài Khoản</label>
						<input 
							type="text" 
							value={bankInfo.accountNumber}
							onChange={(e) => setBankInfo({...bankInfo, accountNumber: e.target.value})}
							className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
							placeholder="Số tài khoản..."
						/>
					</div>
					<div className="flex flex-col gap-1 md:col-span-2">
						<label className="text-sm font-semibold">Tên Chủ Tài Khoản (Không dấu)</label>
						<input 
							type="text" 
							value={bankInfo.accountName}
							onChange={(e) => setBankInfo({...bankInfo, accountName: e.target.value.toUpperCase()})}
							className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
							placeholder="NGUYEN VAN A"
						/>
					</div>
					<div className="md:col-span-2 flex justify-end">
						<button 
							type="submit" 
							disabled={isSavingBank}
							className="px-6 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 disabled:opacity-50"
						>
							{isSavingBank ? "Đang lưu..." : "Lưu Thông Tin"}
						</button>
					</div>
				</form>
			</div>

			{/* Transaction History */}
			<div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm mt-4">
				<h3 className="text-lg font-bold mb-4">Lịch sử Giao dịch</h3>
				{transactions.length === 0 ? (
					<div className="text-center text-gray-500 py-4">Chưa có giao dịch nào</div>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full text-left border-collapse">
							<thead>
								<tr className="bg-gray-100 text-gray-700 text-sm">
									<th className="p-3 border-b">Thời gian</th>
									<th className="p-3 border-b">Loại</th>
									<th className="p-3 border-b">Số tiền</th>
									<th className="p-3 border-b">Trạng thái</th>
									<th className="p-3 border-b">Chi tiết</th>
								</tr>
							</thead>
							<tbody>
								{transactions.map((t) => (
									<tr key={t._id} className="border-b hover:bg-gray-50 text-sm">
										<td className="p-3">{new Date(t.createdAt).toLocaleString("vi-VN")}</td>
										<td className="p-3 font-semibold">
											{t.type === "resale_sale" && <span className="text-green-600">Tiền vào</span>}
											{t.type === "withdrawal" && <span className="text-red-500">Rút tiền</span>}
											{t.type === "deposit" && <span className="text-blue-500">Nạp tiền</span>}
										</td>
										<td className="p-3 font-bold">
											{["resale_sale", "deposit"].includes(t.type) ? "+" : "-"}
											{formatCurrency(t.amount)}
										</td>
										<td className="p-3">
											{t.status === "success" && <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs">Thành công</span>}
											{t.status === "pending" && <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-xs">Đang chờ</span>}
											{t.status === "failed" && <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs">Thất bại</span>}
										</td>
										<td className="p-3 text-gray-600">{t.description}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>

			{/* Withdraw Modal */}
			{showWithdrawModal && (
				<div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
					<div className="bg-white rounded-xl p-6 w-full max-w-md">
						<h3 className="text-xl font-bold mb-4">Rút tiền về Ngân hàng</h3>
						<div className="bg-gray-100 p-3 rounded-md mb-4 text-sm text-gray-700">
							<p><strong>Ngân hàng:</strong> {bankInfo.bankName}</p>
							<p><strong>Số tài khoản:</strong> {bankInfo.accountNumber}</p>
							<p><strong>Chủ tài khoản:</strong> {bankInfo.accountName}</p>
						</div>
						<form onSubmit={handleWithdraw}>
							<div className="flex flex-col gap-2 mb-6">
								<label className="text-sm font-semibold">Nhập số tiền muốn rút (VNĐ)</label>
								<input 
									type="number" 
									value={withdrawAmount}
									onChange={(e) => setWithdrawAmount(e.target.value)}
									className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 text-lg font-bold"
									placeholder="100000"
									min="100000"
									max={balance}
								/>
								<span className="text-xs text-gray-500">Tối thiểu: 100,000đ. Tối đa: {formatCurrency(balance)}</span>
							</div>
							<div className="flex justify-end gap-3">
								<button 
									type="button" 
									onClick={() => setShowWithdrawModal(false)}
									className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
								>
									Hủy
								</button>
								<button 
									type="submit" 
									disabled={isWithdrawing}
									className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 disabled:opacity-50"
								>
									{isWithdrawing ? "Đang xử lý..." : "Xác nhận Rút tiền"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
};

export default WalletContent;
