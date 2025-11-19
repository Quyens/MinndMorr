const axios = require('axios');
const { generateMusicQueryByAI } = require('./suggestionService');
const { getApiKeys } = require('../utils/apiKeys');

async function searchEmbeddableVideo(query, opts = {}) {
  // If query is an emotion string, use AI to generate smart query
  const emotionKeywords = ['happy', 'sad', 'angry', 'fearful', 'disgusted', 'surprised', 'neutral', 'excited', 'content'];
  const isEmotion = emotionKeywords.includes(query?.toLowerCase());
  
  if (isEmotion && opts.confidence !== undefined) {
    const aiQuery = await generateMusicQueryByAI(query, opts.confidence);
    if (aiQuery) {
      query = aiQuery;
    }
  }
  
  // Đảm bảo query luôn có "nhạc việt" để tìm nhạc Việt Nam
  const lowerQuery = (query || '').toLowerCase();
  if (!lowerQuery.includes('nhạc việt') && !lowerQuery.includes('việt nam') && !lowerQuery.includes('vietnam')) {
    query = `${query} nhạc việt`;
  }
  
  const apiKeys = await getApiKeys();
  if (!apiKeys.youtubeApiKey) {
    console.error('YouTube API Key is not configured');
    throw new Error('YouTube API Key chưa được cấu hình. Vui lòng cấu hình trong Admin Settings (/admin/settings)');
  }
  
  const params = {
    key: apiKeys.youtubeApiKey,
    part: 'snippet',
    type: 'video',
    q: query,
    maxResults: opts.maxResults || 10,
    videoEmbeddable: 'true',
    videoSyndicated: 'true',
    regionCode: apiKeys.youtubeRegion,
    relevanceLanguage: 'vi'
  };
  
  try {
    const res = await axios.get('https://www.googleapis.com/youtube/v3/search', {
      params,
      timeout: 10000
    });
    const items = res.data?.items || [];
    const videos = items
      .filter(i => i?.id?.videoId)
      .slice(0, opts.maxResults || 10)
      .map(i => ({
        videoId: i.id.videoId,
        title: i.snippet?.title,
        channel: i.snippet?.channelTitle,
        thumbnail: i.snippet?.thumbnails?.medium?.url
      }));
    return videos.length > 0 ? videos : null;
  } catch (error) {
    console.error('YouTube API error:', error.response?.data || error.message);
    if (error.response?.status === 403) {
      throw new Error('YouTube API Key không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra trong Admin Settings');
    } else if (error.response?.status === 400) {
      throw new Error('Lỗi cấu hình YouTube API. Vui lòng kiểm tra lại trong Admin Settings');
    }
    throw new Error(`Lỗi khi tìm kiếm video YouTube: ${error.message}`);
  }
}

module.exports = { searchEmbeddableVideo };


