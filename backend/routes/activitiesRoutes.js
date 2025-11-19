const express = require('express');
const router = express.Router();
const { getActivities, getMusic, getBreathing, getQuotes, getYouTube } = require('../controllers/activitiesController');

// Cho phép public để client có thể lấy gợi ý mà không cần đăng nhập
router.get('/', getActivities);
router.get('/music', getMusic);
router.get('/breathing', getBreathing);
router.get('/quotes', getQuotes);
router.get('/youtube', getYouTube);

module.exports = router;


