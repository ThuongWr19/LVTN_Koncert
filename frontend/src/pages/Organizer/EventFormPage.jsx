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
    ArrowRight,
    Ticket,
    Barcode,
    Share2,
    Heart,
    AlertCircle,
    Building2,
    Check,
    ChevronRight,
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

    const [seatmapFile, setSeatmapFile] = useState(null);
    const [existingSeatmapUrl, setExistingSeatmapUrl] = useState("");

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
                        // console.log("Dữ liệu sự kiện sau khi bóc tách:", eventData);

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
                        if (eventData.seatmapImage) {
                            setExistingSeatmapUrl(eventData.seatmapImage);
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
        setFormData((prev) => {
            const newData = { ...prev, [name]: type === "checkbox" ? checked : value };
            if (name === "categoryId") {
                newData.venueId = "";
            }
            return newData;
        });
    };

    const handleImageChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setImageFile(e.target.files[0]);
        }
    };

    const handleSeatmapChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setSeatmapFile(e.target.files[0]);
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
            if (seatmapFile) data.append("seatmapImage", seatmapFile);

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

    const filteredVenues = formData.categoryId
        ? venues.filter((v) => {
              const vCat = v.category?._id || v.category || v.categoryId?._id || v.categoryId;
              return vCat === formData.categoryId;
          })
        : venues;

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
                                    defaultText={formData.categoryId && filteredVenues.length === 0 ? "Không có địa điểm phù hợp" : "Chọn địa điểm..."}
                                    options={filteredVenues.map((v) => ({ value: v._id, label: v.name }))}
                                    required={true}
                                    disabled={formData.categoryId && filteredVenues.length === 0}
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

                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1.5">
                                Sơ đồ sân khấu (Tuỳ chọn)
                            </label>
                            <div className="flex items-center justify-center w-full">
                                <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors overflow-hidden relative">
                                    {(seatmapFile || existingSeatmapUrl) && (
                                        <img
                                            src={seatmapFile ? URL.createObjectURL(seatmapFile) : existingSeatmapUrl}
                                            alt="Preview Seatmap"
                                            className="absolute inset-0 w-full h-full object-cover opacity-40"
                                        />
                                    )}
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6 z-10">
                                        <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                                        <p className="mb-2 text-sm text-gray-600 font-semibold">
                                            {seatmapFile
                                                ? seatmapFile.name
                                                : existingSeatmapUrl
                                                  ? "Nhấn để thay đổi ảnh sơ đồ khác"
                                                  : "Nhấn để tải ảnh sơ đồ lên"}
                                        </p>
                                        <p className="text-xs text-gray-500">PNG, JPG hoặc WEBP</p>
                                    </div>
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleSeatmapChange}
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

            {activeTab === "preview" &&
                (() => {
                    const venueName = selectedVenue?.name || "Chưa cập nhật";
                    const venueAddress = selectedVenue?.address || "Chưa có địa chỉ";
                    const isEventAvailable = true;
                    const ticketTypes = [];
                    const minPrice = 0;
                    const maxPrice = 0;
                    const previewStartDate = formData.startDate ? new Date(formData.startDate) : new Date();
                    const previewEndDate = formData.endDate ? new Date(formData.endDate) : new Date();

                    return (
                        <div className="space-y-6 animate-in fade-in duration-200">
                            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2 mb-6">
                                <Info className="w-4 h-4 shrink-0" />
                                <span>
                                    Màn hình xem trước mô phỏng giao diện trang chi tiết sự kiện mà khách hàng sẽ nhìn
                                    thấy.
                                </span>
                            </div>

                            <div className="relative w-full flex flex-col md:flex-row rounded-4xl overflow-hidden shadow-2xl mb-12 bg-white">
                                <div className="relative flex-1 p-8 md:p-12 text-white min-h-100 flex flex-col justify-end overflow-hidden group">
                                    <div className="absolute inset-0">
                                        {imageFile || existingImageUrl ? (
                                            <img
                                                src={imageFile ? URL.createObjectURL(imageFile) : existingImageUrl}
                                                alt="Banner Preview"
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-100">
                                                <ImageIcon className="w-10 h-10 mb-2 opacity-40" />
                                                <span className="text-sm">Chưa cập nhật ảnh bìa sự kiện</span>
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-linear-to-t from-gray-900 via-gray-900/80 to-black/30" />
                                    </div>

                                    <div className="relative z-10">
                                        <div className="flex items-center gap-3 mb-4">
                                            <span className="inline-flex items-center justify-center px-4 py-1.5 bg-[#1F7A54] text-white text-xs font-black uppercase tracking-widest rounded-full shadow-lg">
                                                Official Ticket
                                            </span>
                                            {formData.categoryId && (
                                                <span className="inline-flex items-center justify-center px-4 py-1.5 bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-widest rounded-full border border-white/10">
                                                    {categories.find((c) => c._id === formData.categoryId)?.name ||
                                                        "Sự kiện"}
                                                </span>
                                            )}
                                        </div>

                                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black mb-8 leading-tight drop-shadow-lg">
                                            {formData.name || "Tên sự kiện chưa thiết lập"}
                                        </h1>

                                        <div className="flex flex-wrap gap-4 md:gap-6 text-gray-200 font-medium">
                                            <div className="flex items-center gap-3 bg-black/40 backdrop-blur-sm px-5 py-3 rounded-2xl border border-white/10 hover:bg-black/60 transition-colors">
                                                <Calendar className="w-6 h-6 text-[#1F7A54]" />
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-0.5">
                                                        Ngày diễn ra
                                                    </span>
                                                    <span className="text-sm font-bold text-white">
                                                        {formData.startDate
                                                            ? previewStartDate.toLocaleDateString("vi-VN", {
                                                                  weekday: "long",
                                                                  year: "numeric",
                                                                  month: "long",
                                                                  day: "numeric",
                                                              })
                                                            : "N/A"}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 bg-black/40 backdrop-blur-sm px-5 py-3 rounded-2xl border border-white/10 hover:bg-black/60 transition-colors">
                                                <Clock className="w-6 h-6 text-[#1F7A54]" />
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-0.5">
                                                        Thời gian
                                                    </span>
                                                    <span className="text-sm font-bold text-white">
                                                        {formData.startDate
                                                            ? previewStartDate.toLocaleTimeString("vi-VN", {
                                                                  hour: "2-digit",
                                                                  minute: "2-digit",
                                                              })
                                                            : "N/A"}
                                                        {" - "}
                                                        {formData.endDate
                                                            ? previewEndDate.toLocaleTimeString("vi-VN", {
                                                                  hour: "2-digit",
                                                                  minute: "2-digit",
                                                              })
                                                            : "N/A"}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 bg-black/40 backdrop-blur-sm px-5 py-3 rounded-2xl border border-white/10 hover:bg-black/60 transition-colors">
                                                <MapPin className="w-6 h-6 text-[#1F7A54]" />
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-0.5">
                                                        Địa điểm
                                                    </span>
                                                    <span className="text-sm font-bold text-white max-w-50 truncate">
                                                        {venueName}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="hidden md:flex flex-col items-center justify-between relative w-8 bg-white z-20">
                                    <div className="absolute top-0 -mt-4 w-8 h-8 bg-[#F8FAFC] rounded-full shadow-inner" />
                                    <div className="w-px h-full border-l-[3px] border-dashed border-gray-200 my-4" />
                                    <div className="absolute bottom-0 -mb-4 w-8 h-8 bg-[#F8FAFC] rounded-full shadow-inner" />
                                </div>

                                <div className="flex md:hidden flex-row items-center justify-between relative h-8 bg-white z-20">
                                    <div className="absolute left-0 -ml-4 w-8 h-8 bg-[#F8FAFC] rounded-full shadow-inner" />
                                    <div className="h-px w-full border-t-[3px] border-dashed border-gray-200 mx-4" />
                                    <div className="absolute right-0 -mr-4 w-8 h-8 bg-[#F8FAFC] rounded-full shadow-inner" />
                                </div>

                                <div className="w-full md:w-80 bg-white p-8 flex flex-col justify-between relative z-10">
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <h3 className="text-lg font-black text-gray-900 uppercase tracking-wider mb-1">
                                                Admission
                                            </h3>
                                            <p className="text-gray-400 font-mono text-xs uppercase tracking-widest">
                                                General Pass
                                            </p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:text-gray-900 hover:bg-gray-200 transition-colors">
                                                <Share2 className="w-4 h-4" />
                                            </button>
                                            <button className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                                                <Heart className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="w-full py-8 border-y border-dashed border-gray-200 my-auto text-center">
                                        <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-3">
                                            Giá vé từ
                                        </p>
                                        <p className="text-4xl lg:text-5xl font-black text-[#1F7A54] mb-3 tracking-tight">
                                            N/A
                                        </p>
                                    </div>

                                    <div className="w-full mt-8">
                                        <button
                                            disabled
                                            className="w-full bg-[#1F7A54] text-white py-4 rounded-2xl font-black text-lg shadow-[0_8px_30px_rgb(31,122,84,0.3)] opacity-50 cursor-not-allowed flex items-center justify-center gap-3"
                                        >
                                            <Ticket className="w-6 h-6" />
                                            Xem sơ đồ & Chọn vé
                                        </button>
                                        <div className="mt-8 flex justify-center opacity-40">
                                            <Barcode className="w-56 h-14 text-gray-900 stroke-1" />
                                        </div>
                                        <p className="text-center text-[10px] text-gray-400 font-mono mt-2 uppercase tracking-widest">
                                            PREVIEW • ADMIT ONE
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12 pb-8">
                                <div className="lg:col-span-2 space-y-8 md:space-y-12">
                                    <section className="bg-white rounded-3xl p-8 md:p-10 border border-gray-100 shadow-sm">
                                        <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
                                            <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                                                <Info className="w-5 h-5 text-[#1F7A54]" />
                                            </span>
                                            Giới thiệu sự kiện
                                        </h2>
                                        <div className="prose prose-lg max-w-none text-gray-600 whitespace-pre-line leading-relaxed font-medium">
                                            {formData.description || "Chưa cấu hình nội dung mô tả chi tiết."}
                                        </div>
                                    </section>

                                    {(seatmapFile || existingSeatmapUrl) && (
                                        <section className="bg-white rounded-3xl p-8 md:p-10 border border-gray-100 shadow-sm">
                                            <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
                                                <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                                                    <MapPin className="w-5 h-5 text-[#1F7A54]" />
                                                </span>
                                                Sơ đồ sân khấu
                                            </h2>
                                            <div className="w-full rounded-2xl overflow-hidden border border-gray-200">
                                                <img
                                                    src={
                                                        seatmapFile
                                                            ? URL.createObjectURL(seatmapFile)
                                                            : existingSeatmapUrl
                                                    }
                                                    alt="Sơ đồ sân khấu"
                                                    className="w-full object-cover"
                                                />
                                            </div>
                                        </section>
                                    )}

                                    {formData.artists.length > 0 && (
                                        <section className="bg-white rounded-3xl p-8 md:p-10 border border-gray-100 shadow-sm">
                                            <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
                                                <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                                                    <User className="w-5 h-5 text-[#1F7A54]" />
                                                </span>
                                                Nghệ sĩ tham gia
                                            </h2>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                                {formData.artists.map((artist) => (
                                                    <div
                                                        key={"preview-art-" + artist._id}
                                                        className="flex items-center gap-4 bg-gray-50 hover:bg-gray-100 transition-colors p-4 rounded-2xl border border-gray-100 cursor-pointer group"
                                                    >
                                                        <div className="w-16 h-16 rounded-full bg-white border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                                                            {artist.imageUrl || artist.avatar ? (
                                                                <img
                                                                    src={artist.imageUrl || artist.avatar}
                                                                    alt={artist.name}
                                                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                                />
                                                            ) : (
                                                                <User className="text-gray-400 w-6 h-6" />
                                                            )}
                                                        </div>
                                                        <div>
                                                            <span className="font-bold text-gray-900 text-base line-clamp-1 group-hover:text-[#1F7A54] transition-colors">
                                                                {artist.name}
                                                            </span>
                                                            <span className="text-xs text-gray-500 line-clamp-1 font-medium">
                                                                Nghệ sĩ
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </section>
                                    )}
                                </div>

                                <div className="space-y-8">
                                    <section className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm sticky top-24">
                                        <h2 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3">
                                            <span className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                                                <Ticket className="w-4 h-4 text-[#1F7A54]" />
                                            </span>
                                            Các hạng vé
                                        </h2>

                                        <div className="space-y-4">
                                            <div className="flex flex-col items-center justify-center py-10 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                                <AlertCircle className="w-10 h-10 text-gray-400 mb-3" />
                                                <p className="text-sm font-bold text-gray-600">
                                                    Sự kiện đang thiết lập
                                                </p>
                                                <p className="text-xs text-gray-400 mt-1">
                                                    Thông tin vé sẽ hiển thị sau
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-8 pt-8 border-t border-dashed border-gray-200">
                                            <h3 className="text-sm font-black text-gray-900 mb-4 uppercase tracking-widest text-center">
                                                Vị trí tổ chức
                                            </h3>
                                            <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 text-center">
                                                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm border border-gray-100">
                                                    <MapPin className="w-5 h-5 text-[#1F7A54]" />
                                                </div>
                                                <p className="font-bold text-gray-900 text-base mb-1.5">{venueName}</p>
                                                <p className="text-xs text-gray-500 font-medium leading-relaxed max-w-50 mx-auto">
                                                    {venueAddress}
                                                </p>
                                            </div>
                                        </div>
                                    </section>
                                </div>
                            </div>
                        </div>
                    );
                })()}
        </div>
    );
};

export default CreateEventPage;
