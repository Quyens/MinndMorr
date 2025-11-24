import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminChats = () => {
  const [chats, setChats] = useState([]);
  const [filteredChats, setFilteredChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    userId: '',
    sessionId: '',
    emotion: '',
    search: ''
  });
  const [selectedChats, setSelectedChats] = useState([]);
  const [viewMode, setViewMode] = useState('list'); // list, compact

  useEffect(() => {
    loadChats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filters.userId, filters.sessionId, filters.emotion]);

  useEffect(() => {
    filterChats();
  }, [chats, filters.search]);

  const loadChats = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 50,
        ...(filters.userId && { userId: filters.userId }),
        ...(filters.sessionId && { sessionId: filters.sessionId }),
        ...(filters.emotion && { emotion: filters.emotion })
      };
      
      const response = await adminAPI.getAllChats(params);
      if (response.success) {
        setChats(response.data || []);
        setTotalPages(response.totalPages || 1);
      }
    } catch (error) {
      console.error('Load chats error:', error);
      toast.error('Không thể tải danh sách chats');
    } finally {
      setLoading(false);
    }
  };

  const filterChats = () => {
    let filtered = [...chats];

    // Search filter
    if (filters.search) {
      const term = filters.search.toLowerCase();
      filtered = filtered.filter(chat =>
        chat.message?.toLowerCase().includes(term) ||
        chat.response?.toLowerCase().includes(term) ||
        chat.userId?.email?.toLowerCase().includes(term)
      );
    }

    setFilteredChats(filtered);
  };

  const handleDeleteChat = async (chatId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa chat này?')) {
      return;
    }

    try {
      const response = await adminAPI.deleteChat(chatId);
      if (response.success) {
        toast.success('Đã xóa chat thành công');
        loadChats();
        setSelectedChats(selectedChats.filter(id => id !== chatId));
      }
    } catch (error) {
      console.error('Delete chat error:', error);
      toast.error('Không thể xóa chat');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedChats.length === 0) {
      toast.error('Vui lòng chọn ít nhất một chat');
      return;
    }

    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedChats.length} chat(s)?`)) {
      return;
    }

    try {
      const promises = selectedChats.map(id => adminAPI.deleteChat(id));
      await Promise.all(promises);
      toast.success(`Đã xóa ${selectedChats.length} chat(s) thành công`);
      setSelectedChats([]);
      loadChats();
    } catch (error) {
      console.error('Bulk delete error:', error);
      toast.error('Không thể xóa một số chats');
    }
  };

  const exportChats = () => {
    const data = filteredChats.map(chat => ({
      User: `${chat.userId?.firstName} ${chat.userId?.lastName}`,
      Email: chat.userId?.email,
      Message: chat.message,
      Response: chat.response,
      Emotion: chat.emotion || 'N/A',
      'Session ID': chat.sessionId,
      'Created At': new Date(chat.timestamp).toLocaleString('vi-VN')
    }));

    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).map(v => `"${v}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chats-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Đã xuất danh sách chats');
  };

  if (loading && chats.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-white/80">Đang tải chats...</p>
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
            💬 Quản lý Chats
          </h1>
          <p className="text-white/60">
            Tổng cộng: {filteredChats.length} chat(s) {selectedChats.length > 0 && `• Đã chọn: ${selectedChats.length}`}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 glass rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 rounded text-sm transition ${
                viewMode === 'list' ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              📋 List
            </button>
            <button
              onClick={() => setViewMode('compact')}
              className={`px-3 py-1 rounded text-sm transition ${
                viewMode === 'compact' ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              📊 Compact
            </button>
          </div>
          {selectedChats.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition"
            >
              🗑️ Xóa đã chọn ({selectedChats.length})
            </button>
          )}
          <button
            onClick={exportChats}
            className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
          >
            📥 Xuất CSV
          </button>
          <button
            onClick={loadChats}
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
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="w-full form-input"
              placeholder="Tìm trong message, response, email..."
            />
          </div>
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
              <option value="positive">Positive</option>
              <option value="negative">Negative</option>
              <option value="neutral">Neutral</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Chats List */}
      {viewMode === 'list' ? (
        <div className="space-y-4">
          {filteredChats.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-white/60">Không tìm thấy chat nào</p>
            </div>
          ) : (
            filteredChats.map((chat, index) => (
              <motion.div
                key={chat._id}
                className="card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                        {chat.userId?.firstName?.[0]}{chat.userId?.lastName?.[0]}
                      </div>
                      <div>
                        <p className="text-white font-medium">
                          {chat.userId?.firstName} {chat.userId?.lastName}
                        </p>
                        <p className="text-xs text-white/60">{chat.userId?.email}</p>
                      </div>
                      {chat.emotion && (
                        <span className={`px-2 py-1 rounded text-xs ${
                          chat.emotion === 'positive' ? 'bg-green-500/20 text-green-400' :
                          chat.emotion === 'negative' ? 'bg-red-500/20 text-red-400' :
                          'bg-gray-500/20 text-gray-400'
                        }`}>
                          {chat.emotion}
                        </span>
                      )}
                      <span className="text-xs text-white/40">Session: {chat.sessionId?.substring(0, 8)}...</span>
                    </div>
                    <div className="space-y-3">
                      <div className="p-4 glass rounded-xl border-l-4 border-blue-500">
                        <p className="text-xs text-blue-400 mb-2 font-medium">👤 User:</p>
                        <p className="text-white">{chat.message}</p>
                      </div>
                      <div className="p-4 glass rounded-xl border-l-4 border-green-500">
                        <p className="text-xs text-green-400 mb-2 font-medium">🤖 Bot:</p>
                        <p className="text-white/90">{chat.response}</p>
                      </div>
                    </div>
                    <p className="text-white/60 text-xs mt-3">
                      {new Date(chat.timestamp).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <div className="flex flex-col items-end space-y-2 ml-4">
                    <input
                      type="checkbox"
                      checked={selectedChats.includes(chat._id)}
                      onChange={() => {
                        if (selectedChats.includes(chat._id)) {
                          setSelectedChats(selectedChats.filter(id => id !== chat._id));
                        } else {
                          setSelectedChats([...selectedChats, chat._id]);
                        }
                      }}
                      className="rounded"
                    />
                    <button
                      onClick={() => handleDeleteChat(chat._id)}
                      className="px-3 py-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30 text-sm"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left p-3 text-white/80">
                    <input
                      type="checkbox"
                      checked={selectedChats.length === filteredChats.length && filteredChats.length > 0}
                      onChange={() => {
                        if (selectedChats.length === filteredChats.length) {
                          setSelectedChats([]);
                        } else {
                          setSelectedChats(filteredChats.map(c => c._id));
                        }
                      }}
                      className="rounded"
                    />
                  </th>
                  <th className="text-left p-3 text-white/80">User</th>
                  <th className="text-left p-3 text-white/80">Message</th>
                  <th className="text-left p-3 text-white/80">Response</th>
                  <th className="text-left p-3 text-white/80">Emotion</th>
                  <th className="text-left p-3 text-white/80">Time</th>
                  <th className="text-left p-3 text-white/80">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredChats.map((chat) => (
                  <motion.tr
                    key={chat._id}
                    className="border-b border-white/5 hover:bg-white/5"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedChats.includes(chat._id)}
                        onChange={() => {
                          if (selectedChats.includes(chat._id)) {
                            setSelectedChats(selectedChats.filter(id => id !== chat._id));
                          } else {
                            setSelectedChats([...selectedChats, chat._id]);
                          }
                        }}
                        className="rounded"
                      />
                    </td>
                    <td className="p-3">
                      <div className="text-white text-sm">
                        {chat.userId?.firstName} {chat.userId?.lastName}
                      </div>
                      <div className="text-xs text-white/60">{chat.userId?.email}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-white/90 text-sm max-w-xs truncate">{chat.message}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-white/80 text-sm max-w-xs truncate">{chat.response}</div>
                    </td>
                    <td className="p-3">
                      {chat.emotion && (
                        <span className={`px-2 py-1 rounded text-xs ${
                          chat.emotion === 'positive' ? 'bg-green-500/20 text-green-400' :
                          chat.emotion === 'negative' ? 'bg-red-500/20 text-red-400' :
                          'bg-gray-500/20 text-gray-400'
                        }`}>
                          {chat.emotion}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-white/60 text-xs">
                      {new Date(chat.timestamp).toLocaleString('vi-VN')}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleDeleteChat(chat._id)}
                        className="px-3 py-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30 text-sm"
                      >
                        🗑️
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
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
  );
};

export default AdminChats;
