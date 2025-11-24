const express = require('express');
const multer = require('multer');
const { analyzeVoiceEmotion, analyzeAudioEmotion } = require('../controllers/voiceController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Cấu hình multer để nhận audio files
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max
  },
  fileFilter: (req, file, cb) => {
    // Chấp nhận các format audio
    if (file.mimetype.startsWith('audio/') || 
        file.mimetype === 'audio/webm' || 
        file.mimetype === 'audio/wav' ||
        file.mimetype === 'audio/mpeg') {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận file audio (WAV, WebM, MP3)'), false);
    }
  }
});

// Route mới: Phân tích cảm xúc trực tiếp từ audio (SER)
router.post('/analyze-audio', protect, upload.single('audio'), analyzeAudioEmotion);

// Route cũ: Phân tích cảm xúc từ text + audio features (giữ lại để tương thích)
router.post('/analyze', protect, analyzeVoiceEmotion);

module.exports = router;

