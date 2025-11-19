import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const QuoteWidget = () => {
  const [currentQuote, setCurrentQuote] = useState(null);
  const [loading, setLoading] = useState(true);

  const quotes = [
    {
      text: "Hạnh phúc không phải là đích đến, mà là cách bạn đi trên con đường đó.",
      author: "Ralph Waldo Emerson",
      category: "Hạnh phúc"
    },
    {
      text: "Cảm xúc của bạn là thông điệp từ tâm hồn bạn. Hãy lắng nghe chúng.",
      author: "Unknown",
      category: "Cảm xúc"
    },
    {
      text: "Mỗi ngày là một cơ hội mới để bắt đầu lại và trở thành phiên bản tốt nhất của chính mình.",
      author: "Unknown",
      category: "Động lực"
    },
    {
      text: "Sức khỏe tinh thần cũng quan trọng như sức khỏe thể chất. Hãy chăm sóc cả hai.",
      author: "Unknown",
      category: "Sức khỏe"
    },
    {
      text: "Đừng sợ cảm xúc của mình. Chúng là những người bạn tốt nhất của bạn.",
      author: "Unknown",
      category: "Cảm xúc"
    },
    {
      text: "Thời gian chữa lành mọi vết thương, nhưng sự hiểu biết về bản thân sẽ ngăn chúng tái phát.",
      author: "Unknown",
      category: "Chữa lành"
    },
    {
      text: "Hãy yêu thương bản thân trước khi yêu thương người khác.",
      author: "Unknown",
      category: "Tự yêu thương"
    },
    {
      text: "Mỗi cảm xúc đều có lý do tồn tại. Hãy học cách chấp nhận và hiểu chúng.",
      author: "Unknown",
      category: "Chấp nhận"
    }
  ];

  useEffect(() => {
    const getRandomQuote = () => {
      const randomIndex = Math.floor(Math.random() * quotes.length);
      setCurrentQuote(quotes[randomIndex]);
      setLoading(false);
    };

    const timer = setTimeout(getRandomQuote, 1000);
    return () => clearTimeout(timer);
  }, []);

  const getCategoryEmoji = (category) => {
    const emojis = {
      'Hạnh phúc': '😊',
      'Cảm xúc': '💝',
      'Động lực': '🚀',
      'Sức khỏe': '💚',
      'Chữa lành': '🕊️',
      'Tự yêu thương': '💖',
      'Chấp nhận': '🤗'
    };
    return emojis[category] || '💭';
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Hạnh phúc': 'text-yellow-600 bg-yellow-100 border-yellow-200',
      'Cảm xúc': 'text-pink-600 bg-pink-100 border-pink-200',
      'Động lực': 'text-blue-600 bg-blue-100 border-blue-200',
      'Sức khỏe': 'text-green-600 bg-green-100 border-green-200',
      'Chữa lành': 'text-purple-600 bg-purple-100 border-purple-200',
      'Tự yêu thương': 'text-red-600 bg-red-100 border-red-200',
      'Chấp nhận': 'text-indigo-600 bg-indigo-100 border-indigo-200'
    };
    return colors[category] || 'text-gray-600 bg-gray-100 border-gray-200';
  };

  const refreshQuote = () => {
    setLoading(true);
    setTimeout(() => {
      const randomIndex = Math.floor(Math.random() * quotes.length);
      setCurrentQuote(quotes[randomIndex]);
      setLoading(false);
    }, 500);
  };

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
          <div className="h-16 bg-gray-200 rounded mb-4"></div>
          <div className="h-3 bg-gray-200 rounded"></div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gradient">Câu nói hay</h3>
        <button
          onClick={refreshQuote}
          className="text-white/60 hover:text-white transition-colors duration-200"
          title="Làm mới"
        >
          🔄
        </button>
      </div>

      <div className="text-center mb-4">
        <div className="text-4xl mb-3">
          {getCategoryEmoji(currentQuote.category)}
        </div>
        <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getCategoryColor(currentQuote.category)}`}>
          {currentQuote.category}
        </div>
      </div>

      <motion.div
        key={currentQuote.text}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-4"
      >
        <blockquote className="text-white/80 italic text-sm leading-relaxed mb-3">
          "{currentQuote.text}"
        </blockquote>
        <cite className="text-xs text-white/60">
          — {currentQuote.author}
        </cite>
      </motion.div>

      <div className="space-y-2">
        <button
          onClick={refreshQuote}
          className="w-full btn-secondary text-sm py-2"
        >
          💭 Câu khác
        </button>
        
        <button className="w-full btn-primary text-sm py-2">
          ❤️ Lưu câu này
        </button>
      </div>

      {/* Daily reflection prompt */}
      <div className="mt-4 p-3 glass rounded-lg border border-white/10">
        <h4 className="text-sm font-medium text-white mb-2">🤔 Suy ngẫm hôm nay</h4>
        <p className="text-xs text-white/60">
          Câu nói này có ý nghĩa gì với bạn? Hãy dành vài phút để suy ngẫm.
        </p>
      </div>
    </motion.div>
  );
};

export default QuoteWidget;
