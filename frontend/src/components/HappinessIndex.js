import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const HappinessIndex = ({ user }) => {
  const navigate = useNavigate();
  const happinessIndex = user?.happinessIndex || 50;
  
  const getHappinessLevel = (index) => {
    if (index >= 80) return { level: 'Rất hạnh phúc', color: 'text-green-600', bgColor: 'bg-green-100' };
    if (index >= 60) return { level: 'Hạnh phúc', color: 'text-blue-600', bgColor: 'bg-blue-100' };
    if (index >= 40) return { level: 'Ổn định', color: 'text-yellow-600', bgColor: 'bg-yellow-100' };
    if (index >= 20) return { level: 'Cần cải thiện', color: 'text-orange-600', bgColor: 'bg-orange-100' };
    return { level: 'Cần hỗ trợ', color: 'text-red-600', bgColor: 'bg-red-100' };
  };

  const getHappinessEmoji = (index) => {
    if (index >= 80) return '😄';
    if (index >= 60) return '😊';
    if (index >= 40) return '😐';
    if (index >= 20) return '😔';
    return '😢';
  };

  const getHappinessMessage = (index) => {
    if (index >= 80) return 'Bạn đang có một tâm trạng rất tích cực! Hãy duy trì điều này.';
    if (index >= 60) return 'Bạn đang cảm thấy khá tốt. Hãy tiếp tục những hoạt động tích cực.';
    if (index >= 40) return 'Tâm trạng của bạn đang ổn định. Có thể thử một số hoạt động mới.';
    if (index >= 20) return 'Có vẻ bạn đang gặp một số khó khăn. Hãy thử các hoạt động thư giãn.';
    return 'Bạn có thể cần hỗ trợ thêm. Hãy liên hệ với chuyên gia tâm lý nếu cần.';
  };

  const happinessLevel = getHappinessLevel(happinessIndex);
  const emoji = getHappinessEmoji(happinessIndex);
  const message = getHappinessMessage(happinessIndex);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card"
    >
      <div className="text-center mb-6">
        <div className="text-4xl mb-2">{emoji}</div>
        <h3 className="text-lg font-semibold text-gradient">Chỉ số hạnh phúc</h3>
        <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium glass border border-white/20 text-white">
          {happinessLevel.level}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-white/60 mb-2">
          <span>0</span>
          <span className="font-medium text-white">{happinessIndex}%</span>
          <span>100</span>
        </div>
        <div className="w-full bg-white/10 rounded-full h-3">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${happinessIndex}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className={`h-3 rounded-full ${
              happinessIndex >= 80 ? 'bg-green-500' :
              happinessIndex >= 60 ? 'bg-blue-500' :
              happinessIndex >= 40 ? 'bg-yellow-500' :
              happinessIndex >= 20 ? 'bg-orange-500' : 'bg-red-500'
            }`}
          />
        </div>
      </div>

      {/* Message */}
      <div className="text-center">
        <p className="text-sm text-white/80 mb-4">{message}</p>
        
        {/* Suggestions based on happiness level */}
        <div className="space-y-2">
          {happinessIndex < 60 && (
            <div className="text-xs text-white/60">
              💡 Gợi ý: Thử nghe nhạc, tập thể dục nhẹ, hoặc nói chuyện với bạn bè
            </div>
          )}
          {happinessIndex >= 60 && (
            <div className="text-xs text-white/60">
              ✨ Tuyệt vời! Hãy chia sẻ niềm vui với những người xung quanh
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 space-y-2">
        <button 
          onClick={() => navigate('/analytics')}
          className="w-full btn-primary text-sm py-2"
        >
          📊 Xem phân tích chi tiết
        </button>
        <button 
          onClick={() => navigate('/camera')}
          className="w-full btn-secondary text-sm py-2"
        >
          🎵 Nghe nhạc thư giãn
        </button>
        {happinessIndex < 40 && (
          <button 
            onClick={() => navigate('/journal')}
            className="w-full btn-success text-sm py-2"
          >
            🧘 Viết nhật ký
          </button>
        )}
      </div>
    </motion.div>
  );
};

export default HappinessIndex;
