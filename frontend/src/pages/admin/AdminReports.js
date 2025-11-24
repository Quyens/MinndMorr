import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reportType, setReportType] = useState('daily');
  const [selectedReport, setSelectedReport] = useState(null);
  const [dateRange, setDateRange] = useState({
    from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getReports();
      if (response.success) {
        setReports(response.data || []);
      }
    } catch (error) {
      console.error('Load reports error:', error);
      toast.error('Không thể tải báo cáo');
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async () => {
    try {
      setGenerating(true);
      const response = await adminAPI.generateReport({
        type: reportType,
        dateRange
      });
      if (response.success) {
        toast.success('Đã tạo báo cáo thành công');
        loadReports();
      }
    } catch (error) {
      console.error('Generate report error:', error);
      toast.error('Không thể tạo báo cáo');
    } finally {
      setGenerating(false);
    }
  };

  const downloadReport = (report) => {
    // Generate CSV content
    const csvContent = generateCSV(report);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `report-${report._id}-${new Date(report.createdAt).toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Đã tải xuống báo cáo');
  };

  const generateCSV = (report) => {
    const lines = [];
    lines.push('BÁO CÁO HỆ THỐNG MINDMIRROR');
    lines.push(`Loại: ${report.type === 'daily' ? 'Hàng ngày' : report.type === 'weekly' ? 'Hàng tuần' : report.type === 'monthly' ? 'Hàng tháng' : 'Tùy chỉnh'}`);
    lines.push(`Từ: ${new Date(report.dateRange.from).toLocaleDateString('vi-VN')}`);
    lines.push(`Đến: ${new Date(report.dateRange.to).toLocaleDateString('vi-VN')}`);
    lines.push(`Ngày tạo: ${new Date(report.createdAt).toLocaleString('vi-VN')}`);
    lines.push('');
    lines.push('THỐNG KÊ NGƯỜI DÙNG');
    lines.push(`Tổng số: ${report.stats?.users?.total || 0}`);
    lines.push(`Người dùng mới: ${report.stats?.users?.new || 0}`);
    lines.push(`Người dùng hoạt động: ${report.stats?.users?.active || 0}`);
    lines.push('');
    lines.push('THỐNG KÊ CẢM XÚC');
    lines.push(`Tổng số: ${report.stats?.emotions?.total || 0}`);
    lines.push(`Độ tin cậy trung bình: ${report.stats?.emotions?.avgConfidence || 0}%`);
    lines.push('');
    lines.push('Phân loại theo loại cảm xúc:');
    Object.entries(report.stats?.emotions?.byType || {}).forEach(([emotion, count]) => {
      lines.push(`${emotion}: ${count}`);
    });
    lines.push('');
    lines.push('Phân loại theo nguồn:');
    Object.entries(report.stats?.emotions?.bySource || {}).forEach(([source, count]) => {
      lines.push(`${source}: ${count}`);
    });
    lines.push('');
    lines.push('THỐNG KÊ CHAT');
    lines.push(`Tổng số tin nhắn: ${report.stats?.chats?.total || 0}`);
    lines.push(`Số phiên chat: ${report.stats?.chats?.sessions || 0}`);
    lines.push(`Trung bình tin nhắn/phiên: ${report.stats?.chats?.avgMessagesPerSession || 0}`);
    lines.push('');
    lines.push('THỐNG KÊ HỆ THỐNG');
    lines.push(`Chỉ số hạnh phúc trung bình: ${report.stats?.system?.avgHappinessIndex || 0}`);
    lines.push('');
    lines.push('Giờ cao điểm:');
    (report.stats?.system?.peakHours || []).forEach(hour => {
      lines.push(`Giờ ${hour.hour}:00 - ${hour.count} cảm xúc`);
    });
    return lines.join('\n');
  };

  if (loading && reports.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-white/80">Đang tải báo cáo...</p>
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
            📊 Báo cáo
          </h1>
          <p className="text-white/60">Tạo và quản lý báo cáo hệ thống</p>
        </div>
        <button
          onClick={loadReports}
          className="px-4 py-2 glass rounded-lg text-white hover:bg-white/10 transition"
        >
          🔄 Làm mới
        </button>
      </div>

      {/* Generate Report */}
      <div className="card">
        <h2 className="text-2xl font-bold text-white mb-4">Tạo báo cáo mới</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-white/80 mb-2">Loại báo cáo</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full form-input"
            >
              <option value="daily">Hàng ngày</option>
              <option value="weekly">Hàng tuần</option>
              <option value="monthly">Hàng tháng</option>
              <option value="custom">Tùy chỉnh</option>
            </select>
          </div>
          <div>
            <label className="block text-white/80 mb-2">Từ ngày</label>
            <input
              type="date"
              value={dateRange.from}
              onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
              className="w-full form-input"
            />
          </div>
          <div>
            <label className="block text-white/80 mb-2">Đến ngày</label>
            <input
              type="date"
              value={dateRange.to}
              onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
              className="w-full form-input"
            />
          </div>
        </div>
        <button
          onClick={generateReport}
          disabled={generating}
          className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg text-white font-medium hover:from-blue-600 hover:to-purple-600 transition disabled:opacity-50"
        >
          {generating ? 'Đang tạo...' : '📄 Tạo báo cáo'}
        </button>
      </div>

      {/* Reports List */}
      <div className="card">
        <h2 className="text-2xl font-bold text-white mb-4">Báo cáo đã tạo</h2>
        {reports.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-white/60">Chưa có báo cáo nào</p>
            <p className="text-white/40 text-sm mt-2">Tạo báo cáo đầu tiên của bạn ở trên</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((report, index) => (
              <motion.div
                key={report._id || index}
                className="p-4 glass rounded-xl border border-white/10 hover:border-white/20 transition"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className="text-2xl">
                        {report.type === 'daily' ? '📅' :
                         report.type === 'weekly' ? '📆' :
                         report.type === 'monthly' ? '🗓️' : '📄'}
                      </span>
                      <div>
                        <h3 className="text-white font-medium">
                          Báo cáo {report.type === 'daily' ? 'hàng ngày' :
                                   report.type === 'weekly' ? 'hàng tuần' :
                                   report.type === 'monthly' ? 'hàng tháng' : 'tùy chỉnh'}
                        </h3>
                        <p className="text-sm text-white/60">
                          {new Date(report.dateRange?.from).toLocaleDateString('vi-VN')} - {new Date(report.dateRange?.to).toLocaleDateString('vi-VN')}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-4 mt-3">
                      <div>
                        <p className="text-xs text-white/60">Tổng Users</p>
                        <p className="text-white font-medium">{report.stats?.users?.total || 0}</p>
                        <p className="text-xs text-green-400">+{report.stats?.users?.new || 0} mới</p>
                      </div>
                      <div>
                        <p className="text-xs text-white/60">Cảm xúc</p>
                        <p className="text-white font-medium">{report.stats?.emotions?.total || 0}</p>
                        <p className="text-xs text-blue-400">{report.stats?.emotions?.avgConfidence || 0}% TB</p>
                      </div>
                      <div>
                        <p className="text-xs text-white/60">Chats</p>
                        <p className="text-white font-medium">{report.stats?.chats?.total || 0}</p>
                        <p className="text-xs text-purple-400">{report.stats?.chats?.sessions || 0} phiên</p>
                      </div>
                      <div>
                        <p className="text-xs text-white/60">Happiness Index</p>
                        <p className="text-white font-medium">{report.stats?.system?.avgHappinessIndex || 0}</p>
                        <p className="text-xs text-yellow-400">Trung bình</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <span className="text-xs text-white/60">
                      {new Date(report.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                    <button
                      onClick={() => setSelectedReport(report)}
                      className="px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg hover:bg-purple-500/30 transition"
                    >
                      👁️ Xem chi tiết
                    </button>
                    <button
                      onClick={() => downloadReport(report)}
                      className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition"
                    >
                      📥 Tải CSV
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Report Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Chi tiết báo cáo</h2>
              <button
                onClick={() => setSelectedReport(null)}
                className="text-white/60 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              {/* Users Stats */}
              <div className="glass rounded-xl p-4">
                <h3 className="text-xl font-bold text-white mb-4">👥 Người dùng</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-white/60">Tổng số</p>
                    <p className="text-2xl font-bold text-white">{selectedReport.stats?.users?.total || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white/60">Người dùng mới</p>
                    <p className="text-2xl font-bold text-green-400">+{selectedReport.stats?.users?.new || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white/60">Hoạt động</p>
                    <p className="text-2xl font-bold text-blue-400">{selectedReport.stats?.users?.active || 0}</p>
                  </div>
                </div>
              </div>

              {/* Emotions Stats */}
              <div className="glass rounded-xl p-4">
                <h3 className="text-xl font-bold text-white mb-4">😊 Cảm xúc</h3>
                <div className="mb-4">
                  <p className="text-sm text-white/60">Tổng số: <span className="text-white font-medium">{selectedReport.stats?.emotions?.total || 0}</span></p>
                  <p className="text-sm text-white/60">Độ tin cậy trung bình: <span className="text-white font-medium">{selectedReport.stats?.emotions?.avgConfidence || 0}%</span></p>
                </div>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-white/60 mb-2">Theo loại cảm xúc</p>
                    <div className="space-y-1">
                      {Object.entries(selectedReport.stats?.emotions?.byType || {}).map(([emotion, count]) => (
                        <div key={emotion} className="flex justify-between text-sm">
                          <span className="text-white/80 capitalize">{emotion}:</span>
                          <span className="text-white font-medium">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-white/60 mb-2">Theo nguồn</p>
                    <div className="space-y-1">
                      {Object.entries(selectedReport.stats?.emotions?.bySource || {}).map(([source, count]) => (
                        <div key={source} className="flex justify-between text-sm">
                          <span className="text-white/80 capitalize">{source}:</span>
                          <span className="text-white font-medium">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Chat Stats */}
              <div className="glass rounded-xl p-4">
                <h3 className="text-xl font-bold text-white mb-4">💬 Chat</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-white/60">Tổng tin nhắn</p>
                    <p className="text-2xl font-bold text-white">{selectedReport.stats?.chats?.total || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white/60">Số phiên</p>
                    <p className="text-2xl font-bold text-purple-400">{selectedReport.stats?.chats?.sessions || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white/60">TB tin nhắn/phiên</p>
                    <p className="text-2xl font-bold text-blue-400">{selectedReport.stats?.chats?.avgMessagesPerSession || 0}</p>
                  </div>
                </div>
              </div>

              {/* System Stats */}
              <div className="glass rounded-xl p-4">
                <h3 className="text-xl font-bold text-white mb-4">📊 Hệ thống</h3>
                <div className="mb-4">
                  <p className="text-sm text-white/60">Chỉ số hạnh phúc trung bình: <span className="text-white font-medium text-xl">{selectedReport.stats?.system?.avgHappinessIndex || 0}</span></p>
                </div>
                {(selectedReport.stats?.system?.peakHours || []).length > 0 && (
                  <div>
                    <p className="text-xs text-white/60 mb-2">Giờ cao điểm (Top 5)</p>
                    <div className="space-y-1">
                      {selectedReport.stats.system.peakHours.map((hour, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-white/80">Giờ {hour.hour}:00</span>
                          <span className="text-white font-medium">{hour.count} cảm xúc</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default AdminReports;

