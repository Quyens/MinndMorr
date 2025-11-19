import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { chatbotAPI } from '../services/api';
import toast from 'react-hot-toast';

const Chatbot = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(`session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [chatStats, setChatStats] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Load chat history and stats
    loadChatHistory();
    loadChatStats();
  }, [sessionId]);

  const loadChatHistory = async () => {
    try {
      const response = await chatbotAPI.getConversationHistory(50, sessionId);
      if (response.success && response.data.length > 0) {
        const formattedMessages = response.data.map(msg => ({
          id: msg._id,
          text: msg.message,
          sender: 'user',
          timestamp: new Date(msg.timestamp),
          emotion: msg.emotion
        })).concat(response.data.map(msg => ({
          id: msg._id + '_response',
          text: msg.response,
          sender: 'bot',
          timestamp: new Date(msg.timestamp),
          emotion: msg.emotion
        }))).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        
        setMessages(formattedMessages);
      } else {
        // Initialize with welcome message if no history
        setMessages([
          {
            id: 1,
            text: "Xin chào! Tôi là MindBot, trợ lý AI của bạn. Tôi ở đây để lắng nghe và hỗ trợ bạn. Hãy chia sẻ cảm xúc hoặc suy nghĩ của bạn nhé! 😊",
            sender: 'bot',
            timestamp: new Date()
          }
        ]);
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
      // Fallback to welcome message
      setMessages([
        {
          id: 1,
          text: "Xin chào! Tôi là MindBot, trợ lý AI của bạn. Tôi ở đây để lắng nghe và hỗ trợ bạn. Hãy chia sẻ cảm xúc hoặc suy nghĩ của bạn nhé! 😊",
          sender: 'bot',
          timestamp: new Date()
        }
      ]);
    }
  };

  const startNewSession = () => {
    const newId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setSessionId(newId);
    setMessages([
      {
        id: 1,
        text: "Bắt đầu phiên trò chuyện mới. Bạn muốn chia sẻ điều gì hôm nay?",
        sender: 'bot',
        timestamp: new Date()
      }
    ]);
  };

  const loadChatStats = async () => {
    try {
      const response = await chatbotAPI.getChatStats();
      if (response.success) {
        setChatStats(response.data);
      }
    } catch (error) {
      console.error('Error loading chat stats:', error);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await chatbotAPI.sendMessage(inputMessage, sessionId);
      
      if (response.success) {
        const botMessage = {
          id: Date.now() + 1,
          text: response.data.message,
          sender: 'bot',
          timestamp: new Date(),
          emotion: response.data.emotion
        };
        setMessages(prev => [...prev, botMessage]);
        
        // Reload stats after sending message
        loadChatStats();
      } else {
        throw new Error(response.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = {
        id: Date.now() + 1,
        text: "Xin lỗi, tôi gặp một chút khó khăn. Hãy thử lại sau nhé! 😅",
        sender: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
      toast.error('Không thể gửi tin nhắn');
    } finally {
      setIsLoading(false);
    }
  };

  const getBotAvatar = () => {
    const avatars = ['🤖', '🧠', '💭', '😊', '🌟'];
    return avatars[Math.floor(Math.random() * avatars.length)];
  };

  const getQuickReplies = () => [
    "Tôi cảm thấy buồn hôm nay",
    "Làm sao để cải thiện tâm trạng?",
    "Tôi đang stress về công việc",
    "Cảm ơn bạn đã lắng nghe"
  ];

  const handleQuickReply = (reply) => {
    setInputMessage(reply);
  };

  const handleClearHistory = async () => {
    if (window.confirm('Bạn có chắc muốn xóa lịch sử trò chuyện?')) {
      try {
        const response = await chatbotAPI.clearHistory(sessionId);
        if (response.success) {
          setMessages([
            {
              id: 1,
              text: "Xin chào! Tôi là MindBot, trợ lý AI của bạn. Tôi ở đây để lắng nghe và hỗ trợ bạn. Hãy chia sẻ cảm xúc hoặc suy nghĩ của bạn nhé! 😊",
              sender: 'bot',
              timestamp: new Date()
            }
          ]);
          loadChatStats();
          toast.success('Đã xóa lịch sử trò chuyện');
        }
      } catch (error) {
        console.error('Error clearing history:', error);
        toast.error('Không thể xóa lịch sử');
      }
    }
  };

  const getEmotionIcon = (emotion) => {
    const emotionIcons = {
      positive: '😊',
      negative: '😔',
      neutral: '😐',
      mixed: '😕'
    };
    return emotionIcons[emotion] || '😐';
  };

  const getEmotionColor = (emotion) => {
    const emotionColors = {
      positive: 'text-green-600',
      negative: 'text-red-600',
      neutral: 'text-gray-300',
      mixed: 'text-yellow-600'
    };
    return emotionColors[emotion] || 'text-gray-300';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pt-28">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl font-bold text-gradient-neon mb-2">
          🤖 MindBot - Trợ lý AI
        </h1>
        <p className="text-white/80">
          Chia sẻ cảm xúc và nhận lời khuyên từ AI thông minh
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Chat Interface */}
        <div className="lg:col-span-3">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card h-96 flex flex-col"
          >
            {/* Chat Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">{getBotAvatar()}</div>
                <div>
                  <h3 className="font-semibold text-white">MindBot</h3>
                  <p className="text-sm text-green-400">Đang hoạt động</p>
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={startNewSession}
                  className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                >
                  🆕 Phiên mới
                </button>
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  📜 Lịch sử
                </button>
                <button
                  onClick={handleClearHistory}
                  className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                >
                  🗑️ Xóa
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                      message.sender === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'glass text-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <p className="text-sm flex-1">{message.text}</p>
                      {message.emotion && (
                        <span className={`ml-2 text-lg ${getEmotionColor(message.emotion)}`}>
                          {getEmotionIcon(message.emotion)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs opacity-75 mt-1">
                      {message.timestamp.toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </motion.div>
              ))}
              
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="glass text-white px-4 py-2 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                      <span className="text-sm">MindBot đang suy nghĩ...</span>
                    </div>
                  </div>
                </motion.div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Nhập tin nhắn của bạn..."
                  className="flex-1 form-input"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={!inputMessage.trim() || isLoading}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? '⏳' : '📤'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
      

          {/* Conversation Stats */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="card"
          >
            <h3 className="text-lg font-semibold text-gradient mb-4">
              📊 Thống kê
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-white/60">Tin nhắn hôm nay</span>
                <span className="font-medium text-white">{messages.filter(m => m.sender === 'user').length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Tổng tin nhắn</span>
                <span className="font-medium text-white">{chatStats?.totalMessages || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Tích cực</span>
                <span className="font-medium text-green-400">{chatStats?.positiveMessages || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Tiêu cực</span>
                <span className="font-medium text-red-400">{chatStats?.negativeMessages || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Thời gian trò chuyện</span>
                <span className="font-medium">
                  {messages.length > 0 ? 
                    Math.round((new Date() - new Date(messages[0].timestamp)) / (1000 * 60)) : 0} phút
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
