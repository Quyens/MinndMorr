import React from 'react';
import { motion } from 'framer-motion';

const RecentEmotions = ({ emotions }) => {
  const getEmotionEmoji = (emotion) => {
    const emojis = {
      happy: '😊',
      sad: '😢',
      angry: '😠',
      fearful: '😨',
      disgusted: '🤢',
      surprised: '😲',
      neutral: '😐',
      excited: '🤩',
      content: '😌'
    };
    return emojis[emotion] || '😐';
  };

  const getEmotionColor = (emotion) => {
    const colors = {
      happy: 'text-yellow-300 bg-yellow-500/20 border-yellow-400/50',
      sad: 'text-blue-300 bg-blue-500/20 border-blue-400/50',
      angry: 'text-red-300 bg-red-500/20 border-red-400/50',
      fearful: 'text-purple-300 bg-purple-500/20 border-purple-400/50',
      disgusted: 'text-green-300 bg-green-500/20 border-green-400/50',
      surprised: 'text-orange-300 bg-orange-500/20 border-orange-400/50',
      neutral: 'text-gray-300 bg-gray-500/20 border-gray-400/50',
      excited: 'text-pink-300 bg-pink-500/20 border-pink-400/50',
      content: 'text-indigo-300 bg-indigo-500/20 border-indigo-400/50'
    };
    return colors[emotion] || 'text-gray-300 bg-gray-500/20 border-gray-400/50';
  };

  const getEmotionLabel = (emotion) => {
    const labels = {
      happy: 'Vui vẻ',
      sad: 'Buồn bã',
      angry: 'Tức giận',
      fearful: 'Sợ hãi',
      disgusted: 'Ghê tởm',
      surprised: 'Ngạc nhiên',
      neutral: 'Trung tính',
      excited: 'Hào hứng',
      content: 'Hài lòng'
    };
    return labels[emotion] || emotion;
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - date) / (1000 * 60));
      return `${diffInMinutes} phút trước`;
    } else if (diffInHours < 24) {
      return `${diffInHours} giờ trước`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays} ngày trước`;
    }
  };

  if (emotions.length === 0) {
    return (
      <div className="text-center py-8 text-white/60">
        <div className="text-4xl mb-4">📝</div>
        <p className="text-white/80">Chưa có cảm xúc nào được ghi lại</p>
        <p className="text-sm text-white/60">Hãy bắt đầu ghi lại cảm xúc của bạn!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {emotions.map((emotion, index) => (
        <motion.div
          key={emotion._id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.1 }}
          className={`p-4 rounded-lg border ${getEmotionColor(emotion.emotion)}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="text-2xl">
                {getEmotionEmoji(emotion.emotion)}
              </div>
              <div>
                <p className="font-medium capitalize text-white">
                  {getEmotionLabel(emotion.emotion)}
                </p>
                <p className="text-sm text-white/60">
                  {formatTime(emotion.createdAt)}
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-sm font-medium text-white">
                {Math.round((emotion.confidence || 0) * 100)}%
              </div>
              <div className="text-xs text-white/60">
                {emotion.source === 'face' ? '📷' : 
                 emotion.source === 'voice' ? '🎤' : 
                 emotion.source === 'manual' ? '✋' : '📝'}
              </div>
            </div>
          </div>
          
          {emotion.notes && (
            <div className="mt-3 pt-3 border-t border-current border-opacity-20">
              <p className="text-sm italic text-white/80">"{emotion.notes}"</p>
            </div>
          )}
          
          {emotion.tags && emotion.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {emotion.tags.map((tag, tagIndex) => (
                <span
                  key={tagIndex}
                  className="px-2 py-1 text-xs rounded-full bg-current bg-opacity-20"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
};

export default RecentEmotions;
