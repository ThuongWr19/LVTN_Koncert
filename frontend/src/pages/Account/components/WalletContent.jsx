import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import { useSelector } from "react-redux";
import userServices from "../../../services/userServices";
import { formatCurrency } from "../../../utils/formatters";
import { API_BASE_URL } from "../../../utils/constants";

const SOCKET_URL = API_BASE_URL.replace("/api", "");
const walletSocket = io(SOCKET_URL, { withCredentials: true, autoConnect: false });

const WalletContent = () => {
    const { user } = useSelector((state) => state.auth);
    const [balance, setBalance] = useState(0);
    const [bankInfo, setBankInfo] = useState({ bankName: "", accountName: "", accountNumber: "" });
	const [transactions, setTransactions] = useState([]);
	const [loading, setLoading] = useState(true);

	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [filterType, setFilterType] = useState("all");
	const [filterStatus, setFilterStatus] = useState("all");
	const [searchQuery, setSearchQuery] = useState("");
	const [searchInput, setSearchInput] = useState("");

	const [withdrawAmount, setWithdrawAmount] = useState("");
	const [isWithdrawing, setIsWithdrawing] = useState(false);
    const [isSavingBank, setIsSavingBank] = useState(false);
    const [showWithdrawModal, setShowWithdrawModal] = useState(false);

    const [topupAmount, setTopupAmount] = useState("");
    const [isTopuping, setIsTopuping] = useState(false);
    const [showTopupModal, setShowTopupModal] = useState(false);
    const [topupData, setTopupData] = useState(null);

	const fetchWalletData = async () => {
		try {
			const res = await userServices.getWallet({
				page,
				limit: 10,
				type: filterType,
				status: filterStatus,
				search: searchQuery
			});
			if (res.data.success) {
				setBalance(res.data.balance || 0);
				if (res.data.bankInfo) {
					setBankInfo(res.data.bankInfo);
				}
				setTransactions(res.data.transactions || []);
				setTotalPages(res.data.pagination?.totalPages || 1);
			}
		} catch (error) {
			toast.error("Lỗi khi tải thông tin ví");
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchWalletData();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [page, filterType, filterStatus, searchQuery]);

	useEffect(() => {

        walletSocket.connect();
		
		const joinRoom = () => {
			const currentUserId = user?.userId || user?._id || user?.id;
			if (currentUserId) {
				console.log("Debug Socket: Emitting join_user for userId:", currentUserId);
				walletSocket.emit("join_user", currentUserId);
			} else {
				console.log("Debug Socket: No user ID found in Redux state", user);
			}
		};

		if (walletSocket.connected) {
			console.log("Debug Socket: Already connected, calling joinRoom");
			joinRoom();
		}

		walletSocket.on("connect", () => {
			console.log("Debug Socket: Connected event fired, calling joinRoom");
			joinRoom();
		});

        walletSocket.on("new_notification", (data) => {
			console.log("Debug Socket: Received new_notification", data);
            if (data.title === "Nạp tiền thành công") {
                toast.success(data.message, { duration: 5000 });
                setShowTopupModal(false);
                setTopupData(null);
                setTopupAmount("");
                fetchWalletData();
            }
        });

        return () => {
            walletSocket.off("connect");
            walletSocket.off("new_notification");
            walletSocket.disconnect();
        };
		// eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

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
                fetchWalletData();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi rút tiền");
        } finally {
            setIsWithdrawing(false);
        }
    };

    const handleTopup = async (e) => {
        e.preventDefault();
        const amount = parseInt(topupAmount);
        if (isNaN(amount) || amount < 10000) {
            toast.error("Số tiền nạp tối thiểu là 10.000đ");
            return;
        }

        setIsTopuping(true);
        try {
            const res = await userServices.topupWallet({ amount });
            if (res.data.success) {
                setTopupData(res.data.data);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi khi tạo yêu cầu nạp tiền");
        } finally {
            setIsTopuping(false);
        }
    };

    if (loading) {
        return <div className="p-4 text-center">Đang tải thông tin ví...</div>;
    }

    return (
        <div className="flex flex-col gap-6 p-4">
            <h2 className="text-2xl font-bold border-b border-gray-300 pb-2">Ví của tôi</h2>

            <div className="bg-linear-to-r from-blue-500 to-indigo-600 rounded-xl p-6 text-white shadow-lg flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <p className="text-sm opacity-80 mb-1">Số dư khả dụng</p>
                    <h3 className="text-4xl font-bold">{formatCurrency(balance)}</h3>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowTopupModal(true)}
                        className="px-6 py-3 bg-green-500 text-white font-bold rounded-full hover:bg-green-600 transition-colors shadow-md border-2 border-transparent"
                    >
                        Nạp tiền
                    </button>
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
            </div>

            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold mb-4">Thông tin Ngân hàng nhận tiền</h3>
                <form onSubmit={handleSaveBankInfo} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                        <label className="text-sm font-semibold">Tên Ngân hàng (VD: Vietcombank)</label>
                        <input
                            type="text"
                            value={bankInfo.bankName}
                            onChange={(e) => setBankInfo({ ...bankInfo, bankName: e.target.value })}
                            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
                            placeholder="Ngân hàng..."
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-sm font-semibold">Số Tài Khoản</label>
                        <input
                            type="text"
                            value={bankInfo.accountNumber}
                            onChange={(e) => setBankInfo({ ...bankInfo, accountNumber: e.target.value })}
                            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
                            placeholder="Số tài khoản..."
                        />
                    </div>
                    <div className="flex flex-col gap-1 md:col-span-2">
                        <label className="text-sm font-semibold">Tên Chủ Tài Khoản (Không dấu)</label>
                        <input
                            type="text"
                            value={bankInfo.accountName}
                            onChange={(e) => setBankInfo({ ...bankInfo, accountName: e.target.value.toUpperCase() })}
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

            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm mt-4">
                <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                    <h3 className="text-lg font-bold">Lịch sử Giao dịch</h3>
                    <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                        <input
                            type="text"
                            placeholder="Tìm kiếm chi tiết..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    setSearchQuery(searchInput);
                                    setPage(1);
                                }
                            }}
                            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 w-full sm:w-48 text-sm"
                        />
                        <button
                            onClick={() => {
                                setSearchQuery(searchInput);
                                setPage(1);
                            }}
                            className="px-3 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
                        >
                            Tìm
                        </button>
                        <select
                            value={filterType}
                            onChange={(e) => {
                                setFilterType(e.target.value);
                                setPage(1);
                            }}
                            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 w-full sm:w-auto text-sm bg-white"
                        >
                            <option value="all">Tất cả Loại</option>
                            <option value="deposit">Nạp tiền (Admin)</option>
                            <option value="topup">Nạp tiền (User)</option>
                            <option value="withdrawal">Rút tiền</option>
                            <option value="ticket_purchase">Mua vé</option>
                            <option value="resale_sale">Bán lại vé</option>
                            <option value="refund">Hoàn tiền</option>
                        </select>
                        <select
                            value={filterStatus}
                            onChange={(e) => {
                                setFilterStatus(e.target.value);
                                setPage(1);
                            }}
                            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 w-full sm:w-auto text-sm bg-white"
                        >
                            <option value="all">Tất cả TT</option>
                            <option value="success">Thành công</option>
                            <option value="pending">Đang chờ</option>
                            <option value="failed">Thất bại</option>
                        </select>
                    </div>
                </div>

                {transactions.length === 0 ? (
                    <div className="text-center text-gray-500 py-8 border rounded-lg bg-gray-50">
                        Chưa có giao dịch nào phù hợp với bộ lọc.
                    </div>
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
                                            {t.type === "resale_sale" && (
                                                <span className="text-green-600">Tiền vào</span>
                                            )}
                                            {t.type === "withdrawal" && <span className="text-red-500">Rút tiền</span>}
                                            {t.type === "deposit" && <span className="text-blue-500">Nạp tiền</span>}
                                        </td>
                                        <td className="p-3 font-bold">
                                            {["resale_sale", "deposit"].includes(t.type) ? "+" : "-"}
                                            {formatCurrency(t.amount)}
                                        </td>
                                        <td className="p-3">
                                            {t.status === "success" && (
                                                <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs">
                                                    Thành công
                                                </span>
                                            )}
                                            {t.status === "pending" && (
                                                <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-xs">
                                                    Đang chờ
                                                </span>
                                            )}
                                            {t.status === "failed" && (
                                                <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs">
                                                    Thất bại
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-3 text-gray-600">{t.description}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {transactions.length > 0 && totalPages > 1 && (
                    <div className="flex justify-between items-center mt-6">
                        <button
                            onClick={() => setPage(page - 1)}
                            disabled={page === 1}
                            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                        >
                            Trang trước
                        </button>
                        <span className="text-sm font-medium text-gray-700">
                            Trang {page} / {totalPages}
                        </span>
                        <button
                            onClick={() => setPage(page + 1)}
                            disabled={page === totalPages}
                            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                        >
                            Trang sau
                        </button>
                    </div>
                )}
            </div>

            {showWithdrawModal && (
                <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">Rút tiền về Ngân hàng</h3>
                        <div className="bg-gray-100 p-3 rounded-md mb-4 text-sm text-gray-700">
                            <p>
                                <strong>Ngân hàng:</strong> {bankInfo.bankName}
                            </p>
                            <p>
                                <strong>Số tài khoản:</strong> {bankInfo.accountNumber}
                            </p>
                            <p>
                                <strong>Chủ tài khoản:</strong> {bankInfo.accountName}
                            </p>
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
                                <span className="text-xs text-gray-500">
                                    Tối thiểu: 100,000đ. Tối đa: {formatCurrency(balance)}
                                </span>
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

            {showTopupModal && (
                <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">Nạp tiền vào Ví</h3>
                        {!topupData ? (
                            <form onSubmit={handleTopup}>
                                <div className="flex flex-col gap-2 mb-6">
                                    <label className="text-sm font-semibold">Nhập số tiền muốn nạp (VNĐ)</label>
                                    <input
                                        type="number"
                                        value={topupAmount}
                                        onChange={(e) => setTopupAmount(e.target.value)}
                                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 text-lg font-bold"
                                        placeholder="10000"
                                        min="10000"
                                    />
                                    <span className="text-xs text-gray-500">Tối thiểu: 10.000đ</span>
                                </div>
                                <div className="flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setShowTopupModal(false)}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isTopuping}
                                        className="px-4 py-2 bg-green-500 text-white font-semibold rounded-md hover:bg-green-600 disabled:opacity-50"
                                    >
                                        {isTopuping ? "Đang xử lý..." : "Tiếp tục"}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="flex flex-col items-center">
                                <p className="text-center text-sm text-gray-600 mb-4">
                                    Vui lòng dùng ứng dụng ngân hàng quét mã QR dưới đây để nạp tiền. Giao dịch sẽ tự
                                    động được cập nhật.
                                </p>
                                <img
                                    src={topupData.qrCodeUrl}
                                    alt="QR Code"
                                    className="w-64 h-64 object-contain rounded-lg border shadow-sm mb-4"
                                />
                                <div className="w-full bg-gray-50 p-4 rounded-lg text-sm mb-4">
                                    <div className="flex justify-between mb-2">
                                        <span className="text-gray-500">Ngân hàng:</span>
                                        <span className="font-semibold">{topupData.bankName}</span>
                                    </div>
                                    <div className="flex justify-between mb-2">
                                        <span className="text-gray-500">Số tài khoản:</span>
                                        <span className="font-semibold">{topupData.bankAccount}</span>
                                    </div>
                                    <div className="flex justify-between mb-2">
                                        <span className="text-gray-500">Số tiền nạp:</span>
                                        <span className="font-semibold text-blue-600">
                                            {formatCurrency(topupData.amount)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Nội dung CK:</span>
                                        <span className="font-bold">{topupData.paymentCode}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        setShowTopupModal(false);
                                        setTopupData(null);
                                        setTopupAmount("");
                                        // Tải lại dữ liệu để lỡ tiền vào r thì nó hiện
                                        fetchWalletData();
                                    }}
                                    className="w-full py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700"
                                >
                                    Đóng
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default WalletContent;
