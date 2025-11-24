import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d'); // 7d, 30d, 90d, all
  const [selectedMetric, setSelectedMetric] = useState('emotions'); // emotions, users, chats

  useEffect(() => {
    loadAnalytics();
  }, [timeRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getAnalytics({ timeRange });
      if (response.success) {
        setAnalytics(response.data);
      }
    } catch (error) {
      console.error('Load analytics error:', error);
      toast.error('Không thể tải dữ liệu phân tích');
    } finally {
      setLoading(false);
    }
  };

  const generateTimeSeriesData = (data, days) => {
    const result = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const count = data.find(d => d.date === dateStr)?.count || 0;
      result.push({ date: dateStr, count });
    }
    return result;
  };

  if (loading && !analytics) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-white/80">Đang tải phân tích...</p>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="text-center py-12">
        <p className="text-white/60">Không thể tải dữ liệu</p>
        <button
          onClick={loadAnalytics}
          className="mt-4 px-4 py-2 glass rounded-lg text-white hover:bg-white/10"
        >
          Thử lại
        </button>
      </div>
    );
  }

  const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : timeRange === '90d' ? 90 : 365;
  const emotionTrends = generateTimeSeriesData(analytics.emotionTrends || [], days);
  const userTrends = generateTimeSeriesData(analytics.userTrends || [], days);
  const chatTrends = generateTimeSeriesData(analytics.chatTrends || [], days);

  const maxValue = Math.max(
    ...emotionTrends.map(d => d.count),
    ...userTrends.map(d => d.count),
    ...chatTrends.map(d => d.count),
    1
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gradient-neon mb-2">
            📈 Phân tích & Insights
          </h1>
          <p className="text-white/60">Phân tích chi tiết và xu hướng hệ thống</p>
        </div>
        <div className="flex items-center space-x-3">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 glass rounded-lg text-white border border-white/20"
          >
            <option value="7d">7 ngày</option>
            <option value="30d">30 ngày</option>
            <option value="90d">90 ngày</option>
            <option value="all">Tất cả</option>
          </select>
          <button
            onClick={loadAnalytics}
            className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
          >
            🔄 Làm mới
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-sm mb-1">Tăng trưởng Users</p>
              <p className="text-3xl font-bold text-white">
                {analytics.userGrowth?.percentage || 0}%
              </p>
              <p className="text-xs text-green-400 mt-1">
                +{analytics.userGrowth?.new || 0} users
              </p>
            </div>
            <div className="text-4xl">📊</div>
          </div>
        </motion.div>

        <motion.div
          className="card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-sm mb-1">Tăng trưởng Emotions</p>
              <p className="text-3xl font-bold text-white">
                {analytics.emotionGrowth?.percentage || 0}%
              </p>
              <p className="text-xs text-blue-400 mt-1">
                +{analytics.emotionGrowth?.new || 0} emotions
              </p>
            </div>
            <div className="text-4xl">📈</div>
          </div>
        </motion.div>

        <motion.div
          className="card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-sm mb-1">Tăng trưởng Chats</p>
              <p className="text-3xl font-bold text-white">
                {analytics.chatGrowth?.percentage || 0}%
              </p>
              <p className="text-xs text-purple-400 mt-1">
                +{analytics.chatGrowth?.new || 0} chats
              </p>
            </div>
            <div className="text-4xl">💬</div>
          </div>
        </motion.div>

        <motion.div
          className="card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-sm mb-1">Engagement Rate</p>
              <p className="text-3xl font-bold text-white">
                {analytics.engagementRate || 0}%
              </p>
              <p className="text-xs text-yellow-400 mt-1">
                Active users
              </p>
            </div>
            <div className="text-4xl">🎯</div>
          </div>
        </motion.div>
      </div>

      {/* Trends Chart */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Xu hướng theo thời gian</h2>
          <div className="flex items-center space-x-2 glass rounded-lg p-1">
            <button
              onClick={() => setSelectedMetric('emotions')}
              className={`px-3 py-1 rounded text-sm transition ${
                selectedMetric === 'emotions'
                  ? 'bg-white/20 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Emotions
            </button>
            <button
              onClick={() => setSelectedMetric('users')}
              className={`px-3 py-1 rounded text-sm transition ${
                selectedMetric === 'users'
                  ? 'bg-white/20 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Users
            </button>
            <button
              onClick={() => setSelectedMetric('chats')}
              className={`px-3 py-1 rounded text-sm transition ${
                selectedMetric === 'chats'
                  ? 'bg-white/20 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Chats
            </button>
          </div>
        </div>

        <div className="h-64 flex items-end space-x-1">
          {(selectedMetric === 'emotions' ? emotionTrends : 
            selectedMetric === 'users' ? userTrends : chatTrends).map((data, index) => {
            const height = (data.count / maxValue) * 100;
            return (
              <motion.div
                key={index}
                className="flex-1 bg-gradient-to-t from-blue-500 to-purple-500 rounded-t"
                initial={{ height: 0 }}
                animate={{ height: `${height}%` }}
                transition={{ delay: index * 0.01 }}
                title={`${new Date(data.date).toLocaleDateString('vi-VN')}: ${data.count}`}
              />
            );
          })}
        </div>
        <div className="mt-4 text-xs text-white/60 text-center">
          {days} ngày gần đây
        </div>
      </div>

      {/* Emotion Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          className="card"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h2 className="text-2xl font-bold text-white mb-4">Top Emotions</h2>
          <div className="space-y-3">
            {analytics.topEmotions?.map((emotion, index) => {
              const percentage = (emotion.count / analytics.totalEmotions) * 100;
              return (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-xl">
                        {emotion.emotion === 'happy' ? '😊' :
                         emotion.emotion === 'sad' ? '😢' :
                         emotion.emotion === 'angry' ? '😠' :
                         emotion.emotion === 'fearful' ? '😨' :
                         emotion.emotion === 'surprised' ? '😲' :
                         emotion.emotion === 'disgusted' ? '🤢' : '😐'}
                      </span>
                      <span className="text-white capitalize">{emotion.emotion}</span>
                    </div>
                    <span className="text-white/80">{emotion.count} ({percentage.toFixed(1)}%)</span>
                  </div>
                  <div className="w-full bg-gray-700/50 rounded-full h-2">
                    <motion.div
                      className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ delay: index * 0.1 }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          className="card"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h2 className="text-2xl font-bold text-white mb-4">Peak Hours</h2>
          <div className="space-y-3">
            {analytics.peakHours?.map((hour, index) => {
              const maxCount = Math.max(...(analytics.peakHours || []).map(h => h.count));
              const percentage = (hour.count / maxCount) * 100;
              return (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white">{hour.hour}:00</span>
                    <span className="text-white/80">{hour.count} activities</span>
                  </div>
                  <div className="w-full bg-gray-700/50 rounded-full h-2">
                    <motion.div
                      className="bg-gradient-to-r from-green-500 to-teal-500 h-2 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ delay: index * 0.05 }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* User Activity Distribution */}
      <div className="card">
        <h2 className="text-2xl font-bold text-white mb-4">Phân bố hoạt động Users</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 glass rounded-xl">
            <p className="text-3xl font-bold text-white">{analytics.userActivity?.high || 0}</p>
            <p className="text-white/60 text-sm mt-1">High Activity</p>
            <p className="text-xs text-green-400">{(analytics.userActivity?.high / analytics.totalUsers * 100 || 0).toFixed(1)}%</p>
          </div>
          <div className="text-center p-4 glass rounded-xl">
            <p className="text-3xl font-bold text-white">{analytics.userActivity?.medium || 0}</p>
            <p className="text-white/60 text-sm mt-1">Medium Activity</p>
            <p className="text-xs text-yellow-400">{(analytics.userActivity?.medium / analytics.totalUsers * 100 || 0).toFixed(1)}%</p>
          </div>
          <div className="text-center p-4 glass rounded-xl">
            <p className="text-3xl font-bold text-white">{analytics.userActivity?.low || 0}</p>
            <p className="text-white/60 text-sm mt-1">Low Activity</p>
            <p className="text-xs text-red-400">{(analytics.userActivity?.low / analytics.totalUsers * 100 || 0).toFixed(1)}%</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalytics;

