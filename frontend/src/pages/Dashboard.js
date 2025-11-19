import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useEmotion } from '../contexts/EmotionContext';
import EmotionChart from '../components/EmotionChart';
import RecentEmotions from '../components/RecentEmotions';
import HappinessIndex from '../components/HappinessIndex';
import QuickActions from '../components/QuickActions';
import WeatherWidget from '../components/WeatherWidget';
import QuoteWidget from '../components/QuoteWidget';

const Dashboard = () => {
  const { user } = useAuth();
  const { emotions, loading, fetchEmotions } = useEmotion();
  const [stats, setStats] = useState({
    totalEmotions: 0,
    todayEmotions: 0,
    dominantEmotion: 'neutral',
    happinessTrend: 'stable'
  });

  useEffect(() => {
    fetchEmotions();
  }, []);

  useEffect(() => {
    if (emotions.length > 0) {
      calculateStats();
    }
  }, [emotions]);

  const calculateStats = () => {
    const today = new Date().toDateString();
    const todayEmotions = emotions.filter(emotion => 
      new Date(emotion.createdAt).toDateString() === today
    );

    // Calculate dominant emotion
    const emotionCounts = emotions.reduce((acc, emotion) => {
      acc[emotion.emotion] = (acc[emotion.emotion] || 0) + 1;
      return acc;
    }, {});

    const dominantEmotion = Object.keys(emotionCounts).reduce((a, b) => 
      emotionCounts[a] > emotionCounts[b] ? a : b, 'neutral'
    );

    // Calculate happiness trend
    const recentEmotions = emotions.slice(0, 7);
    const olderEmotions = emotions.slice(7, 14);
    
    const recentAvg = recentEmotions.reduce((sum, e) => {
      const scores = { happy: 100, excited: 90, content: 80, neutral: 50, sad: 20, angry: 10 };
      return sum + (scores[e.emotion] || 50);
    }, 0) / recentEmotions.length;

    const olderAvg = olderEmotions.reduce((sum, e) => {
      const scores = { happy: 100, excited: 90, content: 80, neutral: 50, sad: 20, angry: 10 };
      return sum + (scores[e.emotion] || 50);
    }, 0) / olderEmotions.length;

    const happinessTrend = recentAvg > olderAvg ? 'up' : recentAvg < olderAvg ? 'down' : 'stable';

    setStats({
      totalEmotions: emotions.length,
      todayEmotions: todayEmotions.length,
      dominantEmotion,
      happinessTrend
    });
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Chào buổi sáng';
    if (hour < 17) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pt-28">
      {/* Animated Background */}
      <div className="animated-bg"></div>
      
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden glass rounded-3xl p-8"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-purple-600/30 via-pink-600/30 to-blue-600/30"></div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative z-10">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="text-4xl md:text-5xl font-bold mb-3 text-gradient-neon"
          >
            {getGreeting()}, {user?.firstName}! 👋
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="text-lg text-white/80"
          >
            Hôm nay bạn cảm thấy thế nào? Hãy chia sẻ cảm xúc của bạn với MindMirror.
          </motion.p>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card card-hover group"
        >
          <div className="flex items-center">
            <div className="relative p-4 rounded-2xl bg-gradient-to-br from-yellow-400/20 to-orange-400/20 backdrop-blur-xl border border-yellow-400/30 group-hover:border-yellow-400/60 transition-all duration-300">
              <span className="text-3xl">😊</span>
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-400/0 to-orange-400/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-white/60">Tổng cảm xúc</p>
              <p className="text-3xl font-bold text-gradient-neon">{stats.totalEmotions}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card card-hover group"
        >
          <div className="flex items-center">
            <div className="relative p-4 rounded-2xl bg-gradient-to-br from-green-400/20 to-emerald-400/20 backdrop-blur-xl border border-green-400/30 group-hover:border-green-400/60 transition-all duration-300">
              <span className="text-3xl">📅</span>
              <div className="absolute inset-0 bg-gradient-to-br from-green-400/0 to-emerald-400/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-white/60">Hôm nay</p>
              <p className="text-3xl font-bold text-gradient">{stats.todayEmotions}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card card-hover group"
        >
          <div className="flex items-center">
            <div className="relative p-4 rounded-2xl bg-gradient-to-br from-purple-400/20 to-pink-400/20 backdrop-blur-xl border border-purple-400/30 group-hover:border-purple-400/60 transition-all duration-300">
              <span className="text-3xl">🎭</span>
              <div className="absolute inset-0 bg-gradient-to-br from-purple-400/0 to-pink-400/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-white/60">Cảm xúc chủ đạo</p>
              <p className="text-xl font-bold text-gradient capitalize">{stats.dominantEmotion}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card card-hover group"
        >
          <div className="flex items-center">
            <div className="relative p-4 rounded-2xl bg-gradient-to-br from-blue-400/20 to-cyan-400/20 backdrop-blur-xl border border-blue-400/30 group-hover:border-blue-400/60 transition-all duration-300">
              <span className="text-3xl">
                {stats.happinessTrend === 'up' ? '📈' : stats.happinessTrend === 'down' ? '📉' : '➡️'}
              </span>
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/0 to-cyan-400/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-white/60">Xu hướng</p>
              <p className="text-xl font-bold text-gradient capitalize">
                {stats.happinessTrend === 'up' ? 'Tích cực' : stats.happinessTrend === 'down' ? 'Tiêu cực' : 'Ổn định'}
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Emotion Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="card"
          >
            <h2 className="text-2xl font-bold text-gradient mb-6">📊 Biểu đồ cảm xúc 7 ngày qua</h2>
            <EmotionChart emotions={emotions} />
          </motion.div>

          {/* Recent Emotions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="card"
          >
            <h2 className="text-2xl font-bold text-gradient mb-6">✨ Cảm xúc gần đây</h2>
            <RecentEmotions emotions={emotions.slice(0, 5)} />
          </motion.div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Happiness Index */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7 }}
          >
            <HappinessIndex user={user} />
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 }}
          >
            <QuickActions />
          </motion.div>

          {/* Weather Widget */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.9 }}
          >
            <WeatherWidget />
          </motion.div>

          {/* Quote Widget */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.0 }}
          >
            <QuoteWidget />
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
