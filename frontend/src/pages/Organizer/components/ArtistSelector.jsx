import { useState, useMemo, useRef } from "react";
import { Search, X, User, PlusCircle, CheckCircle2, Image as ImageIcon } from "lucide-react";
import { useArtist } from "../hooks/useArtists";
import { useDebounce } from "../../../hooks/useDebounce";
import toast from "react-hot-toast";
import artistService from "../../../services/artistService";
import LoadingSpinner from "../../../components/common/LoadingSpinner";

const ArtistSelector = ({ selectedArtists = [], onChange }) => {
    const { artists, loading, error } = useArtist();
    const [newArtists, setNewArtists] = useState([]);
    const [isCreating, setIsCreating] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [newArtistData, setNewArtistData] = useState({ name: "", description: "" });
    const [imageFile, setImageFile] = useState(null);
    const fileInputRef = useRef(null);

    const combinedArtist = useMemo(() => {
        return [...newArtists, ...(Array.isArray(artists) ? artists : [])];
    }, [artists, newArtists]);

    const [searchTerm, setSearchTerm] = useState("");
    const debouncedSearchTerm = useDebounce(searchTerm, 300);

    const filteredArtists = useMemo(() => {
        if (!debouncedSearchTerm) return combinedArtist;
        return combinedArtist.filter((artist) => artist.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()));
    }, [combinedArtist, debouncedSearchTerm]);

    const handleToggle = (artist) => {
        const isSelected = selectedArtists.some((a) => (a._id || a) === artist._id);
        if (isSelected) onChange(selectedArtists.filter((a) => a._id !== artist._id));
        else {
            onChange([
                ...selectedArtists,
                { _id: artist._id, name: artist.name, imageUrl: artist.imageUrl || artist.avatar },
            ]);
        }
    };

    const handleRemove = (artistId, e) => {
        e.stopPropagation();
        onChange(selectedArtists.filter((a) => (a._id || a) !== artistId));
    };

    const openCreateModal = () => {
        setNewArtistData({ name: searchTerm.trim(), description: "" });
        setImageFile(null);
        setShowModal(true);
    };

    const handleAddNewArtist = async (e) => {
        e.preventDefault();
        if (!newArtistData.name.trim()) return;

        try {
            setIsCreating(true);
            const formData = new FormData();
            formData.append("name", newArtistData.name.trim());
            formData.append("description", newArtistData.description.trim());
            if (imageFile) {
                formData.append("image", imageFile);
            }

            const response = await artistService.createArtist(formData);
            if (response.success || response.data?.success) {
                const newArtist = response.data?.data?.artist || response.data?.data || response.data;
                setNewArtists((prev) => [newArtist, ...prev]);

                onChange([
                    ...selectedArtists,
                    { _id: newArtist._id, name: newArtist.name, imageUrl: newArtist.imageUrl },
                ]);
                setShowModal(false);
                setSearchTerm("");
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Không thể tạo nghệ sĩ mới lúc này");
        } finally {
            setIsCreating(false);
        }
    };

    if (error) {
        return <div className="p-4 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">{error}</div>;
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-4">
                {selectedArtists.map((artist) => {
                    const artistId = artist._id || artist;
                    const fullArtist = combinedArtist.find((a) => a._id === artistId) || artist;
                    const artistImg = fullArtist.imageUrl || fullArtist.avatar;

                    return (
                        <div
                            key={`selected-${artistId}`}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2EB87E]/10 border border-[#2EB87E]/20 rounded-lg text-sm font-medium text-[#1F7A54] transition-all"
                        >
                            {artistImg ? (
                                <img
                                    src={artistImg}
                                    alt={fullArtist.name}
                                    className="w-5 h-5 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-5 h-5 rounded-full bg-[#2EB87E]/20 flex items-center justify-center">
                                    <User className="w-3 h-3 text-[#1F7A54]" />
                                </div>
                            )}
                            <span>{fullArtist.name || "Đang tải..."}</span>
                            <button
                                type="button"
                                onClick={(e) => handleRemove(artistId, e)}
                                className="p-0.5 hover:bg-[#2EB87E]/20 rounded-md transition-colors"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    );
                })}
            </div>

            <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") e.preventDefault();
                    }}
                    placeholder="Tìm kiếm hoặc nhập tên nghệ sĩ mới..."
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#2EB87E]/20 focus:border-[#2EB87E] text-sm transition-all"
                />
            </div>

            <div className="bg-white border border-gray-100 rounded-xl p-2 max-h-64 overflow-y-auto shadow-inner">
                {loading ? (
                    <LoadingSpinner />
                ) : filteredArtists.length === 0 && searchTerm ? (
                    <div className="flex flex-col items-center justify-center py-6 text-center space-y-3">
                        <p className="text-sm text-gray-500">
                            Hệ thống chưa có nghệ sĩ <strong>{searchTerm}</strong>
                        </p>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="flex items-center gap-2 px-4 py-2 bg-[#2EB87E]/10 text-[#1F7A54] hover:bg-[#2EB87E]/20 font-semibold text-sm rounded-lg transition-colors border border-[#2EB87E]/20"
                        >
                            <PlusCircle className="w-4 h-4" />
                            Thêm mới "{searchTerm}"
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {filteredArtists.map((artist) => {
                            const isSelected = selectedArtists.some((a) => a._id === artist._id);
                            const avatarSrc = artist.imageUrl || artist.avatar;

                            return (
                                <div
                                    key={artist._id}
                                    onClick={() => handleToggle(artist)}
                                    className={`relative flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border ${isSelected ? "border-[#2EB87E] bg-[#2EB87E]/5" : "border-transparent hover:bg-gray-50 hover:border-gray-200"}`}
                                >
                                    <div className="relative shrink-0">
                                        {avatarSrc ? (
                                            <img
                                                src={avatarSrc}
                                                alt={artist.name}
                                                className="w-10 h-10 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center border border-gray-200">
                                                <User className="w-5 h-5 text-gray-400" />
                                            </div>
                                        )}
                                        {isSelected && (
                                            <div className="absolute -bottom-1 -right-1 bg-white rounded-full">
                                                <CheckCircle2 className="w-4 h-4 text-[#2EB87E] fill-white" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p
                                            className={`text-sm font-semibold truncate ${isSelected ? "text-[#1F7A54]" : "text-gray-700"}`}
                                        >
                                            {artist.name}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
                        <div className="p-4 border-b flex justify-between items-center">
                            <h3 className="font-bold text-lg">Thêm Nghệ Sĩ Mới</h3>
                            <button
                                onClick={() => setShowModal(false)}
                                className="text-gray-400 hover:bg-gray-100 p-1.5 rounded-lg"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-semibold mb-1">Tên nghệ sĩ *</label>
                                <input
                                    type="text"
                                    value={newArtistData.name}
                                    onChange={(e) => setNewArtistData({ ...newArtistData, name: e.target.value })}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleAddNewArtist(e);
                                        }
                                    }}
                                    className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1">Mô tả nghệ sĩ</label>
                                <textarea
                                    value={newArtistData.description}
                                    onChange={(e) =>
                                        setNewArtistData({ ...newArtistData, description: e.target.value })
                                    }
                                    className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                    rows="3"
                                ></textarea>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1">Ảnh đại diện</label>
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className="border-2 border-dashed border-gray-300 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 relative overflow-hidden h-32"
                                >
                                    {imageFile ? (
                                        <img
                                            src={URL.createObjectURL(imageFile)}
                                            alt="Preview"
                                            className="absolute inset-0 w-full h-full object-cover"
                                        />
                                    ) : (
                                        <>
                                            <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                                            <span className="text-xs text-gray-500">Nhấn để tải ảnh lên</span>
                                        </>
                                    )}
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        className="hidden"
                                        accept="image/*"
                                        onChange={(e) => {
                                            if (e.target.files && e.target.files[0]) {
                                                setImageFile(e.target.files[0]);
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="w-1/2 py-2 bg-gray-100 rounded-lg font-semibold text-gray-700 hover:bg-gray-200"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    onClick={handleAddNewArtist}
                                    disabled={!newArtistData.name.trim() || isCreating}
                                    className="w-1/2 py-2 bg-[#1F7A54] rounded-lg font-semibold text-white hover:bg-[#155d3e] disabled:opacity-50"
                                >
                                    {isCreating ? "Đang tạo..." : "Tạo mới"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ArtistSelector;
