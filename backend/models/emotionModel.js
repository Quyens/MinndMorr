const mongoose = require('mongoose');

const emotionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  emotion: {
    type: String,
    required: true,
    enum: ['happy', 'sad', 'angry', 'fearful', 'disgusted', 'surprised', 'neutral', 'excited', 'content']
  },
  confidence: {
    type: Number,
    required: true,
    min: 0,
    max: 1
  },
  source: {
    type: String,
    required: true,
    enum: ['face', 'voice', 'manual', 'journal']
  },
  faceData: {
    boundingBox: {
      x: Number,
      y: Number,
      width: Number,
      height: Number
    },
    landmarks: [{
      x: Number,
      y: Number
    }],
    expressions: {
      neutral: Number,
      happy: Number,
      sad: Number,
      angry: Number,
      fearful: Number,
      disgusted: Number,
      surprised: Number
    }
  },
  voiceData: {
    audioFile: String,
    duration: Number,
    pitch: Number,
    volume: Number,
    stressLevel: {
      type: Number,
      min: 0,
      max: 1
    },
    tone: {
      type: String,
      enum: ['calm', 'tense', 'excited', 'monotone', 'varied']
    }
  },
  context: {
    activity: String,
    location: String,
    timeOfDay: String,
    weather: String,
    socialContext: {
      type: String,
      enum: ['alone', 'with_friends', 'with_family', 'at_work', 'in_public']
    }
  },
  notes: {
    type: String,
    maxlength: 500
  },
  imageUrl: String,
  audioUrl: String,
  tags: [String],
  mood: {
    type: String,
    enum: ['very_positive', 'positive', 'neutral', 'negative', 'very_negative']
  },
  intensity: {
    type: Number,
    min: 1,
    max: 10,
    default: 5
  },
  triggers: [String],
  copingStrategies: [String],
  isPublic: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
emotionSchema.index({ userId: 1, createdAt: -1 });
emotionSchema.index({ emotion: 1, createdAt: -1 });
emotionSchema.index({ source: 1 });
emotionSchema.index({ createdAt: -1 });

// Virtual for date only (without time)
emotionSchema.virtual('date').get(function() {
  return this.createdAt.toISOString().split('T')[0];
});

// Virtual for time of day
emotionSchema.virtual('timeOfDay').get(function() {
  const hour = this.createdAt.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
});

// Static method to get emotion statistics
emotionSchema.statics.getEmotionStats = async function(userId, startDate, endDate) {
  const matchStage = {
    userId: new mongoose.Types.ObjectId(userId)
  };
  
  if (startDate && endDate) {
    matchStage.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }
  
  return await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$emotion',
        count: { $sum: 1 },
        avgConfidence: { $avg: '$confidence' },
        avgIntensity: { $avg: '$intensity' }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

// Static method to get daily emotion trends
emotionSchema.statics.getDailyTrends = async function(userId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return await this.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          emotion: '$emotion'
        },
        count: { $sum: 1 },
        avgConfidence: { $avg: '$confidence' }
      }
    },
    {
      $group: {
        _id: '$_id.date',
        emotions: {
          $push: {
            emotion: '$_id.emotion',
            count: '$count',
            avgConfidence: '$avgConfidence'
          }
        },
        totalCount: { $sum: '$count' }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

// Static method to get emotion patterns
emotionSchema.statics.getEmotionPatterns = async function(userId) {
  return await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: {
          hour: { $hour: '$createdAt' },
          dayOfWeek: { $dayOfWeek: '$createdAt' }
        },
        emotions: { $push: '$emotion' },
        count: { $sum: 1 }
      }
    },
    {
      $group: {
        _id: '$_id.hour',
        dayPatterns: {
          $push: {
            dayOfWeek: '$_id.dayOfWeek',
            emotions: '$emotions',
            count: '$count'
          }
        }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

module.exports = mongoose.model('Emotion', emotionSchema);
