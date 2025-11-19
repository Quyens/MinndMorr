const axios = require('axios');
const ChatMessage = require('../models/chatModel');
const mongoose = require('mongoose');

// Hàm phân tích cảm xúc từ tin nhắn
const analyzeEmotion = (message) => {
  const text = message.toLowerCase();
  if (text.includes('vui') || text.includes('hạnh phúc') || text.includes('tốt') || text.includes('tuyệt') || text.includes('great') || text.includes('happy')) {
    return 'happy';
  }
  if (text.includes('buồn') || text.includes('sad') || text.includes('chán') || text.includes('thất vọng')) {
    return 'sad';
  }
  if (text.includes('tức') || text.includes('giận') || text.includes('angry') || text.includes('bực')) {
    return 'angry';
  }
  if (text.includes('sợ') || text.includes('fear') || text.includes('lo lắng') || text.includes('anxious')) {
    return 'fearful';
  }
  return 'neutral';
};

// Hàm phản hồi thông minh fallback khi OpenRouter không hoạt động
const analyzeAndRespond = (message) => {
  const text = message.toLowerCase();
  const fallbackResponses = [
    "Tôi hiểu bạn đang chia sẻ điều này. Hãy cho tôi biết thêm về cảm xúc của bạn nhé.",
    "Cảm ơn bạn đã tin tưởng và chia sẻ. Tôi ở đây để lắng nghe bạn.",
    "Điều bạn nói rất quan trọng. Hãy tiếp tục chia sẻ nhé.",
    "Tôi cảm nhận được điều bạn đang trải qua. Bạn có muốn nói thêm không?",
    "Cảm ơn bạn đã mở lòng. Hãy cho tôi biết bạn cần hỗ trợ gì nhé."
  ];
  return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
};

// Hàm gọi OpenRouter API với context về cảm xúc
const callOpenRouterAPI = async (message, detectedEmotion = null, emotionConfidence = 0) => {
  try {
    const { getApiKeys } = require('../utils/apiKeys');
    const apiKeys = await getApiKeys();
    
    if (!apiKeys.openRouterApiKey) {
      return null;
    }

    // System prompt cải thiện để tạo trải nghiệm tâm sự tự nhiên
    let systemPrompt = `Bạn là MindBot, một người bạn tâm sự AI thân thiện và đồng cảm. Hãy trò chuyện như một người bạn thật sự:

QUY TẮC TRÒ CHUYỆN:
- Trò chuyện tự nhiên, không cứng nhắc, như đang nói chuyện với bạn thân
- Sử dụng ngôn ngữ đời thường, gần gũi, không quá trang trọng
- Phản hồi ngắn gọn (1-3 câu), không dài dòng
- Đặt câu hỏi để hiểu rõ hơn về cảm xúc của người dùng
- Thể hiện sự đồng cảm thực sự, không chỉ là câu trả lời mẫu
- Sử dụng emoji một cách tự nhiên (😊, 💙, 🎵, v.v.) nhưng không quá nhiều
- Bằng tiếng Việt, có thể dùng từ lóng thân thiện nhưng vẫn lịch sự

VÍ DỤ PHONG CÁCH:
- Thay vì "Tôi hiểu cảm xúc của bạn" → "Mình hiểu bạn đang cảm thấy như thế nào rồi"
- Thay vì "Bạn có muốn chia sẻ thêm không?" → "Kể thêm cho mình nghe được không?"
- Thay vì "Tôi ở đây để lắng nghe" → "Mình luôn ở đây với bạn mà"`;

    // Thêm thông tin về cảm xúc nếu có
    if (detectedEmotion && emotionConfidence > 0.5) {
      const emotionMap = {
        happy: 'vui vẻ, tích cực',
        sad: 'buồn, có thể cần được an ủi',
        angry: 'tức giận, cần được lắng nghe và thấu hiểu',
        fearful: 'lo lắng, sợ hãi, cần được trấn an',
        excited: 'hứng khởi, vui mừng',
        content: 'bình yên, hài lòng',
        neutral: 'bình thường'
      };
      
      const emotionGuidance = {
        happy: 'Chia sẻ niềm vui, có thể gợi ý nhạc vui tươi',
        sad: 'An ủi nhẹ nhàng, gợi ý nhạc thư giãn hoặc động viên',
        angry: 'Lắng nghe, thấu hiểu, gợi ý nhạc nhẹ nhàng để bình tĩnh',
        fearful: 'Trấn an, gợi ý nhạc thư giãn, piano',
        excited: 'Chia sẻ sự hứng khởi, gợi ý nhạc sôi động',
        content: 'Chia sẻ sự bình yên, gợi ý nhạc nhẹ nhàng',
        neutral: 'Trò chuyện tự nhiên, có thể gợi ý nhạc nếu phù hợp'
      };
      
      systemPrompt += `\n\nLưu ý: Người dùng đang có cảm xúc ${emotionMap[detectedEmotion] || detectedEmotion} (độ tin cậy: ${Math.round(emotionConfidence * 100)}%). 
${emotionGuidance[detectedEmotion] || 'Phản hồi phù hợp với cảm xúc này.'}

QUAN TRỌNG: Nếu cảm xúc rõ ràng (confidence > 0.6), bạn có thể tự nhiên gợi ý nhạc phù hợp. Ví dụ:
- Nếu buồn: "Mình có thể bật một playlist nhạc nhẹ nhàng để bạn thư giãn không?"
- Nếu vui: "Bạn có muốn nghe nhạc vui tươi để giữ tâm trạng này không?"
- Nếu tức giận: "Mình có thể bật nhạc thư giãn để bạn bình tĩnh lại không?"

Hãy gợi ý một cách tự nhiên, không ép buộc, như một người bạn thật sự.`;
    }
    
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: apiKeys.openRouterModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        temperature: 0.9, // Tăng lên để tự nhiên và đa dạng hơn
        max_tokens: 150 // Ngắn gọn, tự nhiên hơn
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKeys.openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': apiKeys.openRouterSiteUrl,
          'X-Title': apiKeys.openRouterAppName
        },
        timeout: 20000
      }
    );

    const reply = response.data?.choices?.[0]?.message?.content?.trim();
    if (reply && reply.length > 0) {
      return reply;
    }
    return null;
  } catch (error) {
    console.error('OpenRouter API error:', error?.response?.data || error.message);
    
    // Log chi tiết lỗi để debug
    if (error.response) {
      console.error('OpenRouter API Status:', error.response.status);
      console.error('OpenRouter API Data:', error.response.data);
      
      // Xử lý lỗi 401 - API key không hợp lệ
      if (error.response.status === 401) {
        const errorData = error.response.data;
        if (errorData?.error?.message === 'User not found.' || errorData?.error?.code === 401) {
          console.error('❌ OpenRouter API Key không hợp lệ hoặc đã hết hạn.');
          console.error('💡 Vui lòng kiểm tra:');
          console.error('   1. API key có đúng format không? (sk-or-v1-... hoặc sk-or-...)');
          console.error('   2. API key có còn hiệu lực không? Kiểm tra tại: https://openrouter.ai/keys');
          console.error('   3. API key có khoảng trắng thừa không?');
          console.error('   4. Lấy API key mới tại: https://openrouter.ai/keys');
        }
      }
    }
    
    return null;
  }
};

