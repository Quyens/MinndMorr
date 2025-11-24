/**
 * Speech Emotion Recognition (SER) Service
 * Phân tích cảm xúc trực tiếp từ audio, không qua text
 * Sử dụng các mô hình miễn phí: SpeechBrain, Wav2Vec2, CREMA-D
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Emotion mapping từ các model khác nhau về format chuẩn
const normalizeEmotion = (emotion) => {
  const lower = emotion.toLowerCase();
  
  // SpeechBrain / CREMA-D / RAVDESS emotions
  if (lower.includes('happy') || lower.includes('joy') || lower.includes('happiness')) return 'happy';
  if (lower.includes('sad') || lower.includes('sadness')) return 'sad';
  if (lower.includes('angry') || lower.includes('anger')) return 'angry';
  if (lower.includes('fear') || lower.includes('fearful')) return 'fearful';
  if (lower.includes('disgust') || lower.includes('disgusted')) return 'disgusted';
  if (lower.includes('surprise') || lower.includes('surprised')) return 'surprised';
  if (lower.includes('neutral') || lower.includes('calm')) return 'neutral';
  if (lower.includes('excited')) return 'excited';
  if (lower.includes('content')) return 'content';
  
  return 'neutral';
};

/**
 * Phân tích cảm xúc từ audio sử dụng Hugging Face Inference API (miễn phí)
 * Model: speechbrain/emotion-recognition-wav2vec2-IEMOCAP
 */
const analyzeEmotionWithHuggingFace = async (audioBuffer, audioFormat = 'wav') => {
  try {
    // Thử model SpeechBrain trước (tốt nhất cho SER)
    const models = [
      'speechbrain/emotion-recognition-wav2vec2-IEMOCAP',
      'j-hartmann/emotion-english-distilroberta-base'
    ];

    for (const model of models) {
      try {
        const apiUrl = `https://api-inference.huggingface.co/models/${model}`;
        
        // Gửi audio buffer lên Hugging Face
        const response = await axios.post(apiUrl, audioBuffer, {
          headers: {
            'Content-Type': `audio/${audioFormat}`,
            'Accept': 'application/json'
          },
          timeout: 30000 // 30 giây timeout
        });

        // Xử lý response khác nhau tùy model
        let emotions = [];
        
        if (Array.isArray(response.data)) {
          emotions = response.data;
        } else if (response.data && typeof response.data === 'object') {
          // Nếu response là object, convert thành array
          if (response.data.label) {
            emotions = [{ label: response.data.label, score: response.data.score || 1.0 }];
          } else {
            emotions = Object.entries(response.data).map(([label, score]) => ({
              label,
              score: typeof score === 'number' ? score : 0
            }));
          }
        }

        if (emotions.length > 0) {
          // Tìm emotion có score cao nhất
          let maxScore = 0;
          let predictedEmotion = 'neutral';
          
          emotions.forEach(item => {
            const score = item.score || item.confidence || 0;
            if (score > maxScore) {
              maxScore = score;
              predictedEmotion = item.label || item.emotion || 'neutral';
            }
          });

          if (maxScore > 0.1) { // Chỉ return nếu có confidence > 0.1
            return {
              emotion: normalizeEmotion(predictedEmotion),
              confidence: maxScore,
              method: `huggingface_ser_${model.split('/')[0]}`,
              rawResults: emotions
            };
          }
        }
      } catch (modelError) {
        // Nếu model này fail, thử model tiếp theo
        console.warn(`Model ${model} failed:`, modelError.message);
        continue;
      }
    }

    // Nếu tất cả models đều fail
    return null;
  } catch (error) {
    console.error('Hugging Face SER error:', error.message);
    return null;
  }
};

/**
 * Phân tích cảm xúc từ audio sử dụng audio features (fallback)
 * Sử dụng các đặc trưng audio đã extract
 */
const analyzeEmotionFromAudioFeatures = (audioFeatures) => {
  const { predictEmotionFromFeatures } = require('../utils/emotionML');
  return predictEmotionFromFeatures(audioFeatures);
};

/**
 * Main function: Phân tích cảm xúc từ audio
 * Ưu tiên: Hugging Face SER > Audio Features > Fallback
 */
const analyzeEmotionFromAudio = async (audioBuffer, audioFormat = 'wav', audioFeatures = null) => {
  try {
    // Thử Hugging Face SER trước
    const hfResult = await analyzeEmotionWithHuggingFace(audioBuffer, audioFormat);
    
    if (hfResult && hfResult.confidence > 0.3) {
      return hfResult;
    }

    // Fallback: Sử dụng audio features nếu có
    if (audioFeatures) {
      const featuresResult = analyzeEmotionFromAudioFeatures(audioFeatures);
      return {
        ...featuresResult,
        method: 'audio_features_fallback'
      };
    }

    // Final fallback
    return {
      emotion: 'neutral',
      confidence: 0.5,
      method: 'fallback'
    };
  } catch (error) {
    console.error('SER analysis error:', error);
    
    // Fallback to audio features
    if (audioFeatures) {
      return analyzeEmotionFromAudioFeatures(audioFeatures);
    }
    
    return {
      emotion: 'neutral',
      confidence: 0.5,
      method: 'error_fallback'
    };
  }
};

/**
 * Preprocess audio buffer (convert to WAV format if needed)
 */
const preprocessAudio = (audioBuffer, originalFormat = 'webm') => {
  // Nếu đã là WAV, return as is
  if (originalFormat === 'wav') {
    return audioBuffer;
  }

  // TODO: Convert WebM/MP3 to WAV nếu cần
  // Hiện tại Hugging Face có thể nhận WebM, nhưng WAV tốt hơn
  return audioBuffer;
};

module.exports = {
  analyzeEmotionFromAudio,
  analyzeEmotionWithHuggingFace,
  analyzeEmotionFromAudioFeatures,
  normalizeEmotion,
  preprocessAudio
};

