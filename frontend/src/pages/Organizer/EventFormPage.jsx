import { useState, useEffect, useRef, useMemo } from "react";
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
    Info,
    User,
    Check
} from "lucide-react";
import toast from "react-hot-toast";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import Select from "../../components/common/Select";
import eventService from "../../services/eventService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ArtistSelector from "./components/ArtistSelector";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";

const CreateEventPage = () => {
    const { id } = useParams();
    const isEditMode = Boolean(id);
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(isEditMode);
    const [isEditable, setIsEditable] = useState(true);
    
    const [currentStep, setCurrentStep] = useState(1);
    const totalSteps = 4;
    
    const quillRef = useRef(null);

    const imageHandler = () => {
        const input = document.createElement("input");
        input.setAttribute("type", "file");
        input.setAttribute("accept", "image/*");
        input.click();

        input.onchange = async () => {
            const file = input.files[0];
            if (file) {
                try {
                    const uploadData = new FormData();
                    uploadData.append("image", file);
                    toast.loading("Đang tải ảnh lên...", { id: "uploadImage" });
                    
                    const res = await eventService.uploadDescriptionImage(uploadData);
                    
                    if (res.data?.success) {
                        toast.success("Tải ảnh thành công", { id: "uploadImage" });
                        const url = res.data.data.url;
                        const quill = quillRef.current.getEditor();
                        const range = quill.getSelection(true);
                        quill.insertEmbed(range.index, "image", url);
                        quill.setSelection(range.index + 1);
                    } else {
                        toast.error("Lỗi tải ảnh", { id: "uploadImage" });
                    }
                } catch (error) {
                    toast.error(error.response?.data?.message || "Không thể tải ảnh lên", { id: "uploadImage" });
                }
            }
        };
    };

    const modules = useMemo(() => ({
        toolbar: {
            container: [
                [{ header: [1, 2, 3, false] }],
                ["bold", "italic", "underline", "strike", "blockquote"],
                [{ color: [] }, { background: [] }],
                [{ list: "ordered" }, { list: "bullet" }],
                ["link", "image", "video"],
                ["clean"],
            ],
            handlers: {
                image: imageHandler,
            },
        },
    }), []);

    const [errors, setErrors] = useState({ name: "", startDate: "", endDate: "", categoryId: "", eventType: "", venueId: "" });

    const [formData, setFormData] = useState({
        name: "",
        description: "",
        categoryId: "",
        venueId: "",
        eventType: "",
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
                        const ticketsSold = responseData.ticketTypes?.reduce((acc, tt) => acc + (tt.ticketsSold || 0), 0) || 0;
                        setIsEditable(ticketsSold === 0);
                        if (ticketsSold > 0) {
                            toast.error("Không thể chỉnh sửa do sự kiện đã phát sinh giao dịch bán vé", { id: "edit-disabled-toast", duration: 5000 });
                        }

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
                            categoryId: eventData.category?._id || eventData.category || eventData.categoryId?._id || eventData.categoryId || "",
                            venueId: eventData.venue?._id || eventData.venue || eventData.venueId?._id || eventData.venueId || "",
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

                        if (eventData.imageUrl) setExistingUrl(eventData.imageUrl);
                        if (eventData.seatmapImage) setExistingSeatmapUrl(eventData.seatmapImage);
                    }
                }
            } catch (error) {
                toast.error(error.response?.data?.message || "Không thể tải thông tin sự kiện");
            } finally {
                setFetching(false);
            }
        };

        fetchData();
    }, [id, isEditMode]);

    useEffect(() => {
        if (currentStep === 3 && quillRef.current) {
            const quill = quillRef.current.getEditor();
            
            const handlePaste = async (e) => {
                const clipboardData = e.clipboardData || window.clipboardData;
                if (!clipboardData) return;

                let hasImage = false;
                let imageFile = null;

                for (let i = 0; i < clipboardData.items.length; i++) {
                    if (clipboardData.items[i].type.indexOf("image") !== -1) {
                        hasImage = true;
                        imageFile = clipboardData.items[i].getAsFile();
                        break;
                    }
                }

                if (hasImage && imageFile) {
                    e.preventDefault();
                    e.stopPropagation();
                    try {
                        const uploadData = new FormData();
                        uploadData.append("image", imageFile);
                        toast.loading("Đang tải ảnh dán lên...", { id: "uploadPasteImage" });
                        
                        const res = await eventService.uploadDescriptionImage(uploadData);
                        
                        if (res.data?.success) {
                            toast.success("Tải ảnh dán thành công", { id: "uploadPasteImage" });
                            const url = res.data.data.url;
                            const range = quill.getSelection(true) || { index: quill.getLength() };
                            quill.insertEmbed(range.index, "image", url);
                            quill.setSelection(range.index + 1);
                        } else {
                            toast.error("Lỗi tải ảnh dán", { id: "uploadPasteImage" });
                        }
                    } catch (error) {
                        toast.error(error.response?.data?.message || "Không thể tải ảnh dán lên", { id: "uploadPasteImage" });
                    }
                }
            };

            quill.root.addEventListener("paste", handlePaste);
            return () => {
                quill.root.removeEventListener("paste", handlePaste);
            };
        }
    }, [currentStep]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
        setFormData((prev) => {
            const newData = { ...prev, [name]: type === "checkbox" ? checked : value };
            if (name === "categoryId") newData.venueId = "";
            return newData;
        });
    };
    
    const handleQuillChange = (value) => {
        setFormData((prev) => ({ ...prev, description: value }));
    };

    const handleImageChange = (e) => {
        if (e.target.files && e.target.files[0]) setImageFile(e.target.files[0]);
    };

    const handleSeatmapChange = (e) => {
        if (e.target.files && e.target.files[0]) setSeatmapFile(e.target.files[0]);
    };

    const handleNext = () => {
        let localErrors = {};
        if (currentStep === 1) {
            if (!formData.name.trim()) localErrors.name = "Tên sự kiện không được bỏ trống";
            if (!formData.categoryId) localErrors.categoryId = "Vui lòng chọn danh mục sự kiện";
            if (!formData.eventType) localErrors.eventType = "Vui lòng chọn loại sự kiện";
        } else if (currentStep === 2) {
            if (!formData.venueId) localErrors.venueId = "Vui lòng chọn địa điểm tổ chức";
            if (!formData.startDate) localErrors.startDate = "Vui lòng chọn ngày bắt đầu";
            if (!formData.endDate) localErrors.endDate = "Vui lòng chọn ngày kết thúc";
            if (formData.startDate && formData.endDate && new Date(formData.startDate) >= new Date(formData.endDate)) {
                localErrors.endDate = "Thời gian kết thúc phải diễn ra sau thời gian bắt đầu";
            }
        }

        if (Object.keys(localErrors).length > 0) {
            setErrors(localErrors);
            toast.error("Vui lòng điền đầy đủ các trường bắt buộc.");
            return;
        }

        setErrors({});
        setCurrentStep((prev) => Math.min(prev + 1, totalSteps));
    };

    const handlePrev = () => {
        setCurrentStep((prev) => Math.max(prev - 1, 1));
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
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
            toast.error(error.response?.data?.message || "Đã xảy ra lỗi khi lưu sự kiện");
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

    const steps = [
        { id: 1, name: "Thông tin cơ bản" },
        { id: 2, name: "Thời gian & Địa điểm" },
        { id: 3, name: "Chi tiết & Hình ảnh" },
        { id: 4, name: "Xem trước & Xác nhận" },
    ];

    return (
        <div className="p-6 max-w-7xl mx-auto mb-20">
            {!isEditMode && (
                <>
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Quay lại
                    </button>

                    <div className="mb-8">
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight">
                            Tạo sự kiện mới
                        </h1>
                        <p className="text-gray-700 mt-1">
                            Thiết lập thông tin sự kiện theo từng bước để đảm bảo tính chính xác
                        </p>
                    </div>
                </>
            )}

            <div className="mb-8">
                <div className="flex items-center justify-between relative">
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-200 rounded-full z-0"></div>
                    <div 
                        className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-[#2EB87E] rounded-full z-0 transition-all duration-300"
                        style={{ width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%` }}
                    ></div>
                    {steps.map((step) => (
                        <div key={step.id} className="relative z-10 flex flex-col items-center">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors border-2 
                                ${currentStep === step.id ? "bg-white border-[#2EB87E] text-[#1F7A54] shadow-md" : 
                                  currentStep > step.id ? "bg-[#2EB87E] border-[#2EB87E] text-white" : "bg-gray-100 border-gray-200 text-gray-400"}`}
                            >
                                {currentStep > step.id ? <Check className="w-5 h-5" /> : step.id}
                            </div>
                            <span className={`absolute top-12 text-xs font-semibold whitespace-nowrap hidden sm:block
                                ${currentStep >= step.id ? "text-gray-800" : "text-gray-400"}`}>
                                {step.name}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
            
            <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-200 sm:mt-12 mt-6">
                {currentStep === 1 && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                        <h2 className="text-xl font-bold text-gray-800 border-b pb-2 uppercase">1. Thông tin cơ bản</h2>
                        <Input
                            icon={CaseSensitive}
                            label="Tên sự kiện *"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Nhập tên sự kiện..."
                            error={errors.name}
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
                                />
                                {errors.categoryId && <p className="text-red-500 text-xs font-medium mt-1 ml-1">{errors.categoryId}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1.5">Loại sự kiện *</label>
                                <select
                                    name="eventType"
                                    value={formData.eventType}
                                    onChange={handleChange}
                                    className={`w-full px-4 py-2.5 bg-gray-50 border rounded-xl outline-none text-sm transition-all ${errors.eventType ? "border-red-500 focus:ring-1 focus:ring-red-500" : "border-gray-200 focus:border-[#1F7A54]"}`}
                                >
                                    <option value="">Chọn loại sự kiện...</option>
                                    <option value="single">Sự kiên đơn lẻ</option>
                                    <option value="recurring">Sự kiện định kì</option>
                                </select>
                                {errors.eventType && <p className="text-red-500 text-xs font-medium mt-1 ml-1">{errors.eventType}</p>}
                            </div>
                            
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1.5">Quyền riêng tư</label>
                                <div className="relative">
                                    <Eye className="absolute left-3.5 top-3 h-5 w-5 text-gray-400" />
                                    <select
                                        name="visibility"
                                        value={formData.visibility}
                                        onChange={handleChange}
                                        className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none text-sm focus:border-[#1F7A54]"
                                    >
                                        <option value="public">Công khai</option>
                                        <option value="unlisted">Riêng tư</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {currentStep === 2 && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                        <h2 className="text-xl font-bold text-gray-800 border-b pb-2 uppercase">2. Thời gian & Địa điểm</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input
                                label="Thời gian bắt đầu *"
                                name="startDate"
                                type="datetime-local"
                                value={formData.startDate}
                                onChange={handleChange}
                                icon={Calendar}
                                error={errors.startDate}
                            />
                            <Input
                                label="Thời gian kết thúc *"
                                name="endDate"
                                type="datetime-local"
                                value={formData.endDate}
                                onChange={handleChange}
                                icon={Clock}
                                error={errors.endDate}
                            />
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
                                disabled={formData.categoryId && filteredVenues.length === 0}
                            />
                            {errors.venueId && <p className="text-red-500 text-xs font-medium mt-1 ml-1">{errors.venueId}</p>}
                        </div>
                    </div>
                )}

                {currentStep === 3 && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                        <h2 className="text-xl font-bold text-gray-800 border-b pb-2 uppercase">3. Chi tiết & Hình ảnh</h2>
                        
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="lg:col-span-2 space-y-2 flex flex-col h-full">
                                <label className="block text-xs font-bold text-gray-700">Mô tả sự kiện (Rich Text)</label>
                                <style>{`
                                    .ql-toolbar.ql-snow {
                                        position: sticky;
                                        top: 0;
                                        z-index: 10;
                                        background: white;
                                        border-top-left-radius: 0.75rem;
                                        border-top-right-radius: 0.75rem;
                                    }
                                `}</style>
                                <ReactQuill 
                                    ref={quillRef}
                                    theme="snow" 
                                    value={formData.description} 
                                    onChange={handleQuillChange} 
                                    modules={modules}
                                    className="bg-white rounded-xl flex-1 flex flex-col"
                                    style={{ height: "450px", paddingBottom: "40px" }}
                                />
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Ảnh bìa (Banner)</label>
                                    <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors overflow-hidden relative">
                                        {(imageFile || existingImageUrl) && (
                                            <img src={imageFile ? URL.createObjectURL(imageFile) : existingImageUrl} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-40" />
                                        )}
                                        <div className="flex flex-col items-center justify-center pt-5 pb-6 z-10">
                                            <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                                            <p className="text-sm text-gray-600 font-semibold">{imageFile ? imageFile.name : existingImageUrl ? "Nhấn để thay đổi ảnh bìa khác" : "Nhấn để tải ảnh lên"}</p>
                                        </div>
                                        <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                                    </label>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Sơ đồ sân khấu (Tuỳ chọn)</label>
                                    <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors overflow-hidden relative">
                                        {(seatmapFile || existingSeatmapUrl) && (
                                            <img src={seatmapFile ? URL.createObjectURL(seatmapFile) : existingSeatmapUrl} alt="Seatmap" className="absolute inset-0 w-full h-full object-cover opacity-40" />
                                        )}
                                        <div className="flex flex-col items-center justify-center pt-5 pb-6 z-10">
                                            <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                                            <p className="text-sm text-gray-600 font-semibold">{seatmapFile ? seatmapFile.name : existingSeatmapUrl ? "Nhấn để thay đổi ảnh sơ đồ" : "Nhấn để tải sơ đồ lên"}</p>
                                        </div>
                                        <input type="file" className="hidden" accept="image/*" onChange={handleSeatmapChange} />
                                    </label>
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Nghệ sĩ tham gia</label>
                                    <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl">
                                        <ArtistSelector
                                            selectedArtists={formData.artists}
                                            onChange={(newArtists) => setFormData((prev) => ({ ...prev, artists: newArtists }))}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {currentStep === 4 && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2 mb-6">
                            <Info className="w-4 h-4 shrink-0" />
                            <span>Kiểm tra lại toàn bộ thông tin. Bấm "Lưu Sự Kiện" nếu mọi thứ đã hoàn tất.</span>
                        </div>
                        
                        <div className="relative w-full flex flex-col md:flex-row rounded-4xl overflow-hidden shadow-2xl mb-12 bg-white pointer-events-none">
                            <div className="relative flex-1 p-8 md:p-12 text-white min-h-100 flex flex-col justify-end overflow-hidden group">
                                <div className="absolute inset-0">
                                    {imageFile || existingImageUrl ? (
                                        <img src={imageFile ? URL.createObjectURL(imageFile) : existingImageUrl} alt="Banner" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-100">
                                            <ImageIcon className="w-10 h-10 mb-2 opacity-40" />
                                            <span className="text-sm">Chưa cập nhật ảnh bìa sự kiện</span>
                                        </div>
                                    )}
                                    <div className="absolute inset-0 bg-black/60" />
                                </div>
                                <div className="relative z-10">
                                    <h1 className="text-4xl md:text-5xl font-black mb-8 leading-tight drop-shadow-lg">{formData.name || "Tên sự kiện"}</h1>
                                    <div className="flex flex-wrap gap-4 md:gap-6 text-gray-200 font-medium">
                                        <div className="flex items-center gap-3 bg-black/40 px-5 py-3 rounded-2xl border border-white/10">
                                            <Calendar className="w-6 h-6 text-[#2EB87E]" />
                                            <div className="flex flex-col">
                                                <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-0.5">Thời gian</span>
                                                <span className="text-sm font-bold text-white">{formData.startDate ? formData.startDate.replace("T", " ") : "N/A"}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 bg-black/40 px-5 py-3 rounded-2xl border border-white/10">
                                            <MapPin className="w-6 h-6 text-[#2EB87E]" />
                                            <div className="flex flex-col">
                                                <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-0.5">Địa điểm</span>
                                                <span className="text-sm font-bold text-white max-w-50 truncate">{selectedVenue?.name || "Chưa chọn"}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-8">
                            <div className="lg:col-span-2 space-y-8">
                                <section className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm">
                                    <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
                                        <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                                            <Info className="w-5 h-5 text-[#1F7A54]" />
                                        </span>
                                        Giới thiệu sự kiện
                                    </h2>
                                    <div className="prose prose-lg max-w-none text-gray-600 leading-relaxed font-medium ql-editor"
                                         dangerouslySetInnerHTML={{ __html: formData.description || "Chưa cấu hình nội dung mô tả chi tiết." }}
                                         style={{ padding: 0 }}
                                    ></div>
                                </section>

                                {formData.artists.length > 0 && (
                                    <section className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm">
                                        <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
                                            <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                                                <User className="w-5 h-5 text-[#1F7A54]" />
                                            </span>
                                            Nghệ sĩ tham gia
                                        </h2>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                            {formData.artists.map((artist, i) => (
                                                <div key={i} className="flex items-center gap-4 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                                    <div className="w-16 h-16 rounded-full bg-white border overflow-hidden flex items-center justify-center">
                                                        {artist.imageUrl ? <img src={artist.imageUrl} alt={artist.name} className="w-full h-full object-cover" /> : <User className="text-gray-400 w-6 h-6" />}
                                                    </div>
                                                    <div>
                                                        <span className="font-bold text-gray-900 text-base">{artist.name}</span>
                                                        <span className="block text-xs text-gray-500">Nghệ sĩ</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                )}
                            </div>
                        </div>
                    </div>
                )}
                
                <div className="mt-8 pt-6 border-t border-gray-100 flex justify-between items-center">
                    <Button 
                        type="button" 
                        onClick={currentStep === 1 ? () => navigate(-1) : handlePrev} 
                        className="mt-0! bg-gray-100! text-gray-700! hover:bg-gray-200! px-6!"
                    >
                        {currentStep === 1 ? "Hủy bỏ" : "Quay lại"}
                    </Button>

                    {currentStep < totalSteps ? (
                        <Button 
                            type="button" 
                            onClick={handleNext}
                            className="mt-0! bg-[#2EB87E]! hover:bg-[#259767]! text-white! px-8!"
                        >
                            Tiếp tục
                        </Button>
                    ) : (
                        <Button 
                            type="button" 
                            onClick={handleSubmit}
                            disabled={loading || !isEditable}
                            className={`mt-0! text-white! px-8! flex items-center gap-2 ${
                                !isEditable 
                                ? 'bg-gray-400! hover:bg-gray-400! cursor-not-allowed' 
                                : 'bg-[#2EB87E]! hover:bg-[#259767]!'
                            }`}
                        >
                            {loading ? "Đang xử lý..." : (
                                <>
                                    <Save className="w-4 h-4" />
                                    {isEditMode ? "Cập nhật sự kiện" : "Hoàn tất tạo mới"}
                                </>
                            )}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CreateEventPage;
