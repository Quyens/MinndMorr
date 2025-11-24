const User = require('../models/userModel');
const Emotion = require('../models/emotionModel');
const ChatMessage = require('../models/chatModel');
const Settings = require('../models/settingsModel');
const mongoose = require('mongoose');

// @desc    Get admin dashboard stats
// @route   GET /api/admin/stats
// @access  Private/Admin
const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.setHours(0, 0, 0, 0));
    const last7Days = new Date(now.setDate(now.getDate() - 7));
    const last30Days = new Date(now.setDate(now.getDate() - 30));

    // Total users
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const newUsersToday = await User.countDocuments({ createdAt: { $gte: today } });
    const newUsersLast7Days = await User.countDocuments({ createdAt: { $gte: last7Days } });
    const newUsersLast30Days = await User.countDocuments({ createdAt: { $gte: last30Days } });

    // Total emotions
    const totalEmotions = await Emotion.countDocuments();
    const emotionsToday = await Emotion.countDocuments({ createdAt: { $gte: today } });
    const emotionsLast7Days = await Emotion.countDocuments({ createdAt: { $gte: last7Days } });
    const emotionsLast30Days = await Emotion.countDocuments({ createdAt: { $gte: last30Days } });

    // Emotion distribution
    const emotionDistribution = await Emotion.aggregate([
      {
        $group: {
          _id: '$emotion',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    // Source distribution
    const sourceDistribution = await Emotion.aggregate([
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    // Total chat messages
    const totalChats = await ChatMessage.countDocuments();
    const chatsToday = await ChatMessage.countDocuments({ createdAt: { $gte: today } });
    const chatsLast7Days = await ChatMessage.countDocuments({ createdAt: { $gte: last7Days } });

    // User activity (users with emotions in last 7 days)
    const activeUsersLast7Days = await Emotion.distinct('userId', {
      createdAt: { $gte: last7Days }
    });

    // Average happiness index
    const avgHappinessIndex = await User.aggregate([
      {
        $match: { happinessIndex: { $exists: true, $ne: null } }
      },
      {
        $group: {
          _id: null,
          avg: { $avg: '$happinessIndex' }
        }
      }
    ]);

    // Recent activities
    const recentEmotions = await Emotion.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('userId', 'firstName lastName email')
      .select('emotion confidence source createdAt userId');

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select('firstName lastName email createdAt role isActive');

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
          newToday: newUsersToday,
          newLast7Days: newUsersLast7Days,
          newLast30Days: newUsersLast30Days,
          activeLast7Days: activeUsersLast7Days.length
        },
        emotions: {
          total: totalEmotions,
          today: emotionsToday,
          last7Days: emotionsLast7Days,
          last30Days: emotionsLast30Days,
          distribution: emotionDistribution,
          sourceDistribution: sourceDistribution
        },
        chats: {
          total: totalChats,
          today: chatsToday,
          last7Days: chatsLast7Days
        },
        happiness: {
          average: avgHappinessIndex[0]?.avg || 0
        },
        recent: {
          emotions: recentEmotions,
          users: recentUsers
        }
      }
    });
  } catch (error) {
    console.error('Get admin dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get all chat messages (Admin)
// @route   GET /api/admin/chats
// @access  Private/Admin
const getAllChats = async (req, res) => {
  try {
    const { page = 1, limit = 50, userId, sessionId, emotion } = req.query;
    
    const query = {};
    if (userId) query.userId = userId;
    if (sessionId) query.sessionId = sessionId;
    if (emotion) query.emotion = emotion;

    const chats = await ChatMessage.find(query)
      .sort({ timestamp: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('userId', 'firstName lastName email')
      .lean();

    const total = await ChatMessage.countDocuments(query);

    res.json({
      success: true,
      count: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: chats
    });
  } catch (error) {
    console.error('Get all chats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Delete chat message (Admin)
// @route   DELETE /api/admin/chats/:id
// @access  Private/Admin
const deleteChat = async (req, res) => {
  try {
    const chat = await ChatMessage.findById(req.params.id);
    
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat message not found'
      });
    }

    await ChatMessage.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Chat message deleted successfully'
    });
  } catch (error) {
    console.error('Delete chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Delete emotion (Admin)
// @route   DELETE /api/admin/emotions/:id
// @access  Private/Admin
const deleteEmotion = async (req, res) => {
  try {
    const emotion = await Emotion.findById(req.params.id);
    
    if (!emotion) {
      return res.status(404).json({
        success: false,
        message: 'Emotion not found'
      });
    }

    await Emotion.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Emotion deleted successfully'
    });
  } catch (error) {
    console.error('Delete emotion error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user statistics (Admin)
// @route   GET /api/admin/users/:id/stats
// @access  Private/Admin
const getUserStats = async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // User emotions stats
    const emotionStats = await Emotion.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$emotion',
          count: { $sum: 1 },
          avgConfidence: { $avg: '$confidence' }
        }
      }
    ]);

    // Total emotions
    const totalEmotions = await Emotion.countDocuments({ userId });

    // Chat stats
    const chatStats = await ChatMessage.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          totalMessages: { $sum: 1 },
          lastChatDate: { $max: '$timestamp' }
        }
      }
    ]);

    // Recent emotions
    const recentEmotions = await Emotion.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('emotion confidence source createdAt');

    res.json({
      success: true,
      data: {
        user,
        emotions: {
          total: totalEmotions,
          distribution: emotionStats,
          recent: recentEmotions
        },
        chats: chatStats[0] || {
          totalMessages: 0,
          lastChatDate: null
        }
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get analytics data
// @route   GET /api/admin/analytics
// @access  Private/Admin
const getAnalytics = async (req, res) => {
  try {
    const { timeRange = '30d' } = req.query;
    
    let startDate;
    switch (timeRange) {
      case '7d': {
        const date = new Date();
        date.setDate(date.getDate() - 7);
        startDate = date;
        break;
      }
      case '30d': {
        const date = new Date();
        date.setDate(date.getDate() - 30);
        startDate = date;
        break;
      }
      case '90d': {
        const date = new Date();
        date.setDate(date.getDate() - 90);
        startDate = date;
        break;
      }
      default:
        startDate = new Date(0);
    }

    // User growth
    const totalUsers = await User.countDocuments();
    const previousPeriodUsers = await User.countDocuments({
      createdAt: { $lt: startDate }
    });
    const newUsers = await User.countDocuments({
      createdAt: { $gte: startDate }
    });
    const userGrowthPercentage = previousPeriodUsers > 0 
      ? ((newUsers / previousPeriodUsers) * 100).toFixed(1)
      : newUsers > 0 ? 100 : 0;

    // Emotion growth
    const totalEmotions = await Emotion.countDocuments();
    const previousPeriodEmotions = await Emotion.countDocuments({
      createdAt: { $lt: startDate }
    });
    const newEmotions = await Emotion.countDocuments({
      createdAt: { $gte: startDate }
    });
    const emotionGrowthPercentage = previousPeriodEmotions > 0
      ? ((newEmotions / previousPeriodEmotions) * 100).toFixed(1)
      : newEmotions > 0 ? 100 : 0;

    // Chat growth
    const totalChats = await ChatMessage.countDocuments();
    const previousPeriodChats = await ChatMessage.countDocuments({
      timestamp: { $lt: startDate }
    });
    const newChats = await ChatMessage.countDocuments({
      timestamp: { $gte: startDate }
    });
    const chatGrowthPercentage = previousPeriodChats > 0
      ? ((newChats / previousPeriodChats) * 100).toFixed(1)
      : newChats > 0 ? 100 : 0;

    // Emotion trends by date
    const emotionTrends = await Emotion.aggregate([
      {
        $match: { createdAt: { $gte: startDate } }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          date: '$_id',
          count: 1,
          _id: 0
        }
      },
      { $sort: { date: 1 } }
    ]);

    // User trends by date
    const userTrends = await User.aggregate([
      {
        $match: { createdAt: { $gte: startDate } }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          date: '$_id',
          count: 1,
          _id: 0
        }
      },
      { $sort: { date: 1 } }
    ]);

    // Chat trends by date
    const chatTrends = await ChatMessage.aggregate([
      {
        $match: { timestamp: { $gte: startDate } }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          date: '$_id',
          count: 1,
          _id: 0
        }
      },
      { $sort: { date: 1 } }
    ]);

    // Top emotions
    const topEmotions = await Emotion.aggregate([
      {
        $group: {
          _id: '$emotion',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 7 }
    ]);

    // Peak hours
    const peakHours = await Emotion.aggregate([
      {
        $group: {
          _id: { $hour: '$createdAt' },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          hour: '$_id',
          count: 1,
          _id: 0
        }
      },
      { $sort: { count: -1 } },
      { $limit: 8 }
    ]);

    // User activity distribution
    const userActivityStats = await Emotion.aggregate([
      {
        $group: {
          _id: '$userId',
          emotionCount: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: null,
          high: { $sum: { $cond: [{ $gte: ['$emotionCount', 20] }, 1, 0] } },
          medium: { $sum: { $cond: [{ $and: [{ $gte: ['$emotionCount', 5] }, { $lt: ['$emotionCount', 20] }] }, 1, 0] } },
          low: { $sum: { $cond: [{ $lt: ['$emotionCount', 5] }, 1, 0] } }
        }
      }
    ]);

    const activeUsers = await User.countDocuments({ isActive: true });
    const engagementRate = totalUsers > 0 ? ((activeUsers / totalUsers) * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: {
        userGrowth: {
          percentage: parseFloat(userGrowthPercentage),
          new: newUsers
        },
        emotionGrowth: {
          percentage: parseFloat(emotionGrowthPercentage),
          new: newEmotions
        },
        chatGrowth: {
          percentage: parseFloat(chatGrowthPercentage),
          new: newChats
        },
        engagementRate: parseFloat(engagementRate),
        emotionTrends,
        userTrends,
        chatTrends,
        topEmotions: topEmotions.map(e => ({ emotion: e._id, count: e.count })),
        peakHours: peakHours.map(h => ({ hour: h.hour, count: h.count })),
        userActivity: userActivityStats[0] || { high: 0, medium: 0, low: 0 },
        totalUsers,
        totalEmotions
      }
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get system health
// @route   GET /api/admin/system-health
// @access  Private/Admin
const getSystemHealth = async (req, res) => {
  try {
    // Check database connection
    const dbStatus = mongoose.connection.readyState === 1 ? 'healthy' : 'error';
    const dbConnected = dbStatus === 'healthy';
    
    // Get database stats
    const collections = await mongoose.connection.db.listCollections().toArray();
    
    // Check OpenRouter API key from database
    const { getApiKeys } = require('../utils/apiKeys');
    const apiKeys = await getApiKeys();
    const openRouterConfigured = !!apiKeys.openRouterApiKey;
    const openRouterStatus = openRouterConfigured ? 'healthy' : 'warning';

    // Memory usage (Node.js)
    const memUsage = process.memoryUsage();
    const memUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
    const memTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);
    const memUsagePercent = Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100);
    const memStatus = memUsagePercent < 70 ? 'healthy' : memUsagePercent < 90 ? 'warning' : 'error';

    // CPU usage (simplified - in production, use os.loadavg())
    const cpuUsage = process.cpuUsage();
    const cpuStatus = 'healthy'; // Simplified

    // Overall status
    let overallStatus = 'healthy';
    if (dbStatus === 'error' || memStatus === 'error') {
      overallStatus = 'error';
    } else if (dbStatus === 'warning' || memStatus === 'warning' || openRouterStatus === 'warning') {
      overallStatus = 'warning';
    }

    res.json({
      success: true,
      data: {
        overallStatus,
        lastChecked: new Date(),
        database: {
          status: dbStatus,
          connected: dbConnected,
          responseTime: 0, // Could measure actual query time
          collections: collections.length
        },
        api: {
          status: 'healthy',
          uptime: `${Math.round(process.uptime() / 3600)}h`,
          requestsPerMinute: 0 // Would need to track this
        },
        openRouter: {
          status: openRouterStatus,
          apiKeyConfigured: openRouterConfigured,
          model: apiKeys.openRouterModel || 'N/A',
          requestsToday: 0 // Would need to track this
        },
        memory: {
          status: memStatus,
          used: memUsedMB,
          total: memTotalMB,
          usagePercent: memUsagePercent
        },
        cpu: {
          status: cpuStatus,
          usagePercent: 0 // Would need os.loadavg() for real CPU usage
        },
        disk: {
          status: 'healthy',
          used: 0,
          total: 0,
          usagePercent: 0
        },
        recentErrors: [] // Would track errors in production
      }
    });
  } catch (error) {
    console.error('Get system health error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Generate report
// @route   POST /api/admin/reports
// @access  Private/Admin
const generateReport = async (req, res) => {
  try {
    const Report = require('../models/reportModel');
    const { type, dateRange } = req.body;
    
    const from = new Date(dateRange.from);
    const to = new Date(dateRange.to);
    to.setHours(23, 59, 59, 999);

    // Get user stats
    const totalUsers = await User.countDocuments();
    const newUsers = await User.countDocuments({
      createdAt: { $gte: from, $lte: to }
    });
    const activeUsers = await User.countDocuments({
      lastActive: { $gte: from, $lte: to }
    });

    // Get emotion stats
    const totalEmotions = await Emotion.countDocuments({
      createdAt: { $gte: from, $lte: to }
    });
    
    const emotionsByType = await Emotion.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: '$emotion', count: { $sum: 1 } } }
    ]);
    
    const emotionsBySource = await Emotion.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: '$source', count: { $sum: 1 } } }
    ]);
    
    const avgConfidence = await Emotion.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: null, avg: { $avg: '$confidence' } } }
    ]);

    // Get chat stats
    const totalChats = await ChatMessage.countDocuments({
      timestamp: { $gte: from, $lte: to }
    });
    
    const uniqueSessions = await ChatMessage.distinct('sessionId', {
      timestamp: { $gte: from, $lte: to }
    });
    
    const avgMessagesPerSession = uniqueSessions.length > 0 
      ? (totalChats / uniqueSessions.length).toFixed(2) 
      : 0;

    // Get system stats
    const avgHappiness = await User.aggregate([
      { $group: { _id: null, avg: { $avg: '$happinessIndex' } } }
    ]);

    // Get peak hours (emotions by hour)
    const peakHours = await Emotion.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      {
        $group: {
          _id: { $hour: '$createdAt' },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $project: {
          hour: '$_id',
          count: 1,
          _id: 0
        }
      }
    ]);

    // Build stats object
    const emotionByType = {};
    emotionsByType.forEach(item => {
      emotionByType[item._id] = item.count;
    });

    const emotionBySource = {};
    emotionsBySource.forEach(item => {
      emotionBySource[item._id] = item.count;
    });

    // Create and save report
    const report = await Report.create({
      type,
      dateRange: { from, to },
      stats: {
        users: {
          total: totalUsers,
          new: newUsers,
          active: activeUsers
        },
        emotions: {
          total: totalEmotions,
          byType: {
            happy: emotionByType.happy || 0,
            sad: emotionByType.sad || 0,
            angry: emotionByType.angry || 0,
            fearful: emotionByType.fearful || 0,
            disgusted: emotionByType.disgusted || 0,
            surprised: emotionByType.surprised || 0,
            neutral: emotionByType.neutral || 0,
            excited: emotionByType.excited || 0,
            content: emotionByType.content || 0
          },
          bySource: {
            face: emotionBySource.face || 0,
            voice: emotionBySource.voice || 0,
            manual: emotionBySource.manual || 0,
            journal: emotionBySource.journal || 0
          },
          avgConfidence: avgConfidence[0]?.avg ? (avgConfidence[0].avg * 100).toFixed(2) : 0
        },
        chats: {
          total: totalChats,
          sessions: uniqueSessions.length,
          avgMessagesPerSession: parseFloat(avgMessagesPerSession)
        },
        system: {
          avgHappinessIndex: avgHappiness[0]?.avg ? Math.round(avgHappiness[0].avg) : 0,
          peakHours: peakHours
        }
      },
      generatedBy: req.user.id
    });

    res.json({
      success: true,
      message: 'Báo cáo đã được tạo thành công',
      data: report
    });
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo báo cáo',
      error: error.message
    });
  }
};

