import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useEmotion } from '../contexts/EmotionContext';
import toast from 'react-hot-toast';

const Journal = () => {
  const { emotions, createEmotion } = useEmotion();
  const [entries, setEntries] = useState([]);
  const [newEntry, setNewEntry] = useState({
    emotion: 'neutral',
    intensity: 5,
    notes: '',
    tags: '',
    mood: 'neutral'
  });
  const [isWriting, setIsWriting] = useState(false);

  useEffect(() => {
    // Convert emotions to journal entries
    const journalEntries = emotions
      .filter(emotion => emotion.source === 'journal' || emotion.notes)
      .map(emotion => ({
        id: emotion._id,
        emotion: emotion.emotion,
        intensity: emotion.intensity,
        notes: emotion.notes,
        tags: emotion.tags || [],
        mood: emotion.mood,
        createdAt: emotion.createdAt
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    setEntries(journalEntries);
  }, [emotions]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsWriting(true);

    try {
      const emotionData = {
        emotion: newEntry.emotion,
        confidence: 0.8, // Manual entry has high confidence
        source: 'journal',
        notes: newEntry.notes,
        tags: newEntry.tags.split(',').map(tag => tag.trim()).filter(tag => tag),
        mood: newEntry.mood,
        intensity: newEntry.intensity,
        context: {
          activity: 'journaling',
          timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                    new Date().getHours() < 18 ? 'afternoon' : 'evening'
        }
      };

      await createEmotion(emotionData);
      
      // Reset form
      setNewEntry({
        emotion: 'neutral',
        intensity: 5,
        notes: '',
        tags: '',
        mood: 'neutral'
      });
      
      toast.success('Đã lưu nhật ký cảm xúc!');
    } catch (error) {
      toast.error('Không thể lưu nhật ký');
    } finally {
      setIsWriting(false);
    }
  };

  const getEmotionEmoji = (emotion) => {
    const emojis = {
      happy: '😊',
      sad: '😢',
      angry: '😠',
      fearful: '😨',
      disgusted: '🤢',
      surprised: '😲',
      neutral: '😐',
      excited: '🤩',
      content: '😌'
    };
    return emojis[emotion] || '😐';
  };

  const getMoodColor = (mood) => {
    const colors = {
      very_positive: 'text-green-300 bg-green-500/20 border-green-400/50',
      positive: 'text-blue-300 bg-blue-500/20 border-blue-400/50',
      neutral: 'text-gray-300 bg-gray-500/20 border-gray-400/50',
      negative: 'text-orange-300 bg-orange-500/20 border-orange-400/50',
      very_negative: 'text-red-300 bg-red-500/20 border-red-400/50'
    };
    return colors[mood] || 'text-gray-300 bg-gray-500/20 border-gray-400/50';
  };

  const getMoodLabel = (mood) => {
    const labels = {
      very_positive: 'Rất tích cực',
      positive: 'Tích cực',
      neutral: 'Trung tính',
      negative: 'Tiêu cực',
      very_negative: 'Rất tiêu cực'
    };
    return labels[mood] || mood;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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
          📝 Nhật ký cảm xúc
        </h1>
        <p className="text-white/80">
          Ghi lại cảm xúc và suy nghĩ của bạn mỗi ngày
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* New Entry Form */}
        <div className="lg:col-span-1">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
          >
            <h2 className="text-xl font-semibold text-gradient mb-4">
              Ghi nhật ký mới
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="form-label">Cảm xúc hiện tại</label>
                <select
                  value={newEntry.emotion}
                  onChange={(e) => setNewEntry({ ...newEntry, emotion: e.target.value })}
                  className="form-input"
                  required
                >
                  <option value="happy">😊 Vui vẻ</option>
                  <option value="sad">😢 Buồn bã</option>
                  <option value="angry">😠 Tức giận</option>
                  <option value="fearful">😨 Sợ hãi</option>
                  <option value="disgusted">🤢 Ghê tởm</option>
                  <option value="surprised">😲 Ngạc nhiên</option>
                  <option value="neutral">😐 Trung tính</option>
                  <option value="excited">🤩 Hào hứng</option>
                  <option value="content">😌 Hài lòng</option>
                </select>
              </div>

              <div>
                <label className="form-label">
                  Cường độ cảm xúc: {newEntry.intensity}/10
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={newEntry.intensity}
                  onChange={(e) => setNewEntry({ ...newEntry, intensity: parseInt(e.target.value) })}
                  className="w-full"
                />
              </div>

              <div>
                <label className="form-label">Tâm trạng tổng thể</label>
                <select
                  value={newEntry.mood}
                  onChange={(e) => setNewEntry({ ...newEntry, mood: e.target.value })}
                  className="form-input"
                >
                  <option value="very_positive">Rất tích cực</option>
                  <option value="positive">Tích cực</option>
                  <option value="neutral">Trung tính</option>
                  <option value="negative">Tiêu cực</option>
                  <option value="very_negative">Rất tiêu cực</option>
                </select>
              </div>

              <div>
                <label className="form-label">Ghi chú</label>
                <textarea
                  value={newEntry.notes}
                  onChange={(e) => setNewEntry({ ...newEntry, notes: e.target.value })}
                  className="form-input"
                  rows="4"
                  placeholder="Hôm nay bạn cảm thấy thế nào? Điều gì đã xảy ra? Bạn có suy nghĩ gì?"
                />
              </div>

              <div>
                <label className="form-label">Tags (cách nhau bởi dấu phẩy)</label>
                <input
                  type="text"
                  value={newEntry.tags}
                  onChange={(e) => setNewEntry({ ...newEntry, tags: e.target.value })}
                  className="form-input"
                  placeholder="công việc, gia đình, bạn bè, sức khỏe..."
                />
              </div>

              <button
                type="submit"
                disabled={isWriting}
                className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isWriting ? 'Đang lưu...' : 'Lưu nhật ký'}
              </button>
            </form>
          </motion.div>
        </div>

        {/* Journal Entries */}
        <div className="lg:col-span-2">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <h2 className="text-xl font-semibold text-gradient mb-4">
              Nhật ký gần đây ({entries.length})
            </h2>

            {entries.length === 0 ? (
              <div className="text-center py-8 text-white/60">
                <div className="text-4xl mb-4">📝</div>
                <p className="text-white/80">Chưa có nhật ký nào</p>
                <p className="text-sm text-white/60">Hãy bắt đầu ghi lại cảm xúc của bạn!</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {entries.map((entry, index) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`p-4 rounded-lg border ${getMoodColor(entry.mood)}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{getEmotionEmoji(entry.emotion)}</span>
                      <div>
                        <h3 className="font-medium capitalize text-white">{entry.emotion}</h3>
                        <p className="text-sm text-white/60">
                          {formatDate(entry.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-white">
                        Cường độ: {entry.intensity}/10
                      </div>
                      <div className="text-xs text-white/60">
                        {getMoodLabel(entry.mood)}
                      </div>
                    </div>
                  </div>

                  {entry.notes && (
                    <div className="mb-3">
                      <p className="text-sm italic text-white/80">"{entry.notes}"</p>
                    </div>
                  )}

                    {entry.tags && entry.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {entry.tags.map((tag, tagIndex) => (
                          <span
                            key={tagIndex}
                            className="px-2 py-1 text-xs rounded-full bg-current bg-opacity-20"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Writing Tips */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card glass"
      >
        <h3 className="text-lg font-semibold text-gradient mb-4">💡 Mẹo viết nhật ký</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-white/80">
          <div>
            <h4 className="font-medium mb-2">Ghi lại cảm xúc:</h4>
            <ul className="space-y-1">
              <li>• Mô tả cảm xúc một cách chi tiết</li>
              <li>• Ghi lại những sự kiện quan trọng</li>
              <li>• Chia sẻ suy nghĩ và phản ứng</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-2">Lợi ích:</h4>
            <ul className="space-y-1">
              <li>• Hiểu rõ hơn về bản thân</li>
              <li>• Giảm stress và lo âu</li>
              <li>• Theo dõi tiến bộ tinh thần</li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Journal;
