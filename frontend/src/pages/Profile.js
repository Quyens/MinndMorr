import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const Profile = () => {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdatingHappiness, setIsUpdatingHappiness] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    username: user?.username || '',
    dateOfBirth: user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
    gender: user?.gender || 'prefer-not-to-say'
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(formData);
      toast.success('Cập nhật hồ sơ thành công!');
      setIsEditing(false);
    } catch (error) {
      toast.error('Không thể cập nhật hồ sơ');
    }
  };

  const getGenderLabel = (gender) => {
    const labels = {
      male: 'Nam',
      female: 'Nữ',
      other: 'Khác',
      'prefer-not-to-say': 'Không muốn nói'
    };
    return labels[gender] || gender;
  };

  const handleUpdateHappiness = async () => {
    setIsUpdatingHappiness(true);
    try {
      await authAPI.updateHappinessIndex();
      toast.success('Đã cập nhật chỉ số hạnh phúc!');
      window.location.reload(); // Reload to get updated data
    } catch (error) {
      toast.error('Không thể cập nhật chỉ số hạnh phúc');
    } finally {
      setIsUpdatingHappiness(false);
    }
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const blob = await authAPI.exportData();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mindmirror-export-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Đã xuất dữ liệu thành công!');
    } catch (error) {
      toast.error('Không thể xuất dữ liệu');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa tài khoản? Hành động này không thể hoàn tác.')) {
      return;
    }
    
    try {
      await authAPI.deleteAccount();
      toast.success('Đã xóa tài khoản thành công');
      await logout();
      navigate('/login');
    } catch (error) {
      toast.error('Không thể xóa tài khoản');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pt-28">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl font-bold text-gradient-neon mb-2">
          👤 Hồ sơ cá nhân
        </h1>
        <p className="text-white/80">
          Quản lý thông tin và cài đặt tài khoản của bạn
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Info */}
        <div className="lg:col-span-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gradient">Thông tin cá nhân</h2>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="btn-secondary text-sm"
              >
                {isEditing ? 'Hủy' : 'Chỉnh sửa'}
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Tên</label>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      className="form-input"
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">Họ</label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      className="form-input"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="form-input"
                    required
                  />
                </div>

                <div>
                  <label className="form-label">Tên người dùng</label>
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Ngày sinh</label>
                    <input
                      type="date"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                      className="form-input"
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">Giới tính</label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className="form-input"
                    >
                      <option value="male">Nam</option>
                      <option value="female">Nữ</option>
                      <option value="other">Khác</option>
                      <option value="prefer-not-to-say">Không muốn nói</option>
                    </select>
                  </div>
                </div>

                <div className="flex space-x-4">
                  <button type="submit" className="btn-primary">
                    Lưu thay đổi
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="btn-secondary"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-white/60">Tên</label>
                    <p className="text-white">{user?.firstName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-white/60">Họ</label>
                    <p className="text-white">{user?.lastName}</p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-white/60">Email</label>
                  <p className="text-white">{user?.email}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-white/60">Tên người dùng</label>
                  <p className="text-white">{user?.username}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-white/60">Ngày sinh</label>
                    <p className="text-white">
                      {user?.dateOfBirth ? new Date(user.dateOfBirth).toLocaleDateString('vi-VN') : 'Chưa cập nhật'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-white/60">Giới tính</label>
                    <p className="text-white">{getGenderLabel(user?.gender)}</p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Stats & Settings */}
        <div className="space-y-6">
          {/* Happiness Index */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <h3 className="text-lg font-semibold text-gradient mb-4">Chỉ số hạnh phúc</h3>
            <div className="text-center">
              <div className="text-3xl font-bold text-gradient-neon mb-2">
                {user?.happinessIndex || 50}%
              </div>
              <div className="w-full bg-white/10 rounded-full h-2 mb-4">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                  style={{ width: `${user?.happinessIndex || 50}%` }}
                ></div>
              </div>
              <p className="text-sm text-white/60">
                Dựa trên cảm xúc và hoạt động gần đây
              </p>
            </div>
          </motion.div>

          {/* Account Stats */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="card"
          >
            <h3 className="text-lg font-semibold text-gradient mb-4">Thống kê tài khoản</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-white/60">Tham gia từ</span>
                <span className="font-medium text-white">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN') : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Lần cuối hoạt động</span>
                <span className="font-medium text-white">
                  {user?.lastActive ? new Date(user.lastActive).toLocaleDateString('vi-VN') : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Trạng thái</span>
                <span className="text-green-400 font-medium">Hoạt động</span>
              </div>
            </div>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="card"
          >
            <h3 className="text-lg font-semibold text-gradient mb-4">Hành động nhanh</h3>
            <div className="space-y-2">
              <button 
                onClick={handleUpdateHappiness}
                disabled={isUpdatingHappiness}
                className="w-full btn-primary text-sm py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUpdatingHappiness ? 'Đang cập nhật...' : '🔄 Cập nhật chỉ số hạnh phúc'}
              </button>
              <button 
                onClick={handleExportData}
                disabled={isExporting}
                className="w-full btn-secondary text-sm py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExporting ? 'Đang xuất...' : '📊 Xuất dữ liệu'}
              </button>
              <button 
                onClick={handleDeleteAccount}
                className="w-full btn-danger text-sm py-2"
              >
                🗑️ Xóa tài khoản
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
