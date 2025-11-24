import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminEmotions = () => {
  const [emotions, setEmotions] = useState([]);
  const [filteredEmotions, setFilteredEmotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    userId: '',
    emotion: '',
    source: '',
    dateFrom: '',
    dateTo: ''
  });
  const [selectedEmotions, setSelectedEmotions] = useState([]);

  useEffect(() => {
    loadEmotions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filters]);

  useEffect(() => {
    filterEmotions();
  }, [emotions, filters]);

  const loadEmotions = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 50,
        ...(filters.userId && { userId: filters.userId }),
        ...(filters.emotion && { emotion: filters.emotion }),
        ...(filters.source && { source: filters.source })
      };
      
      const response = await adminAPI.getAllEmotions(params);
      if (response.success) {
        setEmotions(response.data || []);
        setTotalPages(response.totalPages || 1);
      }
    } catch (error) {
      console.error('Load emotions error:', error);
      toast.error('Không thể tải danh sách emotions');
    } finally {
      setLoading(false);
    }
  };

  const filterEmotions = () => {
    let filtered = [...emotions];

    // Date filter
    if (filters.dateFrom) {
      filtered = filtered.filter(e => new Date(e.createdAt) >= new Date(filters.dateFrom));
    }
    if (filters.dateTo) {
      filtered = filtered.filter(e => new Date(e.createdAt) <= new Date(filters.dateTo));
    }

    setFilteredEmotions(filtered);
  };

  const handleDeleteEmotion = async (emotionId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa emotion này?')) {
      return;
    }

    try {
      const response = await adminAPI.deleteEmotion(emotionId);
      if (response.success) {
        toast.success('Đã xóa emotion thành công');
        loadEmotions();
        setSelectedEmotions(selectedEmotions.filter(id => id !== emotionId));
      }
    } catch (error) {
      console.error('Delete emotion error:', error);
      toast.error('Không thể xóa emotion');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedEmotions.length === 0) {
      toast.error('Vui lòng chọn ít nhất một emotion');
      return;
    }

    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedEmotions.length} emotion(s)?`)) {
      return;
    }

    try {
      const promises = selectedEmotions.map(id => adminAPI.deleteEmotion(id));
      await Promise.all(promises);
      toast.success(`Đã xóa ${selectedEmotions.length} emotion(s) thành công`);
      setSelectedEmotions([]);
      loadEmotions();
    } catch (error) {
      console.error('Bulk delete error:', error);
      toast.error('Không thể xóa một số emotions');
    }
  };

  const exportEmotions = () => {
    const data = filteredEmotions.map(emotion => ({
      User: `${emotion.userId?.firstName} ${emotion.userId?.lastName}`,
      Email: emotion.userId?.email,
      Emotion: emotion.emotion,
      Confidence: `${(emotion.confidence * 100).toFixed(1)}%`,
      Source: emotion.source,
      'Created At': new Date(emotion.createdAt).toLocaleString('vi-VN')
    }));

    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emotions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Đã xuất danh sách emotions');
  };

  const getEmotionColor = (emotion) => {
    const colors = {
      happy: 'from-yellow-400 to-orange-500',
      sad: 'from-blue-400 to-indigo-500',
      angry: 'from-red-400 to-pink-500',
      fearful: 'from-purple-400 to-pink-500',
      surprised: 'from-green-400 to-teal-500',
      disgusted: 'from-gray-400 to-gray-600',
      neutral: 'from-gray-300 to-gray-500'
    };
    return colors[emotion?.toLowerCase()] || 'from-gray-400 to-gray-600';
  };

  const getEmotionIcon = (emotion) => {
    const icons = {
      happy: '😊',
      sad: '😢',
      angry: '😠',
      fearful: '😨',
      surprised: '😲',
      disgusted: '🤢',
      neutral: '😐'
    };
    return icons[emotion?.toLowerCase()] || '😐';
  };

  if (loading && emotions.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-white/80">Đang tải emotions...</p>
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
            😊 Quản lý Emotions
          </h1>
          <p className="text-white/60">
            Tổng cộng: {filteredEmotions.length} emotion(s) {selectedEmotions.length > 0 && `• Đã chọn: ${selectedEmotions.length}`}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {selectedEmotions.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition"
            >
              🗑️ Xóa đã chọn ({selectedEmotions.length})
            </button>
          )}
          <button
            onClick={exportEmotions}
            className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
          >
            📥 Xuất CSV
          </button>
          <button
            onClick={loadEmotions}
            className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
          >
            🔄 Làm mới
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm text-white/80 mb-2">User ID</label>
            <input
              type="text"
              value={filters.userId}
              onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
              className="w-full form-input"
              placeholder="Filter by user ID"
            />
          </div>
          <div>
            <label className="block text-sm text-white/80 mb-2">Emotion</label>
            <select
              value={filters.emotion}
              onChange={(e) => setFilters({ ...filters, emotion: e.target.value })}
              className="w-full form-input"
            >
              <option value="">Tất cả</option>
              <option value="happy">Happy</option>
              <option value="sad">Sad</option>
              <option value="angry">Angry</option>
              <option value="fearful">Fearful</option>
              <option value="surprised">Surprised</option>
              <option value="disgusted">Disgusted</option>
              <option value="neutral">Neutral</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-white/80 mb-2">Source</label>
            <select
              value={filters.source}
              onChange={(e) => setFilters({ ...filters, source: e.target.value })}
              className="w-full form-input"
            >
              <option value="">Tất cả</option>
              <option value="camera">📷 Camera</option>
              <option value="voice">🎤 Voice</option>
              <option value="manual">✍️ Manual</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-white/80 mb-2">Từ ngày</label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
              className="w-full form-input"
            />
          </div>
          <div>
            <label className="block text-sm text-white/80 mb-2">Đến ngày</label>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
              className="w-full form-input"
            />
          </div>
        </div>
      </div>

      {/* Emotions Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left p-3 text-white/80">
                  <input
                    type="checkbox"
                    checked={selectedEmotions.length === filteredEmotions.length && filteredEmotions.length > 0}
                    onChange={() => {
                      if (selectedEmotions.length === filteredEmotions.length) {
                        setSelectedEmotions([]);
                      } else {
                        setSelectedEmotions(filteredEmotions.map(e => e._id));
                      }
                    }}
                    className="rounded"
                  />
                </th>
                <th className="text-left p-3 text-white/80">User</th>
                <th className="text-left p-3 text-white/80">Emotion</th>
                <th className="text-left p-3 text-white/80">Confidence</th>
                <th className="text-left p-3 text-white/80">Source</th>
                <th className="text-left p-3 text-white/80">Ngày tạo</th>
                <th className="text-left p-3 text-white/80">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmotions.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center p-8 text-white/60">
                    Không tìm thấy emotion nào
                  </td>
                </tr>
              ) : (
                filteredEmotions.map((emotion) => (
                  <motion.tr
                    key={emotion._id}
                    className="border-b border-white/5 hover:bg-white/5 transition"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedEmotions.includes(emotion._id)}
                        onChange={() => {
                          if (selectedEmotions.includes(emotion._id)) {
                            setSelectedEmotions(selectedEmotions.filter(id => id !== emotion._id));
                          } else {
                            setSelectedEmotions([...selectedEmotions, emotion._id]);
                          }
                        }}
                        className="rounded"
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                          {emotion.userId?.firstName?.[0]}{emotion.userId?.lastName?.[0]}
                        </div>
                        <div>
                          <p className="text-white text-sm">
                            {emotion.userId?.firstName} {emotion.userId?.lastName}
                          </p>
                          <p className="text-xs text-white/60">{emotion.userId?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-xl">{getEmotionIcon(emotion.emotion)}</span>
                        <span className={`capitalize text-white px-3 py-1 rounded-lg bg-gradient-to-r ${getEmotionColor(emotion.emotion)}`}>
                          {emotion.emotion}
                        </span>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center space-x-2">
                        <div className="w-20 bg-gray-700 rounded-full h-2">
                          <div
                            className={`bg-gradient-to-r ${getEmotionColor(emotion.emotion)} h-2 rounded-full`}
                            style={{ width: `${emotion.confidence * 100}%` }}
                          />
                        </div>
                        <span className="text-white/80 text-sm w-12">
                          {(emotion.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="text-white/60 text-sm capitalize flex items-center space-x-1">
                        {emotion.source === 'camera' && '📷'}
                        {emotion.source === 'voice' && '🎤'}
                        {emotion.source === 'manual' && '✍️'}
                        <span>{emotion.source}</span>
                      </span>
                    </td>
                    <td className="p-3 text-white/60 text-sm">
                      {new Date(emotion.createdAt).toLocaleDateString('vi-VN')}
                      <br />
                      <span className="text-xs">{new Date(emotion.createdAt).toLocaleTimeString('vi-VN')}</span>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleDeleteEmotion(emotion._id)}
                        className="px-3 py-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30 text-sm"
                      >
                        🗑️
                      </button>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 glass rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ← Trước
            </button>
            <span className="text-white/80">
              Trang {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 glass rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Sau →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminEmotions;
