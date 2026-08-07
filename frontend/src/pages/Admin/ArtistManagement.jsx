import React, { useState, useEffect, useCallback } from "react";
import { Plus, Edit2, Trash2, Search, Image as ImageIcon, ChevronLeft, ChevronRight, X, Users, CheckCircle, FileText, Star, Download } from "lucide-react";
import artistService from "../../services/artistService";
import toast from "react-hot-toast";
import ConfirmModal from "../../components/common/ConfirmModal";
import { DEFAULT_AVATAR } from "../../utils/constants";
import { exportToExcel } from "../../utils/excelUtils";

const ArtistManagement = () => {
    const [artists, setArtists] = useState([]);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [activeTab, setActiveTab] = useState("approved");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);

    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [rejectingId, setRejectingId] = useState(null);
    const [rejectReason, setRejectReason] = useState("");

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [pendingCount, setPendingCount] = useState(0);
    const [approvedCount, setApprovedCount] = useState(0);
    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, artistId: null });
    const limit = 10;

    const [formData, setFormData] = useState({ name: "", description: "", imageUrl: "" });
    const [imageFile, setImageFile] = useState(null);
    const [existingImageUrl, setExistingImageUrl] = useState("");

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);
        return () => clearTimeout(handler);
    }, [search]);

    const fetchArtists = useCallback(async () => {
        try {
            if (activeTab === "approved") {
                const res = await artistService.getArtists({ limit, page, keyword: debouncedSearch });
                if (res.success && res.data) {
                    setArtists(res.data.artists || []);
                    setTotalPages(res.data.totalPages || 1);
                    setTotal(res.data.total || 0);
                }
            } else {
                const res = await artistService.getArtistRequests({ limit, page, status: "pending" });
                if (res.success && res.data) {
                    setArtists(res.data.requests || []);
                    setTotalPages(res.data.totalPages || 1);
                    setTotal(res.data.total || 0);
                }
            }

            const countResPending = await artistService.getArtistRequests({ status: "pending", limit: 1 });
            if (countResPending.success && countResPending.data) {
                setPendingCount(countResPending.data.total || 0);
            }
            const countResApproved = await artistService.getArtists({ limit: 1 });
            if (countResApproved.success && countResApproved.data) {
                setApprovedCount(countResApproved.data.total || 0);
            }
        } catch (error) {
            console.error("Failed to fetch artists", error);
        }
    }, [page, limit, debouncedSearch, activeTab]);

    useEffect(() => {
        Promise.resolve().then(() => fetchArtists());
    }, [fetchArtists]);

    const handleImageChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setImageFile(e.target.files[0]);
        }
    };

    const handleEdit = (artist) => {
        setEditingId(artist._id);
        setFormData({ name: artist.name, description: artist.description || "", imageUrl: "" });
        setExistingImageUrl(artist.imageUrl || "");
        setImageFile(null);
        setShowForm(true);
    };

    const handleDelete = async () => {
        if (!confirmDelete.artistId) return;
        try {
            const res = await artistService.deleteArtist(confirmDelete.artistId);
            if (res.success) {
                toast.success("Xóa nghệ sĩ thành công");
                fetchArtists();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Không thể xóa nghệ sĩ này.");
        } finally {
            setConfirmDelete({ isOpen: false, artistId: null });
        }
    };

    const handleApprove = async (id) => {
        try {
            const res = await artistService.approveArtist(id);
            if (res.success) {
                toast.success("Đã duyệt nghệ sĩ");
                fetchArtists();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi duyệt nghệ sĩ");
        }
    };

    const handleReject = (id) => {
        setRejectingId(id);
        setRejectReason("");
        setRejectModalOpen(true);
    };

    const confirmReject = async () => {
        if (!rejectingId) return;
        try {
            const res = await artistService.rejectArtist(rejectingId, rejectReason);
            if (res.success) {
                toast.success("Đã từ chối nghệ sĩ");
                fetchArtists();
                setRejectModalOpen(false);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Lỗi từ chối nghệ sĩ");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.name.trim()) return;

        try {
            setLoading(true);
            const data = new FormData();
            data.append("name", formData.name);
            data.append("description", formData.description);
            if (imageFile) {
                data.append("image", imageFile);
            }

            let res;
            if (editingId) {
                res = await artistService.updateArtist(editingId, data);
            } else {
                res = await artistService.createArtist(data);
            }

            if (res.success) {
                toast.success(editingId ? "Cập nhật thành công!" : "Thêm nghệ sĩ thành công!");
                setShowForm(false);
                setFormData({ name: "", description: "", imageUrl: "" });
                setImageFile(null);
                setExistingImageUrl("");
                setEditingId(null);
                fetchArtists();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Có lỗi xảy ra");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">Quản lý Nghệ sĩ</h2>
                <p className="text-sm text-gray-500 mt-1">Thêm, sửa, xóa thông tin nghệ sĩ hệ thống</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Tổng nghệ sĩ</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{approvedCount + pendingCount}</h3>
                    </div>

                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Chờ duyệt</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{pendingCount}</h3>
                    </div>

                </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex gap-2 bg-gray-100 p-1 rounded-lg w-fit">
                    <button
                        onClick={() => {
                            setActiveTab("approved");
                            setPage(1);
                        }}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "approved" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200"}`}
                    >
                        Danh sách Nghệ sĩ
                    </button>
                    <button
                        onClick={() => {
                            setActiveTab("pending");
                            setPage(1);
                        }}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${activeTab === "pending" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700 hover:border-gray-200"}`}
                    >
                        Yêu cầu chờ duyệt
                        {pendingCount > 0 && (
                            <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-5 text-center">
                                {pendingCount > 99 ? "99+" : pendingCount}
                            </span>
                        )}
                    </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                            <Search className="text-gray-400 w-5 h-5" />
                        </div>
                        <input
                            type="text"
                            placeholder="Tìm kiếm nghệ sĩ..."
                            className="w-full sm:w-72 pl-11 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1F7A54]/20 focus:border-[#1F7A54] transition-all shadow-sm"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    {activeTab === "approved" && (
                        <div className="flex gap-2">
                            <button
                                onClick={async () => {
                                    try {
                                        toast.loading("Đang chuẩn bị dữ liệu...", { id: "export" });
                                        const res = await artistService.getArtists({ page: 1, limit: 10000, search });
                                        if (res.success) {
                                            const allData = res.data.artists;
                                            const dataToExport = allData.map((item, index) => ({
                                                "STT": index + 1,
                                                "Tên nghệ sĩ": item.name,
                                                "Giới thiệu": item.description || "Không có",
                                                "Trạng thái": item.status === "approved" ? "Đã duyệt" : item.status === "pending" ? "Chờ duyệt" : item.status
                                            }));
                                            exportToExcel(dataToExport, "Danh_sach_nghe_si");
                                            toast.success("Xuất file thành công", { id: "export" });
                                        }
                                    } catch (error) {
                                        toast.error("Lỗi khi xuất file", { id: "export" });
                                    }
                                }}
                                className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors shadow-sm whitespace-nowrap"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                Xuất Excel
                            </button>
                            <button
                                onClick={() => {
                                    setEditingId(null);
                                    setFormData({ name: "", description: "", imageUrl: "" });
                                    setImageFile(null);
                                    setExistingImageUrl("");
                                    setShowForm(!showForm);
                                }}
                                className="inline-flex items-center justify-center px-4 py-2 bg-[#1F7A54] text-white rounded-xl text-sm font-medium hover:bg-[#155d3e] transition-colors shadow-sm whitespace-nowrap"
                            >
                                <Plus className="w-4 h-4 mr-2" /> {showForm && !editingId ? "Hủy thêm" : "Thêm nghệ sĩ"}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {showForm && (
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mb-6 animate-in fade-in slide-in-from-top-4">
                    <h3 className="text-lg font-semibold mb-4">
                        {editingId ? "Chỉnh sửa Nghệ sĩ" : "Thêm Nghệ sĩ Mới"}
                    </h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Tên nghệ sĩ *</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                    rows="4"
                                ></textarea>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Ảnh đại diện</label>
                            <div className="flex flex-col items-center justify-center w-full">
                                <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors overflow-hidden relative">
                                    {(imageFile || existingImageUrl) && (
 <img
                                            src={imageFile ? URL.createObjectURL(imageFile) : existingImageUrl}
                                            alt="Preview"
 className="absolute inset-0 w-full h-full object-cover"
                                        />
                                    )}
                                    <div
                                        className={`flex flex-col items-center justify-center pt-5 pb-6 z-10 ${imageFile || existingImageUrl ? "bg-black/50 w-full h-full opacity-0 hover:opacity-100 transition-opacity" : ""}`}
                                    >
                                        <ImageIcon
                                            className={`w-8 h-8 mb-2 ${imageFile || existingImageUrl ? "text-white" : "text-gray-400"}`}
                                        />
                                        <p
                                            className={`mb-2 text-sm font-semibold ${imageFile || existingImageUrl ? "text-white" : "text-gray-600"}`}
                                        >
                                            Nhấn để tải ảnh lên
                                        </p>
                                    </div>
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleImageChange}
                                    />
                                </label>
                            </div>
                        </div>

                        <div className="md:col-span-2 flex justify-end space-x-3 mt-2 border-t pt-4">
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                disabled={!formData.name.trim() || loading}
                                className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg hover:bg-[#155d3e] disabled:opacity-50"
                            >
                                {loading ? "Đang lưu..." : "Lưu nghệ sĩ"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4">
                    {artists.map((artist) => (
                        <div
                            key={artist._id}
                            className="border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow bg-gray-50/50 flex flex-col items-center text-center group relative"
                        >
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10 bg-white/90 backdrop-blur rounded-lg shadow-sm p-1">
                                {activeTab === "approved" ? (
                                    <>
                                        <button
                                            onClick={() => handleEdit(artist)}
                                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                                            title="Sửa"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => setConfirmDelete({ isOpen: true, artistId: artist._id })}
                                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                                            title="Xóa"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => handleApprove(artist._id)}
                                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-md font-bold text-xs"
                                            title="Duyệt"
                                        >
                                            Duyệt
                                        </button>
                                        <button
                                            onClick={() => handleReject(artist._id)}
                                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md font-bold text-xs"
                                            title="Từ chối"
                                        >
                                            Từ chối
                                        </button>
                                    </>
                                )}
                            </div>
 <img
                                src={
                                    artist.imageUrl || DEFAULT_AVATAR
                                }
                                alt={artist.name}
 className="w-24 h-24 rounded-full object-cover mb-3 border-4 border-white shadow-sm transition-transform"
                                onError={(e) => {
                                    e.target.src = DEFAULT_AVATAR;
                                }}
                            />
                            <h4 className="font-bold text-gray-800 text-sm line-clamp-1">{artist.name}</h4>
                            {activeTab === "pending" && artist.requestedBy && (
                                <p className="text-[10px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full mt-1">
                                    Từ BTC: {artist.requestedBy.name}
                                </p>
                            )}
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                {artist.description || "Chưa có mô tả"}
                            </p>
                        </div>
                    ))}
                </div>
                {artists.length === 0 && (
                    <div className="p-16 flex flex-col items-center justify-center bg-white rounded-2xl border border-gray-100 shadow-sm mt-4 col-span-full w-full">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center border border-gray-100 mb-4">
                            <Users className="w-10 h-10 text-gray-300" />
                        </div>
                        <p className="text-base font-bold text-gray-500">Không tìm thấy nghệ sĩ nào</p>
                        <p className="text-sm text-gray-400 mt-1">Thử thay đổi từ khóa tìm kiếm của bạn.</p>
                    </div>
                )}
            </div>

            {total > 0 && (
                <div className="flex items-center justify-between px-6 py-4 border border-gray-100 bg-white mt-6 rounded-2xl shadow-sm">
                    <span className="text-sm text-gray-500">
                        Hiển thị <span className="font-bold text-gray-900">{(page - 1) * limit + 1}</span> - <span className="font-bold text-gray-900">{Math.min(page * limit, total)}</span> trong <span className="font-bold text-gray-900">{total}</span> nghệ sĩ
                    </span>
                    
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        
                        <div className="flex items-center gap-1">
                            {Array.from({ length: totalPages }).map((_, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setPage(idx + 1)}
                                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${page === idx + 1 ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100"}`}
                                >
                                    {idx + 1}
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page === totalPages}
                            className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {rejectModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="text-lg font-bold text-gray-900">Từ chối Yêu cầu</h3>
                            <button
                                onClick={() => setRejectModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Lý do từ chối (tùy chọn)
                            </label>
                            <textarea
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                className="w-full border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-shadow"
                                rows="3"
                                placeholder="Nhập lý do để người yêu cầu biết..."
                            ></textarea>
                        </div>
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
                            <button
                                onClick={() => setRejectModalOpen(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={confirmReject}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors shadow-sm"
                            >
                                Xác nhận từ chối
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={confirmDelete.isOpen}
                onClose={() => setConfirmDelete({ isOpen: false, artistId: null })}
                onConfirm={handleDelete}
                title="Xóa nghệ sĩ"
                message="Bạn có chắc chắn muốn xóa nghệ sĩ này không?"
                confirmText="Xóa nghệ sĩ"
            />
        </div>
    );
};

export default ArtistManagement;
