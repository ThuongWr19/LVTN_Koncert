import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Tags, Plus, Edit2, Trash2, Search } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useNavigate } from 'react-router-dom';

const VenueCategoryPage = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('venues'); // 'venues' or 'categories'
    
    // Venues state
    const [venues, setVenues] = useState([]);
    const [venueSearch, setVenueSearch] = useState('');
    const [showVenueForm, setShowVenueForm] = useState(false);
    const [newVenue, setNewVenue] = useState({
        name: '', category: '', address: '', city: '', latitude: '', longitude: '', capacity: '', facilities: ''
    });
    
    // Categories state
    const [categories, setCategories] = useState([]);
    const [newCategoryName, setNewCategoryName] = useState('');

    useEffect(() => {
        const fetchVenuesAndCategories = async () => {
            try {
                const [venuesRes, categoriesRes] = await Promise.all([
                    adminService.getVenues().catch(() => null),
                    adminService.getCategories().catch(() => null)
                ]);

                if (categoriesRes && categoriesRes.success && categoriesRes.data) {
                    const mappedCats = categoriesRes.data.map(c => ({ id: c._id, name: c.name }));
                    setCategories(mappedCats);
                    if (mappedCats.length > 0) {
                        setNewVenue(prev => ({ ...prev, category: mappedCats[0].id }));
                    }
                } else {
                    setCategories([]);
                }

                if (venuesRes && venuesRes.success && venuesRes.data) {
                    const rawVenues = venuesRes.data.venues || [];
                    const mappedVenues = rawVenues.map(v => ({
                        id: v._id,
                        name: v.name,
                        address: v.address,
                        city: v.city,
                        lat: v.location?.coordinates?.[1] || '',
                        long: v.location?.coordinates?.[0] || '',
                        capacity: v.capacity || 0,
                        facilities: v.facilities?.join(', ') || '',
                        categoryId: v.category?._id,
                        categoryName: v.category?.name || 'Không xác định',
                        hasEvents: false // Tạm thời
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
                setNewCategoryName('');
            }
        } catch (error) {
            console.warn("Failed to create category on backend", error);
        }
    };

    const handleDeleteCategory = async (id) => {
        try {
            await adminService.deleteCategory(id);
            setCategories(categories.filter(c => c.id !== id));
        } catch (error) {
            console.warn("Failed to delete category on backend", error);
            alert("Không thể xóa danh mục này. Có thể danh mục đang được sử dụng.");
        }
    };

    const handleCreateVenue = async () => {
        try {
            const facilitiesArray = newVenue.facilities ? newVenue.facilities.split(',').map(f => f.trim()) : [];
            const payload = {
                name: newVenue.name,
                category: newVenue.category,
                address: newVenue.address,
                city: newVenue.city,
                latitude: newVenue.latitude,
                longitude: newVenue.longitude,
                capacity: parseInt(newVenue.capacity) || 0,
                facilities: facilitiesArray
            };
            const res = await adminService.createVenue(payload);
            if (res.success) {
                // Fetch again to get fully populated data
                const venuesRes = await adminService.getVenues();
                if (venuesRes && venuesRes.success && venuesRes.data) {
                    const mappedVenues = venuesRes.data.venues.map(v => ({
                        id: v._id, name: v.name, address: v.address, city: v.city,
                        lat: v.location?.coordinates?.[1] || '', long: v.location?.coordinates?.[0] || '',
                        capacity: v.capacity || 0, facilities: v.facilities?.join(', ') || '',
                        categoryId: v.category?._id, categoryName: v.category?.name || 'Không xác định',
                        hasEvents: false
                    }));
                    setVenues(mappedVenues);
                }
                setShowVenueForm(false);
                setNewVenue({ name: '', category: categories.length > 0 ? categories[0].id : '', address: '', city: '', latitude: '', longitude: '', capacity: '', facilities: '' });
            }
        } catch (error) {
            console.error("Failed to create venue", error);
            alert(error.response?.data?.message || "Có lỗi xảy ra khi tạo địa điểm.");
        }
    };

    const handleDeleteVenue = async (id) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa địa điểm này không?")) return;
        try {
            await adminService.deleteVenue(id);
            setVenues(venues.filter(v => v.id !== id));
        } catch (error) {
            console.error("Failed to delete venue", error);
            alert(error.response?.data?.message || "Không thể xóa địa điểm này.");
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-800">📍 Quản lý Địa điểm & Danh mục</h2>
                <p className="text-sm text-gray-500 mt-1">Quản lý hạ tầng phần cứng của hệ thống</p>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-200">
                <button 
                    onClick={() => setActiveTab('venues')}
                    className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'venues' ? 'border-[#1F7A54] text-[#1F7A54]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                >
                    <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-2" />
                        Địa điểm tổ chức
                    </div>
                </button>
                <button 
                    onClick={() => setActiveTab('categories')}
                    className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${activeTab === 'categories' ? 'border-[#1F7A54] text-[#1F7A54]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                >
                    <div className="flex items-center">
                        <Tags className="w-4 h-4 mr-2" />
                        Loại địa điểm
                    </div>
                </button>
            </div>

            {/* Tab Content: Venues */}
            {activeTab === 'venues' && (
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
                            onClick={() => setShowVenueForm(true)}
                            className="inline-flex items-center px-4 py-2 bg-[#1F7A54] text-white rounded-lg text-sm font-medium hover:bg-[#155d3e] transition-colors"
                        >
                            <Plus className="w-4 h-4 mr-2" /> Thêm địa điểm mới
                        </button>
                    </div>

                    {showVenueForm && (
                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mb-6">
                            <h3 className="text-lg font-semibold mb-4">Thêm Địa Điểm Mới</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Tên địa điểm *</label>
                                    <input type="text" value={newVenue.name} onChange={e => setNewVenue({...newVenue, name: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Loại địa điểm *</label>
                                    <select value={newVenue.category} onChange={e => setNewVenue({...newVenue, category: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]">
                                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Địa chỉ *</label>
                                    <input type="text" value={newVenue.address} onChange={e => setNewVenue({...newVenue, address: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Thành phố *</label>
                                    <input type="text" value={newVenue.city} onChange={e => setNewVenue({...newVenue, city: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Tọa độ (Lat)</label>
                                        <input type="number" step="any" value={newVenue.latitude} onChange={e => setNewVenue({...newVenue, latitude: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Tọa độ (Long)</label>
                                        <input type="number" step="any" value={newVenue.longitude} onChange={e => setNewVenue({...newVenue, longitude: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Sức chứa</label>
                                    <input type="number" value={newVenue.capacity} onChange={e => setNewVenue({...newVenue, capacity: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Tiện ích (cách nhau bằng dấu phẩy)</label>
                                    <input type="text" value={newVenue.facilities} onChange={e => setNewVenue({...newVenue, facilities: e.target.value})} placeholder="VD: Bãi đỗ xe, WC, Wifi..." className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]" />
                                </div>
                            </div>
                            <div className="mt-6 flex justify-end space-x-3">
                                <button onClick={() => setShowVenueForm(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Hủy</button>
                                <button onClick={handleCreateVenue} disabled={!newVenue.name || !newVenue.address || !newVenue.city || !newVenue.category} className="px-4 py-2 bg-[#1F7A54] text-white rounded-lg hover:bg-[#155d3e] disabled:opacity-50">Lưu địa điểm</button>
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
                                    {venues.filter(v => v.name.toLowerCase().includes(venueSearch.toLowerCase())).map((venue) => (
                                        <tr key={venue.id || venue._id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-gray-800">
                                                <div>{venue.name}</div>
                                                <div className="text-xs text-gray-500 font-normal">{venue.address}</div>
                                            </td>
                                            <td className="px-6 py-4 text-[#1F7A54] font-medium">{venue.categoryName}</td>
                                            <td className="px-6 py-4 text-gray-600">{venue.city}</td>
                                            <td className="px-6 py-4 text-gray-600">{venue.capacity.toLocaleString()}</td>
                                            <td className="px-6 py-4 text-right space-x-2">
                                                <button className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button 
                                                    onClick={() => navigate(`/admin/venues/${venue.id || venue._id}/seatmap`)}
                                                    className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                                    title="Thiết kế sơ đồ rạp"
                                                >
                                                    <MapPin className="w-4 h-4" />
                                                </button>
                                                <button 
                                                    onClick={() => handleDeleteVenue(venue.id)}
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
                        </div>
                    </div>
                </div>
            )}

            {/* Tab Content: Categories */}
            {activeTab === 'categories' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-1">
                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm sticky top-6">
                            <h3 className="text-lg font-semibold mb-4 text-gray-800">Thêm Danh Mục Mới</h3>
                            <form onSubmit={handleAddCategory}>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Tên danh mục</label>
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
                                    {categories.map((cat) => (
                                        <tr key={cat.id || cat._id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 text-gray-500">#{cat.id || cat._id}</td>
                                            <td className="px-6 py-4 font-medium text-gray-800">{cat.name}</td>
                                            <td className="px-6 py-4 text-right space-x-2">
                                                <button className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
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
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VenueCategoryPage;
