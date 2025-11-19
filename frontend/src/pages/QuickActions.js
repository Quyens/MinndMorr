import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const QuickActions = () => {
  const actions = [
    {
      title: 'Ghi lại cảm xúc',
      description: 'Phân tích qua camera',
      icon: '🎭',
      link: '/camera',
      color: 'from-blue-400 to-blue-500'
    },
    {
      title: 'Phân tích',
      description: 'Xem biểu đồ & thống kê',
      icon: '📊',
      link: '/analytics',
      color: 'from-green-400 to-green-500'
    },
    {
      title: 'Nhật ký',
      description: 'Viết về cảm xúc hôm nay',
      icon: '📖',
      link: '/journal',
      color: 'from-purple-400 to-purple-500'
    },
    {
      title: 'Chat với AI',
      description: 'Trò chuyện với MindBot',
      icon: '🤖',
      link: '/chatbot',
      color: 'from-pink-400 to-pink-500'
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card bg-white shadow-lg border border-gray-200/80"
    >
      <h3 className="text-xl font-bold text-gray-800 mb-4">Hoạt động nhanh</h3>
      
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {actions.map((action, index) => (
          <motion.div
            key={action.title}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.05, y: -5 }}
            className="group"
          >
            <Link
              to={action.link}
              className={`block p-4 rounded-xl text-white bg-gradient-to-br ${action.color} transition-all duration-300 shadow-md hover:shadow-lg`}
            >
              <div className="flex flex-col items-center text-center">
                <div className="text-4xl mb-2 transition-transform duration-300 group-hover:scale-110">{action.icon}</div>
                <h4 className="font-bold text-sm mb-1">{action.title}</h4>
                <p className="text-xs opacity-80">{action.description}</p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export default QuickActions;