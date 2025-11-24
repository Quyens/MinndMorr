import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const AdminOverview = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d'); // 7d, 30d, all
  const [autoRefresh, setAutoRefresh] = useState(false);

  useEffect(() => {
    loadDashboardStats();
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        loadDashboardStats();
      }, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadDashboardStats = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getDashboardStats();
      if (response.success) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Load dashboard stats error:', error);
      toast.error('Không thể tải thống kê dashboard');
    } finally {
      setLoading(false);
    }
  };

  const exportData = (type) => {
    if (!stats) return;
    
    let data, filename;
    if (type === 'stats') {
      data = JSON.stringify(stats, null, 2);
      filename = `admin-stats-${new Date().toISOString().split('T')[0]}.json`;
    }
    
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Đã xuất dữ liệu thành công');
  };

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-white/80">Đang tải dashboard...</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-12">
        <p className="text-white/60">Không thể tải dữ liệu</p>
        <button
          onClick={loadDashboardStats}
          className="mt-4 px-4 py-2 glass rounded-lg text-white hover:bg-white/10"
        >
          Thử lại
        </button>
      </div>
    );
  }

  const emotionColors = {
    happy: 'from-yellow-400 to-orange-500',
    sad: 'from-blue-400 to-indigo-500',
    angry: 'from-red-400 to-pink-500',
    fearful: 'from-purple-400 to-pink-500',
    surprised: 'from-green-400 to-teal-500',
    disgusted: 'from-gray-400 to-gray-600',
    neutral: 'from-gray-300 to-gray-500'
  };

  const getEmotionColor = (emotion) => {
    return emotionColors[emotion?.toLowerCase()] || 'from-gray-400 to-gray-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gradient-neon mb-2">
            📊 Tổng quan hệ thống
          </h1>
          <p className="text-white/60">Thống kê và phân tích toàn diện về MindMirror</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-4 py-2 rounded-lg text-sm transition ${
              autoRefresh
                ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                : 'glass text-white/80 hover:text-white'
            }`}
          >
            {autoRefresh ? '🔄 Đang tự động làm mới' : '⏸️ Tự động làm mới'}
          </button>
          <button
            onClick={() => loadDashboardStats()}
            className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
          >
            🔄 Làm mới
          </button>
          <button
            onClick={() => exportData('stats')}
            className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
          >
            📥 Xuất dữ liệu
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          className="card group hover:scale-105 transition-transform cursor-pointer"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ y: -5 }}
        >
          <Link to="/admin/users">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm mb-1">Tổng Users</p>
                <p className="text-4xl font-bold text-white">{stats.users.total}</p>
                <div className="flex items-center space-x-4 mt-2">
                  <p className="text-xs text-green-400">
                    +{stats.users.newToday} hôm nay
                  </p>
                  <p className="text-xs text-blue-400">
                    {stats.users.active} active
                  </p>
                </div>
              </div>
              <div className="text-5xl opacity-80 group-hover:scale-110 transition-transform">👥</div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          className="card group hover:scale-105 transition-transform cursor-pointer"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          whileHover={{ y: -5 }}
        >
          <Link to="/admin/emotions">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm mb-1">Tổng Emotions</p>
                <p className="text-4xl font-bold text-white">{stats.emotions.total}</p>
                <div className="flex items-center space-x-4 mt-2">
                  <p className="text-xs text-blue-400">
                    +{stats.emotions.today} hôm nay
                  </p>
                  <p className="text-xs text-purple-400">
                    {stats.emotions.last7Days} tuần này
                  </p>
                </div>
              </div>
              <div className="text-5xl opacity-80 group-hover:scale-110 transition-transform">😊</div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          className="card group hover:scale-105 transition-transform cursor-pointer"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          whileHover={{ y: -5 }}
        >
          <Link to="/admin/chats">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/60 text-sm mb-1">Tổng Chats</p>
                <p className="text-4xl font-bold text-white">{stats.chats.total}</p>
                <div className="flex items-center space-x-4 mt-2">
                  <p className="text-xs text-purple-400">
                    +{stats.chats.today} hôm nay
                  </p>
                  <p className="text-xs text-pink-400">
                    {stats.chats.last7Days} tuần này
                  </p>
                </div>
              </div>
              <div className="text-5xl opacity-80 group-hover:scale-110 transition-transform">💬</div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          className="card group hover:scale-105 transition-transform"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          whileHover={{ y: -5 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-sm mb-1">Happiness Index</p>
              <p className="text-4xl font-bold text-white">
                {stats.happiness.average.toFixed(1)}
              </p>
              <p className="text-xs text-yellow-400 mt-2">
                Trung bình hệ thống
              </p>
            </div>
            <div className="text-5xl opacity-80 group-hover:scale-110 transition-transform">😊</div>
          </div>
        </motion.div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Emotion Distribution */}
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Phân bố Emotions</h2>
            <span className="text-white/60 text-sm">{stats.emotions.total} tổng cộng</span>
          </div>
          <div className="space-y-4">
            {stats.emotions.distribution && stats.emotions.distribution.length > 0 ? (
              stats.emotions.distribution.map((item, index) => {
                const percentage = (item.count / stats.emotions.total) * 100;
                return (
                  <motion.div
                    key={item._id || index}
                    className="space-y-2"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">
                          {item._id === 'happy' ? '😊' :
                           item._id === 'sad' ? '😢' :
                           item._id === 'angry' ? '😠' :
                           item._id === 'fearful' ? '😨' :
                           item._id === 'surprised' ? '😲' :
                           item._id === 'disgusted' ? '🤢' : '😐'}
                        </span>
                        <span className="text-white capitalize font-medium">
                          {item._id || 'unknown'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="text-white/80 text-sm w-20 text-right">
                          {item.count}
                        </span>
                        <span className="text-white/60 text-xs w-12 text-right">
                          {percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 bg-gray-700/50 rounded-full h-3 overflow-hidden">
                      <motion.div
                        className={`h-full bg-gradient-to-r ${getEmotionColor(item._id)} rounded-full`}
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 1, delay: index * 0.1 }}
                      />
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <p className="text-white/60 text-center py-8">Chưa có dữ liệu</p>
            )}
          </div>
        </motion.div>

        {/* Source Distribution */}
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Phân bố Sources</h2>
            <span className="text-white/60 text-sm">{stats.emotions.total} tổng cộng</span>
          </div>
          <div className="space-y-4">
            {stats.emotions.sourceDistribution && stats.emotions.sourceDistribution.length > 0 ? (
              stats.emotions.sourceDistribution.map((item, index) => {
                const percentage = (item.count / stats.emotions.total) * 100;
                const sourceIcons = {
                  camera: '📷',
                  voice: '🎤',
                  manual: '✍️'
                };
                return (
                  <motion.div
                    key={item._id || index}
                    className="space-y-2"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{sourceIcons[item._id] || '📊'}</span>
                        <span className="text-white capitalize font-medium">
                          {item._id || 'unknown'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="text-white/80 text-sm w-20 text-right">
                          {item.count}
                        </span>
                        <span className="text-white/60 text-xs w-12 text-right">
                          {percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 bg-gray-700/50 rounded-full h-3 overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-green-500 to-teal-500 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 1, delay: index * 0.1 }}
                      />
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <p className="text-white/60 text-center py-8">Chưa có dữ liệu</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {stats.recent && stats.recent.emotions && stats.recent.emotions.length > 0 && (
          <motion.div
            className="card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white">Emotions gần đây</h2>
              <Link
                to="/admin/emotions"
                className="text-sm text-blue-400 hover:text-blue-300"
              >
                Xem tất cả →
              </Link>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {stats.recent.emotions.map((emotion, index) => (
                <motion.div
                  key={emotion._id}
                  className="flex items-center justify-between p-4 glass rounded-xl border border-white/10 hover:border-white/20 transition"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <div className="flex items-center space-x-4 flex-1">
                    <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${getEmotionColor(emotion.emotion)} flex items-center justify-center text-2xl`}>
                      {emotion.emotion === 'happy' ? '😊' :
                       emotion.emotion === 'sad' ? '😢' :
                       emotion.emotion === 'angry' ? '😠' :
                       emotion.emotion === 'fearful' ? '😨' :
                       emotion.emotion === 'surprised' ? '😲' :
                       emotion.emotion === 'disgusted' ? '🤢' : '😐'}
                    </div>
                    <div className="flex-1">
                      <p className="text-white capitalize font-medium">{emotion.emotion}</p>
                      <p className="text-xs text-white/60">
                        {emotion.userId?.firstName} {emotion.userId?.lastName} • {emotion.source}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-white/80 text-sm font-medium">
                      {(emotion.confidence * 100).toFixed(0)}%
                    </span>
                    <p className="text-xs text-white/40 mt-1">
                      {new Date(emotion.createdAt).toLocaleTimeString('vi-VN')}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {stats.recent && stats.recent.users && stats.recent.users.length > 0 && (
          <motion.div
            className="card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white">Users mới</h2>
              <Link
                to="/admin/users"
                className="text-sm text-blue-400 hover:text-blue-300"
              >
                Xem tất cả →
              </Link>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {stats.recent.users.map((user, index) => (
                <motion.div
                  key={user._id}
                  className="flex items-center justify-between p-4 glass rounded-xl border border-white/10 hover:border-white/20 transition"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-xl font-bold text-white">
                      {user.firstName?.[0]}{user.lastName?.[0]}
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-medium">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="text-xs text-white/60">{user.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-1 rounded text-xs ${
                      user.role === 'admin' ? 'bg-red-500/20 text-red-400' :
                      user.role === 'moderator' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-green-500/20 text-green-400'
                    }`}>
                      {user.role}
                    </span>
                    <p className="text-xs text-white/40 mt-1">
                      {new Date(user.createdAt).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default AdminOverview;
