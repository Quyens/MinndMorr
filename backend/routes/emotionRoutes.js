const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/emotionController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// Protected routes
router.post('/', protect, createEmotion);
router.get('/my-emotions', protect, getUserEmotions);
router.get('/stats', protect, getEmotionStats);
router.get('/trends', protect, getDailyTrends);
router.get('/patterns', protect, getEmotionPatterns);
router.get('/date-range', protect, getEmotionsByDateRange);
router.get('/export', protect, exportUserData);
router.get('/:id', protect, getEmotionById);
router.put('/:id', protect, updateEmotion);
router.delete('/:id', protect, deleteEmotion);

// Admin routes
router.get('/admin/all', protect, adminOnly, getAllEmotions);

module.exports = router;
