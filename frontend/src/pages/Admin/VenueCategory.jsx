import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
    MapPin,
    Tags,
    Plus,
    Edit2,
    Trash2,
    Search,
    Building2,
    ChevronLeft,
    ChevronRight,
    X,
    Theater,
} from "lucide-react";
import { adminService } from "../../services/adminService";
import { useNavigate } from "react-router-dom";
import ConfirmModal from "../../components/common/ConfirmModal";

const VenueCategoryPage = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("venues");

    const [venuePage, setVenuePage] = useState(1);
    const [categoryPage, setCategoryPage] = useState(1);
    const limit = 10;

    const [venues, setVenues] = useState([]);
    const [venueSearch, setVenueSearch] = useState("");
    const [showVenueForm, setShowVenueForm] = useState(false);
    const [editingVenueId, setEditingVenueId] = useState(null);
    const [newVenue, setNewVenue] = useState({
        name: "",
        category: "",
        address: "",
        city: "",
        latitude: "",
        longitude: "",
        capacity: "",
        facilities: "",
        image: null,
    });

    const [categories, setCategories] = useState([]);
    const [newCategoryName, setNewCategoryName] = useState("");
    const [editingCategory, setEditingCategory] = useState(null);
    const [confirmDeleteVenue, setConfirmDeleteVenue] = useState({ isOpen: false, venueId: null });

    useEffect(() => {
        const fetchVenuesAndCategories = async () => {
            try {
                const [venuesRes, categoriesRes] = await Promise.all([
                    adminService.getVenues().catch(() => null),
                    adminService.getCategories().catch(() => null),
                ]);

                if (categoriesRes && categoriesRes.success && categoriesRes.data) {
                    const mappedCats = categoriesRes.data.map((c) => ({ id: c._id, name: c.name }));
                    setCategories(mappedCats);
                    if (mappedCats.length > 0) {
                        setNewVenue((prev) => ({ ...prev, category: mappedCats[0].id }));
                    }
                } else {
                    setCategories([]);
                }

                if (venuesRes && venuesRes.success && venuesRes.data) {
                    const rawVenues = venuesRes.data.venues || [];
                    const mappedVenues = rawVenues.map((v) => ({
                        id: v._id,
                        name: v.name,
                        address: v.address,
                        city: v.city,
                        lat: v.location?.coordinates?.[1] || "",
                        long: v.location?.coordinates?.[0] || "",
                        capacity: v.capacity || 0,
                        facilities: v.facilities?.join(", ") || "",
                        imageUrl: v.imageUrl || "",
                        categoryId: v.category?._id,
                        categoryName: v.category?.name || "Không xác định",
                        hasEvents: false,
                    }));
                    setVenues(mappedVenues);
                } else {
                    setVenues([]);
                }
            } catch (error) {
                console.warn("Error fetching venues and categories", error);
            }
        };

        fetchVenuesAndCategories();
    }, []);

    const handleAddCategory = async (e) => {
        e.preventDefault();
        if (!newCategoryName.trim()) return;

        try {
            const res = await adminService.createCategory({ name: newCategoryName });
            if (res.success) {
                setCategories([...categories, { id: res.data._id, name: res.data.name }]);
                setNewCategoryName("");
            }
        } catch (error) {
            console.warn("Failed to create category on backend", error);
        }
    };

    const handleDeleteCategory = async (id) => {
        try {
            await adminService.deleteCategory(id);
            setCategories(categories.filter((c) => c.id !== id));
        } catch (error) {
            console.warn("Failed to delete category on backend", error);
            toast.error("Không thể xóa danh mục này. Có thể danh mục đang được sử dụng.");
        }
    };

    const handleCreateVenue = async () => {
        try {
            const facilitiesArray = newVenue.facilities ? newVenue.facilities.split(",").map((f) => f.trim()) : [];
            let payload;
            if (newVenue.image) {
                payload = new FormData();
                payload.append("name", newVenue.name);
                payload.append("category", newVenue.category);
                payload.append("address", newVenue.address);
                payload.append("city", newVenue.city);
                if (newVenue.latitude) payload.append("latitude", newVenue.latitude);
                if (newVenue.longitude) payload.append("longitude", newVenue.longitude);
                if (newVenue.capacity) payload.append("capacity", newVenue.capacity);
                if (facilitiesArray.length > 0) payload.append("facilities", JSON.stringify(facilitiesArray));
                payload.append("image", newVenue.image);
            } else {
                payload = {
                    name: newVenue.name,
                    category: newVenue.category,
                    address: newVenue.address,
                    city: newVenue.city,
                    latitude: newVenue.latitude,
                    longitude: newVenue.longitude,
                    capacity: parseInt(newVenue.capacity) || 0,
                    facilities: JSON.stringify(facilitiesArray),
                };
            }

            let res;
            if (editingVenueId) {
                res = await adminService.updateVenue(editingVenueId, payload);
            } else {
                res = await adminService.createVenue(payload);
            }
            if (res.success) {
                const venuesRes = await adminService.getVenues();
                if (venuesRes && venuesRes.success && venuesRes.data) {
                    const mappedVenues = venuesRes.data.venues.map((v) => ({
                        id: v._id,
                        name: v.name,
                        address: v.address,
                        city: v.city,
                        lat: v.location?.coordinates?.[1] || "",
                        long: v.location?.coordinates?.[0] || "",
                        capacity: v.capacity || 0,
                        facilities: v.facilities?.join(", ") || "",
                        imageUrl: v.imageUrl || "",
                        categoryId: v.category?._id,
                        categoryName: v.category?.name || "Không xác định",
                        hasEvents: false,
                    }));
                    setVenues(mappedVenues);
                }
                setShowVenueForm(false);
                setEditingVenueId(null);
                setNewVenue({
                    name: "",
                    category: categories.length > 0 ? categories[0].id : "",
                    address: "",
                    city: "",
                    latitude: "",
                    longitude: "",
                    capacity: "",
                    facilities: "",
                    image: null,
                });
            }
        } catch (error) {
            console.error("Failed to save venue", error);
            toast.error(error.response?.data?.message || "Có lỗi xảy ra khi lưu địa điểm.");
        }
    };

    const handleEditVenue = (venue) => {
        setEditingVenueId(venue.id || venue._id);
        setNewVenue({
            name: venue.name,
            category: venue.categoryId || (categories.length > 0 ? categories[0].id : ""),
            address: venue.address,
            city: venue.city,
            latitude: venue.lat,
            longitude: venue.long,
            capacity: venue.capacity,
            facilities: venue.facilities,
            image: null,
            imageUrl: venue.imageUrl,
        });
        setShowVenueForm(true);
    };

    const handleEditCategory = async (e) => {
        e.preventDefault();
        if (!editingCategory || !editingCategory.name.trim()) return;
        try {
            const res = await adminService.updateCategory(editingCategory.id, { name: editingCategory.name });
            if (res.success) {
                setCategories(
                    categories.map((c) => (c.id === editingCategory.id ? { ...c, name: editingCategory.name } : c)),
                );
                setEditingCategory(null);
            }
        } catch (error) {
            console.warn("Failed to update category", error);
            toast.error("Không thể cập nhật danh mục.");
        }
    };

    const handleDeleteVenue = async () => {
        if (!confirmDeleteVenue.venueId) return;
        try {
            await adminService.deleteVenue(confirmDeleteVenue.venueId);
            setVenues(venues.filter((v) => v.id !== confirmDeleteVenue.venueId));
        } catch (error) {
            console.error("Failed to delete venue", error);
            toast.error(error.response?.data?.message || "Không thể xóa địa điểm này.");
        } finally {
            setConfirmDeleteVenue({ isOpen: false, venueId: null });
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">Quản lý Địa điểm</h2>
                <p className="text-sm text-gray-500 mt-1">Quản lý địa điểm tổ chức sự kiện</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Tổng địa điểm</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{venues.length}</h3>
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Loại địa điểm</p>
                        <h3 className="text-2xl font-black text-gray-800 mt-1">{categories.length}</h3>
                    </div>
                </div>
            </div>

            <div className="flex gap-2 bg-gray-100 p-1 rounded-lg w-fit mb-6">
                <button
                    onClick={() => {
                        setActiveTab("venues");
                        setVenuePage(1);
                    }}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${activeTab === "venues" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200"}`}
                >
                    <Theater className="w-4 h-4" />
                    Địa điểm tổ chức
                </button>
                <button
                    onClick={() => {
                        setActiveTab("categories");
                        setCategoryPage(1);
                    }}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${activeTab === "categories" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200"}`}
                >
                    <Tags className="w-4 h-4" />
                    Loại địa điểm
                </button>
            </div>

            {activeTab === "venues" &&
                (() => {
                    const filteredVenues = venues.filter((v) =>
                        v.name.toLowerCase().includes(venueSearch.toLowerCase()),
                    );
                    const totalVenues = filteredVenues.length;
                    const totalVenuePages = Math.max(1, Math.ceil(totalVenues / limit));
                    const paginatedVenues = filteredVenues.slice((venuePage - 1) * limit, venuePage * limit);

                    return (
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <div className="relative max-w-md w-full">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                    <input
                                        type="text"
                                        placeholder="Tìm kiếm địa điểm..."
                                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                        value={venueSearch}
                                        onChange={(e) => setVenueSearch(e.target.value)}
                                    />
                                </div>
                                <button
                                    onClick={() => {
                                        setEditingVenueId(null);
                                        setNewVenue({
                                            name: "",
                                            category: categories.length > 0 ? categories[0].id : "",
                                            address: "",
                                            city: "",
                                            latitude: "",
                                            longitude: "",
                                            capacity: "",
                                            facilities: "",
                                            image: null,
                                            imageUrl: "",
                                        });
                                        setShowVenueForm(true);
                                    }}
                                    className="inline-flex items-center px-4 py-2 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e] transition-colors"
                                >
                                    <Plus className="w-4 h-4 mr-2" /> Thêm địa điểm mới
                                </button>
                            </div>

                            {showVenueForm && (
                                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mb-6">
                                    <h3 className="text-lg font-semibold mb-4">
                                        {editingVenueId ? "Chỉnh sửa Địa Điểm" : "Thêm Địa Điểm Mới"}
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Tên địa điểm *
                                            </label>
                                            <input
                                                type="text"
                                                value={newVenue.name}
                                                onChange={(e) => setNewVenue({ ...newVenue, name: e.target.value })}
                                                className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Loại địa điểm *
                                            </label>
                                            <select
                                                value={newVenue.category}
                                                onChange={(e) => setNewVenue({ ...newVenue, category: e.target.value })}
                                                className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                            >
                                                {categories.map((c) => (
                                                    <option key={c.id} value={c.id}>
                                                        {c.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Địa chỉ *
                                            </label>
                                            <input
                                                type="text"
                                                value={newVenue.address}
                                                onChange={(e) => setNewVenue({ ...newVenue, address: e.target.value })}
                                                className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Thành phố *
                                            </label>
                                            <input
                                                type="text"
                                                value={newVenue.city}
                                                onChange={(e) => setNewVenue({ ...newVenue, city: e.target.value })}
                                                className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                                    Tọa độ (Lat)
                                                </label>
                                                <input
                                                    type="number"
                                                    step="any"
                                                    value={newVenue.latitude}
                                                    onChange={(e) =>
                                                        setNewVenue({ ...newVenue, latitude: e.target.value })
                                                    }
                                                    className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                                    Tọa độ (Long)
                                                </label>
                                                <input
                                                    type="number"
                                                    step="any"
                                                    value={newVenue.longitude}
                                                    onChange={(e) =>
                                                        setNewVenue({ ...newVenue, longitude: e.target.value })
                                                    }
                                                    className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                                />
                                            </div>
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Ảnh địa điểm
                                            </label>
                                            <div className="flex items-center gap-4">
                                                {newVenue.imageUrl && !newVenue.image && (
                                                    <img
                                                        src={newVenue.imageUrl}
                                                        alt="Venue"
                                                        className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                                                    />
                                                )}
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) =>
                                                        setNewVenue({ ...newVenue, image: e.target.files[0] })
                                                    }
                                                    className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-[#1F7A54] hover:file:bg-emerald-100"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Sức chứa
                                            </label>
                                            <input
                                                type="number"
                                                value={newVenue.capacity}
                                                onChange={(e) => setNewVenue({ ...newVenue, capacity: e.target.value })}
                                                className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                            />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Tiện ích (cách nhau bằng dấu phẩy)
                                            </label>
                                            <input
                                                type="text"
                                                value={newVenue.facilities}
                                                onChange={(e) =>
                                                    setNewVenue({ ...newVenue, facilities: e.target.value })
                                                }
                                                placeholder="VD: Bãi đỗ xe, WC, Wifi..."
                                                className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                            />
                                        </div>
                                    </div>
                                    <div className="mt-6 flex justify-end space-x-3">
                                        <button
                                            onClick={() => setShowVenueForm(false)}
                                            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                                        >
                                            Hủy
                                        </button>
                                        <button
                                            onClick={handleCreateVenue}
                                            disabled={
                                                !newVenue.name ||
                                                !newVenue.address ||
                                                !newVenue.city ||
                                                !newVenue.category
                                            }
                                            className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg hover:bg-[#155d3e] disabled:opacity-50"
                                        >
                                            Lưu địa điểm
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                                            <tr>
                                                <th className="px-6 py-4">Tên địa điểm</th>
                                                <th className="px-6 py-4">Loại địa điểm</th>
                                                <th className="px-6 py-4">Khu vực</th>
                                                <th className="px-6 py-4">Sức chứa</th>
                                                <th className="px-6 py-4 text-right">Hành động</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paginatedVenues.map((venue) => (
                                                <tr
                                                    key={venue.id || venue._id}
                                                    className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors"
                                                >
                                                    <td className="px-6 py-4 font-medium text-gray-800">
                                                        <div className="flex items-center gap-3">
                                                            {venue.imageUrl ? (
                                                                <img
                                                                    src={venue.imageUrl}
                                                                    alt=""
                                                                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-gray-100"
                                                                />
                                                            ) : (
                                                                <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-gray-400 border border-gray-100">
                                                                    <Building2 className="w-5 h-5" />
                                                                </div>
                                                            )}
                                                            <div>
                                                                <div>{venue.name}</div>
                                                                <div className="text-xs text-gray-500 font-normal">
                                                                    {venue.address}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 text-[#1F7A54] font-medium">
                                                        {venue.categoryName}
                                                    </td>
                                                    <td className="px-6 py-4 text-gray-600">{venue.city}</td>
                                                    <td className="px-6 py-4 text-gray-600">
                                                        {venue.capacity.toLocaleString()}
                                                    </td>
                                                    <td className="px-6 py-4 text-right space-x-2">
                                                        <button
                                                            onClick={() => handleEditVenue(venue)}
                                                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        >
                                                            <Edit2 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                navigate(
                                                                    `/admin/venues/${venue.id || venue._id}/seatmap`,
                                                                )
                                                            }
                                                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                                            title="Thiết kế sơ đồ rạp"
                                                        >
                                                            <Theater className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() =>
                                                                setConfirmDeleteVenue({
                                                                    isOpen: true,
                                                                    venueId: venue.id || venue._id,
                                                                })
                                                            }
                                                            className={`p-1.5 rounded-lg transition-colors text-red-600 hover:bg-red-50`}
                                                            title={"Xóa địa điểm"}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {filteredVenues.length === 0 && (
                                        <div className="p-16 flex flex-col items-center justify-center bg-white w-full">
                                            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center border border-gray-100 mb-4">
                                                <Theater className="w-10 h-10 text-gray-300" />
                                            </div>
                                            <p className="text-base font-bold text-gray-500">
                                                Không tìm thấy địa điểm nào
                                            </p>
                                            <p className="text-sm text-gray-400 mt-1">
                                                Thử thay đổi từ khóa tìm kiếm hoặc thêm mới.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            {totalVenues > 0 && (
                                <div className="flex items-center justify-between px-6 py-4 border border-gray-100 bg-white mt-6 rounded-2xl shadow-sm">
                                    <span className="text-sm text-gray-500">
                                        Hiển thị{" "}
                                        <span className="font-bold text-gray-900">{(venuePage - 1) * limit + 1}</span> -{" "}
                                        <span className="font-bold text-gray-900">
                                            {Math.min(venuePage * limit, totalVenues)}
                                        </span>{" "}
                                        trong <span className="font-bold text-gray-900">{totalVenues}</span> địa điểm
                                    </span>

                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => setVenuePage((p) => Math.max(1, p - 1))}
                                            disabled={venuePage === 1}
                                            className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <ChevronLeft className="w-4 h-4" />
                                        </button>

                                        <div className="flex items-center gap-1">
                                            {Array.from({ length: totalVenuePages }).map((_, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => setVenuePage(idx + 1)}
                                                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${venuePage === idx + 1 ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100"}`}
                                                >
                                                    {idx + 1}
                                                </button>
                                            ))}
                                        </div>

                                        <button
                                            onClick={() => setVenuePage((p) => Math.min(totalVenuePages, p + 1))}
                                            disabled={venuePage === totalVenuePages}
                                            className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })()}

            {activeTab === "categories" &&
                (() => {
                    const totalCategories = categories.length;
                    const totalCategoryPages = Math.max(1, Math.ceil(totalCategories / limit));
                    const paginatedCategories = categories.slice((categoryPage - 1) * limit, categoryPage * limit);

                    return (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="md:col-span-1">
                                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm sticky top-6">
                                    <h3 className="text-lg font-semibold mb-4 text-gray-800">Thêm Danh Mục Mới</h3>
                                    <form onSubmit={handleAddCategory}>
                                        <div className="mb-4">
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Tên danh mục
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Ví dụ: Trung tâm triển lãm"
                                                className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                                value={newCategoryName}
                                                onChange={(e) => setNewCategoryName(e.target.value)}
                                            />
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={!newCategoryName.trim()}
                                            className="w-full inline-flex justify-center items-center px-4 py-2 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e] transition-colors disabled:opacity-50"
                                        >
                                            <Plus className="w-4 h-4 mr-2" /> Thêm danh mục
                                        </button>
                                    </form>
                                </div>

                                {editingCategory && (
                                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm sticky top-64 mt-6">
                                        <h3 className="text-lg font-semibold mb-4 text-gray-800">Chỉnh sửa Danh Mục</h3>
                                        <form onSubmit={handleEditCategory}>
                                            <div className="mb-4">
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Tên danh mục
                                                </label>
                                                <input
                                                    type="text"
                                                    className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                                                    value={editingCategory.name}
                                                    onChange={(e) =>
                                                        setEditingCategory({ ...editingCategory, name: e.target.value })
                                                    }
                                                />
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingCategory(null)}
                                                    className="w-1/2 justify-center items-center px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300 transition-colors"
                                                >
                                                    Hủy
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={!editingCategory.name.trim()}
                                                    className="w-1/2 justify-center items-center px-4 py-2 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e] transition-colors disabled:opacity-50"
                                                >
                                                    Lưu
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                )}
                            </div>

                            <div className="md:col-span-2">
                                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                                            <tr>
                                                <th className="px-6 py-4 w-16">ID</th>
                                                <th className="px-6 py-4">Tên danh mục</th>
                                                <th className="px-6 py-4 text-right">Hành động</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paginatedCategories.map((cat) => (
                                                <tr
                                                    key={cat.id || cat._id}
                                                    className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors"
                                                >
                                                    <td className="px-6 py-4 text-gray-500">#{cat.id || cat._id}</td>
                                                    <td className="px-6 py-4 font-medium text-gray-800">{cat.name}</td>
                                                    <td className="px-6 py-4 text-right space-x-2">
                                                        <button
                                                            onClick={() =>
                                                                setEditingCategory({
                                                                    id: cat.id || cat._id,
                                                                    name: cat.name,
                                                                })
                                                            }
                                                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        >
                                                            <Edit2 className="w-4 h-4" />
                                                        </button>

                                                        <button
                                                            onClick={() => handleDeleteCategory(cat.id || cat._id)}
                                                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {categories.length === 0 && (
                                        <div className="p-16 flex flex-col items-center justify-center bg-white w-full">
                                            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center border border-gray-100 mb-4">
                                                <Tags className="w-10 h-10 text-gray-300" />
                                            </div>
                                            <p className="text-base font-bold text-gray-500">Không có danh mục nào</p>
                                            <p className="text-sm text-gray-400 mt-1">
                                                Hãy tạo danh mục địa điểm đầu tiên ở cột bên trái.
                                            </p>
                                        </div>
                                    )}
                                </div>
                                {totalCategories > 0 && (
                                    <div className="flex items-center justify-between px-6 py-4 border border-gray-100 bg-white mt-6 rounded-2xl shadow-sm">
                                        <span className="text-sm text-gray-500">
                                            Hiển thị{" "}
                                            <span className="font-bold text-gray-900">
                                                {(categoryPage - 1) * limit + 1}
                                            </span>{" "}
                                            -{" "}
                                            <span className="font-bold text-gray-900">
                                                {Math.min(categoryPage * limit, totalCategories)}
                                            </span>{" "}
                                            trong <span className="font-bold text-gray-900">{totalCategories}</span>{" "}
                                            danh mục
                                        </span>

                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => setCategoryPage((p) => Math.max(1, p - 1))}
                                                disabled={categoryPage === 1}
                                                className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                            >
                                                <ChevronLeft className="w-4 h-4" />
                                            </button>

                                            <div className="flex items-center gap-1">
                                                {Array.from({ length: totalCategoryPages }).map((_, idx) => (
                                                    <button
                                                        key={idx}
                                                        onClick={() => setCategoryPage(idx + 1)}
                                                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${categoryPage === idx + 1 ? "bg-[#1F7A54] text-white" : "text-gray-600 hover:bg-gray-100"}`}
                                                    >
                                                        {idx + 1}
                                                    </button>
                                                ))}
                                            </div>

                                            <button
                                                onClick={() =>
                                                    setCategoryPage((p) => Math.min(totalCategoryPages, p + 1))
                                                }
                                                disabled={categoryPage === totalCategoryPages}
                                                className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                            >
                                                <ChevronRight className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })()}

            <ConfirmModal
                isOpen={confirmDeleteVenue.isOpen}
                title="Xóa địa điểm"
                message="Bạn có chắc chắn muốn xóa địa điểm này không? Hành động này không thể hoàn tác."
                confirmText="Xóa"
                cancelText="Hủy"
                onConfirm={handleDeleteVenue}
                onCancel={() => setConfirmDeleteVenue({ isOpen: false, venueId: null })}
                variant="danger"
            />
        </div>
    );
};

export default VenueCategoryPage;
