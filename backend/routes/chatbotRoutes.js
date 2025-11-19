const express = require('express');
const router = express.Router();
const chatbotController = require('../controllers/chatbotController');
const { protect } = require('../middleware/authMiddleware');
const rateLimit = require('express-rate-limit');

// Rate limit cho chatbot message
const messageLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Math.min(parseInt(process.env.CHATBOT_RATE_LIMIT_MAX || '30'), 100),
  standardHeaders: true,
  legacyHeaders: false
});

// Cho phép nhắn tin không cần đăng nhập, áp dụng rate limit riêng
router.post('/message', messageLimiter, chatbotController.sendMessage);

// Các route còn lại yêu cầu đăng nhập
router.get('/history', protect, chatbotController.getHistory);
router.delete('/history', protect, chatbotController.clearHistory);
router.get('/stats', protect, chatbotController.getChatStats);

module.exports = router;
