import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useEmotion } from '../contexts/EmotionContext';
import EmotionChart from '../components/EmotionChart';

const Analytics = () => {
  const { emotions, loading, fetchEmotions, fetchStats, fetchTrends, fetchPatterns } = useEmotion();
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState(null);
  const [patterns, setPatterns] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');

  useEffect(() => {
    loadAnalyticsData();
  }, [selectedPeriod]);

  const loadAnalyticsData = async () => {
    try {
      await fetchEmotions();
      const statsData = await fetchStats({ 
        startDate: getStartDate(selectedPeriod),
        endDate: new Date().toISOString()
      });
      const trendsData = await fetchTrends({ days: getDays(selectedPeriod) });
      const patternsData = await fetchPatterns();
      
      setStats(statsData);
      setTrends(trendsData);
      setPatterns(patternsData);
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const getStartDate = (period) => {
    const now = new Date();
    switch (period) {
      case '7d':
        now.setDate(now.getDate() - 7);
        break;
      case '30d':
        now.setDate(now.getDate() - 30);
        break;
      case '90d':
        now.setDate(now.getDate() - 90);
        break;
      default:
        now.setDate(now.getDate() - 30);
    }
    return now.toISOString();
  };

  const getDays = (period) => {
    switch (period) {
      case '7d': return 7;
      case '30d': return 30;
      case '90d': return 90;
      default: return 30;
    }
  };

  const getEmotionInsights = () => {
    if (!emotions || emotions.length === 0) return null;

    const insights = {
      totalEmotions: emotions.length,
      dominantEmotion: null,
      averageConfidence: 0,
      emotionDistribution: {},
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
      happy: 100, excited: 90, content: 80, neutral: 50,
      sad: 20, angry: 10, fearful: 15, disgusted: 5, surprised: 60
    };

    const totalScore = emotions.reduce((sum, emotion) => {
      return sum + (emotionScores[emotion.emotion] || 50);
    }, 0);

    insights.happinessScore = Math.round(totalScore / emotions.length);

    return insights;
  };

  const insights = getEmotionInsights();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-white/80">Đang tải phân tích...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-28">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl font-bold text-gradient-neon mb-2">
          📊 Phân tích cảm xúc
        </h1>
        <p className="text-white/80">
          Khám phá xu hướng và patterns trong cảm xúc của bạn
        </p>
      </motion.div>

      {/* Period Selector */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex justify-center"
      >
        <div className="bg-white rounded-lg p-1 shadow-sm border">
          {['7d', '30d', '90d'].map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                selectedPeriod === period
                  ? 'bg-blue-600 text-white'
                      : 'text-white/60 hover:text-white'
              }`}
            >
              {period === '7d' ? '7 ngày' : period === '30d' ? '30 ngày' : '90 ngày'}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Overview Cards */}
      {insights && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="card card-hover"
          >
            <div className="text-center">
              <div className="text-3xl mb-2">📈</div>
              <h3 className="text-lg font-semibold text-gradient">Tổng cảm xúc</h3>
              <p className="text-3xl font-bold text-blue-600">{insights.totalEmotions}</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="card card-hover"
          >
            <div className="text-center">
              <div className="text-3xl mb-2">🎯</div>
              <h3 className="text-lg font-semibold text-gradient">Độ tin cậy TB</h3>
              <p className="text-3xl font-bold text-green-600">
                {Math.round(insights.averageConfidence * 100)}%
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="card card-hover"
          >
            <div className="text-center">
              <div className="text-3xl mb-2">😊</div>
              <h3 className="text-lg font-semibold text-gradient">Cảm xúc chủ đạo</h3>
              <p className="text-2xl font-bold text-purple-600 capitalize">
                {insights.dominantEmotion}
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="card card-hover"
          >
            <div className="text-center">
              <div className="text-3xl mb-2">🌤️</div>
              <h3 className="text-lg font-semibold text-gradient">Điểm hạnh phúc</h3>
              <p className="text-3xl font-bold text-yellow-600">{insights.happinessScore}</p>
            </div>
          </motion.div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Emotion Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="card"
        >
          <h2 className="text-xl font-semibold text-gradient mb-4">
            Biểu đồ cảm xúc theo thời gian
          </h2>
          <EmotionChart emotions={emotions} />
        </motion.div>

        {/* Emotion Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="card"
        >
          <h2 className="text-xl font-semibold text-gradient mb-4">
            Phân bố cảm xúc
          </h2>
          {insights && Object.keys(insights.emotionDistribution).length > 0 ? (
            <div className="space-y-3">
              {Object.entries(insights.emotionDistribution)
                .sort(([,a], [,b]) => b - a)
                .map(([emotion, count]) => {
                  const percentage = ((count / insights.totalEmotions) * 100).toFixed(1);
                  const emojis = {
                    happy: '😊', sad: '😢', angry: '😠', fearful: '😨',
                    disgusted: '🤢', surprised: '😲', neutral: '😐',
                    excited: '🤩', content: '😌'
                  };
                  
                  return (
                    <div key={emotion} className="flex items-center justify-between p-3 glass rounded-lg border border-white/10">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{emojis[emotion] || '😐'}</span>
                        <div>
                          <p className="font-medium capitalize text-white">{emotion}</p>
                          <p className="text-sm text-white/60">{count} lần</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-white">{percentage}%</p>
                        <div className="w-20 bg-white/10 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="text-center py-8 text-white/60">
              <div className="text-4xl mb-4">📊</div>
              <p className="text-white/80">Chưa có dữ liệu để phân tích</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Insights */}
      {insights && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="card"
        >
          <h2 className="text-xl font-semibold text-gradient mb-4">
            💡 Insights và gợi ý
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-medium text-white mb-2">Phân tích cảm xúc</h3>
              <ul className="space-y-2 text-sm text-white/80">
                <li className="text-white/80">• Cảm xúc chủ đạo: <span className="font-medium text-white capitalize">{insights.dominantEmotion}</span></li>
                <li className="text-white/80">• Độ tin cậy trung bình: <span className="font-medium text-white">{Math.round(insights.averageConfidence * 100)}%</span></li>
                <li className="text-white/80">• Điểm hạnh phúc: <span className="font-medium text-white">{insights.happinessScore}/100</span></li>
              </ul>
            </div>
            <div>
              <h3 className="font-medium text-white mb-2">Gợi ý cải thiện</h3>
              <ul className="space-y-2 text-sm text-white/80">
                {insights.happinessScore < 50 && (
                  <li className="text-white/80">• Thử các hoạt động thư giãn như thiền hoặc yoga</li>
                )}
                {insights.dominantEmotion === 'sad' && (
                  <li className="text-white/80">• Nghe nhạc tích cực hoặc nói chuyện với bạn bè</li>
                )}
                {insights.dominantEmotion === 'angry' && (
                  <li>• Thử bài tập thở hoặc đi bộ để giải tỏa căng thẳng</li>
                )}
                <li>• Ghi lại cảm xúc thường xuyên để theo dõi xu hướng</li>
              </ul>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Analytics;
