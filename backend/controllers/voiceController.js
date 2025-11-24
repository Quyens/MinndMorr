const axios = require('axios');
const Emotion = require('../models/emotionModel');

const normalizeEmotion = (label = '') => {
  const key = label.toLowerCase();
  if (key.includes('angry') || key.includes('anger') || key.includes('tức giận') || key.includes('giận')) return 'angry';
  if (key.includes('fear') || key.includes('sợ') || key.includes('lo lắng')) return 'fearful';
  if (key.includes('disgust') || key.includes('ghê tởm')) return 'disgusted';
  if (key.includes('surprise') || key.includes('ngạc nhiên')) return 'surprised';
  if (key.includes('happy') || key.includes('joy') || key.includes('happiness') || key.includes('vui') || key.includes('hạnh phúc')) return 'happy';
  if (key.includes('sad') || key.includes('sadness') || key.includes('buồn') || key.includes('chán')) return 'sad';
  if (key.includes('calm') || key.includes('neutral') || key.includes('bình thường')) return 'neutral';
  return 'neutral';
};

// Phân tích cảm xúc từ audio features và text transcript
const analyzeVoiceEmotion = async (req, res) => {
  try {
    const { text, audioFeatures } = req.body;
    const { predictEmotionFromFeatures, combineAudioAndTextEmotion } = require('../utils/emotionML');

    // Nếu có audio features, phân tích từ audio trước
    let audioEmotion = null;
    let audioConfidence = 0;
    
    if (audioFeatures && typeof audioFeatures === 'object') {
      const audioResult = predictEmotionFromFeatures(audioFeatures);
      audioEmotion = audioResult.emotion;
      audioConfidence = audioResult.confidence;
    }

    // Nếu không có text, chỉ trả về kết quả từ audio
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      if (audioEmotion) {
        const userId = req.user?.id;
        if (userId && audioConfidence >= 0.3) {
          try {
            await Emotion.create({
              userId,
              emotion: audioEmotion,
              confidence: audioConfidence,
              source: 'voice',
              voiceData: {
                pitch: audioFeatures?.pitch || 0,
                volume: audioFeatures?.energy || 0,
                tone: audioEmotion
              },
              context: {
                timeOfDay: new Date().getHours(),
                activity: 'voice_session',
                method: 'audio_features_only'
              }
            });
          } catch (dbError) {
            console.error('Failed to save voice emotion to DB:', dbError);
          }
        }

        return res.json({
          success: true,
          data: {
            emotion: audioEmotion,
            confidence: audioConfidence,
            method: 'audio_features'
          }
        });
      }

      return res.status(400).json({
        success: false,
        message: 'Text transcript or audio features is required'
      });
    }

    const { getApiKeys } = require('../utils/apiKeys');
    const apiKeys = await getApiKeys();
    
    if (!apiKeys.openRouterApiKey) {
      return res.status(500).json({
        success: false,
        message: 'OPENROUTER_API_KEY is not configured. Vui lòng thêm API key trong Admin Settings hoặc file backend/.env',
        code: 'MISSING_API_KEY',
        helpUrl: 'https://openrouter.ai/keys'
      });
    }

    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required'
      });
    }

    // Sử dụng OpenRouter để phân tích cảm xúc từ text
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: apiKeys.openRouterModel,
        messages: [
          {
            role: 'system',
            content: 'Bạn là chuyên gia phân tích cảm xúc. Phân tích đoạn text và trả về cảm xúc chính. Chỉ trả về một trong các từ sau (bằng tiếng Anh, viết thường): happy, sad, angry, fearful, surprised, disgusted, neutral. Sau đó là dấu phẩy và số từ 0.0 đến 1.0 thể hiện độ tin cậy. Ví dụ: "happy,0.85" hoặc "sad,0.72". Không giải thích, chỉ trả về kết quả.'
          },
          {
            role: 'user',
            content: `Phân tích cảm xúc của đoạn text sau: "${text}"`
          }
        ],
        temperature: 0.3,
        max_tokens: 20
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKeys.openRouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': apiKeys.openRouterSiteUrl,
          'X-Title': apiKeys.openRouterAppName
        },
        timeout: 15000
      }
    );

    const result = response.data?.choices?.[0]?.message?.content?.trim();
    
    if (!result) {
      // Fallback: phân tích đơn giản từ keywords
      const emotion = analyzeEmotionFromText(text);
      const confidence = 0.6;
      
      // Save to database
      if (confidence >= 0.3) {
        try {
          await Emotion.create({
            userId,
            emotion,
            confidence,
            source: 'voice',
            context: {
              timeOfDay: new Date().getHours(),
              activity: 'voice_session',
              transcript: text
            }
          });
        } catch (dbError) {
          console.error('Failed to save voice emotion to DB:', dbError);
        }
      }

      return res.json({
        success: true,
        data: {
          emotion,
          confidence,
          method: 'fallback'
        }
      });
    }

    // Parse kết quả từ OpenRouter (format: "emotion,confidence")
    const parts = result.split(',');
    let emotion = 'neutral';
    let confidence = 0.5;

    if (parts.length >= 2) {
      emotion = normalizeEmotion(parts[0].trim());
      confidence = parseFloat(parts[1].trim()) || 0.5;
    } else {
      // Nếu không parse được, thử normalize toàn bộ result
      emotion = normalizeEmotion(result);
      confidence = 0.6;
    }

    // Đảm bảo confidence trong khoảng hợp lệ
    confidence = Math.max(0.0, Math.min(1.0, confidence));

    // Kết hợp kết quả từ audio features và text analysis
    let finalEmotion = emotion;
    let finalConfidence = confidence;
    let finalMethod = 'openrouter';

    if (audioEmotion && audioConfidence > 0) {
      const combined = combineAudioAndTextEmotion(audioEmotion, emotion, audioConfidence, confidence);
      finalEmotion = combined.emotion;
      finalConfidence = combined.confidence;
      finalMethod = combined.method;
    }

    // Save emotion to database (throttled - only save if significant confidence)
    if (finalConfidence >= 0.3) {
      try {
        await Emotion.create({
          userId,
          emotion: finalEmotion,
          confidence: finalConfidence,
          source: 'voice',
          voiceData: audioFeatures ? {
            pitch: audioFeatures.pitch || 0,
            volume: audioFeatures.energy || 0,
            tone: finalEmotion,
            spectralCentroid: audioFeatures.spectralCentroid || 0,
            zeroCrossingRate: audioFeatures.zeroCrossingRate || 0
          } : undefined,
          context: {
            timeOfDay: new Date().getHours(),
            activity: 'voice_session',
            transcript: text,
            method: finalMethod
          }
        });
      } catch (dbError) {
        console.error('Failed to save voice emotion to DB:', dbError);
        // Don't fail the request if DB save fails
      }
    }

    res.json({
      success: true,
      data: {
        emotion: finalEmotion,
        confidence: finalConfidence,
        method: finalMethod,
        audioEmotion: audioEmotion || null,
        textEmotion: emotion,
        combined: audioEmotion && audioEmotion !== emotion
      }
    });
  } catch (error) {
    console.error('Voice emotion error:', error?.response?.data || error.message);
    
    // Xử lý lỗi 401 - API key không hợp lệ
    if (error?.response?.status === 401) {
      const errorData = error.response.data;
      if (errorData?.error?.message === 'User not found.' || errorData?.error?.code === 401) {
        console.error('❌ OpenRouter API Key không hợp lệ hoặc đã hết hạn.');
        console.error('💡 Vui lòng kiểm tra:');
        console.error('   1. API key có đúng format không? (sk-or-v1-... hoặc sk-or-...)');
        console.error('   2. API key có còn hiệu lực không? Kiểm tra tại: https://openrouter.ai/keys');
        console.error('   3. API key có khoảng trắng thừa không?');
        console.error('   4. Lấy API key mới tại: https://openrouter.ai/keys');
        
        // Fallback: phân tích đơn giản từ keywords
        const { text } = req.body;
        if (text) {
          const emotion = analyzeEmotionFromText(text);
          const confidence = 0.5;
          
          return res.json({
            success: true,
            data: {
              emotion,
              confidence,
              method: 'fallback',
              warning: 'OpenRouter API key không hợp lệ, đang sử dụng phân tích cơ bản'
            }
          });
        }
        
        return res.status(401).json({
          success: false,
          message: 'OpenRouter API key không hợp lệ. Vui lòng kiểm tra lại API key trong file .env',
          code: 'INVALID_API_KEY'
        });
      }
    }
    
    // Fallback: phân tích đơn giản từ keywords cho các lỗi khác
    try {
      const { text } = req.body;
      if (text) {
        const emotion = analyzeEmotionFromText(text);
        const confidence = 0.5;
        
        return res.json({
          success: true,
          data: {
            emotion,
            confidence,
            method: 'fallback'
          }
        });
      }
    } catch (fallbackError) {
      console.error('Fallback analysis error:', fallbackError);
    }

    if (error?.response?.status === 503) {
      return res.status(503).json({
        success: false,
        message: 'OpenRouter service is temporarily unavailable. Please try again in a few seconds.'
      });
    }

    if (error?.response?.status === 429) {
      return res.status(429).json({
        success: false,
        message: 'Rate limit exceeded. Please try again later.'
      });
    }

    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      return res.status(504).json({
        success: false,
        message: 'Request timeout. Please try again.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to analyze voice emotion',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Fallback: phân tích cảm xúc đơn giản từ keywords
const analyzeEmotionFromText = (text) => {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('vui') || lowerText.includes('hạnh phúc') || lowerText.includes('tốt') || lowerText.includes('tuyệt') || lowerText.includes('great') || lowerText.includes('happy')) {
    return 'happy';
  }
  if (lowerText.includes('buồn') || lowerText.includes('sad') || lowerText.includes('chán') || lowerText.includes('thất vọng')) {
    return 'sad';
  }
  if (lowerText.includes('tức') || lowerText.includes('giận') || lowerText.includes('angry') || lowerText.includes('bực')) {
    return 'angry';
  }
  if (lowerText.includes('sợ') || lowerText.includes('fear') || lowerText.includes('lo lắng') || lowerText.includes('anxious')) {
    return 'fearful';
  }
  if (lowerText.includes('ngạc nhiên') || lowerText.includes('surprise') || lowerText.includes('bất ngờ')) {
    return 'surprised';
  }
  if (lowerText.includes('ghê tởm') || lowerText.includes('disgust')) {
    return 'disgusted';
  }
  return 'neutral';
};

// Phân tích cảm xúc trực tiếp từ audio (SER - Speech Emotion Recognition)
const analyzeAudioEmotion = async (req, res) => {
  try {
    const audioFile = req.file;
    const { audioFeatures } = req.body;

    if (!audioFile && !audioFeatures) {
      return res.status(400).json({
        success: false,
        message: 'Audio file or audio features is required'
      });
    }

    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required'
      });
    }

    const { analyzeEmotionFromAudio, preprocessAudio } = require('../services/serService');

    let emotionResult = null;

    // Nếu có audio file, phân tích bằng SER
    if (audioFile) {
      const audioBuffer = audioFile.buffer;
      const audioFormat = audioFile.mimetype.includes('wav') ? 'wav' : 
                         audioFile.mimetype.includes('webm') ? 'webm' : 'wav';
      
      // Preprocess audio
      const processedAudio = preprocessAudio(audioBuffer, audioFormat);
      
      // Parse audioFeatures nếu có (từ req.body dạng JSON string)
      let parsedAudioFeatures = null;
      if (audioFeatures) {
        try {
          parsedAudioFeatures = typeof audioFeatures === 'string' 
            ? JSON.parse(audioFeatures) 
            : audioFeatures;
        } catch (e) {
          console.warn('Failed to parse audioFeatures:', e);
        }
      }

      // Phân tích cảm xúc từ audio
      emotionResult = await analyzeEmotionFromAudio(
        processedAudio, 
        audioFormat, 
        parsedAudioFeatures
      );
    } else if (audioFeatures) {
      // Nếu chỉ có audio features, dùng fallback
      const { predictEmotionFromFeatures } = require('../utils/emotionML');
      const parsedFeatures = typeof audioFeatures === 'string' 
        ? JSON.parse(audioFeatures) 
        : audioFeatures;
      emotionResult = predictEmotionFromFeatures(parsedFeatures);
      emotionResult.method = 'audio_features_only';
    }

    if (!emotionResult) {
      return res.status(500).json({
        success: false,
        message: 'Failed to analyze emotion from audio'
      });
    }

    const { emotion, confidence, method } = emotionResult;

    // Save to database
    if (confidence >= 0.3) {
      try {
        await Emotion.create({
          userId,
          emotion,
          confidence,
          source: 'voice',
          voiceData: {
            pitch: audioFeatures?.pitch || 0,
            volume: audioFeatures?.energy || 0,
            tone: emotion,
            serMethod: method
          },
          context: {
            timeOfDay: new Date().getHours(),
            activity: 'voice_session',
            method: method || 'ser'
          }
        });
      } catch (dbError) {
        console.error('Failed to save SER emotion to DB:', dbError);
      }
    }

    res.json({
      success: true,
      data: {
        emotion,
        confidence,
        method: method || 'ser'
      }
    });
  } catch (error) {
    console.error('SER analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze emotion from audio',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  analyzeVoiceEmotion,
  analyzeAudioEmotion
};