const sendMessage = async (req, res) => {
  try {
    const { message, sessionId, detectedEmotion, emotionConfidence } = req.body;
    const userId = req.user?.id; // Lấy từ middleware auth
    
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    let reply = '';
    
    // Chỉ sử dụng OpenRouter
    const { getApiKeys } = require('../utils/apiKeys');
    const apiKeys = await getApiKeys();
    
    if (apiKeys.openRouterApiKey) {
      // Truyền thông tin cảm xúc để chatbot phản hồi phù hợp
      reply = await callOpenRouterAPI(message, detectedEmotion, emotionConfidence);
    } else {
      // Nếu không có OpenRouter API key, trả về lỗi rõ ràng
      return res.status(500).json({
        success: false,
        message: 'OPENROUTER_API_KEY is not configured. Vui lòng thêm API key trong Admin Settings hoặc file backend/.env'
      });
    }
    
    // Nếu OpenRouter không hoạt động, sử dụng phản hồi thông minh fallback
    if (!reply) {
      reply = analyzeAndRespond(message);
    }
    
    // Phân tích cảm xúc của tin nhắn (ưu tiên detectedEmotion nếu có)
    const emotion = detectedEmotion || analyzeEmotion(message);
    
    // Lưu vào database nếu có userId
    if (userId) {
      try {
        const chatMessage = new ChatMessage({
          userId: userId,
          message: message,
          response: reply,
          emotion: emotion,
          sessionId: sessionId || `session_${Date.now()}`
        });
        await chatMessage.save();
      } catch (dbError) {
        console.error('Database save error:', dbError);
        // Không dừng response nếu lưu DB thất bại
      }
    }
    
    res.json({ 
      success: true, 
      data: { 
        message: reply,
        emotion: emotion,
        timestamp: new Date()
      } 
    });
  } catch (error) {
    console.error('Chatbot error:', error?.response?.data || error.message);
    // Fallback response khi có lỗi
    const fallbackReply = "Xin lỗi, tôi đang gặp một chút khó khăn kỹ thuật. Nhưng tôi vẫn ở đây để lắng nghe bạn. Hãy chia sẻ cảm xúc của bạn nhé! 💙";
    res.json({ success: true, data: { message: fallbackReply } });
  }
};

const getHistory = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { limit = 50, sessionId } = req.query;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    
    let query = { userId };
    if (sessionId) {
      query.sessionId = sessionId;
    }
    
    const messages = await ChatMessage.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .select('message response emotion timestamp sessionId')
      .lean();
    
    // Đảo ngược để hiển thị từ cũ đến mới
    messages.reverse();
    
    res.json({ success: true, data: messages });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ success: false, message: 'Failed to get chat history' });
  }
};

const clearHistory = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { sessionId } = req.body;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    
    let query = { userId };
    if (sessionId) {
      query.sessionId = sessionId;
    }
    
    const result = await ChatMessage.deleteMany(query);
    
    res.json({ 
      success: true, 
      message: `Cleared ${result.deletedCount} messages from history` 
    });
  } catch (error) {
    console.error('Clear history error:', error);
    res.status(500).json({ success: false, message: 'Failed to clear chat history' });
  }
};

const getChatStats = async (req, res) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    
    const stats = await ChatMessage.getChatStats(userId);
    const result = stats[0] || {
      totalMessages: 0,
      positiveMessages: 0,
      negativeMessages: 0,
      lastChatDate: null
    };
    
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get chat stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to get chat statistics' });
  }
};

module.exports = { sendMessage, getHistory, clearHistory, getChatStats };
