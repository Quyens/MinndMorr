const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  response: {
    type: String,
    required: true,
    trim: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  emotion: {
    type: String,
    enum: ['positive', 'negative', 'neutral', 'mixed'],
    default: 'neutral'
  },
  sessionId: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Index để tối ưu truy vấn
chatMessageSchema.index({ userId: 1, timestamp: -1 });
chatMessageSchema.index({ sessionId: 1 });

// Virtual để tính thời gian trò chuyện
chatMessageSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diffInMinutes = Math.floor((now - this.timestamp) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'Vừa xong';
  if (diffInMinutes < 60) return `${diffInMinutes} phút trước`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} giờ trước`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays} ngày trước`;
});

// Method để lấy lịch sử chat của user
chatMessageSchema.statics.getUserChatHistory = function(userId, limit = 50) {
  return this.find({ userId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('userId', 'name email')
    .lean();
};

// Method để lấy thống kê chat
chatMessageSchema.statics.getChatStats = function(userId) {
  return this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalMessages: { $sum: 1 },
        positiveMessages: {
          $sum: { $cond: [{ $eq: ['$emotion', 'positive'] }, 1, 0] }
        },
        negativeMessages: {
          $sum: { $cond: [{ $eq: ['$emotion', 'negative'] }, 1, 0] }
        },
        lastChatDate: { $max: '$timestamp' }
      }
    }
  ]);
};

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
