const Emotion = require('../models/emotionModel');
const User = require('../models/userModel');

// @desc    Create new emotion
// @route   POST /api/emotions
// @access  Private
const createEmotion = async (req, res) => {
  try {
    const {
      emotion,
      confidence,
      source,
      faceData,
      voiceData,
      context,
      notes,
      imageUrl,
      audioUrl,
      tags,
      mood,
      intensity,
      triggers,
      copingStrategies,
      isPublic
    } = req.body;

    const emotionData = {
      userId: req.user.id,
      emotion,
      confidence,
      source,
      faceData,
      voiceData,
      context,
      notes,
      imageUrl,
      audioUrl,
      tags,
      mood,
      intensity,
      triggers,
      copingStrategies,
      isPublic
    };

    const newEmotion = await Emotion.create(emotionData);

    // Update user's happiness index
    const user = await User.findById(req.user.id);
    if (user) {
      await user.calculateHappinessIndex();
    }

    res.status(201).json({
      success: true,
      message: 'Emotion recorded successfully',
      data: newEmotion
    });
  } catch (error) {
    console.error('Create emotion error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get user emotions
// @route   GET /api/emotions/my-emotions
// @access  Private
const getUserEmotions = async (req, res) => {
  try {
    const { page = 1, limit = 10, emotion, source, startDate, endDate } = req.query;
    
    const query = { userId: req.user.id };
    
    if (emotion) query.emotion = emotion;
    if (source) query.source = source;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const emotions = await Emotion.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('userId', 'firstName lastName avatar');

    const total = await Emotion.countDocuments(query);

    res.json({
      success: true,
      count: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: emotions
    });
  } catch (error) {
    console.error('Get user emotions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get emotion by ID
// @route   GET /api/emotions/:id
// @access  Private
const getEmotionById = async (req, res) => {
  try {
    const emotion = await Emotion.findById(req.params.id).populate('userId', 'firstName lastName avatar');

    if (!emotion) {
      return res.status(404).json({
        success: false,
        message: 'Emotion not found'
      });
    }

    // Check if user owns this emotion or is admin
    if (emotion.userId._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this emotion'
      });
    }

    res.json({
      success: true,
      data: emotion
    });
  } catch (error) {
    console.error('Get emotion by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Update emotion
// @route   PUT /api/emotions/:id
// @access  Private
const updateEmotion = async (req, res) => {
  try {
    const emotion = await Emotion.findById(req.params.id);

    if (!emotion) {
      return res.status(404).json({
        success: false,
        message: 'Emotion not found'
      });
    }

    // Check if user owns this emotion
    if (emotion.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this emotion'
      });
    }

    const updatedEmotion = await Emotion.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Emotion updated successfully',
      data: updatedEmotion
    });
  } catch (error) {
    console.error('Update emotion error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Delete emotion
// @route   DELETE /api/emotions/:id
// @access  Private
const deleteEmotion = async (req, res) => {
  try {
    const emotion = await Emotion.findById(req.params.id);

    if (!emotion) {
      return res.status(404).json({
        success: false,
        message: 'Emotion not found'
      });
    }

    // Check if user owns this emotion
    if (emotion.userId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this emotion'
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

// @desc    Get emotion statistics
// @route   GET /api/emotions/stats
// @access  Private
const getEmotionStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const stats = await Emotion.getEmotionStats(req.user.id, startDate, endDate);
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get emotion stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get daily emotion trends
// @route   GET /api/emotions/trends
// @access  Private
const getDailyTrends = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    const trends = await Emotion.getDailyTrends(req.user.id, parseInt(days));
    
    res.json({
      success: true,
      data: trends
    });
  } catch (error) {
    console.error('Get daily trends error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get emotion patterns
// @route   GET /api/emotions/patterns
// @access  Private
const getEmotionPatterns = async (req, res) => {
  try {
    const patterns = await Emotion.getEmotionPatterns(req.user.id);
    
    res.json({
      success: true,
      data: patterns
    });
  } catch (error) {
    console.error('Get emotion patterns error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get all emotions (Admin)
// @route   GET /api/emotions/admin/all
// @access  Private/Admin
const getAllEmotions = async (req, res) => {
  try {
    const { page = 1, limit = 10, userId, emotion, source } = req.query;
    
    const query = {};
    if (userId) query.userId = userId;
    if (emotion) query.emotion = emotion;
    if (source) query.source = source;

    const emotions = await Emotion.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('userId', 'firstName lastName email');

    const total = await Emotion.countDocuments(query);

    res.json({
      success: true,
      count: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: emotions
    });
  } catch (error) {
    console.error('Get all emotions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get emotions by date range
// @route   GET /api/emotions/date-range
// @access  Private
const getEmotionsByDateRange = async (req, res) => {
  try {
    const { startDate, endDate, emotion, source } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    const query = {
      userId: req.user.id,
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };

    if (emotion) query.emotion = emotion;
    if (source) query.source = source;

    const emotions = await Emotion.find(query)
      .sort({ createdAt: -1 })
      .populate('userId', 'firstName lastName');

    res.json({
      success: true,
      count: emotions.length,
      data: emotions
    });
  } catch (error) {
    console.error('Get emotions by date range error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Export user emotions data (JSON)
// @route   GET /api/emotions/export
// @access  Private
const exportUserData = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get all emotions for user
    const emotions = await Emotion.find({ userId }).sort({ createdAt: -1 });
    
    // Get user info
    const user = await User.findById(userId).select('-password');
    
    // Prepare export data
    const exportData = {
      user: {
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        createdAt: user.createdAt,
        happinessIndex: user.happinessIndex
      },
      emotions: emotions.map(emotion => ({
        emotion: emotion.emotion,
        confidence: emotion.confidence,
        source: emotion.source,
        mood: emotion.mood,
        intensity: emotion.intensity,
        notes: emotion.notes,
        tags: emotion.tags,
        createdAt: emotion.createdAt,
        context: emotion.context
      })),
      stats: {
        totalEmotions: emotions.length,
        exportDate: new Date().toISOString()
      }
    };
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=mindmirror-export-${Date.now()}.json`);
    res.json(exportData);
  } catch (error) {
    console.error('Export data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export data',
      error: error.message
    });
  }
};

module.exports = {
  createEmotion,
  getUserEmotions,
  getEmotionById,
  updateEmotion,
  deleteEmotion,
  getEmotionStats,
  getDailyTrends,
  getEmotionPatterns,
  getAllEmotions,
  getEmotionsByDateRange,
  exportUserData
};
