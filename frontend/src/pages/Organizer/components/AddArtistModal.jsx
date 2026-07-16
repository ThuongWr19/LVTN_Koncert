import { useState, useRef } from "react";
import { X, Upload, User, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import artistService from "../../../services/artistService";

const AddArtistModal = ({ isOpen, onClose, onSuccess, initialName = "" }) => {
    const [name, setName] = useState(initialName);
    const [description, setDescription] = useState("");
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [loading, setLoading] = useState(false);
    
    const fileInputRef = useRef(null);

    // Sync initialName when modal opens
    useState(() => {
        if (isOpen) {
            setName(initialName);
            setDescription("");
            setImageFile(null);
            setImagePreview(null);
        }
    }, [isOpen, initialName]);

    if (!isOpen) return null;

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) { // 2MB
                toast.error("Vui lòng chọn ảnh dưới 2MB");
                return;
            }
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!name.trim()) {
            toast.error("Tên nghệ sĩ không được để trống");
            return;
        }

        setLoading(true);
        try {
            const formData = new FormData();
            formData.append("name", name.trim());
            formData.append("description", description.trim());
            if (imageFile) {
                formData.append("image", imageFile);
            }

            const res = await artistService.createArtist(formData);
            if (res.success) {
                toast.success(res.message || "Đã gửi yêu cầu phê duyệt nghệ sĩ");
                onSuccess(res.data); // artist info returned from backend
                onClose();
            } else {
                toast.error(res.message || "Có lỗi xảy ra");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Có lỗi xảy ra khi thêm nghệ sĩ");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900">Yêu cầu thêm nghệ sĩ mới</h3>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Image Upload */}
                    <div className="flex flex-col items-center gap-3">
                        <div 
                            className="relative group cursor-pointer w-24 h-24 rounded-full border-2 border-dashed border-gray-300 hover:border-[#2EB87E] transition-colors flex items-center justify-center bg-gray-50 overflow-hidden"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {imagePreview ? (
                                <>
                                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Upload className="w-6 h-6 text-white" />
                                    </div>
                                </>
                            ) : (
                                <div className="flex flex-col items-center text-gray-400 group-hover:text-[#2EB87E] transition-colors">
                                    <User className="w-8 h-8 mb-1" />
                                    <span className="text-[10px] font-medium uppercase">Ảnh đại diện</span>
                                </div>
                            )}
                        </div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleImageChange}
                            accept="image/*"
                            className="hidden"
                        />
                        <p className="text-xs text-gray-500">Hỗ trợ JPG, PNG (Tối đa 2MB)</p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Tên nghệ sĩ <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Nhập tên nghệ sĩ..."
                                className="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#2EB87E]/20 focus:border-[#2EB87E] text-sm transition-all"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Tiểu sử
                            </label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Giới thiệu đôi nét về nghệ sĩ..."
                                rows={4}
                                className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#2EB87E]/20 focus:border-[#2EB87E] text-sm transition-all resize-none"
                            />
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4 border-t border-gray-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 font-medium text-sm rounded-xl hover:bg-gray-50 transition-colors"
                        >
                            Hủy bỏ
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !name.trim()}
                            className="flex-1 px-4 py-2.5 bg-[#1F7A54] text-white font-medium text-sm rounded-xl hover:bg-[#155A3E] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Đang gửi...
                                </>
                            ) : (
                                "Gửi yêu cầu"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddArtistModal;
