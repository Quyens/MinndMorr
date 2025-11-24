import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminSystemHealth = () => {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);

  useEffect(() => {
    loadHealth();
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        loadHealth();
      }, 10000); // Refresh every 10 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadHealth = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getSystemHealth();
      if (response.success) {
        setHealth(response.data);
      }
    } catch (error) {
      console.error('Load system health error:', error);
      toast.error('Không thể tải thông tin hệ thống');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy':
        return 'text-green-400';
      case 'warning':
        return 'text-yellow-400';
      case 'error':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  const getStatusBg = (status) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500/20 border-green-500/30';
      case 'warning':
        return 'bg-yellow-500/20 border-yellow-500/30';
      case 'error':
        return 'bg-red-500/20 border-red-500/30';
      default:
        return 'bg-gray-500/20 border-gray-500/30';
    }
  };

  if (loading && !health) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-white/80">Đang kiểm tra hệ thống...</p>
        </div>
      </div>
    );
  }

  if (!health) {
    return (
      <div className="text-center py-12">
        <p className="text-white/60">Không thể tải thông tin hệ thống</p>
        <button
          onClick={loadHealth}
          className="mt-4 px-4 py-2 glass rounded-lg text-white hover:bg-white/10"
        >
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gradient-neon mb-2">
            🏥 System Health
          </h1>
          <p className="text-white/60">Giám sát trạng thái và hiệu suất hệ thống</p>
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
            onClick={loadHealth}
            className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
          >
            🔄 Làm mới
          </button>
        </div>
      </div>

      {/* Overall Status */}
      <motion.div
        className={`card border-2 ${getStatusBg(health.overallStatus)}`}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Trạng thái tổng thể</h2>
            <p className={`text-3xl font-bold ${getStatusColor(health.overallStatus)}`}>
              {health.overallStatus === 'healthy' ? '✅ Healthy' :
               health.overallStatus === 'warning' ? '⚠️ Warning' :
               '❌ Error'}
            </p>
            <p className="text-white/60 mt-2">Cập nhật lần cuối: {new Date(health.lastChecked).toLocaleString('vi-VN')}</p>
          </div>
          <div className="text-6xl opacity-50">
            {health.overallStatus === 'healthy' ? '✅' :
             health.overallStatus === 'warning' ? '⚠️' : '❌'}
          </div>
        </div>
      </motion.div>

      {/* Services Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Database */}
        <motion.div
          className={`card border ${getStatusBg(health.database?.status)}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">🗄️ Database</h3>
            <span className={`text-2xl ${getStatusColor(health.database?.status)}`}>
              {health.database?.status === 'healthy' ? '✅' :
               health.database?.status === 'warning' ? '⚠️' : '❌'}
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Connection:</span>
              <span className="text-white">{health.database?.connected ? 'Connected' : 'Disconnected'}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Response Time:</span>
              <span className="text-white">{health.database?.responseTime || 0}ms</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Collections:</span>
              <span className="text-white">{health.database?.collections || 0}</span>
            </div>
          </div>
        </motion.div>

        {/* API */}
        <motion.div
          className={`card border ${getStatusBg(health.api?.status)}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">🔌 API</h3>
            <span className={`text-2xl ${getStatusColor(health.api?.status)}`}>
              {health.api?.status === 'healthy' ? '✅' :
               health.api?.status === 'warning' ? '⚠️' : '❌'}
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Status:</span>
              <span className="text-white">{health.api?.status || 'Unknown'}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Uptime:</span>
              <span className="text-white">{health.api?.uptime || '0h'}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Requests/min:</span>
              <span className="text-white">{health.api?.requestsPerMinute || 0}</span>
            </div>
          </div>
        </motion.div>

        {/* OpenRouter */}
        <motion.div
          className={`card border ${getStatusBg(health.openRouter?.status)}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">🤖 OpenRouter</h3>
            <span className={`text-2xl ${getStatusColor(health.openRouter?.status)}`}>
              {health.openRouter?.status === 'healthy' ? '✅' :
               health.openRouter?.status === 'warning' ? '⚠️' : '❌'}
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">API Key:</span>
              <span className="text-white">{health.openRouter?.apiKeyConfigured ? '✅' : '❌'}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Model:</span>
              <span className="text-white">{health.openRouter?.model || 'N/A'}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Requests:</span>
              <span className="text-white">{health.openRouter?.requestsToday || 0} today</span>
            </div>
          </div>
        </motion.div>

        {/* Memory */}
        <motion.div
          className={`card border ${getStatusBg(health.memory?.status)}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">💾 Memory</h3>
            <span className={`text-2xl ${getStatusColor(health.memory?.status)}`}>
              {health.memory?.status === 'healthy' ? '✅' :
               health.memory?.status === 'warning' ? '⚠️' : '❌'}
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Used:</span>
              <span className="text-white">{health.memory?.used || '0'} MB</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Total:</span>
              <span className="text-white">{health.memory?.total || '0'} MB</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
              <div
                className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
                style={{ width: `${health.memory?.usagePercent || 0}%` }}
              />
            </div>
            <div className="text-xs text-white/60 text-center mt-1">
              {health.memory?.usagePercent || 0}% used
            </div>
          </div>
        </motion.div>

        {/* CPU */}
        <motion.div
          className={`card border ${getStatusBg(health.cpu?.status)}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">⚡ CPU</h3>
            <span className={`text-2xl ${getStatusColor(health.cpu?.status)}`}>
              {health.cpu?.status === 'healthy' ? '✅' :
               health.cpu?.status === 'warning' ? '⚠️' : '❌'}
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Usage:</span>
              <span className="text-white">{health.cpu?.usagePercent || 0}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
              <div
                className="bg-gradient-to-r from-green-500 to-teal-500 h-2 rounded-full"
                style={{ width: `${health.cpu?.usagePercent || 0}%` }}
              />
            </div>
          </div>
        </motion.div>

        {/* Disk */}
        <motion.div
          className={`card border ${getStatusBg(health.disk?.status)}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-white">💿 Disk</h3>
            <span className={`text-2xl ${getStatusColor(health.disk?.status)}`}>
              {health.disk?.status === 'healthy' ? '✅' :
               health.disk?.status === 'warning' ? '⚠️' : '❌'}
            </span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Used:</span>
              <span className="text-white">{health.disk?.used || '0'} GB</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Total:</span>
              <span className="text-white">{health.disk?.total || '0'} GB</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
              <div
                className="bg-gradient-to-r from-yellow-500 to-orange-500 h-2 rounded-full"
                style={{ width: `${health.disk?.usagePercent || 0}%` }}
              />
            </div>
            <div className="text-xs text-white/60 text-center mt-1">
              {health.disk?.usagePercent || 0}% used
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Errors */}
      {health.recentErrors && health.recentErrors.length > 0 && (
        <div className="card">
          <h2 className="text-2xl font-bold text-white mb-4">❌ Recent Errors</h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {health.recentErrors.map((error, index) => (
              <div key={index} className="p-3 glass rounded-lg border border-red-500/30">
                <p className="text-red-400 font-medium">{error.message}</p>
                <p className="text-white/60 text-xs mt-1">{new Date(error.timestamp).toLocaleString('vi-VN')}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSystemHealth;

