const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['daily', 'weekly', 'monthly', 'custom']
  },
  dateRange: {
    from: {
      type: Date,
      required: true
    },
    to: {
      type: Date,
      required: true
    }
  },
  stats: {
    users: {
      total: { type: Number, default: 0 },
      new: { type: Number, default: 0 },
      active: { type: Number, default: 0 }
    },
    emotions: {
      total: { type: Number, default: 0 },
      byType: {
        happy: { type: Number, default: 0 },
        sad: { type: Number, default: 0 },
        angry: { type: Number, default: 0 },
        fearful: { type: Number, default: 0 },
        disgusted: { type: Number, default: 0 },
        surprised: { type: Number, default: 0 },
        neutral: { type: Number, default: 0 },
        excited: { type: Number, default: 0 },
        content: { type: Number, default: 0 }
      },
      bySource: {
        face: { type: Number, default: 0 },
        voice: { type: Number, default: 0 },
        manual: { type: Number, default: 0 },
        journal: { type: Number, default: 0 }
      },
      avgConfidence: { type: Number, default: 0 }
    },
    chats: {
      total: { type: Number, default: 0 },
      sessions: { type: Number, default: 0 },
      avgMessagesPerSession: { type: Number, default: 0 }
    },
    system: {
      avgHappinessIndex: { type: Number, default: 0 },
      peakHours: [{
        hour: Number,
        count: Number
      }]
    }
  },
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  fileUrl: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Indexes
reportSchema.index({ 'dateRange.from': -1, 'dateRange.to': -1 });
reportSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);

