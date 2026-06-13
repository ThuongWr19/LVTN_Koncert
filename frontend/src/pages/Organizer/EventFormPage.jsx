import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    CaseSensitive,
    ArrowLeft,
    Save,
    Calendar,
    MapPin,
    Tag,
    Image as ImageIcon,
    Eye,
    Clock,
    Edit3,
    Info,
    Users,
    User,
    ArrowRight
} from "lucide-react";
import toast from "react-hot-toast";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import Select from "../../components/common/Select";
import TextArea from "../../components/common/TextArea";
import eventService from "../../services/eventService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ArtistSelector from "./components/ArtistSelector";

const CreateEventPage = () => {
    const { id } = useParams();
    const isEditMode = Boolean(id);
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(isEditMode);
    const [activeTab, setActiveTab] = useState("edit");

    const [errors, setErrors] = useState({ name: "", startDate: "", endDate: "" });

    const [formData, setFormData] = useState({
        name: "",
        description: "",
        categoryId: "",
        venueId: "",
        eventType: "",
        // isHybrid: false,
        startDate: "",
        endDate: "",
        visibility: "public",
        artists: [],
    });

    const [imageFile, setImageFile] = useState(null);
    const [existingImageUrl, setExistingUrl] = useState("");

    const [categories, setCategories] = useState([]);
    const [venues, setVenues] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [catRes, venRes] = await Promise.all([
                    eventService.getCategories(),
                    eventService.getVenues({ limit: 1000 }),
                ]);

                if (catRes.data?.success) {
                    setCategories(Array.isArray(catRes.data.data) ? catRes.data.data : []);
                }
                if (venRes.data?.success) {
                    const venueList = venRes.data.data?.venues || venRes.data.data;
                    setVenues(Array.isArray(venueList) ? venueList : []);
                }

                if (isEditMode && id) {
                    const eventRes = await eventService.getEventById(id);

                    if (eventRes.data?.success) {
                        const responseData = eventRes.data.data;
                        const eventData = responseData.event || responseData;
                        const eventArtists = responseData.artists || [];
                        console.log("Dữ liệu sự kiện sau khi bóc tách:", eventData);

                        const formatDateTimeLocal = (dateString) => {
                            if (!dateString) return "";
                            const d = new Date(dateString);
                            if (isNaN(d.getTime())) return "";
                            const year = d.getFullYear();
                            const month = String(d.getMonth() + 1).padStart(2, "0");
                            const day = String(d.getDate()).padStart(2, "0");
                            const hours = String(d.getHours()).padStart(2, "0");
                            const minutes = String(d.getMinutes()).padStart(2, "0");
                            return `${year}-${month}-${day}T${hours}:${minutes}`;
                        };

                        setFormData({
                            name: eventData.name || "",
                            description: eventData.description || "",

                            categoryId:
                                eventData.category?._id ||
                                eventData.category ||
                                eventData.categoryId?._id ||
                                eventData.categoryId ||
                                "",

                            venueId:
                                eventData.venue?._id ||
                                eventData.venue ||
                                eventData.venueId?._id ||
                                eventData.venueId ||
                                "",

                            eventType: eventData.eventType || "",
                            startDate: formatDateTimeLocal(eventData.startDate),
                            endDate: formatDateTimeLocal(eventData.endDate),
                            visibility: eventData.visibility || "public",
                            artists: eventArtists.map((a) => ({
                                _id: a._id,
                                name: a.name,
                                imageUrl: a.imageUrl || a.avatar,
                            })),
                        });

                        if (eventData.imageUrl) {
                            setExistingUrl(eventData.imageUrl);
                        }
                    }
                }
            } catch (error) {
                toast.error(error.response?.data.message || "Không thể hiển thị thông tin chỉnh sửa sự kiện");
            } finally {
                setFetching(false);
            }
        };

        fetchData();
    }, [id, isEditMode]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
        setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    };

    const handleImageChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setImageFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        let localErrors = {};
        if (!formData.name.trim()) localErrors.name = "Tên sự kiện không được bỏ trống";
        if (!formData.categoryId) localErrors.categoryId = "Vui lòng chọn danh mục sự kiện";
        if (!formData.venueId) localErrors.venueId = "Vui lòng chọn địa điểm tổ chức";
        if (!formData.eventType) localErrors.eventType = "Vui lòng chọn loại sự kiện";
        if (!formData.startDate) localErrors.startDate = "Vui lòng chọn ngày bắt đầu";
        if (!formData.endDate) localErrors.endDate = "Vui lòng chọn ngày kết thúc";

        if (formData.startDate && formData.endDate && new Date(formData.startDate) >= new Date(formData.endDate)) {
            localErrors.endDate = "Thời gian kết thúc phải diễn ra sau thời gian bắt đầu";
        }

        if (Object.keys(localErrors).length > 0) {
            setErrors(localErrors);
            toast.error("Vui lòng điền đầy đủ các trường bắt buộc.");
            return;
        }
        try {
            setLoading(true);
            const data = new FormData();

            Object.keys(formData).forEach((key) => {
                if (key === "artists") {
                    data.append("artists", JSON.stringify(formData.artists));
                } else if (formData[key] !== "") {
                    data.append(key, formData[key]);
                }
            });
            if (imageFile) data.append("image", imageFile);

            let res;
            if (isEditMode) res = await eventService.updateEvent(id, data);
            else res = await eventService.createEvent(data);

            if (res.data.success) {
                toast.success(isEditMode ? "Cập nhật thành công!" : "Tạo sự kiện thành công!");
                navigate("/organizer/events");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Đã xảy ra lỗi khi tạo sự kiện");
        } finally {
            setLoading(false);
        }
    };

    const selectedVenue = (venues || []).find((v) => v._id === formData.venueId);

    if (fetching)
        return (
            <div className="flex flex-col items-center justify-center min-h-15 space-y-4">
                <LoadingSpinner />
                <p className="text-gray-500 font-medium">Đang đồng bộ dữ liệu sự kiện...</p>
            </div>
        );

    return (
        <div className="p-6 max-w-4xl mx-auto mb-20">
            <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6 transition-colors"
            >
                <ArrowLeft className="w-4 h-4" />
                Quay lại
            </button>

            <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 tracking-tight">
                        {isEditMode ? "Cập nhật sự kiện" : "Tạo sự kiện mới"}
                    </h1>
                    <p className="text-gray-700 mt-1">
                        {isEditMode
                            ? "Sửa đổi các thông số lỗi và kiểm duyệt lại UI"
                            : "Thiết lập thông số và kiểm tra giao diện hiển thị."}
                    </p>
                </div>
                <div className="flex bg-gray-300 p-1 rounded-xl border border-gray-200 shadow-inner">
                    <button
                        type="button"
                        onClick={() => setActiveTab("edit")}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "edit" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"}`}
                    >
                        <Edit3 /> {isEditMode ? "Chỉnh sửa" : "Nhập thông tin"}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("preview")}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "preview" ? "bg-white text-[#1F7A54] shadow-sm" : "text-gray-500 hover:text-gray-800"}`}
                    >
                        <Eye /> Xem trước
                    </button>
                </div>
            </div>

            {activeTab === "edit" && (
                <form
                    onSubmit={handleSubmit}
                    className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 space-y-6"
                >
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-gray-800 border-b pb-2 uppercase">Thông tin cơ bản</h2>

                        <Input
                            icon={CaseSensitive}
                            label="Tên sự kiện"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Nhập tên sự kiện..."
                            required={true}
                            error={errors.name}
                        />

                        <TextArea
                            label="Tên sự kiện"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Nhập mô tả..."
                            rows={4}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Select
                                    label="Danh mục sự kiện *"
                                    name="categoryId"
                                    value={formData.categoryId}
                                    onChange={handleChange}
                                    icon={Tag}
                                    defaultText="Chọn danh mục..."
                                    options={categories.map((c) => ({ value: c._id, label: c.name }))}
                                    required={true}
                                />
                                {errors.categoryId && (
                                    <p className="text-red-500 text-xs font-medium mt-1 ml-1">{errors.categoryId}</p>
                                )}
                            </div>

                            <div>
                                <Select
                                    label="Địa điểm tổ chức *"
                                    name="venueId"
                                    value={formData.venueId}
                                    onChange={handleChange}
                                    icon={MapPin}
                                    defaultText="Chọn địa điểm..."
                                    options={venues.map((v) => ({ value: v._id, label: v.name }))}
                                    required={true}
                                />
                                {errors.venueId && (
                                    <p className="text-red-500 text-xs font-medium mt-1 ml-1">{errors.venueId}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-gray-800 border-b pb-2 uppercase">
                            Thời gian & Hình thức
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input
                                label="Thời gian bắt đầu *"
                                name="startDate"
                                type="datetime-local"
                                value={formData.startDate}
                                onChange={handleChange}
                                icon={Calendar}
                                required={true}
                                error={errors.startDate}
                            />

                            <Input
                                label="Thời gian kết thúc *"
                                name="endDate"
                                type="datetime-local"
                                value={formData.endDate}
                                onChange={handleChange}
                                icon={Clock}
                                required={true}
                                error={errors.endDate}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1.5">Loại sự kiện *</label>
                                <select
                                    name="eventType"
                                    value={formData.eventType}
                                    onChange={handleChange}
                                    required
                                    className={`w-full px-4 py-2.5 bg-gray-50/50 border rounded-xl outline-none text-sm transition-all ${errors.eventType ? "border-red-500 focus:ring-1 focus:ring-red-500" : "border-gray-200 focus:border-[#1F7A54]"}`}
                                >
                                    <option value="">Chọn loại sự kiện...</option>
                                    <option value="single">Sự kiên đơn lẻ</option>
                                    <option value="recurring">Sự kiện định kì</option>
                                </select>
                                {errors.eventType && (
                                    <p className="text-red-500 text-xs font-medium mt-1 ml-1">{errors.eventType}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1.5">Quyền riêng tư</label>
                                <div className="relative">
                                    <Eye className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
                                    <select
                                        name="visibility"
                                        value={formData.visibility}
                                        onChange={handleChange}
                                        className="w-full pl-11 pr-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl outline-none text-sm focus:border-[#1F7A54]"
                                    >
                                        <option value="">Chọn...</option>
                                        <option value="public">Công khai</option>
                                        <option value="unlisted">Riêng tư</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-gray-100">
                        <h2 className="text-xl font-bold text-gray-800 border-b pb-2 uppercase">Nghệ sĩ tham gia</h2>
                        <div className="bg-gray-50/50 border border-gray-200 p-4 rounded-xl">
                            <ArtistSelector
                                selectedArtists={formData.artists}
                                onChange={(newArtists) => setFormData((prev) => ({ ...prev, artists: newArtists }))}
                            />
                        </div>
                    </div>

                    <div className="space-y-4 pt-4">
                        <h2 className="text-xl font-bold text-gray-800 border-b pb-2 uppercase">Hình ảnh</h2>

                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1.5">Ảnh bìa (Banner)</label>
                            <div className="flex items-center justify-center w-full">
                                <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors overflow-hidden relative">
                                    {(imageFile || existingImageUrl) && (
                                        <img
                                            src={imageFile ? URL.createObjectURL(imageFile) : existingImageUrl}
                                            alt="Preview"
                                            className="absolute inset-0 w-full h-full object-cover opacity-40"
                                        />
                                    )}
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6 z-10">
                                        <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                                        <p className="mb-2 text-sm text-gray-600 font-semibold">
                                            {imageFile
                                                ? imageFile.name
                                                : existingImageUrl
                                                  ? "Nhấn để thay đổi ảnh bìa khác"
                                                  : "Nhấn để tải ảnh lên"}
                                        </p>
                                        <p className="text-xs text-gray-500">PNG, JPG hoặc WEBP</p>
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
                    </div>

                    <div className="pt-6 flex justify-end gap-3 border-t">
                        <Button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="mt-0! bg-gray-100! text-gray-700! hover:bg-gray-200!"
                        >
                            Hủy bỏ
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading}
                            className="mt-0! bg-[#2EB87E]! hover:bg-[#259767]! text-white! flex items-center gap-2"
                        >
                            {loading ? (
                                "Đang xử lý..."
                            ) : (
                                <>
                                    <Save className="w-4 h-4" />
                                    {isEditMode ? "Cập nhật sự kiện" : "Tạo sự kiện"}
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            )}

            {activeTab === "preview" && (
                <div className="space-y-6 animate-in fade-in duration-200">
                    <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                        <Info className="w-4 h-4 shrink-0" />
                        <span>
                            Màn hình xem trước mô phỏng giao diện trang chi tiết sự kiện mà khách hàng sẽ nhìn thấy.
                        </span>
                    </div>

                    {/* HERO SECTION */}
                    <div className="relative w-full h-[400px] md:h-[500px] rounded-[1.5rem] md:rounded-[2rem] overflow-hidden mb-8 md:mb-12 shadow-sm">
                        {imageFile || existingImageUrl ? (
                            <img
                                src={imageFile ? URL.createObjectURL(imageFile) : existingImageUrl}
                                alt="Banner Preview"
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-100">
                                <ImageIcon className="w-10 h-10 mb-2 opacity-40" />
                                <span className="text-sm">Chưa cập nhật ảnh bìa sự kiện</span>
                            </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12 text-white">
                            <span className="inline-block px-4 py-1.5 bg-[#1F7A54] rounded-full text-[11px] md:text-xs font-bold tracking-wider uppercase mb-3 md:mb-4">
                                {categories.find(c => c._id === formData.categoryId)?.name || "Sự kiện"}
                            </span>
                            <h1 className="text-3xl md:text-5xl font-bold mb-4 md:mb-5">
                                {formData.name || "Tên sự kiện chưa thiết lập"}
                            </h1>
                            <div className="flex flex-wrap gap-4 md:gap-6 text-xs md:text-sm font-medium text-gray-200">
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4 md:w-5 md:h-5 text-emerald-400" />
                                    <span>
                                        {formData.startDate ? new Date(formData.startDate).toLocaleString("vi-VN") : "N/A"} - {formData.endDate ? new Date(formData.endDate).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "N/A"}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4 md:w-5 md:h-5 text-emerald-400" />
                                    <span>{selectedVenue?.name || "Chưa chọn địa điểm"}{selectedVenue?.city ? `, ${selectedVenue.city}` : ''}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* MAIN CONTENT */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start pb-8">
                        {/* LEFT COLUMN: DETAILS */}
                        <div className="lg:col-span-2 space-y-8">
                            <div className="bg-white p-6 md:p-8 rounded-[1.25rem] border border-gray-200 shadow-sm">
                                <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 md:mb-6 flex items-center gap-3">
                                    <Info className="w-6 h-6 md:w-7 md:h-7 text-[#1F7A54]" />
                                    Về sự kiện
                                </h2>
                                <div className="prose max-w-none text-gray-600 leading-relaxed whitespace-pre-line text-[15px]">
                                    {formData.description || "Chưa cấu hình nội dung mô tả chi tiết."}
                                </div>
                            </div>

                            {formData.artists.length > 0 && (
                                <div>
                                    <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 md:mb-6 flex items-center gap-3">
                                        <Users className="w-6 h-6 md:w-7 md:h-7 text-[#1F7A54]" />
                                        Dàn nghệ sĩ
                                    </h2>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
                                        {formData.artists.map((artist) => (
                                            <div
                                                key={`preview-${artist._id}`}
                                                className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col"
                                            >
                                                <div className="h-40 md:h-48 bg-gray-200 relative">
                                                    {artist.imageUrl || artist.avatar ? (
                                                        <img
                                                            src={artist.imageUrl || artist.avatar}
                                                            alt={artist.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center">
                                                            <User className="text-gray-400 w-10 h-10 md:w-12 md:h-12" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="p-4">
                                                    <h4 className="font-bold text-gray-900 text-base md:text-lg mb-1">{artist.name}</h4>
                                                    <p className="text-xs md:text-sm text-gray-500">Nghệ sĩ biểu diễn</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* RIGHT COLUMN: TICKET CARD */}
                        <div className="relative">
                            <div className="sticky top-24 bg-white p-6 rounded-[1.25rem] border border-gray-200 shadow-sm">
                                <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-6">Mua vé</h3>
                                
                                <div className="w-full h-28 md:h-32 bg-gray-200 rounded-xl mb-6 relative overflow-hidden flex items-center justify-center">
                                    <div className="absolute bottom-0 w-3/4 h-20 md:h-24 border-t-[3px] border-l-[3px] border-r-[3px] border-[#1F7A54]/50 rounded-t-full flex items-center justify-center">
                                        <span className="text-xs md:text-sm font-medium text-gray-500 mb-6 md:mb-8">Bản đồ Sân khấu</span>
                                    </div>
                                    <div className="absolute bottom-2 w-4/5 h-1.5 md:h-2 bg-gray-600 rounded-full"></div>
                                </div>

                                <Button
                                    disabled
                                    className="w-full bg-[#1F7A54] hover:bg-[#186243] text-white py-3.5 md:py-4 rounded-xl font-bold text-sm md:text-base flex items-center justify-center gap-2 transition-all shadow-md mt-4 opacity-50 cursor-not-allowed"
                                >
                                    Xem sơ đồ & Chọn vé
                                    <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CreateEventPage;
