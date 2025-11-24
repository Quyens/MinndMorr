const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// All admin routes require authentication and admin role
router.use(protect);
router.use(adminOnly);

// Dashboard
router.get('/stats', getDashboardStats);

// Users
router.get('/users/:id/stats', getUserStats);

// Chats
router.get('/chats', getAllChats);
router.delete('/chats/:id', deleteChat);

// Emotions
router.delete('/emotions/:id', deleteEmotion);

// Analytics
router.get('/analytics', getAnalytics);

// System Health
router.get('/system-health', getSystemHealth);

// Reports
router.post('/reports', generateReport);
router.get('/reports', getReports);

// Settings
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

module.exports = router;

