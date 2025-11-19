import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const QuickActions = () => {
  const actions = [
    {
      title: 'Ghi lại cảm xúc',
      description: 'Chia sẻ cảm xúc hiện tại',
      icon: '📝',
      link: '/camera',
      color: 'bg-blue-100 text-blue-600 border-blue-200'
    },
    {
      title: 'Phân tích cảm xúc',
      description: 'Xem biểu đồ và thống kê',
      icon: '📊',
      link: '/analytics',
      color: 'bg-green-100 text-green-600 border-green-200'
    },
    {
      title: 'Nhật ký cảm xúc',
      description: 'Viết về cảm xúc hôm nay',
      icon: '📖',
      link: '/journal',
      color: 'bg-purple-100 text-purple-600 border-purple-200'
    },
    {
      title: 'Chat với AI',
      description: 'Nói chuyện với MindBot',
      icon: '🤖',
      link: '/chatbot',
      color: 'bg-pink-100 text-pink-600 border-pink-200'
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card"
    >
      <h3 className="text-lg font-semibold text-gradient mb-4">Hoạt động nhanh</h3>
      
      <div className="grid grid-cols-2 gap-3">
        {actions.map((action, index) => (
          <motion.div
            key={action.title}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
          >
            <Link
              to={action.link}
              className="block p-3 rounded-lg glass border border-white/20 transition-all duration-200 hover:shadow-lg hover:-translate-y-1 hover:border-white/40"
            >
              <div className="text-center">
                <div className="text-2xl mb-2">{action.icon}</div>
                <h4 className="font-medium text-sm mb-1 text-white">{action.title}</h4>
                <p className="text-xs text-white/60">{action.description}</p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Additional Quick Tips */}
      <div className="mt-6 p-4 glass rounded-lg border border-white/10">
        <h4 className="font-medium text-white mb-2">💡 Mẹo hôm nay</h4>
        <p className="text-sm text-white/60">
          Hãy dành 5 phút mỗi ngày để ghi lại cảm xúc. Điều này giúp bạn hiểu rõ hơn về bản thân và cải thiện sức khỏe tinh thần.
        </p>
      </div>
    </motion.div>
  );
};

export default QuickActions;
