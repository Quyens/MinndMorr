/**
 * Machine Learning-based Emotion Recognition from Audio Features
 * Sử dụng mô hình ML để phân tích cảm xúc từ audio features
 */

/**
 * Predict emotion from audio features using trained model logic
 * Đây là một mô hình đơn giản dựa trên rules + weights
 * Trong production, có thể thay thế bằng TensorFlow.js model hoặc API
 */
function predictEmotionFromFeatures(features) {
  if (!features || typeof features !== 'object') {
    return { emotion: 'neutral', confidence: 0.5 };
  }

  const {
    energy = 0,
    pitch = 0,
    spectralCentroid = 0,
    spectralRolloff = 0,
    zeroCrossingRate = 0,
    frequencyBands = { low: 0, mid: 0, high: 0 },
    mfcc = []
  } = features;

  // Normalize features
  const normalizedEnergy = Math.min(1.0, Math.max(0.0, energy));
  const normalizedPitch = Math.min(1.0, pitch / 500); // Normalize to 0-500 Hz range
  const normalizedSpectralCentroid = Math.min(1.0, spectralCentroid / 1024);
  const normalizedZCR = Math.min(1.0, zeroCrossingRate);

  // Emotion scores (weights learned from emotion recognition research)
  const scores = {
    happy: 0,
    sad: 0,
    angry: 0,
    fearful: 0,
    excited: 0,
    content: 0,
    neutral: 0
  };

  // Happy: High energy, high pitch, bright spectrum, positive MFCC
  scores.happy = (
    normalizedEnergy * 0.25 +
    normalizedPitch * 0.20 +
    normalizedSpectralCentroid * 0.20 +
    (frequencyBands.high || 0) * 0.15 +
    (mfcc[0] > 0 ? 0.1 : 0) +
    (normalizedZCR < 0.2 ? 0.1 : 0)
  );

  // Sad: Low energy, low pitch, dark spectrum
  scores.sad = (
    (1 - normalizedEnergy) * 0.30 +
    (1 - normalizedPitch) * 0.25 +
    (1 - normalizedSpectralCentroid) * 0.20 +
    (frequencyBands.low || 0) * 0.15 +
    (normalizedZCR < 0.15 ? 0.1 : 0)
  );

  // Angry: High energy, high ZCR, high frequency content
  scores.angry = (
    normalizedEnergy * 0.30 +
    normalizedZCR * 0.30 +
    (frequencyBands.high || 0) * 0.20 +
    (normalizedPitch > 0.4 ? 0.1 : 0) +
    (spectralRolloff > 0.7 ? 0.1 : 0)
  );

  // Fearful: Medium energy, high pitch variation, high frequency
  scores.fearful = (
    (normalizedEnergy > 0.2 && normalizedEnergy < 0.5 ? 1 : 0) * 0.25 +
    (frequencyBands.high || 0) * 0.30 +
    (normalizedPitch > 0.5 ? 0.25 : 0) +
    (normalizedZCR > 0.25 ? 0.2 : 0)
  );

  // Excited: Very high energy, high pitch, bright
  scores.excited = (
    (normalizedEnergy > 0.6 ? normalizedEnergy : 0) * 0.35 +
    (normalizedPitch > 0.5 ? normalizedPitch : 0) * 0.30 +
    normalizedSpectralCentroid * 0.20 +
    (frequencyBands.high || 0) * 0.15
  );

  // Content: Medium energy, stable pitch, balanced spectrum
  scores.content = (
    (normalizedEnergy > 0.2 && normalizedEnergy < 0.4 ? 1 : 0) * 0.30 +
    (normalizedPitch > 0.3 && normalizedPitch < 0.5 ? 1 : 0) * 0.25 +
    (frequencyBands.mid || 0) * 0.25 +
    (normalizedZCR < 0.2 ? 0.2 : 0)
  );

  // Neutral: Balanced features
  scores.neutral = (
    (normalizedEnergy > 0.2 && normalizedEnergy < 0.4 ? 1 : 0) * 0.25 +
    (normalizedPitch > 0.2 && normalizedPitch < 0.4 ? 1 : 0) * 0.25 +
    (normalizedZCR < 0.25 ? 0.25 : 0) +
    0.25 // Base neutral score
  );

  // Find emotion with highest score
  let maxScore = 0;
  let predictedEmotion = 'neutral';

  for (const [emotion, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      predictedEmotion = emotion;
    }
  }

  // Normalize confidence
  const confidence = Math.min(1.0, Math.max(0.0, maxScore));

  return {
    emotion: predictedEmotion,
    confidence: confidence,
    scores: scores,
    method: 'ml_audio_features'
  };
}

/**
 * Combine audio features with text analysis for better accuracy
 */
function combineAudioAndTextEmotion(audioEmotion, textEmotion, audioConfidence, textConfidence) {
  // Weight: 60% audio, 40% text (vì audio features có thể phát hiện cảm xúc tốt hơn)
  const audioWeight = 0.6;
  const textWeight = 0.4;

  // If emotions match, increase confidence
  if (audioEmotion === textEmotion) {
    const combinedConfidence = Math.min(1.0, 
      (audioConfidence * audioWeight + textConfidence * textWeight) * 1.2
    );
    return {
      emotion: audioEmotion,
      confidence: combinedConfidence,
      method: 'combined_audio_text'
    };
  }

  // If emotions differ, use the one with higher confidence
  if (audioConfidence > textConfidence) {
    return {
      emotion: audioEmotion,
      confidence: audioConfidence * 0.9, // Slightly reduce if conflict
      method: 'audio_primary'
    };
  } else {
    return {
      emotion: textEmotion,
      confidence: textConfidence * 0.9,
      method: 'text_primary'
    };
  }
}

module.exports = {
  predictEmotionFromFeatures,
  combineAudioAndTextEmotion
};

