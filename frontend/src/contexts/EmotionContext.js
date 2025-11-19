import React, { createContext, useContext, useState, useEffect } from 'react';
import { emotionAPI } from '../services/api';
import toast from 'react-hot-toast';

const EmotionContext = createContext();

export const useEmotion = () => {
  const context = useContext(EmotionContext);
  if (!context) {
    throw new Error('useEmotion must be used within an EmotionProvider');
  }
  return context;
};

export const EmotionProvider = ({ children }) => {
  const [emotions, setEmotions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState(null);
  const [patterns, setPatterns] = useState(null);

  // Fetch user emotions
  const fetchEmotions = async (params = {}) => {
    setLoading(true);
    try {
      const response = await emotionAPI.getUserEmotions(params);
      
      if (response.success) {
        setEmotions(response.data);
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to fetch emotions');
      }
    } catch (error) {
      console.error('Fetch emotions error:', error);
      toast.error('Không thể tải dữ liệu cảm xúc');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Create new emotion
  const createEmotion = async (emotionData) => {
    try {
      const response = await emotionAPI.createEmotion(emotionData);
      
      if (response.success) {
        // Add new emotion to the list
        setEmotions(prev => [response.data, ...prev]);
        toast.success('Đã lưu cảm xúc thành công!');
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to create emotion');
      }
    } catch (error) {
      console.error('Create emotion error:', error);
      toast.error('Không thể lưu cảm xúc');
      throw error;
    }
  };

  // Update emotion
  const updateEmotion = async (id, emotionData) => {
    try {
      const response = await emotionAPI.updateEmotion(id, emotionData);
      
      if (response.success) {
        // Update emotion in the list
        setEmotions(prev => 
          prev.map(emotion => 
            emotion._id === id ? response.data : emotion
          )
        );
        toast.success('Đã cập nhật cảm xúc!');
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to update emotion');
      }
    } catch (error) {
      console.error('Update emotion error:', error);
      toast.error('Không thể cập nhật cảm xúc');
      throw error;
    }
  };

  // Delete emotion
  const deleteEmotion = async (id) => {
    try {
      const response = await emotionAPI.deleteEmotion(id);
      
      if (response.success) {
        // Remove emotion from the list
        setEmotions(prev => prev.filter(emotion => emotion._id !== id));
        toast.success('Đã xóa cảm xúc!');
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to delete emotion');
      }
    } catch (error) {
      console.error('Delete emotion error:', error);
      toast.error('Không thể xóa cảm xúc');
      throw error;
    }
  };

  // Get emotion statistics
  const fetchStats = async (params = {}) => {
    try {
      const response = await emotionAPI.getEmotionStats(params);
      
      if (response.success) {
        setStats(response.data);
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to fetch stats');
      }
    } catch (error) {
      console.error('Fetch stats error:', error);
      toast.error('Không thể tải thống kê');
      throw error;
    }
  };

  // Get daily trends
  const fetchTrends = async (params = {}) => {
    try {
      const response = await emotionAPI.getDailyTrends(params);
      
      if (response.success) {
        setTrends(response.data);
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to fetch trends');
      }
    } catch (error) {
      console.error('Fetch trends error:', error);
      toast.error('Không thể tải xu hướng');
      throw error;
    }
  };

  // Get emotion patterns
  const fetchPatterns = async () => {
    try {
      const response = await emotionAPI.getEmotionPatterns();
      
      if (response.success) {
        setPatterns(response.data);
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to fetch patterns');
      }
    } catch (error) {
      console.error('Fetch patterns error:', error);
      toast.error('Không thể tải patterns');
      throw error;
    }
  };

  // Get emotions by date range
  const fetchEmotionsByDateRange = async (startDate, endDate, emotion, source) => {
    try {
      const params = { startDate, endDate };
      if (emotion) params.emotion = emotion;
      if (source) params.source = source;

      const response = await emotionAPI.getEmotionsByDateRange(params);
      
      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to fetch emotions by date range');
      }
    } catch (error) {
      console.error('Fetch emotions by date range error:', error);
      toast.error('Không thể tải cảm xúc theo khoảng thời gian');
      throw error;
    }
  };

  // Get emotion by ID
  const getEmotionById = async (id) => {
    try {
      const response = await emotionAPI.getEmotionById(id);
      
      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.message || 'Failed to fetch emotion');
      }
    } catch (error) {
      console.error('Get emotion by ID error:', error);
      toast.error('Không thể tải chi tiết cảm xúc');
      throw error;
    }
  };

  // Calculate emotion insights
  const getEmotionInsights = () => {
    if (emotions.length === 0) return null;

    const insights = {
      totalEmotions: emotions.length,
      dominantEmotion: null,
      emotionDistribution: {},
      averageConfidence: 0,
      recentTrend: 'stable',
      happinessScore: 0
    };

    // Calculate emotion distribution
    const emotionCounts = {};
    let totalConfidence = 0;

    emotions.forEach(emotion => {
      emotionCounts[emotion.emotion] = (emotionCounts[emotion.emotion] || 0) + 1;
      totalConfidence += emotion.confidence || 0;
    });

    insights.emotionDistribution = emotionCounts;
    insights.averageConfidence = totalConfidence / emotions.length;

    // Find dominant emotion
    insights.dominantEmotion = Object.keys(emotionCounts).reduce((a, b) => 
      emotionCounts[a] > emotionCounts[b] ? a : b
    );

    // Calculate happiness score
    const emotionScores = {
      happy: 100,
      excited: 90,
      content: 80,
      neutral: 50,
      sad: 20,
      angry: 10,
      fearful: 15,
      disgusted: 5,
      surprised: 60
    };

    const totalScore = emotions.reduce((sum, emotion) => {
      return sum + (emotionScores[emotion.emotion] || 50);
    }, 0);

    insights.happinessScore = Math.round(totalScore / emotions.length);

    // Calculate recent trend
    if (emotions.length >= 7) {
      const recent = emotions.slice(0, 7);
      const older = emotions.slice(7, 14);
      
      if (recent.length > 0 && older.length > 0) {
        const recentAvg = recent.reduce((sum, e) => sum + (emotionScores[e.emotion] || 50), 0) / recent.length;
        const olderAvg = older.reduce((sum, e) => sum + (emotionScores[e.emotion] || 50), 0) / older.length;
        
        if (recentAvg > olderAvg + 10) insights.recentTrend = 'improving';
        else if (recentAvg < olderAvg - 10) insights.recentTrend = 'declining';
        else insights.recentTrend = 'stable';
      }
    }

    return insights;
  };

  const value = {
    emotions,
    loading,
    stats,
    trends,
    patterns,
    fetchEmotions,
    createEmotion,
    updateEmotion,
    deleteEmotion,
    fetchStats,
    fetchTrends,
    fetchPatterns,
    fetchEmotionsByDateRange,
    getEmotionById,
    getEmotionInsights
  };

  return (
    <EmotionContext.Provider value={value}>
      {children}
    </EmotionContext.Provider>
  );
};
