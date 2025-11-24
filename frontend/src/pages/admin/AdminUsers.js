import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [showUserDetail, setShowUserDetail] = useState(false);
  const [selectedUserDetail, setSelectedUserDetail] = useState(null);
  const [userStats, setUserStats] = useState(null);
  const { user: currentUser } = useAuth();

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchTerm, roleFilter, statusFilter]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getAllUsers();
      if (response.success) {
        setUsers(response.data || []);
      }
    } catch (error) {
      console.error('Load users error:', error);
      toast.error('Không thể tải danh sách users');
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = [...users];

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(user =>
        user.firstName?.toLowerCase().includes(term) ||
        user.lastName?.toLowerCase().includes(term) ||
        user.email?.toLowerCase().includes(term) ||
        user.username?.toLowerCase().includes(term)
      );
    }

    // Role filter
    if (roleFilter !== 'all') {
      filtered = filtered.filter(user => user.role === roleFilter);
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(user =>
        statusFilter === 'active' ? user.isActive : !user.isActive
      );
    }

    setFilteredUsers(filtered);
  };

  const handleViewUserDetail = async (user) => {
    setSelectedUserDetail(user);
    setShowUserDetail(true);
    try {
      const response = await adminAPI.getUserStats(user._id);
      if (response.success) {
        setUserStats(response.data);
      }
    } catch (error) {
      console.error('Load user stats error:', error);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa user này? Tất cả dữ liệu liên quan sẽ bị xóa.')) {
      return;
    }

    try {
      const response = await adminAPI.deleteUser(userId);
      if (response.success) {
        toast.success('Đã xóa user thành công');
        loadUsers();
        setSelectedUsers(selectedUsers.filter(id => id !== userId));
      }
    } catch (error) {
      console.error('Delete user error:', error);
      toast.error('Không thể xóa user');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedUsers.length === 0) {
      toast.error('Vui lòng chọn ít nhất một user');
      return;
    }

    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedUsers.length} user(s)?`)) {
      return;
    }

    try {
      const promises = selectedUsers.map(id => adminAPI.deleteUser(id));
      await Promise.all(promises);
      toast.success(`Đã xóa ${selectedUsers.length} user(s) thành công`);
      setSelectedUsers([]);
      loadUsers();
    } catch (error) {
      console.error('Bulk delete error:', error);
      toast.error('Không thể xóa một số users');
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    try {
      const response = await adminAPI.updateUser(userId, { role: newRole });
      if (response.success) {
        toast.success('Đã cập nhật role thành công');
        loadUsers();
      }
    } catch (error) {
      console.error('Update user role error:', error);
      toast.error('Không thể cập nhật role');
    }
  };

  const handleUpdateUserStatus = async (userId, isActive) => {
    try {
      const response = await adminAPI.updateUser(userId, { isActive });
      if (response.success) {
        toast.success('Đã cập nhật trạng thái thành công');
        loadUsers();
      }
    } catch (error) {
      console.error('Update user status error:', error);
      toast.error('Không thể cập nhật trạng thái');
    }
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers.map(u => u._id));
    }
  };

  const handleSelectUser = (userId) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  const exportUsers = () => {
    const data = filteredUsers.map(user => ({
      Name: `${user.firstName} ${user.lastName}`,
      Email: user.email,
      Username: user.username,
      Role: user.role,
      Status: user.isActive ? 'Active' : 'Inactive',
      'Created At': new Date(user.createdAt).toLocaleString('vi-VN')
    }));

    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Đã xuất danh sách users');
  };

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-white/80">Đang tải users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gradient-neon mb-2">
            👥 Quản lý Users
          </h1>
          <p className="text-white/60">
            Tổng cộng: {filteredUsers.length} user(s) {selectedUsers.length > 0 && `• Đã chọn: ${selectedUsers.length}`}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {selectedUsers.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition"
            >
              🗑️ Xóa đã chọn ({selectedUsers.length})
            </button>
          )}
          <button
            onClick={exportUsers}
            className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
          >
            📥 Xuất CSV
          </button>
          <button
            onClick={loadUsers}
            className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
          >
            🔄 Làm mới
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm text-white/80 mb-2">🔍 Tìm kiếm</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full form-input"
              placeholder="Tìm theo tên, email, username..."
            />
          </div>
          <div>
            <label className="block text-sm text-white/80 mb-2">Role</label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full form-input"
            >
              <option value="all">Tất cả</option>
              <option value="user">User</option>
              <option value="moderator">Moderator</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-white/80 mb-2">Trạng thái</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full form-input"
            >
              <option value="all">Tất cả</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left p-3 text-white/80">
                  <input
                    type="checkbox"
                    checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                    onChange={handleSelectAll}
                    className="rounded"
                  />
                </th>
                <th className="text-left p-3 text-white/80">Tên</th>
                <th className="text-left p-3 text-white/80">Email</th>
                <th className="text-left p-3 text-white/80">Username</th>
                <th className="text-left p-3 text-white/80">Role</th>
                <th className="text-left p-3 text-white/80">Trạng thái</th>
                <th className="text-left p-3 text-white/80">Ngày tạo</th>
                <th className="text-left p-3 text-white/80">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center p-8 text-white/60">
                    Không tìm thấy user nào
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <motion.tr
                    key={user._id}
                    className="border-b border-white/5 hover:bg-white/5 transition"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user._id)}
                        onChange={() => handleSelectUser(user._id)}
                        disabled={user._id === currentUser?._id}
                        className="rounded"
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                          {user.firstName?.[0]}{user.lastName?.[0]}
                        </div>
                        <span className="text-white">
                          {user.firstName} {user.lastName}
                        </span>
                      </div>
                    </td>
                    <td className="p-3 text-white/80">{user.email}</td>
                    <td className="p-3 text-white/70">{user.username}</td>
                    <td className="p-3">
                      <select
                        value={user.role || 'user'}
                        onChange={(e) => handleUpdateUserRole(user._id, e.target.value)}
                        className="bg-white/10 text-white border border-white/20 rounded px-2 py-1 text-sm"
                        disabled={user._id === currentUser?._id}
                      >
                        <option value="user">User</option>
                        <option value="moderator">Moderator</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleUpdateUserStatus(user._id, !user.isActive)}
                        disabled={user._id === currentUser?._id}
                        className={`px-2 py-1 rounded text-xs transition ${
                          user.isActive
                            ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                            : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {user.isActive ? '✓ Active' : '✗ Inactive'}
                      </button>
                    </td>
                    <td className="p-3 text-white/60 text-sm">
                      {new Date(user.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleViewUserDetail(user)}
                          className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded hover:bg-blue-500/30 text-sm"
                        >
                          👁️
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user._id)}
                          disabled={user._id === currentUser?._id}
                          className="px-3 py-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Detail Modal */}
      <AnimatePresence>
        {showUserDetail && selectedUserDetail && (
          <motion.div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowUserDetail(false)}
          >
            <motion.div
              className="card max-w-4xl w-full max-h-[90vh] overflow-y-auto"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">
                  Chi tiết User: {selectedUserDetail.firstName} {selectedUserDetail.lastName}
                </h2>
                <button
                  onClick={() => setShowUserDetail(false)}
                  className="text-white/60 hover:text-white text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-white/60 text-sm">Email</label>
                    <p className="text-white">{selectedUserDetail.email}</p>
                  </div>
                  <div>
                    <label className="text-white/60 text-sm">Username</label>
                    <p className="text-white">{selectedUserDetail.username}</p>
                  </div>
                  <div>
                    <label className="text-white/60 text-sm">Role</label>
                    <p className="text-white capitalize">{selectedUserDetail.role}</p>
                  </div>
                  <div>
                    <label className="text-white/60 text-sm">Trạng thái</label>
                    <p className={`${selectedUserDetail.isActive ? 'text-green-400' : 'text-red-400'}`}>
                      {selectedUserDetail.isActive ? 'Active' : 'Inactive'}
                    </p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-white/60 text-sm">Ngày tạo</label>
                    <p className="text-white">
                      {new Date(selectedUserDetail.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  {userStats && (
                    <>
                      <div>
                        <label className="text-white/60 text-sm">Tổng Emotions</label>
                        <p className="text-white">{userStats.emotions?.total || 0}</p>
                      </div>
                      <div>
                        <label className="text-white/60 text-sm">Tổng Chat Messages</label>
                        <p className="text-white">{userStats.chats?.totalMessages || 0}</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {userStats && userStats.emotions?.distribution && (
                <div className="mt-6">
                  <h3 className="text-xl font-bold text-white mb-4">Phân bố Emotions</h3>
                  <div className="space-y-2">
                    {userStats.emotions.distribution.map((item) => (
                      <div key={item._id} className="flex items-center justify-between">
                        <span className="text-white capitalize">{item._id}</span>
                        <div className="flex items-center space-x-3 flex-1 mx-4">
                          <div className="flex-1 bg-gray-700 rounded-full h-2">
                            <div
                              className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
                              style={{ width: `${(item.count / (userStats.emotions.total || 1)) * 100}%` }}
                            />
                          </div>
                          <span className="text-white/80 text-sm w-16 text-right">
                            {item.count} ({(item.avgConfidence * 100).toFixed(1)}%)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminUsers;
