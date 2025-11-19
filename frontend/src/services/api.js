import axios from 'axios';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  // Register user
  register: async (userData) => {
    const response = await api.post('/users/register', userData);
    return response.data;
  },

  // Forgot password
  forgotPassword: async (email) => {
    const response = await api.post('/users/forgot-password', { email });
    return response.data;
  },

  // Reset password
  resetPassword: async (payload) => {
    const response = await api.post('/users/reset-password', payload);
    return response.data;
  },

  // Login user
  login: async (email, password) => {
    const response = await api.post('/users/login', { email, password });
    return response.data;
  },

  // Get user profile
  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  // Update user profile
  updateProfile: async (userData) => {
    const response = await api.put('/users/profile', userData);
    return response.data;
  },

  // Delete user account
  deleteAccount: async () => {
    const response = await api.delete('/users/profile');
    return response.data;
  },

  // Update happiness index
  updateHappinessIndex: async () => {
    const response = await api.put('/users/happiness-index');
    return response.data;
  },

  // Export user data
  exportData: async () => {
    const response = await api.get('/emotions/export', {
      responseType: 'blob'
    });
    return response.data;
  }
};

// Emotion API
export const emotionAPI = {
  // Create new emotion
  createEmotion: async (emotionData) => {
    const response = await api.post('/emotions', emotionData);
    return response.data;
  },

  // Get user emotions
  getUserEmotions: async (params = {}) => {
    const response = await api.get('/emotions/my-emotions', { params });
    return response.data;
  },

  // Get emotion by ID
  getEmotionById: async (id) => {
    const response = await api.get(`/emotions/${id}`);
    return response.data;
  },

  // Update emotion
  updateEmotion: async (id, emotionData) => {
    const response = await api.put(`/emotions/${id}`, emotionData);
    return response.data;
  },

  // Delete emotion
  deleteEmotion: async (id) => {
    const response = await api.delete(`/emotions/${id}`);
    return response.data;
  },

  // Get emotion statistics
  getEmotionStats: async (params = {}) => {
    const response = await api.get('/emotions/stats', { params });
    return response.data;
  },

  // Get daily trends
  getDailyTrends: async (params = {}) => {
    const response = await api.get('/emotions/trends', { params });
    return response.data;
  },

  // Get emotion patterns
  getEmotionPatterns: async () => {
    const response = await api.get('/emotions/patterns');
    return response.data;
  },

  // Get emotions by date range
  getEmotionsByDateRange: async (params) => {
    const response = await api.get('/emotions/date-range', { params });
    return response.data;
  }
};

// Chatbot API
export const chatbotAPI = {
  // Send message to chatbot
  sendMessage: async (message, sessionId, detectedEmotion = null, emotionConfidence = 0) => {
    const payload = { message, sessionId };
    if (detectedEmotion) {
      payload.detectedEmotion = detectedEmotion;
      payload.emotionConfidence = emotionConfidence;
    }
    const response = await api.post('/chatbot/message', payload);
    return response.data;
  },

  // Get conversation history
  getConversationHistory: async (limit = 50, sessionId) => {
    const response = await api.get('/chatbot/history', { 
      params: { limit, sessionId } 
    });
    return response.data;
  },

  // Clear conversation history
  clearHistory: async (sessionId) => {
    const response = await api.delete('/chatbot/history', { 
      data: { sessionId } 
    });
    return response.data;
  },

  // Get chat statistics
  getChatStats: async () => {
    const response = await api.get('/chatbot/stats');
    return response.data;
  }
};

