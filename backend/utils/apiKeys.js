const Settings = require('../models/settingsModel');

/**
 * Get API keys from database ONLY (không fallback về .env để tránh leak)
 * Tất cả API keys quan trọng phải được lưu trong database với mã hóa
 */
const getApiKeys = async () => {
  try {
    const apiKeys = await Settings.getApiKeys();
    return apiKeys;
  } catch (error) {
    console.error('Error getting API keys from database:', error);
    // Trả về empty keys thay vì fallback về .env
    return {
      openRouterApiKey: '',
      openRouterModel: 'openai/gpt-3.5-turbo',
      openRouterSiteUrl: 'http://localhost:3000',
      openRouterAppName: 'MindMirror',
      youtubeApiKey: '',
      youtubeRegion: 'VN',
      spotifyClientId: '',
      spotifyClientSecret: '',
      spotifyMarket: 'VN'
    };
  }
};

module.exports = { getApiKeys };

