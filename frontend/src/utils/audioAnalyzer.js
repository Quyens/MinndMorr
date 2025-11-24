/**
 * Audio Feature Extraction for Emotion Recognition
 * Phân tích các đặc trưng âm thanh để nhận diện cảm xúc
 */

class AudioAnalyzer {
  constructor() {
    this.audioContext = null;
    this.analyser = null;
    this.microphone = null;
    this.dataArray = null;
    this.bufferLength = 0;
    this.isAnalyzing = false;
  }

  async initialize() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 2048;
      this.bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(this.bufferLength);
      return true;
    } catch (error) {
      console.error('Error initializing audio analyzer:', error);
      return false;
    }
  }

  async startRecording(stream) {
    if (!this.audioContext) {
      await this.initialize();
    }

    try {
      this.microphone = this.audioContext.createMediaStreamSource(stream);
      this.microphone.connect(this.analyser);
      this.isAnalyzing = true;
      return true;
    } catch (error) {
      console.error('Error starting recording:', error);
      return false;
    }
  }

  stopRecording() {
    if (this.microphone) {
      this.microphone.disconnect();
      this.microphone = null;
    }
    this.isAnalyzing = false;
  }

  /**
   * Extract audio features for emotion recognition
   * Trích xuất các đặc trưng âm thanh: pitch, energy, spectral features
   */
  extractFeatures() {
    if (!this.analyser || !this.isAnalyzing) {
      return null;
    }

    this.analyser.getByteFrequencyData(this.dataArray);
    this.analyser.getByteTimeDomainData(this.dataArray);

    // Calculate features
    const features = {
      // Energy (cường độ âm thanh)
      energy: this.calculateEnergy(),
      
      // Pitch (tần số cơ bản)
      pitch: this.calculatePitch(),
      
      // Spectral features
      spectralCentroid: this.calculateSpectralCentroid(),
      spectralRolloff: this.calculateSpectralRolloff(),
      zeroCrossingRate: this.calculateZeroCrossingRate(),
      
      // Frequency bands (low, mid, high)
      frequencyBands: this.calculateFrequencyBands(),
      
      // MFCC-like features (simplified)
      mfcc: this.calculateMFCC(),
      
      timestamp: Date.now()
    };

    return features;
  }

  calculateEnergy() {
    let sum = 0;
    for (let i = 0; i < this.bufferLength; i++) {
      const normalized = (this.dataArray[i] - 128) / 128;
      sum += normalized * normalized;
    }
    return Math.sqrt(sum / this.bufferLength);
  }

  calculatePitch() {
    // Autocorrelation method for pitch detection
    const sampleRate = this.audioContext.sampleRate;
    const minPeriod = Math.floor(sampleRate / 800); // Max 800 Hz
    const maxPeriod = Math.floor(sampleRate / 80);  // Min 80 Hz
    
    let maxCorrelation = 0;
    let bestPeriod = 0;

    for (let period = minPeriod; period < maxPeriod && period < this.bufferLength / 2; period++) {
      let correlation = 0;
      for (let i = 0; i < this.bufferLength - period; i++) {
        const sample1 = (this.dataArray[i] - 128) / 128;
        const sample2 = (this.dataArray[i + period] - 128) / 128;
        correlation += sample1 * sample2;
      }
      correlation /= (this.bufferLength - period);
      
      if (correlation > maxCorrelation) {
        maxCorrelation = correlation;
        bestPeriod = period;
      }
    }

    if (bestPeriod > 0 && maxCorrelation > 0.3) {
      return sampleRate / bestPeriod;
    }
    return 0;
  }

  calculateSpectralCentroid() {
    let weightedSum = 0;
    let magnitudeSum = 0;
    
    for (let i = 0; i < this.bufferLength; i++) {
      const magnitude = this.dataArray[i];
      weightedSum += i * magnitude;
      magnitudeSum += magnitude;
    }
    
    return magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
  }

  calculateSpectralRolloff() {
    const threshold = 0.85; // 85% of energy
    let cumulativeEnergy = 0;
    let totalEnergy = 0;
    
    for (let i = 0; i < this.bufferLength; i++) {
      totalEnergy += this.dataArray[i];
    }
    
    const targetEnergy = totalEnergy * threshold;
    
    for (let i = 0; i < this.bufferLength; i++) {
      cumulativeEnergy += this.dataArray[i];
      if (cumulativeEnergy >= targetEnergy) {
        return i / this.bufferLength;
      }
    }
    
    return 1.0;
  }

  calculateZeroCrossingRate() {
    let crossings = 0;
    for (let i = 1; i < this.bufferLength; i++) {
      const prev = (this.dataArray[i - 1] - 128) / 128;
      const curr = (this.dataArray[i] - 128) / 128;
      if ((prev >= 0 && curr < 0) || (prev < 0 && curr >= 0)) {
        crossings++;
      }
    }
    return crossings / this.bufferLength;
  }

  calculateFrequencyBands() {
    const lowEnd = Math.floor(this.bufferLength * 0.1);
    const midEnd = Math.floor(this.bufferLength * 0.5);
    
    let low = 0, mid = 0, high = 0;
    
    for (let i = 0; i < lowEnd; i++) {
      low += this.dataArray[i];
    }
    for (let i = lowEnd; i < midEnd; i++) {
      mid += this.dataArray[i];
    }
    for (let i = midEnd; i < this.bufferLength; i++) {
      high += this.dataArray[i];
    }
    
    const total = low + mid + high;
    return {
      low: total > 0 ? low / total : 0,
      mid: total > 0 ? mid / total : 0,
      high: total > 0 ? high / total : 0
    };
  }

  calculateMFCC() {
    // Simplified MFCC calculation (first 5 coefficients)
    const mfcc = [];
    const numCoeffs = 5;
    
    for (let c = 0; c < numCoeffs; c++) {
      let sum = 0;
      for (let i = 0; i < this.bufferLength; i++) {
        const magnitude = this.dataArray[i];
        sum += magnitude * Math.cos((c * Math.PI * (i + 0.5)) / this.bufferLength);
      }
      mfcc.push(sum / this.bufferLength);
    }
    
    return mfcc;
  }

  /**
   * Analyze emotion from audio features using rule-based + ML approach
   */
  analyzeEmotionFromFeatures(features) {
    if (!features) return { emotion: 'neutral', confidence: 0.5 };

    const { energy, pitch, spectralCentroid, frequencyBands, zeroCrossingRate } = features;

    // Rule-based emotion detection based on audio features
    let emotion = 'neutral';
    let confidence = 0.5;
    let scores = {
      happy: 0,
      sad: 0,
      angry: 0,
      fearful: 0,
      excited: 0,
      calm: 0,
      neutral: 0
    };

    // Happy: High energy, high pitch, bright spectrum
    if (energy > 0.3 && pitch > 200 && spectralCentroid > this.bufferLength * 0.4) {
      scores.happy = Math.min(1.0, (energy * 0.4 + (pitch / 400) * 0.3 + (spectralCentroid / this.bufferLength) * 0.3));
    }

    // Sad: Low energy, low pitch, dark spectrum
    if (energy < 0.2 && pitch < 150 && spectralCentroid < this.bufferLength * 0.3) {
      scores.sad = Math.min(1.0, ((0.2 - energy) * 2 + (150 - pitch) / 150 * 0.3 + (1 - spectralCentroid / this.bufferLength) * 0.3));
    }

    // Angry: High energy, high pitch, high zero crossing rate
    if (energy > 0.4 && zeroCrossingRate > 0.3) {
      scores.angry = Math.min(1.0, (energy * 0.4 + zeroCrossingRate * 0.4 + (pitch > 200 ? 0.2 : 0)));
    }

    // Fearful: Medium energy, high pitch variation, high frequency content
    if (energy > 0.2 && energy < 0.4 && frequencyBands.high > 0.3) {
      scores.fearful = Math.min(1.0, (energy * 0.3 + frequencyBands.high * 0.4 + (pitch > 250 ? 0.3 : 0)));
    }

    // Excited: Very high energy, high pitch, bright spectrum
    if (energy > 0.5 && pitch > 250) {
      scores.excited = Math.min(1.0, (energy * 0.5 + (pitch / 400) * 0.3 + (spectralCentroid / this.bufferLength) * 0.2));
    }

    // Calm: Low energy, stable pitch, low zero crossing
    if (energy < 0.25 && zeroCrossingRate < 0.15 && pitch > 100 && pitch < 200) {
      scores.calm = Math.min(1.0, ((0.25 - energy) * 2 + (0.15 - zeroCrossingRate) * 2 + 0.2));
    }

    // Find emotion with highest score
    let maxScore = 0;
    for (const [emotionName, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        emotion = emotionName === 'calm' ? 'neutral' : emotionName;
      }
    }

    confidence = Math.min(1.0, maxScore);

    // If no strong emotion detected, default to neutral
    if (confidence < 0.3) {
      emotion = 'neutral';
      confidence = 0.5;
    }

    return { emotion, confidence, scores, features };
  }

  /**
   * Record audio chunk and extract features
   */
  async recordChunk(duration = 2000) {
    return new Promise((resolve) => {
      const features = [];
      const interval = 50; // Extract features every 50ms
      const iterations = Math.floor(duration / interval);
      let count = 0;

      const extractInterval = setInterval(() => {
        const feature = this.extractFeatures();
        if (feature) {
          features.push(feature);
        }
        count++;
        
        if (count >= iterations) {
          clearInterval(extractInterval);
          
          // Average features over the chunk
          const avgFeatures = this.averageFeatures(features);
          const emotion = this.analyzeEmotionFromFeatures(avgFeatures);
          
          resolve({
            features: avgFeatures,
            emotion: emotion.emotion,
            confidence: emotion.confidence,
            rawFeatures: features
          });
        }
      }, interval);
    });
  }

  averageFeatures(featuresArray) {
    if (featuresArray.length === 0) return null;

    const avg = {
      energy: 0,
      pitch: 0,
      spectralCentroid: 0,
      spectralRolloff: 0,
      zeroCrossingRate: 0,
      frequencyBands: { low: 0, mid: 0, high: 0 },
      mfcc: [0, 0, 0, 0, 0]
    };

    featuresArray.forEach(f => {
      if (f) {
        avg.energy += f.energy || 0;
        avg.pitch += f.pitch || 0;
        avg.spectralCentroid += f.spectralCentroid || 0;
        avg.spectralRolloff += f.spectralRolloff || 0;
        avg.zeroCrossingRate += f.zeroCrossingRate || 0;
        
        if (f.frequencyBands) {
          avg.frequencyBands.low += f.frequencyBands.low || 0;
          avg.frequencyBands.mid += f.frequencyBands.mid || 0;
          avg.frequencyBands.high += f.frequencyBands.high || 0;
        }
        
        if (f.mfcc) {
          f.mfcc.forEach((val, idx) => {
            avg.mfcc[idx] += val || 0;
          });
        }
      }
    });

    const count = featuresArray.length;
    avg.energy /= count;
    avg.pitch /= count;
    avg.spectralCentroid /= count;
    avg.spectralRolloff /= count;
    avg.zeroCrossingRate /= count;
    avg.frequencyBands.low /= count;
    avg.frequencyBands.mid /= count;
    avg.frequencyBands.high /= count;
    avg.mfcc = avg.mfcc.map(val => val / count);

    return avg;
  }

  cleanup() {
    this.stopRecording();
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
    this.audioContext = null;
    this.analyser = null;
  }
}

export default AudioAnalyzer;

