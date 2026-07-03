import { useState } from "react";
import { useSelector } from "react-redux";
import { Building, FileText, Upload, CheckCircle, X, Mail, Phone, MapPin, AlignLeft } from "lucide-react";
import toast from "react-hot-toast";
import organizerService from "../../services/organizerService";
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";

const BeComeOrganizerPage = () => {
    const { user } = useSelector((state) => state.auth);
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [IsSuccess, setIsSuccess] = useState(false);

    const [orgName, setOrgName] = useState("");
    const [taxCode, setTaxCode] = useState("");
    const [email, setEmail] = useState(user?.email || "");
    const [phone, setPhone] = useState(user?.phone || "");
    const [address, setAddress] = useState("");
    const [description, setDescription] = useState("");
    const [documents, setDocuments] = useState([]);

    const [errors, setErrors] = useState({});

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);

        const validTypes = ["image/jpeg", "image/png", "application/pdf"];
        
        for (const file of files) {
            if (!validTypes.includes(file.type)) {
                toast.error(`Định dạng tệp ${file.name} không được hỗ trợ. Vui lòng chọn .jpg, .png hoặc .pdf.`);
                e.target.value = null;
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                toast.error(`Kích thước tệp ${file.name} quá lớn. Vui lòng chọn tệp dưới 5MB.`);
                e.target.value = null;
                return;
            }
        }

        if (files.length + documents.length > 5) {
            setErrors((prev) => ({ ...prev, documents: "Chỉ được upload tối đa 5 tài liệu." }));
            return;
        }
        setDocuments((prev) => [...prev, ...files]);
        if (errors.documents) setErrors((prev) => ({ ...prev, documents: "" }));
    };

    const removeFile = (index) => {
        setDocuments(documents.filter((_, i) => i !== index));
    };

    const validateForm = () => {
        const newErrors = {};

        if (!orgName || !orgName.trim()) {
            newErrors.orgName = "Vui lòng nhập tên tổ chức hoặc doanh nghiệp.";
        }
        if (!email || !email.trim()) {
            newErrors.email = "Vui lòng nhập email liên hệ.";
        }
        if (!phone || !phone.trim()) {
            newErrors.phone = "Vui lòng nhập số điện thoại.";
        }
        if (!address || !address.trim()) {
            newErrors.address = "Vui lòng nhập địa chỉ.";
        }
        if (!documents || documents.length === 0) {
            newErrors.documents = "Vui lòng tải lên ít nhất 1 tài liệu xác minh.";
        }

        setErrors(newErrors);

        const hasErrors = Object.keys(newErrors).length > 0;
        if (hasErrors) {
            toast.error("Vui lòng điền đầy đủ các thông tin bắt buộc!");
            return false;
        }

        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        setIsSubmitting(true);
        try {
            const formData = new FormData();
            formData.append("orgName", orgName);
            formData.append("taxCode", taxCode);
            formData.append("email", email);
            formData.append("phone", phone);
            formData.append("address", address);
            formData.append("description", description);
            documents.forEach((file) => {
                formData.append("document", file);
            });

            const response = await organizerService.becomeOrganizer(formData);
            if (response.data.success) setIsSuccess(true);
        } catch (error) {
            toast.error(error.response?.data.message || "Lỗi khi gửi yêu cầu.");
            console.log(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (IsSuccess) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-300 max-w-md w-full text-center">
                    <div className="w-20 h-20 bg-emerald-200 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="w-10 h-10 text-[#1F7A54]" />
                    </div>
                    <h2 className="text-2xl font-black text-gray-900 mb-2">Đã gửi yêu cầu!</h2>
                    <p className="text-gray-600 mb-8 leading-relaxed">
                        Gửi yêu cầu thành công. Vui lòng chờ Quản trị viên phê duyệt trong vòng 24-48h. Bạn có thể kiểm tra trạng thái trong hồ sơ cá nhân.
                    </p>
                    <Button onClick={() => (window.location.href = "/")} className="bg-gray-900! hover:bg-black! mt-0!">
                        Về trang chủ
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-200 py-12 px-4 sm:px-6">
            <div className="max-w-2xl mx-auto">
                <div className="mb-10 text-center">
                    <h1 className="text-3xl font-black text-gray-900 uppercase tracking-tight">Đăng ký Nhà Tổ Chức</h1>
                    <p className="mt-2 text-gray-600">
                        Trở thành đối tác phân phối vé chính thức trên hệ thống Koncert.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="bg-white rounded-3xl shadow-sm border border-gray-300 p-8 space-y-6"
                    noValidate
                >
                    <div>
                        <Input
                            label={<span className="uppercase">Tên tổ chức / Doanh nghiệp</span>}
                            icon={Building}
                            value={orgName}
                            onChange={(e) => {
                                setOrgName(e.target.value);
                                if (errors.orgName) setErrors((prev) => ({ ...prev, orgName: "" }));
                            }}
                            placeholder={"Công ty HTV Koncert Event"}
                            className={`w-full pl-11 pr-4 py-2.5 bg-gray-50 border rounded-xl outline-none transition-all text-sm ${errors.orgName ? "border-red-500 focus:ring-1 focus:ring-red-500" : "border-gray-200 focus:border-[#1F7A54]"}`}
                        />
                        {errors.orgName && (
                            <p className="text-red-500 text-xs font-medium pl-1 mt-1">{errors.orgName}</p>
                        )}
                    </div>
                    <div>
                        <Input
                            label={<span className="uppercase">Mã số thuế / Số ĐKKD</span>}
                            icon={FileText}
                            type="text"
                            value={taxCode}
                            onChange={(e) => setTaxCode(e.target.value)}
                            placeholder="0123456789"
                            className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none transition-all text-sm focus:border-[#1F7A54]"
                        />
                    </div>
                    <div>
                        <Input
                            label={<span className="uppercase">Email liên hệ</span>}
                            icon={Mail}
                            type="email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                            }}
                            placeholder="email@example.com"
                            className={`w-full pl-11 pr-4 py-2.5 bg-gray-50 border rounded-xl outline-none transition-all text-sm ${errors.email ? "border-red-500 focus:ring-1 focus:ring-red-500" : "border-gray-200 focus:border-[#1F7A54]"}`}
                        />
                        {errors.email && <p className="text-red-500 text-xs font-medium pl-1 mt-1">{errors.email}</p>}
                    </div>
                    <div>
                        <Input
                            label={<span className="uppercase">Số điện thoại</span>}
                            icon={Phone}
                            type="text"
                            value={phone}
                            onChange={(e) => {
                                setPhone(e.target.value);
                                if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
                            }}
                            placeholder="0912345678"
                            className={`w-full pl-11 pr-4 py-2.5 bg-gray-50 border rounded-xl outline-none transition-all text-sm ${errors.phone ? "border-red-500 focus:ring-1 focus:ring-red-500" : "border-gray-200 focus:border-[#1F7A54]"}`}
                        />
                        {errors.phone && <p className="text-red-500 text-xs font-medium pl-1 mt-1">{errors.phone}</p>}
                    </div>
                    <div>
                        <Input
                            label={<span className="uppercase">Địa chỉ</span>}
                            icon={MapPin}
                            type="text"
                            value={address}
                            onChange={(e) => {
                                setAddress(e.target.value);
                                if (errors.address) setErrors((prev) => ({ ...prev, address: "" }));
                            }}
                            placeholder="Số nhà, Tên đường, Quận, Thành phố"
                            className={`w-full pl-11 pr-4 py-2.5 bg-gray-50 border rounded-xl outline-none transition-all text-sm ${errors.address ? "border-red-500 focus:ring-1 focus:ring-red-500" : "border-gray-200 focus:border-[#1F7A54]"}`}
                        />
                        {errors.address && <p className="text-red-500 text-xs font-medium pl-1 mt-1">{errors.address}</p>}
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-700 uppercase mb-1 block">
                            Mô tả ngắn gọn về tổ chức
                        </label>
                        <div className="relative">
                            <div className="absolute top-3 left-3 flex items-center pointer-events-none text-gray-400">
                                <AlignLeft className="w-5 h-5" />
                            </div>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Tổ chức chuyên về sự kiện âm nhạc..."
                                rows="3"
                                className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none transition-all text-sm focus:border-[#1F7A54] resize-none"
                            ></textarea>
                        </div>
                    </div>

                    <div className="space-y-2 pt-2">
                        <label className="text-xs font-bold text-gray-700 uppercase">
                            Tài liệu xác minh (Tối đa 5 file)
                        </label>
                        <div
                            className={`border-2 border-dashed rounded-xl p-6 text-center hover:bg-gray-200 transition-colors relative ${errors.documents ? "border-red-300 bg-red-300" : "border-gray-300"}`}
                        >
                            <input
                                type="file"
                                multiple
                                accept="image/*,.pdf"
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            <Upload
                                className={`w-8 h-8 mx-auto mb-2 ${errors.documents ? "text-red-400" : "text-gray-400"}`}
                            />
                            <p className="text-sm text-gray-600 font-medium">Bấm vào đây hoặc kéo thả file</p>
                        </div>
                        {errors.documents && (
                            <p className="text-red-500 text-xs font-medium pl-1 mt-1">{errors.documents}</p>
                        )}

                        {documents.length > 0 && (
                            <ul className="space-y-2 mt-3">
                                {documents.map((file, index) => (
                                    <li
                                        key={index}
                                        className="flex items-center justify-between bg-gray-400 p-2.5 rounded-lg border border-gray-400 text-sm"
                                    >
                                        <span className="truncate max-w-[80%] text-gray-700">{file.name}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeFile(index)}
                                            className="text-red-500 hover:text-red-700"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div className="pt-2 border-t border-gray-400">
                        <Button type="submit" disabled={isSubmitting} className="mt-0!">
                            {isSubmitting ? "Đang gửi hồ sơ..." : "Gửi yêu cầu xét duyệt"}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default BeComeOrganizerPage;
