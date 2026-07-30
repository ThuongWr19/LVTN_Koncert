import { useState, useEffect } from "react";
import { Search, CheckCircle, Ban, X, Eye, Star, Calendar, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useEventApproval } from "./hooks/useEventApproval";
import { formatDate } from "../../utils/formatters";

const EventApprovalPage = () => {
	const location = useLocation();
	const queryParams = new URLSearchParams(location.search);
	const defaultTab = queryParams.get("tab") || "Pending";

    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

	const {
        events,
		filteredEvents,
		statusFilter,
		setStatusFilter,
		searchTerm,
		setSearchTerm,
		error,
		rejectModalOpen,
		setRejectModalOpen,
		suspendModalOpen,
		setSuspendModalOpen,
		detailModalOpen,
		setDetailModalOpen,
		selectedEvent,
		setSelectedEvent,
		rejectReason,
		setRejectReason,
		suspendReason,
		setSuspendReason,
		handleApprove,
		handleRejectClick,
		confirmReject,
		handleSuspendClick,
		confirmSuspend,
		handleUnlock,
		handleToggleFeatured,
	} = useEventApproval(defaultTab);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    const totalPages = Math.ceil(filteredEvents.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedEvents = filteredEvents.slice(startIndex, startIndex + ITEMS_PER_PAGE);

	return (
		<div className="space-y-6">
			<div>
				<h2 className="text-2xl font-bold text-gray-800">Quản lý Sự kiện</h2>
				<p className="text-sm text-gray-500 mt-1">Kiểm duyệt và quản lý các sự kiện trên nền tảng</p>
			</div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Tổng sự kiện</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{events.length}</h3>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                        <Calendar className="w-6 h-6" />
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Đang diễn ra</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{events.filter(e => e.status === 'published').length}</h3>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-green-600">
                        <CheckCircle className="w-6 h-6" />
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Chờ duyệt</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{events.filter(e => e.status === 'pending').length}</h3>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                        <FileText className="w-6 h-6" />
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Bị khóa</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{events.filter(e => e.status === 'locked').length}</h3>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-600">
                        <Ban className="w-6 h-6" />
                    </div>
                </div>
            </div>

			<div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
				<div className="flex-1 relative">
					<div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
						<Search className="text-gray-400 w-5 h-5" />
					</div>
					<input
						type="text"
						placeholder="Tìm kiếm theo tên sự kiện, ban tổ chức..."
						className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all shadow-sm"
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
					/>
				</div>
				<div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
					{["All", "pending", "published", "locked", "cancelled", "draft"].map((status) => (
						<button
							key={status}
							onClick={() => setStatusFilter(status)}
							className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
								statusFilter.toLowerCase() === status.toLowerCase() ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200"
							}`}>
							{status === "All"
								? "Tất cả"
								: status === "pending"
									? "Chờ duyệt"
									: status === "published"
										? "Đang diễn ra"
										: status === "locked"
											? "Bị khóa"
											: status === "draft"
												? "Bản nháp"
												: "Đã hủy"}
						</button>
					))}
				</div>
			</div>

			{error && (
				<div className="bg-red-50 text-red-600 p-4 rounded-lg border border-red-200">
					<p className="font-medium">Không thể tải dữ liệu:</p>
					<p className="text-sm mt-1">{error}</p>
				</div>
			)}

			<div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
				<div className="overflow-x-auto">
					<table className="w-full text-sm text-left">
						<thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
							<tr>
								<th className="px-6 py-4">Sự kiện</th>
								<th className="px-6 py-4">Ban tổ chức</th>
								<th className="px-6 py-4">Người tạo</th>
								<th className="px-6 py-4">Ngày bắt đầu</th>
								<th className="px-6 py-4">Trạng thái</th>
								<th className="px-6 py-4 text-right">Hành động</th>
							</tr>
						</thead>
						<tbody>
							{paginatedEvents.map((event) => (
								<tr
									key={event.id}
									className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
									<td className="px-6 py-4">
										<div className="flex items-center">
											<img
												src={event.banner}
												alt={event.name}
												className="w-12 h-12 rounded-lg object-cover mr-3"
											/>
											<div>
												<div className="font-medium text-gray-800">{event.name}</div>
											</div>
										</div>
									</td>
									<td className="px-6 py-4 text-gray-600">{event.organizer}</td>
									<td className="px-6 py-4 text-gray-600">{event.creator}</td>
									<td className="px-6 py-4 text-gray-600">{formatDate(event.startDate)}</td>
									<td className="px-6 py-4">
										<span
											className={`px-2.5 py-1 rounded-full text-xs font-medium ${
												event.status === "pending"
													? "bg-yellow-100 text-yellow-700"
													: event.status === "published"
														? "bg-green-100 text-green-700"
														: event.status === "locked"
															? "bg-red-100 text-red-700"
															: event.status === "draft"
																? "bg-gray-200 text-gray-800"
																: "bg-gray-100 text-gray-700"
											}`}>
											{event.status === "pending"
												? "Chờ duyệt"
												: event.status === "published"
													? "Đang diễn ra"
													: event.status === "locked"
														? "Bị khóa"
														: event.status === "draft"
															? "Bản nháp"
															: "Đã hủy"}
										</span>
									</td>
									<td className="px-6 py-4 text-right space-x-2">
										<button
											onClick={() => {
												setSelectedEvent(event);
												setDetailModalOpen(true);
											}}
											className="inline-flex items-center p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
											title="Xem chi tiết">
											<Eye className="w-4 h-4" />
										</button>

										{event.status === "pending" && (
											<>
												<button
													onClick={() => handleApprove(event)}
													className="inline-flex items-center px-3 py-1.5 bg-[#1F7A54] text-white rounded-lg text-xs font-medium hover:bg-[#155d3e] transition-colors">
													<CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Duyệt
												</button>
												<button
													onClick={() => handleRejectClick(event)}
													className="inline-flex items-center px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors border border-red-200">
													Từ chối
												</button>
											</>
										)}

										{event.status === "published" && (
											<>
												<button
													onClick={() => handleToggleFeatured(event)}
													className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
														event.raw?.isFeatured ? "bg-amber-100 text-amber-700 hover:bg-amber-200" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
													}`}
													title={event.raw?.isFeatured ? "Bỏ nổi bật" : "Đánh dấu nổi bật"}
												>
													<Star className={`w-3.5 h-3.5 mr-1.5 ${event.raw?.isFeatured ? "fill-amber-700" : ""}`} />
													Nổi bật
												</button>
												<button
													onClick={() => handleSuspendClick(event)}
													className="inline-flex items-center px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors">
													<Ban className="w-3.5 h-3.5 mr-1.5" /> Đình chỉ
												</button>
											</>
										)}

										{event.status === "locked" && (
											<button
												onClick={() => handleUnlock(event)}
												className="inline-flex items-center px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-200 transition-colors">
												Mở khóa
											</button>
										)}
									</td>
								</tr>
							))}
							{filteredEvents.length === 0 && (
								<tr>
									<td colSpan="6" className="px-6 py-16 text-center">
										<div className="flex flex-col items-center justify-center space-y-3">
											<div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center border border-gray-100">
												<Calendar className="w-8 h-8 text-gray-300" />
											</div>
											<p className="text-sm font-bold text-gray-500">Không tìm thấy sự kiện nào</p>
										</div>
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>
                
				{filteredEvents.length > 0 && (
					<div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-white">
						<span className="text-sm text-gray-500">
							Hiển thị <span className="font-bold text-gray-900">{startIndex + 1}</span> - <span className="font-bold text-gray-900">{Math.min(startIndex + ITEMS_PER_PAGE, filteredEvents.length)}</span> trong <span className="font-bold text-gray-900">{filteredEvents.length}</span> sự kiện
						</span>
						
						<div className="flex items-center gap-2">
							<button
								onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
								disabled={currentPage === 1}
								className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
							>
								<ChevronLeft className="w-4 h-4" />
							</button>
							
							<div className="flex items-center gap-1">
								{Array.from({ length: totalPages }).map((_, idx) => (
									<button
										key={idx}
										onClick={() => setCurrentPage(idx + 1)}
										className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${currentPage === idx + 1 ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100"}`}
									>
										{idx + 1}
									</button>
								))}
							</div>

							<button
								onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
								disabled={currentPage === totalPages}
								className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
							>
								<ChevronRight className="w-4 h-4" />
							</button>
						</div>
					</div>
				)}
			</div>

			{rejectModalOpen && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
					<div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
						<div className="flex justify-between items-center p-4 border-b border-gray-100">
							<h3 className="font-semibold text-lg text-gray-800">Từ chối sự kiện</h3>
							<button
								onClick={() => setRejectModalOpen(false)}
								className="text-gray-400 hover:text-gray-600">
								<X className="w-5 h-5" />
							</button>
						</div>
						<div className="p-6 space-y-4">
							<p className="text-sm text-gray-600">
								Vui lòng nhập lý do từ chối sự kiện <strong>{selectedEvent?.name}</strong>. Lý do này sẽ được gửi đến Ban tổ chức.
							</p>
							<textarea
								className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
								rows="3"
								placeholder="Nhập lý do từ chối..."
								value={rejectReason}
								onChange={(e) => setRejectReason(e.target.value)}></textarea>
						</div>
						<div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end space-x-3">
							<button
								onClick={() => setRejectModalOpen(false)}
								className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
								Hủy bỏ
							</button>
							<button
								onClick={confirmReject}
								disabled={!rejectReason.trim()}
								className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed">
								Xác nhận từ chối
							</button>
						</div>
					</div>
				</div>
			)}

			{suspendModalOpen && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
					<div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
						<div className="flex justify-between items-center p-4 border-b border-gray-100">
							<h3 className="font-semibold text-lg text-gray-800">Đình chỉ sự kiện</h3>
							<button
								onClick={() => setSuspendModalOpen(false)}
								className="text-gray-400 hover:text-gray-600">
								<X className="w-5 h-5" />
							</button>
						</div>
						<div className="p-6 space-y-4">
							<p className="text-sm text-gray-600">
								Bạn đang đình chỉ sự kiện <strong>{selectedEvent?.name}</strong>. Sự kiện này sẽ bị ẩn khỏi hệ thống. Vui lòng nhập lý do:
							</p>
							<textarea
								className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
								rows="3"
								placeholder="Nhập lý do đình chỉ..."
								value={suspendReason}
								onChange={(e) => setSuspendReason(e.target.value)}></textarea>
						</div>
						<div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end space-x-3">
							<button
								onClick={() => setSuspendModalOpen(false)}
								className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
								Hủy bỏ
							</button>
							<button
								onClick={confirmSuspend}
								disabled={!suspendReason.trim()}
								className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed">
								Xác nhận đình chỉ
							</button>
						</div>
					</div>
				</div>
			)}

			{detailModalOpen && selectedEvent && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
					<div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
						<div className="flex justify-between items-center p-4 border-b border-gray-100">
							<h3 className="font-semibold text-lg text-gray-800">Chi tiết Sự kiện</h3>
							<button
								onClick={() => setDetailModalOpen(false)}
								className="text-gray-400 hover:text-gray-600">
								<X className="w-6 h-6" />
							</button>
						</div>
						<div className="p-6 overflow-y-auto flex-1">
							<div className="flex flex-col md:flex-row gap-6">
								<div className="w-full md:w-1/3 flex flex-col items-center">
									<img
										src={selectedEvent.banner}
										alt={selectedEvent.name}
										className="w-48 h-48 rounded-xl object-cover shadow-sm border border-gray-200"
									/>
									<div className="mt-4 text-center">
										<span
											className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center justify-center ${
												selectedEvent.status === "pending"
													? "bg-yellow-100 text-yellow-700"
													: selectedEvent.status === "published"
														? "bg-green-100 text-green-700"
														: selectedEvent.status === "locked"
															? "bg-red-100 text-red-700"
															: "bg-gray-100 text-gray-700"
											}`}>
											{selectedEvent.status === "pending" && <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 mr-1.5"></span>}
											{selectedEvent.status === "published" && <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5"></span>}
											{selectedEvent.status === "locked" && <span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5"></span>}
											{selectedEvent.status === "draft" && <span className="w-1.5 h-1.5 rounded-full bg-gray-500 mr-1.5"></span>}
											{selectedEvent.status === "pending"
												? "Chờ duyệt"
												: selectedEvent.status === "published"
													? "Đang diễn ra"
													: selectedEvent.status === "locked"
														? "Bị khóa"
														: selectedEvent.status === "draft"
															? "Bản nháp"
															: "Đã hủy"}
										</span>
									</div>
									<div className="mt-3 w-full space-y-2">
										<div className="flex justify-between items-center text-sm bg-gray-50 px-3 py-2 rounded-lg">
											<span className="text-gray-500 font-medium">Hình thức:</span>
											<span className="text-gray-800 font-medium">{selectedEvent.raw?.eventType === "recurring" ? "Định kỳ" : "Sự kiện đơn"}</span>
										</div>
										<div className="flex justify-between items-center text-sm bg-gray-50 px-3 py-2 rounded-lg">
											<span className="text-gray-500 font-medium">Loại hình:</span>
											<span className="text-gray-800 font-medium">{selectedEvent.raw?.isHybrid ? "Trực tiếp & Online" : "Trực tiếp"}</span>
										</div>
									</div>
								</div>
								<div className="w-full md:w-2/3 space-y-4">
									<div>
										<h4 className="text-xl font-bold text-gray-900">{selectedEvent.name}</h4>
										<p className="text-sm text-gray-500 mt-1">
											Được tạo bởi: <span className="text-gray-800">{selectedEvent.creator}</span>
										</p>
									</div>

									<div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
										<div>
											<p className="text-xs text-gray-500 font-medium">Ban tổ chức</p>
											<p className="text-sm font-semibold text-gray-800 mt-0.5">{selectedEvent.organizer}</p>
										</div>
										<div>
											<p className="text-xs text-gray-500 font-medium">Chế độ hiển thị</p>
											<p className="text-sm font-semibold text-gray-800 mt-0.5">{selectedEvent.raw?.visibility === "unlisted" ? "Không công khai" : "Công khai"}</p>
										</div>
										<div>
											<p className="text-xs text-gray-500 font-medium">Thời gian bắt đầu</p>
											<p className="text-sm font-semibold text-gray-800 mt-0.5">
												{selectedEvent.raw?.startDate ? new Date(selectedEvent.raw.startDate).toLocaleString("vi-VN") : "N/A"}
											</p>
										</div>
										<div>
											<p className="text-xs text-gray-500 font-medium">Thời gian kết thúc</p>
											<p className="text-sm font-semibold text-gray-800 mt-0.5">
												{selectedEvent.raw?.endDate ? new Date(selectedEvent.raw.endDate).toLocaleString("vi-VN") : "N/A"}
											</p>
										</div>
									</div>

									<div>
										<h5 className="font-semibold text-gray-800 mb-2">Mô tả sự kiện</h5>
										<div className="text-sm text-gray-600 bg-white border border-gray-200 rounded-lg p-4 max-h-60 overflow-y-auto">
											{selectedEvent.raw?.description ? (
												<div dangerouslySetInnerHTML={{ __html: selectedEvent.raw.description }} />
											) : (
												"Không có mô tả."
											)}
										</div>
									</div>

									{selectedEvent.raw?.lockedReason && (
										<div className="bg-red-50 border border-red-200 rounded-lg p-3">
											<p className="text-xs text-red-600 font-medium">Lý do khóa / từ chối:</p>
											<p className="text-sm text-red-700 mt-1">{selectedEvent.raw.lockedReason}</p>
										</div>
									)}
								</div>
							</div>
						</div>
						<div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end space-x-3">
							<button
								onClick={() => setDetailModalOpen(false)}
								className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
								Đóng
							</button>
							{selectedEvent.status === "pending" && (
								<>
									<button
										onClick={() => {
											handleRejectClick(selectedEvent);
										}}
										className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100">
										Từ chối
									</button>
									<button
										onClick={() => {
											handleApprove(selectedEvent);
											setSelectedEvent((prev) => ({ ...prev, status: "published" }));
										}}
										className="px-4 py-2 text-sm font-medium text-white bg-[#1F7A54] rounded-lg hover:bg-[#155d3e]">
										Duyệt sự kiện
									</button>
								</>
							)}
							{selectedEvent.status === "published" && (
								<>
									<button
										onClick={() => {
											handleToggleFeatured(selectedEvent);
										}}
										className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
											selectedEvent.raw?.isFeatured ? "bg-amber-100 text-amber-700 hover:bg-amber-200" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
										}`}
									>
										{selectedEvent.raw?.isFeatured ? "Bỏ nổi bật" : "Đánh dấu nổi bật"}
									</button>
									<button
										onClick={() => {
											handleSuspendClick(selectedEvent);
										}}
										className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700">
										Đình chỉ sự kiện
									</button>
								</>
							)}
							{selectedEvent.status === "locked" && (
								<button
									onClick={() => {
										handleUnlock(selectedEvent);
									}}
									className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
									Mở khóa sự kiện
								</button>
							)}
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default EventApprovalPage;
