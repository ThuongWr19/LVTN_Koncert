import React, { useState, useEffect, useCallback } from "react";
import { Plus, Edit2, Trash2, Search, Image as ImageIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import artistService from "../../services/artistService";
import toast from "react-hot-toast";
import ConfirmModal from "../../components/common/ConfirmModal";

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

            // Always fetch the latest pending count for the badge
            const countRes = await artistService.getArtistRequests({ status: "pending", limit: 1 });
            if (countRes.success && countRes.data) {
                setPendingCount(countRes.data.total || 0);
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
                <h2 className="text-2xl font-bold text-gray-800">🎤 Quản lý Nghệ sĩ</h2>
                <p className="text-sm text-gray-500 mt-1">Thêm, sửa, xóa thông tin nghệ sĩ hệ thống</p>
            </div>

            <div className="flex space-x-4 border-b border-gray-200 mb-6">
                <button
                    onClick={() => {
                        setActiveTab("approved");
                        setPage(1);
                    }}
                    className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${activeTab === "approved" ? "border-[#1F7A54] text-[#1F7A54]" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"}`}
                >
                    Danh sách Nghệ sĩ
                </button>
                <button
                    onClick={() => {
                        setActiveTab("pending");
                        setPage(1);
                    }}
                    className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${activeTab === "pending" ? "border-[#1F7A54] text-[#1F7A54]" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"}`}
                >
                    Yêu cầu chờ duyệt
                    {pendingCount > 0 && (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-5 text-center">
                            {pendingCount > 99 ? "99+" : pendingCount}
                        </span>
                    )}
                </button>
            </div>

            <div className="flex justify-between items-center mb-6">
                <div className="relative max-w-md w-full">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm nghệ sĩ..."
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                {activeTab === "approved" && (
                    <button
                        onClick={() => {
                            setEditingId(null);
                            setFormData({ name: "", description: "", imageUrl: "" });
                            setImageFile(null);
                            setExistingImageUrl("");
                            setShowForm(!showForm);
                        }}
                        className="inline-flex items-center px-4 py-2 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e] transition-colors"
                    >
                        <Plus className="w-4 h-4 mr-2" /> {showForm && !editingId ? "Hủy thêm" : "Thêm nghệ sĩ mới"}
                    </button>
                )}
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
                                    artist.imageUrl ||
                                    `https://ui-avatars.com/api/?name=${encodeURIComponent(artist.name)}&background=1F7A54&color=fff`
                                }
                                alt={artist.name}
                                className="w-24 h-24 rounded-full object-cover mb-3 border-4 border-white shadow-sm group-hover:scale-105 transition-transform"
                                onError={(e) => {
                                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(artist.name)}&background=1F7A54&color=fff`;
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
                    <div className="p-8 text-center text-gray-500">Không tìm thấy nghệ sĩ nào.</div>
                )}
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-between bg-white px-4 py-3 border border-gray-200 rounded-xl shadow-sm mt-6">
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm text-gray-700">
                                Hiển thị <span className="font-medium">{(page - 1) * limit + 1}</span> đến{" "}
                                <span className="font-medium">{Math.min(page * limit, total)}</span> trong số{" "}
                                <span className="font-medium">{total}</span> nghệ sĩ
                            </p>
                        </div>
                        <div>
                            <nav
                                className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px"
                                aria-label="Pagination"
                            >
                                <button
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <span className="sr-only">Previous</span>
                                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                </button>

                                <span className="relative inline-flex items-center px-4 py-2 border-y border-gray-300 bg-white text-sm font-medium text-gray-700">
                                    Trang {page} / {totalPages}
                                </span>

                                <button
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <span className="sr-only">Next</span>
                                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </nav>
                        </div>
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