// Activities API
export const activitiesAPI = {
  // Get suggested activities
  getActivities: async (emotion, context) => {
    const response = await api.get('/activities', { 
      params: { emotion, context } 
    });
    return response.data;
  },

  // Get music recommendations (AI will generate smart query based on emotion & confidence)
  getMusicRecommendations: async (emotion, confidence) => {
    const response = await api.get('/activities/music', { 
      params: { emotion, confidence } 
    });
    return response.data;
  },

  // Get breathing exercises
  getBreathingExercises: async () => {
    const response = await api.get('/activities/breathing');
    return response.data;
  },

  // Get motivational quotes
  getQuotes: async (emotion) => {
    const response = await api.get('/activities/quotes', { 
      params: { emotion } 
    });
    return response.data;
  },

  // Get YouTube playlist
  getYoutubeVideos: async (emotion, confidence, query = null) => {
    const params = { emotion, confidence };
    if (query) {
      params.query = query;
    }
    const response = await api.get('/activities/youtube', {
      params
    });
    return response.data;
  }
};

// Voice API
export const voiceAPI = {
  analyzeEmotion: async (text, audioFeatures = null) => {
    const payload = { text };
    if (audioFeatures) {
      payload.audioFeatures = audioFeatures;
    }
    const response = await api.post('/voice/analyze', payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 20000
    });
    return response.data;
  },
  
  // Phân tích cảm xúc trực tiếp từ audio (SER - không qua text)
  analyzeAudioEmotion: async (audioBlob, audioFeatures = null) => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'audio.webm');
    if (audioFeatures) {
      formData.append('audioFeatures', JSON.stringify(audioFeatures));
    }
    
    const response = await api.post('/voice/analyze-audio', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      timeout: 30000 // 30 giây cho SER
    });
    return response.data;
  }
};

// Admin API
export const adminAPI = {
  // Dashboard stats
  getDashboardStats: async () => {
    const response = await api.get('/admin/stats');
    return response.data;
  },

  // Users
  getAllUsers: async (params = {}) => {
    const response = await api.get('/users', { params });
    return response.data;
  },
  getUserById: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },
  updateUser: async (id, userData) => {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  },
  deleteUser: async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },
  getUserStats: async (id) => {
    const response = await api.get(`/admin/users/${id}/stats`);
    return response.data;
  },

  // Emotions
  getAllEmotions: async (params = {}) => {
    const response = await api.get('/emotions/admin/all', { params });
    return response.data;
  },
  deleteEmotion: async (id) => {
    const response = await api.delete(`/admin/emotions/${id}`);
    return response.data;
  },

  // Chats
  getAllChats: async (params = {}) => {
    const response = await api.get('/admin/chats', { params });
    return response.data;
  },
  deleteChat: async (id) => {
    const response = await api.delete(`/admin/chats/${id}`);
    return response.data;
  },

  // Analytics
  getAnalytics: async (params = {}) => {
    const response = await api.get('/admin/analytics', { params });
    return response.data;
  },

  // System Health
  getSystemHealth: async () => {
    const response = await api.get('/admin/system-health');
    return response.data;
  },

  // Reports
  generateReport: async (params = {}) => {
    const response = await api.post('/admin/reports', params);
    return response.data;
  },
  getReports: async () => {
    const response = await api.get('/admin/reports');
    return response.data;
  },

  // Settings
  getSettings: async () => {
    const response = await api.get('/admin/settings');
    return response.data;
  },
  updateSettings: async (settings) => {
    const response = await api.put('/admin/settings', settings);
    return response.data;
  }
};

// Analytics API
export const analyticsAPI = {
  // Get user analytics
  getUserAnalytics: async (period = '30d') => {
    const response = await api.get('/analytics/user', { 
      params: { period } 
    });
    return response.data;
  },

  // Get emotion insights
  getEmotionInsights: async () => {
    const response = await api.get('/analytics/insights');
    return response.data;
  },

  // Export data
  exportData: async (format = 'csv', dateRange) => {
    const response = await api.get('/analytics/export', { 
      params: { format, ...dateRange } 
    });
    return response.data;
  }
};

// File upload API
export const fileAPI = {
  // Upload image
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    
    const response = await api.post('/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Upload audio
  uploadAudio: async (file) => {
    const formData = new FormData();
    formData.append('audio', file);
    
    const response = await api.post('/upload/audio', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }
};

// Health check
export const healthAPI = {
  // Check API health
  checkHealth: async () => {
    const response = await api.get('/health');
    return response.data;
  }
};

export default api;
