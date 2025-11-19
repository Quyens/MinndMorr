const axios = require('axios');

// Map emotion -> search query/mood tags for Spotify
const EMOTION_TO_QUERY = {
  positive: 'happy upbeat feel good vui năng lượng',
  negative: 'calm piano ambient relax buồn thư giãn',
  neutral: 'lofi study focus chill nhẹ nhàng',
  mixed: 'balanced chill acoustic cân bằng'
};

const normalizeEmotion = (emotion) => {
  const map = {
    happy: 'positive', excited: 'positive', content: 'positive',
    sad: 'negative', angry: 'negative', fearful: 'negative', disgusted: 'negative',
    neutral: 'neutral', surprised: 'mixed'
  };
  return map[(emotion || '').toLowerCase()] || emotion || 'neutral';
};

// AI-powered music search query generation
async function generateMusicQueryByAI(emotion, confidence = 0.5) {
  try {
    const { getApiKeys } = require('../utils/apiKeys');
    const apiKeys = await getApiKeys();
    
    // Try OpenRouter first
    if (apiKeys.openRouterApiKey) {
      const response = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: apiKeys.openRouterModel,
          messages: [
            {
              role: 'system',
              content: 'Bạn là chuyên gia âm nhạc. Phân tích cảm xúc và đưa ra từ khóa tìm kiếm NHẠC VIỆT NAM phù hợp nhất để cải thiện tâm trạng. Bắt buộc từ khóa phải bao gồm "nhạc việt" hoặc "việt nam". Chỉ trả về từ khóa tìm kiếm bằng tiếng Việt, ngắn gọn (tối đa 12 từ), không giải thích.'
            },
            {
              role: 'user',
              content: `Cảm xúc: ${emotion} (độ tin cậy: ${Math.round(confidence * 100)}%). Hãy đưa ra từ khóa tìm kiếm NHẠC VIỆT NAM phù hợp nhất để hỗ trợ tâm trạng này. Từ khóa phải bao gồm "nhạc việt".`
            }
          ],
          temperature: 0.7,
          max_tokens: 50
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKeys.openRouterApiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': apiKeys.openRouterSiteUrl,
            'X-Title': apiKeys.openRouterAppName
          },
          timeout: 10000
        }
      );
      
      const query = response.data?.choices?.[0]?.message?.content?.trim();
      if (query && query.length > 0 && query.length < 100) {
        return query;
      }
    }
    
    // Fallback to rule-based if OpenRouter fails or not configured
    return null;
  } catch (error) {
    // Xử lý lỗi 401 - API key không hợp lệ
    if (error?.response?.status === 401) {
      const errorData = error.response.data;
      if (errorData?.error?.message === 'User not found.' || errorData?.error?.code === 401) {
        console.error('❌ OpenRouter API Key không hợp lệ trong suggestionService.');
        console.error('💡 Vui lòng kiểm tra và cập nhật OpenRouter API Key trong Admin Settings (/admin/settings)');
      }
    }
    console.error('AI music query generation error:', error?.response?.data || error.message);
    return null;
  }
}

// Spotify token cache
let spotifyToken = null;
let spotifyTokenExpireAt = 0;

async function getSpotifyToken() {
  if (
    spotifyToken &&
    Date.now() < spotifyTokenExpireAt - 60_000 // refresh 1m early
  ) {
    return spotifyToken;
  }

  // Lấy từ database thay vì .env
  const { getApiKeys } = require('../utils/apiKeys');
  const apiKeys = await getApiKeys();
  const clientId = apiKeys.spotifyClientId;
  const clientSecret = apiKeys.spotifyClientSecret;
  if (!clientId || !clientSecret) return null;

  const creds = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await axios.post(
    'https://accounts.spotify.com/api/token',
    new URLSearchParams({ grant_type: 'client_credentials' }).toString(),
    {
      headers: {
        'Authorization': `Basic ${creds}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      timeout: 10000
    }
  );
  spotifyToken = res.data.access_token;
  spotifyTokenExpireAt = Date.now() + (res.data.expires_in || 3600) * 1000;
  return spotifyToken;
}

async function getSpotifyTracksByEmotion(emotion, limit = 10, confidence = 0.5) {
  try {
    const token = await getSpotifyToken();
    if (!token) return [];
    
    // Use AI to generate smart query
    let query = await generateMusicQueryByAI(emotion, confidence);
    // Fallback to rule-based if AI fails
    if (!query) {
      const mood = EMOTION_TO_QUERY[normalizeEmotion(emotion)] || EMOTION_TO_QUERY.neutral;
      query = `${mood} nhạc việt`;
    }
    
    // Lấy market từ database
    const { getApiKeys } = require('../utils/apiKeys');
    const apiKeys = await getApiKeys();
    
    const res = await axios.get('https://api.spotify.com/v1/search', {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        q: query,
        type: 'track',
        limit,
        market: apiKeys.spotifyMarket || 'VN'
      },
      timeout: 10000
    });
    let items = res.data?.tracks?.items || [];
    // Ưu tiên các bài có previewUrl để phát ngay trong web
    const withPreview = items.filter(t => !!t.preview_url);
    const withoutPreview = items.filter(t => !t.preview_url);
    items = [...withPreview, ...withoutPreview].slice(0, limit);
    return items.map(t => ({
      title: t.name,
      artist: t.artists?.map(a => a.name).join(', '),
      url: t.external_urls?.spotify,
      previewUrl: t.preview_url,
      albumImage: t.album?.images?.[0]?.url
    }));
  } catch (e) {
    console.error('Spotify suggestion error:', e?.response?.data || e.message);
    return [];
  }
}

async function getZenQuoteByEmotion(emotion) {
  try {
    // ZenQuotes free endpoint
    const res = await axios.get('https://zenquotes.io/api/random', { timeout: 10000 });
    const q = Array.isArray(res.data) ? res.data[0] : null;
    if (!q) return null;
    // Optionally bias: if negative -> prefer resilience messages (cannot filter on free tier)
    return {
      quote: q.q,
      author: q.a
    };
  } catch (e) {
    console.error('ZenQuotes error:', e?.response?.data || e.message);
    return null;
  }
}

module.exports = {
  normalizeEmotion,
  getSpotifyTracksByEmotion,
  getZenQuoteByEmotion,
  generateMusicQueryByAI
};

// Deezer fallback (30s preview without API key)
async function getDeezerTracksByEmotion(emotion, limit = 10, confidence = 0.5) {
  try {
    // Use AI to generate smart query
    let query = await generateMusicQueryByAI(emotion, confidence);
    // Fallback to rule-based if AI fails
    if (!query) {
      const mood = EMOTION_TO_QUERY[normalizeEmotion(emotion)] || EMOTION_TO_QUERY.neutral;
      query = `${mood} nhạc việt`;
    }
    
    const res = await axios.get('https://api.deezer.com/search', {
      params: { q: query },
      timeout: 10000
    });
    const items = res.data?.data || [];
    return items.slice(0, limit).map(t => ({
      title: t.title,
      artist: t.artist?.name,
      url: t.link, // deezer track page
      previewUrl: t.preview, // 30s mp3
      albumImage: t.album?.cover_medium
    }));
  } catch (e) {
    console.error('Deezer suggestion error:', e?.response?.data || e.message);
    return [];
  }
}

module.exports.getDeezerTracksByEmotion = getDeezerTracksByEmotion;


