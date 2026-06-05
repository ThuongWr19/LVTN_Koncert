import React, { useState, useEffect } from 'react';
import { Search, Filter, Lock, Unlock, X, Eye } from 'lucide-react';
import { adminService } from '../../services/adminService';

const UserManagementPage = () => {
    const [users, setUsers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');
    const [lockModalOpen, setLockModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [lockReason, setLockReason] = useState('');
    const [error, setError] = useState(null);
    const [detailModalOpen, setDetailModalOpen] = useState(false);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                setError(null);
                const response = await adminService.getUsers();
                if (response && response.success && response.data) {
                    const rawUsers = response.data.users || response.data || [];
                    const formattedUsers = Array.isArray(rawUsers) ? rawUsers.map(u => ({
                        id: u.userId || u._id,
                        name: u.fullName || u.email.split('@')[0],
                        email: u.email,
                        role: u.role === 'customer' ? 'Khách' : u.role === 'organizer' ? 'BTC' : 'Admin',
                        joinDate: u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : 'N/A',
                        status: u.status === 'active' ? 'Active' : 'Locked',
                        raw: u
                    })) : [];
                    setUsers(formattedUsers);
                } else {
                    setUsers([]);
                    setError("Dữ liệu trả về không hợp lệ từ server.");
                }
            } catch (err) {
                console.error("Failed to fetch users from backend", err);
                setUsers([]);
                if (err.response && err.response.status === 403) {
                    setError("Lỗi 403: Bạn không có quyền Admin để xem danh sách này.");
                } else {
                    setError(err.response?.data?.message || "Lỗi tải dữ liệu người dùng.");
                }
            }
        };
        fetchUsers();
    }, []);

    const filteredUsers = users.filter(user => {
        const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) || user.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = roleFilter === 'All' || user.role === roleFilter;
        const matchesStatus = statusFilter === 'All' || user.status === statusFilter;
        return matchesSearch && matchesRole && matchesStatus;
    });

    const handleLockUnlock = async (user) => {
        if (user.status === 'Active') {
            setSelectedUser(user);
            setLockModalOpen(true);
            setLockReason('');
        } else {
            // Unlock immediately
            try {
                // lock = false
                await adminService.toggleLockUser(user.id, false, 'Mở khóa');
                setUsers(users.map(u => u.id === user.id ? { ...u, status: 'Active' } : u));
            } catch (error) {
                console.error("Failed to unlock user on backend", error);
            }
        }
    };

    const confirmLock = async () => {
        if (!lockReason.trim()) return;
        try {
            // lock = true
            await adminService.toggleLockUser(selectedUser.id, true, lockReason);
            setUsers(users.map(u => u.id === selectedUser.id ? { ...u, status: 'Locked' } : u));
        } catch (error) {
            console.error("Failed to lock user on backend", error);
        }
        setLockModalOpen(false);
        setSelectedUser(null);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">👥 Quản lý Người dùng</h2>
                    <p className="text-sm text-gray-500 mt-1">Quản lý tài khoản và phân quyền hệ thống</p>
                </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input 
                        type="text" 
                        placeholder="Tìm kiếm theo tên hoặc email..." 
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F7A54] focus:border-transparent"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-4">
                    <select 
                        className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                    >
                        <option value="All">Tất cả vai trò</option>
                        <option value="Khách">Khách</option>
                        <option value="BTC">Ban tổ chức</option>
                        <option value="Admin">Admin</option>
                    </select>
                    <select 
                        className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1F7A54]"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="All">Tất cả trạng thái</option>
                        <option value="Active">Hoạt động (Active)</option>
                        <option value="Locked">Đã khóa (Locked)</option>
                    </select>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg border border-red-200">
                    <p className="font-medium">Không thể tải dữ liệu:</p>
                    <p className="text-sm mt-1">{error}</p>
                </div>
            )}

            {/* Data Table */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4">Tên người dùng</th>
                                <th className="px-6 py-4">Email</th>
                                <th className="px-6 py-4">Vai trò</th>
                                <th className="px-6 py-4">Ngày tham gia</th>
                                <th className="px-6 py-4">Trạng thái</th>
                                <th className="px-6 py-4 text-right">Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.map((user) => (
                                <tr key={user.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 font-medium text-gray-800">{user.name}</td>
                                    <td className="px-6 py-4 text-gray-600">{user.email}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                                            user.role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                                            user.role === 'BTC' ? 'bg-blue-100 text-blue-700' :
                                            'bg-gray-100 text-gray-700'
                                        }`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-gray-500">{user.joinDate}</td>
                                    <td className="px-6 py-4">
                                        <span className={`flex items-center text-xs font-medium ${user.status === 'Active' ? 'text-green-600' : 'text-red-600'}`}>
                                            <span className={`w-2 h-2 rounded-full mr-2 ${user.status === 'Active' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                            {user.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right space-x-2">
                                        <button 
                                            onClick={() => {
                                                setSelectedUser(user);
                                                setDetailModalOpen(true);
                                            }}
                                            className="inline-flex items-center p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                                            title="Xem chi tiết"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                        <button 
                                            onClick={() => handleLockUnlock(user)}
                                            className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                                user.status === 'Active' 
                                                ? 'bg-red-50 text-red-600 hover:bg-red-100' 
                                                : 'bg-green-50 text-green-600 hover:bg-green-100'
                                            }`}
                                        >
                                            {user.status === 'Active' ? (
                                                <><Lock className="w-3.5 h-3.5 mr-1.5" /> Khóa</>
                                            ) : (
                                                <><Unlock className="w-3.5 h-3.5 mr-1.5" /> Mở khóa</>
                                            )}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {filteredUsers.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                                        Không tìm thấy người dùng nào phù hợp.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Lock Modal */}
            {lockModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
                        <div className="flex justify-between items-center p-4 border-b border-gray-100">
                            <h3 className="font-semibold text-lg text-gray-800">Khóa tài khoản</h3>
                            <button onClick={() => setLockModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-sm text-gray-600">
                                Bạn đang thực hiện khóa tài khoản <strong>{selectedUser?.name}</strong>. Vui lòng nhập lý do khóa tài khoản này:
                            </p>
                            <textarea 
                                className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                                rows="3"
                                placeholder="Nhập lý do khóa tài khoản..."
                                value={lockReason}
                                onChange={(e) => setLockReason(e.target.value)}
                            ></textarea>
                        </div>
                        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end space-x-3">
                            <button 
                                onClick={() => setLockModalOpen(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                Hủy bỏ
                            </button>
                            <button 
                                onClick={confirmLock}
                                disabled={!lockReason.trim()}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Xác nhận khóa
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* User Details Modal */}
            {detailModalOpen && selectedUser && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="flex justify-between items-center p-4 border-b border-gray-100">
                            <h3 className="font-semibold text-lg text-gray-800">Thông tin người dùng</h3>
                            <button onClick={() => setDetailModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1">
                            <div className="flex flex-col md:flex-row gap-6">
                                <div className="w-full md:w-1/3 flex flex-col items-center">
                                    <img 
                                        src={selectedUser.raw?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedUser.name)}&background=random`} 
                                        alt={selectedUser.name} 
                                        className="w-32 h-32 rounded-full object-cover shadow-sm border border-gray-200" 
                                    />
                                    <div className="mt-4 text-center">
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                            selectedUser.role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                                            selectedUser.role === 'BTC' ? 'bg-blue-100 text-blue-700' :
                                            'bg-gray-100 text-gray-700'
                                        }`}>
                                            {selectedUser.role}
                                        </span>
                                    </div>
                                    <div className="mt-3 text-center">
                                        <span className={`flex items-center justify-center text-sm font-medium ${selectedUser.status === 'Active' ? 'text-green-600' : 'text-red-600'}`}>
                                            <span className={`w-2 h-2 rounded-full mr-2 ${selectedUser.status === 'Active' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                            {selectedUser.status === 'Active' ? 'Đang hoạt động' : 'Bị khóa'}
                                        </span>
                                    </div>
                                </div>
                                <div className="w-full md:w-2/3 space-y-4">
                                    <div>
                                        <p className="text-xs text-gray-500 font-medium">Họ và tên</p>
                                        <p className="text-lg font-bold text-gray-900">{selectedUser.name}</p>
                                    </div>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Email liên hệ</p>
                                            <p className="text-sm font-semibold text-gray-800 mt-0.5 break-all">{selectedUser.email}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Số điện thoại</p>
                                            <p className="text-sm font-semibold text-gray-800 mt-0.5">{selectedUser.raw?.phone || 'Chưa cập nhật'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">Ngày tham gia</p>
                                            <p className="text-sm font-semibold text-gray-800 mt-0.5">{selectedUser.joinDate}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 font-medium">ID hệ thống</p>
                                            <p className="text-xs text-gray-500 mt-0.5 font-mono">{selectedUser.id}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end space-x-3">
                            <button 
                                onClick={() => setDetailModalOpen(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                Đóng
                            </button>
                            <button 
                                onClick={() => { setDetailModalOpen(false); handleLockUnlock(selectedUser); }}
                                className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${
                                    selectedUser.status === 'Active' 
                                    ? 'bg-red-600 hover:bg-red-700' 
                                    : 'bg-green-600 hover:bg-green-700'
                                }`}
                            >
                                {selectedUser.status === 'Active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserManagementPage;
