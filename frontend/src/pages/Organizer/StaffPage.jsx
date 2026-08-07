import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useOutletContext } from "react-router-dom";
import { Search, UserPlus, Edit, Trash2, Mail, ShieldCheck, ChevronLeft, ChevronRight, CalendarPlus, AlertCircle, Info } from "lucide-react";
import toast from "react-hot-toast";
import organizerService from "../../services/organizerService";
import eventService from "../../services/eventService";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Modal from "../../components/common/Modal";
import ConfirmModal from "../../components/common/ConfirmModal";
import Select from "../../components/common/Select";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { importFromExcel, exportToExcel } from "../../utils/excelUtils";

const StaffPage = () => {
	const { orgRole, isLoadingOrg } = useOutletContext();
	const { user } = useSelector((state) => state.auth);
	const [members, setMembers] = useState([]);
	const [loading, setLoading] = useState(true);

	const [searchTerm, setSearchTerm] = useState("");
	const [filterRole, setFilterRole] = useState("all");
	const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null });
	const [isImportInfoModalOpen, setIsImportInfoModalOpen] = useState(false);
	const [currentPage, setCurrentPage] = useState(1);
	const itemsPerPage = 5;

	const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
	const [inviteForm, setInviteForm] = useState({ email: "", role: "staff" });
	const [isEditModalOpen, setIsEditModalOpen] = useState(false);
	const [editForm, setEditForm] = useState({ userId: "", role: "" });
	const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
	const [assignForm, setAssignForm] = useState({ userId: "", eventIds: [] });
	const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, userId: null });
	const [availableEvents, setAvailableEvents] = useState([]);
	const [orgEvents, setOrgEvents] = useState([]);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const fetchMembers = async () => {
		try {
			setLoading(true);
			const response = await organizerService.getOrgMembers();
			if (response.data.success) {
				setMembers(response.data.data.members);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Không thể tải danh sách nhân sự");
		} finally {
			setLoading(false);
		}
	};

	const fetchOrgEvents = async () => {
		try {
			const response = await eventService.getOrgEvents({ limit: 1000 });
			if (response.data.success) {
				const validEvents = response.data.data.events.filter(e => !["completed", "cancelled", "removed"].includes(e.status));
				setOrgEvents(validEvents);
			}
		} catch (error) {
			console.log("Error fetching events:", error);
		}
	};

	useEffect(() => {
		if (!isLoadingOrg && (orgRole === "owner" || orgRole === "manager")) {
			Promise.resolve().then(() => fetchMembers());
			fetchOrgEvents();
		}
	}, [isLoadingOrg, orgRole]);

	const handleInvite = async (e) => {
		e.preventDefault();
		if (!inviteForm.email) return toast.error("Vui lòng nhập email");
		try {
			setIsSubmitting(true);
			const response = await organizerService.inviteStaff(inviteForm);
			if (response.data.success) {
				toast.success("Đã gửi lời mời thành công");
				setIsInviteModalOpen(false);
				setInviteForm({ email: "", role: "staff" });
				fetchMembers();
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi khi mời nhân sự");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleImport = async (e) => {
		const file = e.target.files[0];
		if (!file) return;
		try {
			toast.loading("Đang xử lý import...", { id: "import" });
			const data = await importFromExcel(file);
			if (!data || data.length === 0) {
				return toast.error("File trống", { id: "import" });
			}
			
			let successCount = 0;
			let errorCount = 0;
			
			for (const item of data) {
				try {
					const email = item["Email"] || item["email"];
					const role = item["Vai trò"] || item["Role"] || "staff";
					if (email) {
						await organizerService.inviteStaff({ email, role: role.toLowerCase() });
						successCount++;
					} else {
						errorCount++;
					}
				} catch (err) {
					errorCount++;
				}
			}
			toast.success(`Import xong: ${successCount} thành công, ${errorCount} lỗi`, { id: "import" });
			fetchMembers();
		} catch (error) {
			toast.error("Lỗi đọc file Excel", { id: "import" });
		} finally {
			e.target.value = "";
		}
	};

	const handleEditRole = async (e) => {
		e.preventDefault();
		try {
			setIsSubmitting(true);
			const response = await organizerService.changeStaffRole(editForm.userId, { role: editForm.role });
			if (response.data.success) {
				toast.success("Cập nhật vai trò thành công");
				setIsEditModalOpen(false);
				fetchMembers();
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi khi cập nhật vai trò");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleDownloadSample = () => {
		const sampleData = [
			{
				"Email": "nguyenvana@gmail.com",
				"Vai trò": "manager"
			},
			{
				"Email": "tranvanb@gmail.com",
				"Vai trò": "staff"
			}
		];
		exportToExcel(sampleData, "Mau_Nhap_Nhan_Su");
	};

	const handleDelete = async () => {
		if (!confirmDelete.userId) return;
		try {
			const response = await organizerService.revokeStaff(confirmDelete.userId);
			if (response.data.success) {
				toast.success("Xóa nhân viên thành công");
				fetchMembers();
				setConfirmDelete({ isOpen: false, userId: null });
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi khi xóa nhân viên");
		}
	};

	const handleOpenAssignModal = async (member) => {
		setAssignForm({ userId: member.userId, eventIds: [] });
		setIsAssignModalOpen(true);
		try {
			const response = await organizerService.getAssignedEvents(member.userId);
			if (response.data.success) {
				setAssignForm({ userId: member.userId, eventIds: response.data.data });
			}
		} catch (error) {
			toast.error("Không thể lấy danh sách sự kiện đã phân công");
		}
	};

	const handleSaveAssignments = async (e) => {
		e.preventDefault();
		try {
			setIsSubmitting(true);
			const response = await organizerService.assignEventsToStaff(assignForm.userId, assignForm.eventIds);
			if (response.data.success) {
				toast.success("Phân công sự kiện thành công");
				setIsAssignModalOpen(false);
			}
		} catch (error) {
			toast.error(error.response?.data?.message || "Lỗi phân công sự kiện");
		} finally {
			setIsSubmitting(false);
		}
	};

	const toggleEventSelection = (eventId) => {
		setAssignForm(prev => {
			if (prev.eventIds.includes(eventId)) {
				return { ...prev, eventIds: prev.eventIds.filter(id => id !== eventId) };
			} else {
				return { ...prev, eventIds: [...prev.eventIds, eventId] };
			}
		});
	};

	const filteredMembers = members.filter((member) => {
		if (user && member.userId === (user.userId || user._id)) return false;
		const matchesSearch = (member.fullName || "").toLowerCase().includes(searchTerm.toLowerCase()) || (member.email || "").toLowerCase().includes(searchTerm.toLowerCase());
		const matchesRole = filterRole === "all" || member.role === filterRole;
		return matchesSearch && matchesRole;
	});

	const totalPages = Math.ceil(filteredMembers.length / itemsPerPage);
	const currentMembers = filteredMembers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

	const currentUserRole = members.find(m => m.userId === (user?.userId || user?._id))?.role || "staff";

	if (isLoadingOrg) return <LoadingSpinner />;

	if (orgRole !== "owner" && orgRole !== "manager") {
		return (
			<div className="flex flex-col items-center justify-center h-full space-y-4 bg-gray-50">
				<AlertCircle className="w-16 h-16 text-red-500" />
				<h2 className="text-2xl font-bold text-gray-800">Không có quyền truy cập</h2>
				<p className="text-gray-500">Chỉ Chủ sở hữu (Owner) hoặc Quản lý (Manager) mới được phép truy cập trang Quản lý Nhân sự.</p>
			</div>
		);
	}

	return (
		<div className="p-6 max-w-7xl mx-auto">
			<div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
				<div>
					<h1 className="text-3xl font-black text-gray-900 tracking-tight">Quản lý nhân sự</h1>
					<p className="text-gray-500 mt-1">Thêm, chỉnh sửa và phân quyền cho đội ngũ vận hành sự kiện của bạn.</p>
				</div>
				{["owner", "manager"].includes(currentUserRole) && (
					<div className="flex gap-2 items-center">
						<button
                            onClick={() => setIsImportInfoModalOpen(true)}
                            className="p-1.5 text-gray-400 hover:text-[#2EB87E] hover:bg-emerald-50 rounded-lg transition-colors border border-transparent hover:border-[#2EB87E]"
                            title="Hướng dẫn nhập file"
                        >
                            <Info size={20} />
                        </button>
						<label className="cursor-pointer w-fit px-3 py-1.5 mt-0 border border-[#2EB87E] text-[#2EB87E] hover:bg-emerald-50 rounded-lg flex items-center justify-center gap-2 shadow-sm font-medium text-sm">
							<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
							Nhập Excel
							<input type="file" accept=".xlsx, .xls, .csv" className="hidden" onChange={handleImport} />
						</label>
						<Button
							onClick={() => setIsInviteModalOpen(true)}
							className="w-fit! px-3 py-1.5 mt-0 bg-[#2EB87E] hover:bg-[#259767] text-white rounded-lg flex items-center justify-center gap-2 shadow-sm font-medium">
							<UserPlus className="w-4 h-4" />
							Thêm nhân viên
						</Button>
					</div>
				)}
			</div>

			
			<div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row gap-4">
				<div className="flex-1 relative">
					<Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
					<input
						type="text"
						placeholder="Tìm kiếm theo tên, email..."
						value={searchTerm}
						onChange={(e) => {
							setSearchTerm(e.target.value);
							setCurrentPage(1);
						}}
						className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none transition-all text-sm focus:border-[#1F7A54]"
					/>
				</div>
				<div className="w-full md:w-48">
					<select
						value={filterRole}
						onChange={(e) => {
							setFilterRole(e.target.value);
							setCurrentPage(1);
						}}
						className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none text-sm focus:border-[#1F7A54] cursor-pointer">
						<option value="all">Tất cả vai trò</option>
						<option value="manager">Manager</option>
						<option value="staff">Staff</option>
					</select>
				</div>
			</div>

			
			<div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
				<div className="overflow-x-auto">
					<table className="w-full text-left border-collapse">
						<thead>
							<tr className="bg-gray-50 border-b border-gray-200 text-sm text-gray-600 font-bold uppercase">
								<th className="px-6 py-4 w-5/12">Nhân viên</th>
								<th className="px-6 py-4 w-3/12">Vai trò</th>
								<th className="px-6 py-4 w-2/12">Trạng thái</th>
								<th className="px-6 py-4 text-right w-2/12">Hành động</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-100">
							{loading ? (
								<tr>
									<td
										colSpan="4"
										className="px-6 py-8 text-center text-gray-500">
										Đang tải dữ liệu...
									</td>
								</tr>
							) : currentMembers.length > 0 ? (
								currentMembers.map((member, index) => (
									<tr
										key={index}
										className="hover:bg-gray-50 transition-colors">
										<td className="px-6 py-4">
											<div className="flex items-center gap-4">
												{member.avatarUrl ? (
													<img
														src={member.avatarUrl}
														alt={member.fullName || "Avatar"}
														className="w-10 h-10 rounded-full object-cover border border-gray-200 shadow-sm"
													/>
												) : (
													<div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold border border-emerald-200 shadow-sm">
														{(member.fullName || member.email).charAt(0).toUpperCase()}
													</div>
												)}
												<div>
													<div className="font-bold text-gray-900">{member.fullName || "Chưa cập nhật tên"}</div>
													<div className="text-sm text-gray-500">{member.email}</div>
												</div>
											</div>
										</td>
										<td className="px-6 py-4">
											<div className="inline-flex items-center px-3 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100 font-medium text-sm">
												{member.role === "owner" ? "Owner (Chủ tổ chức)" : member.role === "manager" ? "Manager" : "Staff"}
											</div>
										</td>
										<td className="px-6 py-4">
											<div className="flex items-center gap-2">
												<span className={`w-2 h-2 rounded-full ${
													member.status === "pending" ? "bg-amber-400" : 
													member.status === "revoked" ? "bg-gray-400" : 
													member.status === "rejected" ? "bg-red-400" : 
													"bg-[#2EB87E]"
												}`}></span>
												<span className={`text-sm font-medium ${
													member.status === "pending" ? "text-amber-600" : 
													member.status === "revoked" ? "text-gray-500" : 
													member.status === "rejected" ? "text-red-500" : 
													"text-gray-700"
												}`}>
													{member.status === "pending" ? "Chờ xác nhận" : 
													 member.status === "revoked" ? "Đã thu hồi" : 
													 member.status === "rejected" ? "Đã từ chối" : 
													 "Hoạt động"}
												</span>
											</div>
										</td>
										<td className="px-6 py-4 text-right">
											{member.role !== "owner" && !["revoked", "rejected"].includes(member.status) && (
												<div className="flex items-center justify-end gap-3">
													{member.role === "manager" && currentUserRole === "owner" && (
														<button
															onClick={() => handleOpenAssignModal(member)}
															className="text-gray-400 hover:text-emerald-600 transition-colors"
															title="Phân công sự kiện">
															<CalendarPlus className="w-4 h-4" />
														</button>
													)}
													<button
														onClick={() => {
															setEditForm({ userId: member.userId, role: member.role });
															setIsEditModalOpen(true);
														}}
														className="text-gray-400 hover:text-blue-600 transition-colors"
														title="Chỉnh sửa vai trò">
														<Edit className="w-4 h-4" />
													</button>
													<button
														onClick={() => setConfirmDelete({ isOpen: true, userId: member.userId })}
														className="text-gray-400 hover:text-red-600 transition-colors"
														title="Xóa nhân viên">
														<Trash2 className="w-4 h-4" />
													</button>
												</div>
											)}
										</td>
									</tr>
								))
							) : (
								<tr>
									<td
										colSpan="4"
										className="px-6 py-8 text-center text-gray-500">
										Không tìm thấy nhân viên nào phù hợp.
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>

				{!loading && totalPages > 1 && (
					<div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-200">
						<span className="text-sm text-gray-500">
							Hiển thị {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredMembers.length)} của {filteredMembers.length} nhân viên
						</span>
						<div className="flex items-center gap-2">
							<button
								onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
								disabled={currentPage === 1}
								className="p-1 rounded-md text-gray-500 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
								<ChevronLeft className="w-5 h-5" />
							</button>
							<button
								onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
								disabled={currentPage === totalPages}
								className="p-1 rounded-md text-gray-500 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
								<ChevronRight className="w-5 h-5" />
							</button>
						</div>
					</div>
				)}
			</div>

            <Modal isOpen={isImportInfoModalOpen} onClose={() => setIsImportInfoModalOpen(false)} title="Hướng dẫn nhập file Excel">
				<div className="space-y-4 text-gray-600 text-sm p-2">
					<p>Để thêm nhiều nhân sự cùng lúc, hãy tải lên file Excel (.xlsx, .xls) hoặc CSV với các cột sau:</p>
					
					<div className="border border-gray-200 rounded-lg overflow-hidden">
						<table className="w-full text-left border-collapse text-xs">
							<thead className="bg-gray-50 text-gray-700">
								<tr>
									<th className="px-3 py-2 font-medium border-b">Tên Cột</th>
									<th className="px-3 py-2 font-medium border-b w-20">Bắt buộc</th>
									<th className="px-3 py-2 font-medium border-b">Mô tả & Ví dụ</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-gray-100">
								<tr>
									<td className="px-3 py-2 font-semibold text-gray-900">Email</td>
									<td className="px-3 py-2 text-red-500 font-medium">Có</td>
									<td className="px-3 py-2">Địa chỉ email của nhân viên. VD: <code>nguyenvana@gmail.com</code></td>
								</tr>
								<tr>
									<td className="px-3 py-2 font-semibold text-gray-900">Vai trò / Role</td>
									<td className="px-3 py-2 text-gray-500">Không</td>
									<td className="px-3 py-2"><code>owner</code>, <code>manager</code> hoặc <code>staff</code>. Mặc định là <code>staff</code></td>
								</tr>
							</tbody>
						</table>
					</div>

					<div className="flex justify-end pt-2">
						<button 
							onClick={handleDownloadSample}
							className="px-4 py-2 bg-[#2EB87E] text-white rounded-lg font-medium hover:bg-[#259767] transition-colors flex items-center gap-2 text-sm"
						>
							<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
							Tải file mẫu
						</button>
					</div>
				</div>
			</Modal>
			
			<Modal
				isOpen={isInviteModalOpen}
				onClose={() => !isSubmitting && setIsInviteModalOpen(false)}
				title="Thêm nhân viên mới"
				icon={UserPlus}
				iconColor="text-[#1F7A54]"
				footer={
					<>
						<Button
							type="button"
							onClick={() => setIsInviteModalOpen(false)}
							disabled={isSubmitting}
							className="mt-0! bg-gray-200! text-gray-700 hover:bg-gray-300!">
							Hủy
						</Button>
						<Button
							onClick={handleInvite}
							disabled={isSubmitting}
							className="mt-0!">
							{isSubmitting ? "Đang gửi..." : "Gửi lời mời"}
						</Button>
					</>
				}>
				<form
					className="space-y-4"
					onSubmit={handleInvite}>
					<Input
						label="Địa chỉ Email"
						icon={Mail}
						type="email"
						value={inviteForm.email}
						onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
						placeholder="nhanvien@example.com"
						required
					/>
					<div className="space-y-1.5">
						<label className="block text-sm font-bold text-gray-700">Vai trò</label>
						<div className="relative">
							<ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
							<select
								value={inviteForm.role}
								onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
								className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none transition-all text-sm focus:border-[#1F7A54]">
								<option value="staff">Staff (Chỉ kiểm duyệt vé)</option>
								{currentUserRole === "owner" && (
									<option value="manager">Manager (Quản lý sự kiện, vé)</option>
								)}
							</select>
						</div>
					</div>
				</form>
			</Modal>

			
			<Modal
				isOpen={isEditModalOpen}
				onClose={() => !isSubmitting && setIsEditModalOpen(false)}
				title="Chỉnh sửa vai trò"
				icon={Edit}
				iconColor="text-blue-600"
				footer={
					<>
						<Button
							type="button"
							onClick={() => setIsEditModalOpen(false)}
							disabled={isSubmitting}
							className="mt-0! bg-gray-200! text-gray-700 hover:bg-gray-300!">
							Hủy
						</Button>
						<Button
							onClick={handleEditRole}
							disabled={isSubmitting}
							className="mt-0!">
							{isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
						</Button>
					</>
				}>
				<form
					className="space-y-4"
					onSubmit={handleEditRole}>
					<div className="space-y-1.5">
						<label className="block text-sm font-bold text-gray-700">Vai trò mới</label>
						<div className="relative">
							<ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
							<select
								value={editForm.role}
								onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
								className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none transition-all text-sm focus:border-[#1F7A54]">
								<option value="staff">Staff (Chỉ kiểm duyệt vé)</option>
								{currentUserRole === "owner" && (
									<option value="manager">Manager (Quản lý sự kiện, vé)</option>
								)}
							</select>
						</div>
					</div>
				</form>
			</Modal>
			<Modal
				isOpen={isAssignModalOpen}
				onClose={() => !isSubmitting && setIsAssignModalOpen(false)}
				title="Phân công sự kiện"
				icon={CalendarPlus}
				iconColor="text-emerald-600"
				footer={
					<>
						<Button
							type="button"
							onClick={() => setIsAssignModalOpen(false)}
							disabled={isSubmitting}
							className="mt-0! bg-gray-200! text-gray-700 hover:bg-gray-300!">
							Hủy
						</Button>
						<Button
							onClick={handleSaveAssignments}
							disabled={isSubmitting}
							className="mt-0!">
							{isSubmitting ? "Đang lưu..." : "Lưu phân công"}
						</Button>
					</>
				}>
				<div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
					{orgEvents.length === 0 ? (
						<p className="text-gray-500 text-center py-4">Chưa có sự kiện nào đang hoạt động.</p>
					) : (
						orgEvents.map(event => (
							<label key={event._id} className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors">
								<input
									type="checkbox"
									checked={assignForm.eventIds.includes(event._id)}
									onChange={() => toggleEventSelection(event._id)}
									className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
								/>
								<div className="flex-1">
									<div className="font-bold text-gray-900 line-clamp-1">{event.name}</div>
									<div className="text-xs text-gray-500 capitalize">
										Trạng thái: <span className="font-medium text-gray-700">{event.status === "published" ? "Đang bán" : event.status === "draft" ? "Nháp" : event.status === "pending" ? "Chờ duyệt" : event.status}</span>
									</div>
								</div>
							</label>
						))
					)}
				</div>
			</Modal>

			<ConfirmModal
				isOpen={confirmDelete.isOpen}
				onClose={() => setConfirmDelete({ isOpen: false, userId: null })}
				onConfirm={handleDelete}
				title="Xóa nhân viên"
				message="Bạn có chắc chắn muốn xóa nhân viên này khỏi tổ chức? Các sự kiện (nếu có) sẽ được bàn giao lại cho bạn."
				confirmText="Xóa nhân viên"
			/>
		</div>
	);
};

export default StaffPage;