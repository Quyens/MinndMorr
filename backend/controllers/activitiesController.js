// Simple activity, music, breathing, and quotes suggestions based on emotion

const SUGGESTED_ACTIVITIES = {
  positive: [
    { type: 'outdoor', title: 'Đi dạo 15 phút', duration: 15 },
    { type: 'journal', title: 'Viết 3 điều biết ơn', duration: 10 },
    { type: 'social', title: 'Gọi cho một người bạn', duration: 20 }
  ],
  negative: [
    { type: 'breathing', title: 'Thở 4-7-8', duration: 5 },
    { type: 'movement', title: 'Giãn cơ nhẹ 10 phút', duration: 10 },
    { type: 'mindfulness', title: 'Body scan 5 phút', duration: 5 }
  ],
  neutral: [
    { type: 'focus', title: 'Dọn dẹp góc bàn 10 phút', duration: 10 },
    { type: 'learn', title: 'Đọc 1 bài viết ngắn', duration: 8 },
    { type: 'hydrate', title: 'Uống 1 ly nước', duration: 1 }
  ],
  mixed: [
    { type: 'journal', title: 'Viết journal 10 phút', duration: 10 },
    { type: 'walk', title: 'Đi bộ chậm 10 phút', duration: 10 },
    { type: 'breathing', title: 'Box breathing 4 phút', duration: 4 }
  ]
};

const MUSIC_RECOMMENDATIONS = {
  positive: [
    { title: 'Good Vibes', artist: 'SynthWave', url: 'https://open.spotify.com' },
    { title: 'Sunshine', artist: 'Acoustic Duo', url: 'https://open.spotify.com' }
  ],
  negative: [
    { title: 'Calm Focus', artist: 'Ambient Lab', url: 'https://open.spotify.com' },
    { title: 'Gentle Piano', artist: 'Piano Sleep', url: 'https://open.spotify.com' }
  ],
  neutral: [
    { title: 'Lo-fi Study', artist: 'LoFi Beats', url: 'https://open.spotify.com' },
    { title: 'Soft Jazz', artist: 'Evening Jazz', url: 'https://open.spotify.com' }
  ],
  mixed: [
    { title: 'Balanced Mood', artist: 'Mindful Sound', url: 'https://open.spotify.com' }
  ]
};

const BREATHING_EXERCISES = [
  { name: 'Box Breathing', pattern: '4-4-4-4', duration: 4, steps: ['Hít 4s', 'Giữ 4s', 'Thở 4s', 'Giữ 4s'] },
  { name: '4-7-8', pattern: '4-7-8', duration: 4, steps: ['Hít 4s', 'Giữ 7s', 'Thở 8s'] },
  { name: 'Coherent', pattern: '5-5', duration: 5, steps: ['Hít 5s', 'Thở 5s'] }
];

const QUOTES = {
  positive: [
    'Niềm vui là sự lựa chọn mỗi ngày.',
    'Cảm ơn cuộc sống vì những điều nhỏ bé.'
  ],
  negative: [
    'Bạn ổn thôi. Một bước nhỏ hôm nay là đủ.',
    'Không sao khi không ổn. Hãy dịu dàng với chính mình.'
  ],
  neutral: [
    'Hôm nay là nền tảng cho ngày mai.',
    'Một nhịp thở sâu có thể thay đổi cả khoảnh khắc.'
  ],
  mixed: [
    'Chấp nhận sự thay đổi là bước đầu của bình an.'
  ]
};

const { normalizeEmotion, getZenQuoteByEmotion } = require('../services/suggestionService');
const { searchEmbeddableVideo } = require('../services/youtubeService');

const getActivities = async (req, res) => {
  try {
    const emotion = normalizeEmotion((req.query.emotion || '').toLowerCase());
    const data = SUGGESTED_ACTIVITIES[emotion] || SUGGESTED_ACTIVITIES.neutral;
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to get activities' });
  }
};

const getMusic = async (req, res) => {
  try {
    // Chỉ trả về message để frontend biết dùng YouTube
    res.json({ 
      success: true, 
      data: [],
      message: 'Music suggestions are handled via YouTube player. Please use /activities/youtube endpoint.'
    });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to get music recommendations' });
  }
};

const getBreathing = async (_req, res) => {
  res.json({ success: true, data: BREATHING_EXERCISES });
};

const getQuotes = async (req, res) => {
  try {
    const emotion = normalizeEmotion((req.query.emotion || '').toLowerCase());
    // Try ZenQuotes
    const q = await getZenQuoteByEmotion(emotion);
    if (q) {
      return res.json({ success: true, data: [q] });
    }
    // Fallback static
    const data = QUOTES[emotion] || QUOTES.neutral;
    res.json({ success: true, data: data.map(text => ({ quote: text, author: 'Unknown' })) });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to get quotes' });
  }
};

const getYouTube = async (req, res) => {
  try {
    const emotion = normalizeEmotion((req.query.emotion || '').toLowerCase());
    const confidence = parseFloat(req.query.confidence) || 0.5;
    const query = (req.query.query || '').trim();
    // Use emotion directly - AI will generate smart query in youtubeService
    const q = query || emotion;
    const videos = await searchEmbeddableVideo(q, { maxResults: 10, confidence });
    if (!videos || videos.length === 0) {
      return res.json({ 
        success: false, 
        message: 'Không tìm thấy video phù hợp. Vui lòng thử lại hoặc kiểm tra cấu hình YouTube API trong Admin Settings.',
        code: 'NO_VIDEOS_FOUND'
      });
    }
    res.json({ success: true, data: videos });
  } catch (e) {
    console.error('getYouTube error:', e);
    const errorMessage = e.message || 'Lỗi khi tải video YouTube';
    res.status(500).json({ 
      success: false, 
      message: errorMessage,
      code: e.message?.includes('API Key') ? 'MISSING_API_KEY' : 'API_ERROR'
    });
  }
};

module.exports = { getActivities, getMusic, getBreathing, getQuotes, getYouTube };