// @desc    Get all reports
// @route   GET /api/admin/reports
// @access  Private/Admin
const getReports = async (req, res) => {
  try {
    const Report = require('../models/reportModel');
    const { type, limit = 50, page = 1 } = req.query;
    
    const query = {};
    if (type) {
      query.type = type;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const reports = await Report.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate('generatedBy', 'username email')
      .lean();
    
    const total = await Report.countDocuments(query);

    res.json({
      success: true,
      data: reports,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi tải báo cáo',
      error: error.message
    });
  }
};

// @desc    Get system settings
// @route   GET /api/admin/settings
// @access  Private/Admin
const getSettings = async (req, res) => {
  try {
    const { decrypt } = require('../utils/encryption');
    const settings = await Settings.findOne().select('+api.openRouterApiKey +api.youtubeApiKey +api.spotifyClientId +api.spotifyClientSecret');
    
    if (!settings) {
      // Create default settings
      const defaultSettings = await Settings.create({});
      return res.json({
        success: true,
        data: defaultSettings.toObject()
      });
    }
    
    const settingsObj = settings.toObject();
    
    // Giải mã API keys để kiểm tra và mask
    const decryptedOpenRouterKey = settingsObj.api?.openRouterApiKey ? decrypt(settingsObj.api.openRouterApiKey) : '';
    const decryptedYoutubeKey = settingsObj.api?.youtubeApiKey ? decrypt(settingsObj.api.youtubeApiKey) : '';
    const decryptedSpotifyId = settingsObj.api?.spotifyClientId ? decrypt(settingsObj.api.spotifyClientId) : '';
    const decryptedSpotifySecret = settingsObj.api?.spotifyClientSecret ? decrypt(settingsObj.api.spotifyClientSecret) : '';
    
    // Check if API keys are configured
    settingsObj.api.openRouterApiKeyConfigured = !!decryptedOpenRouterKey;
    settingsObj.api.youtubeApiKeyConfigured = !!decryptedYoutubeKey;
    settingsObj.api.spotifyApiKeyConfigured = !!(decryptedSpotifyId && decryptedSpotifySecret);
    
    // Mask API keys for display (show only last 4 characters)
    const maskKey = (key) => {
      if (!key || key.length < 4) return '';
      return '••••••••' + key.slice(-4);
    };
    
    // Chỉ hiển thị keys từ database (đã được giải mã)
    settingsObj.api.openRouterApiKey = decryptedOpenRouterKey ? maskKey(decryptedOpenRouterKey) : '';
    settingsObj.api.youtubeApiKey = decryptedYoutubeKey ? maskKey(decryptedYoutubeKey) : '';
    settingsObj.api.spotifyClientId = decryptedSpotifyId ? maskKey(decryptedSpotifyId) : '';
    settingsObj.api.spotifyClientSecret = decryptedSpotifySecret ? maskKey(decryptedSpotifySecret) : '';
    
    // Không merge từ .env nữa - tất cả phải lưu trong database
    
    // Giải mã SMTP password để mask
    const decryptedSmtpPass = settingsObj.email?.smtpPass ? decrypt(settingsObj.email.smtpPass) : '';
    settingsObj.email.smtpPass = decryptedSmtpPass ? maskKey(decryptedSmtpPass) : '';
    settingsObj.email.smtpPassConfigured = !!decryptedSmtpPass;
    
    res.json({
      success: true,
      data: settingsObj
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Update system settings
// @route   PUT /api/admin/settings
// @access  Private/Admin
const updateSettings = async (req, res) => {
  try {
    const { system, email, api, security } = req.body;
    
    // Validate input
    const updates = {};
    if (system) {
      updates.system = {
        appName: system.appName,
        maintenanceMode: system.maintenanceMode === true || system.maintenanceMode === false ? system.maintenanceMode : undefined,
        registrationEnabled: system.registrationEnabled === true || system.registrationEnabled === false ? system.registrationEnabled : undefined,
        maxUsers: system.maxUsers ? parseInt(system.maxUsers) : undefined,
        sessionTimeout: system.sessionTimeout ? parseInt(system.sessionTimeout) : undefined
      };
      // Remove undefined values
      Object.keys(updates.system).forEach(key => {
        if (updates.system[key] === undefined) {
          delete updates.system[key];
        }
      });
    }
    
    if (email) {
      updates.email = {
        enabled: email.enabled === true || email.enabled === false ? email.enabled : undefined,
        smtpHost: email.smtpHost,
        smtpPort: email.smtpPort ? parseInt(email.smtpPort) : undefined,
        smtpUser: email.smtpUser,
        smtpPass: email.smtpPass || undefined, // Chỉ update nếu có giá trị mới
        smtpSecure: email.smtpSecure === true || email.smtpSecure === false ? email.smtpSecure : undefined,
        fromEmail: email.fromEmail
      };
      // Nếu smtpPass là empty string, không update (giữ nguyên)
      if (updates.email.smtpPass === '') {
        delete updates.email.smtpPass;
      }
      Object.keys(updates.email).forEach(key => {
        if (updates.email[key] === undefined) {
          delete updates.email[key];
        }
      });
    }
    
    if (api) {
      updates.api = {};
      
      // Chỉ thêm các trường được gửi lên (không set undefined cho các trường khác)
      if (api.openRouterEnabled !== undefined) {
        updates.api.openRouterEnabled = api.openRouterEnabled === true || api.openRouterEnabled === false ? api.openRouterEnabled : undefined;
      }
      if (api.openRouterModel !== undefined) {
        updates.api.openRouterModel = api.openRouterModel;
      }
      if (api.openRouterSiteUrl !== undefined) {
        updates.api.openRouterSiteUrl = api.openRouterSiteUrl;
      }
      if (api.openRouterAppName !== undefined) {
        updates.api.openRouterAppName = api.openRouterAppName;
      }
      if (api.youtubeRegion !== undefined) {
        updates.api.youtubeRegion = api.youtubeRegion;
      }
      if (api.spotifyMarket !== undefined) {
        updates.api.spotifyMarket = api.spotifyMarket;
      }
      if (api.rateLimitEnabled !== undefined) {
        updates.api.rateLimitEnabled = api.rateLimitEnabled === true || api.rateLimitEnabled === false ? api.rateLimitEnabled : undefined;
      }
      if (api.rateLimitMax !== undefined) {
        updates.api.rateLimitMax = api.rateLimitMax ? parseInt(api.rateLimitMax) : undefined;
      }
      
      // Xử lý API keys - chỉ update nếu có giá trị mới và không phải masked value
      const maskPattern = /^••••••••/;
      
      if (api.openRouterApiKey !== undefined) {
        const isMasked = maskPattern.test(api.openRouterApiKey);
        if (!isMasked && api.openRouterApiKey.trim() !== '') {
          updates.api.openRouterApiKey = api.openRouterApiKey.trim();
        }
      }
      
      if (api.youtubeApiKey !== undefined) {
        const isMasked = maskPattern.test(api.youtubeApiKey);
        if (!isMasked && api.youtubeApiKey.trim() !== '') {
          updates.api.youtubeApiKey = api.youtubeApiKey.trim();
        }
      }
      
      if (api.spotifyClientId !== undefined) {
        const isMasked = maskPattern.test(api.spotifyClientId);
        if (!isMasked && api.spotifyClientId.trim() !== '') {
          updates.api.spotifyClientId = api.spotifyClientId.trim();
        }
      }
      
      if (api.spotifyClientSecret !== undefined) {
        const isMasked = maskPattern.test(api.spotifyClientSecret);
        if (!isMasked && api.spotifyClientSecret.trim() !== '') {
          updates.api.spotifyClientSecret = api.spotifyClientSecret.trim();
        }
      }
      
      // Remove undefined values
      Object.keys(updates.api).forEach(key => {
        if (updates.api[key] === undefined) {
          delete updates.api[key];
        }
      });
    }
    
    if (security) {
      updates.security = {
        passwordMinLength: security.passwordMinLength ? parseInt(security.passwordMinLength) : undefined,
        requireEmailVerification: security.requireEmailVerification === true || security.requireEmailVerification === false ? security.requireEmailVerification : undefined,
        twoFactorEnabled: security.twoFactorEnabled === true || security.twoFactorEnabled === false ? security.twoFactorEnabled : undefined,
        sessionMaxAge: security.sessionMaxAge ? parseInt(security.sessionMaxAge) : undefined
      };
      Object.keys(updates.security).forEach(key => {
        if (updates.security[key] === undefined) {
          delete updates.security[key];
        }
      });
    }
    
    const settings = await Settings.updateSettings(updates);
    
    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: settings
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
  getDashboardStats,
  getAllChats,
  deleteChat,
  deleteEmotion,
  getUserStats,
  getAnalytics,
  getSystemHealth,
  generateReport,
  getReports,
  getSettings,
  updateSettings
};

