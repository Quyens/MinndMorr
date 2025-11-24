import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { chatbotAPI, activitiesAPI, voiceAPI } from '../services/api';
import { useEmotion } from '../contexts/EmotionContext';
import AudioAnalyzer from '../utils/audioAnalyzer';

const NEGATIVE_EMOTIONS = ['sad', 'angry', 'fearful', 'disgusted'];

const VoiceAssistant = () => {
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Chào bạn! Tôi là MindBot Voice. Hãy bắt đầu trò chuyện bằng giọng nói khi bạn sẵn sàng nhé. Tôi sẽ lắng nghe và phản hồi lại bằng giọng nói.',
      timestamp: new Date()
    }
  ]);
  const [sessionId, setSessionId] = useState(`voice_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const [detectedEmotion, setDetectedEmotion] = useState(null);
  const [emotionConfidence, setEmotionConfidence] = useState(0);
  const [emotionHistory, setEmotionHistory] = useState([]);
  const [pendingConsent, setPendingConsent] = useState(false);
  const [musicVideos, setMusicVideos] = useState([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [isFetchingMusic, setIsFetchingMusic] = useState(false);
  const [supports, setSupports] = useState({ stt: true, tts: true });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [emotionStats, setEmotionStats] = useState({
    total: 0,
    happy: 0,
    sad: 0,
    angry: 0,
    fearful: 0,
    surprised: 0,
    disgusted: 0,
    neutral: 0
  });

  const recognitionRef = useRef(null);
  const audioAnalyzerRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const isMountedRef = useRef(false);
  const listeningRef = useRef(false);
  const lastEmotionSaveRef = useRef(0);
  const isSpeakingRef = useRef(false);
  const lastTtsFinishedRef = useRef(0);
  const isRestartingRef = useRef(false);
  const { createEmotion } = useEmotion();
  const lastBotUtteranceRef = useRef('');
  const audioChunkRef = useRef([]);
  const audioCollectionIntervalRef = useRef(null);
  const lastTranscriptTimeRef = useRef(0);
  const lastMusicSuggestionRef = useRef(0);
  const lastSERAnalysisRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSupports({
      stt: Boolean(SpeechRecognition),
      tts: 'speechSynthesis' in window
    });

    // Initialize Audio Analyzer
    audioAnalyzerRef.current = new AudioAnalyzer();
    audioAnalyzerRef.current.initialize();

    return () => {
      isMountedRef.current = false;
      stopVoiceSession();
      if (audioAnalyzerRef.current) {
        audioAnalyzerRef.current.cleanup();
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startVoiceSession = async () => {
    // Không cần kiểm tra SpeechRecognition nữa - chỉ cần microphone
    // if (!supports.stt) {
    //   toast.error('Trình duyệt của bạn chưa hỗ trợ nhận diện giọng nói (SpeechRecognition). Hãy dùng Chrome hoặc Edge nhé!');
    //   return;
    // }
    if (isListening) return;

    try {
      // Lấy quyền truy cập microphone để phân tích audio features
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      mediaStreamRef.current = stream;
      
      // Khởi động Audio Analyzer để phân tích audio features
      if (audioAnalyzerRef.current) {
        await audioAnalyzerRef.current.startRecording(stream);
        
        // Bắt đầu thu thập audio features liên tục
        audioChunkRef.current = [];
        audioCollectionIntervalRef.current = setInterval(() => {
          if (audioAnalyzerRef.current && listeningRef.current && !isSpeakingRef.current) {
            const feature = audioAnalyzerRef.current.extractFeatures();
            if (feature) {
              audioChunkRef.current.push(feature);
              // Giữ tối đa 40 samples (2 giây với 50ms interval)
              if (audioChunkRef.current.length > 40) {
                audioChunkRef.current.shift();
              }
            }
          }
        }, 50); // Extract mỗi 50ms
      }

      // Khởi động MediaRecorder để ghi âm audio chunks cho SER
      try {
        const mimeType = MediaRecorder.isTypeSupported('audio/webm') 
          ? 'audio/webm' 
          : MediaRecorder.isTypeSupported('audio/wav') 
          ? 'audio/wav' 
          : 'audio/mp4';
        
        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: mimeType,
          audioBitsPerSecond: 128000
        });
        
        audioChunksRef.current = [];
        
        // Lưu audio chunks để gửi lên SER
        let currentAudioChunks = [];
        
        mediaRecorder.ondataavailable = async (event) => {
          if (event.data.size > 0) {
            currentAudioChunks.push(event.data);
            
            // Mỗi khi có data (mỗi 2 giây), gửi lên SER ngay
            if (listeningRef.current && !isSpeakingRef.current && currentAudioChunks.length > 0) {
              const audioBlob = new Blob(currentAudioChunks, { type: mimeType });
              currentAudioChunks = []; // Reset sau khi gửi
              
              // Gửi audio chunk lên backend để phân tích SER (không block)
              analyzeEmotionFromAudioChunk(audioBlob).catch(err => {
                console.error('SER analysis error:', err);
              });
            }
          }
        };
        
        mediaRecorder.onstop = () => {
          // Clear chunks khi stop
          currentAudioChunks = [];
          audioChunksRef.current = [];
        };
        
        // Bắt đầu ghi âm với timeslice 2 giây (ghi mỗi 2 giây một chunk)
        mediaRecorder.start(2000);
        mediaRecorderRef.current = mediaRecorder;
      } catch (error) {
        console.warn('MediaRecorder not supported or failed:', error);
      }
      
      // KHÔNG dùng Speech Recognition nữa - chỉ dùng SER để phát hiện cảm xúc
      // startSpeechRecognition(); // ĐÃ TẮT - Chỉ dùng SER
      setIsListening(true);
      listeningRef.current = true;
      toast.success('🎤 Đang lắng nghe và phân tích cảm xúc từ giọng nói của bạn...');
    } catch (error) {
      console.error('Speech recognition error:', error);
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        toast.error('Bạn cần cho phép truy cập microphone để sử dụng tính năng này.');
      } else {
        toast.error('Không thể khởi động nhận diện giọng nói. Hãy kiểm tra quyền truy cập micro.');
      }
    }
  };

  const stopVoiceSession = () => {
    listeningRef.current = false;
    isSpeakingRef.current = false;
    isRestartingRef.current = false;
    
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    // Đã tắt Speech Recognition - không cần cleanup
    // if (recognitionRef.current) {
    //   try {
    //     const currentRecognition = recognitionRef.current;
    //     currentRecognition.onend = null;
    //     currentRecognition.onerror = null;
    //     currentRecognition.onresult = null;
    //     currentRecognition.stop();
    //   } catch (error) {
    //     // Bỏ qua lỗi khi stop
    //   }
    //   recognitionRef.current = null;
    // }

    // Dừng thu thập audio features
    if (audioCollectionIntervalRef.current) {
      clearInterval(audioCollectionIntervalRef.current);
      audioCollectionIntervalRef.current = null;
    }

    // Dừng MediaRecorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (error) {
        console.warn('Error stopping MediaRecorder:', error);
      }
      mediaRecorderRef.current = null;
    }
    audioChunksRef.current = [];

    // Dừng Audio Analyzer
    if (audioAnalyzerRef.current) {
      audioAnalyzerRef.current.stopRecording();
    }

    // Dừng media stream
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    
    setIsListening(false);
  };

  const startSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    // Đảm bảo không có instance nào đang chạy
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore errors when stopping
      }
      recognitionRef.current = null;
    }

    // Tránh restart quá nhanh
    if (isRestartingRef.current) {
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'vi-VN';

    recognition.onresult = (event) => {
      const result = event.results[event.resultIndex];
      if (result?.isFinal) {
        const transcript = result[0].transcript.trim();
        if (transcript) {
          // Chỉ xử lý nếu transcript có độ dài hợp lý và không phải là tiếng ồn
          if (transcript.length >= 3 && !isNoise(transcript)) {
            lastTranscriptTimeRef.current = Date.now();
            handleTranscript(transcript);
          }
        }
      }
    };

    recognition.onerror = (event) => {
      // Bỏ qua lỗi "aborted" vì nó xảy ra khi dừng recognition một cách có chủ ý
      if (event.error === 'aborted') {
        return;
      }
      
      console.error('Speech recognition error:', event.error);
      
      if (event.error === 'not-allowed') {
        toast.error('Bạn đã từ chối quyền micro. Hãy cho phép để tiếp tục sử dụng trợ lý giọng nói.');
        stopVoiceSession();
      } else if (event.error === 'no-speech') {
        // Không cần xử lý, sẽ tự restart
      } else if (event.error === 'audio-capture') {
        toast.error('Không thể truy cập microphone. Hãy kiểm tra quyền truy cập.');
      }
      
      // Reset recognition ref khi có lỗi
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
    };

    recognition.onend = () => {
      // Đảm bảo đây là instance hiện tại
      if (recognitionRef.current !== recognition) {
        return;
      }

      if (!listeningRef.current) {
        recognitionRef.current = null;
        return;
      }
      
      // KHÔNG restart nếu đang nói (AI đang nói)
      if (isSpeakingRef.current) {
        recognitionRef.current = null;
        return; // Sẽ được restart bởi resumeRecognitionAfterTTS sau 2 giây
      }
      
      // Không restart nếu đang trong thời gian cooldown sau TTS (3 giây để an toàn)
      const timeSinceTTS = Date.now() - lastTtsFinishedRef.current;
      if (timeSinceTTS < 3000) {
        recognitionRef.current = null;
        return; // Sẽ được restart bởi resumeRecognitionAfterTTS
      }
      
      // Chỉ restart nếu đã đủ thời gian sau TTS và không đang restart
      if (!isRestartingRef.current) {
        isRestartingRef.current = true;
        recognitionRef.current = null;
        
        // Delay trước khi restart để tránh conflict
        setTimeout(() => {
          // Kiểm tra lại các điều kiện
          if (listeningRef.current && !isSpeakingRef.current) {
            const timeSinceTTSRetry = Date.now() - lastTtsFinishedRef.current;
            // Đảm bảo đã đủ 3 giây sau TTS
            if (timeSinceTTSRetry >= 3000) {
              startSpeechRecognition();
            }
          }
          isRestartingRef.current = false;
        }, 500);
      } else {
        recognitionRef.current = null;
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch (error) {
      console.warn('Failed to start recognition:', error);
      recognitionRef.current = null;
      // Retry after delay
      if (listeningRef.current && !isSpeakingRef.current) {
        setTimeout(() => {
          if (listeningRef.current && !isSpeakingRef.current) {
            startSpeechRecognition();
          }
        }, 1000);
      }
    }
  };

  const pauseRecognitionForTTS = () => {
    // Đánh dấu đang nói ngay lập tức
    isSpeakingRef.current = true;
    
    // Dừng recognition ngay lập tức và mạnh mẽ
    if (recognitionRef.current) {
      try {
        const currentRecognition = recognitionRef.current;
        
        // Xóa tất cả event handlers để tránh restart tự động
        currentRecognition.onend = null;
        currentRecognition.onerror = null;
        currentRecognition.onresult = null;
        
        // Dừng recognition
        if (currentRecognition.state === 'listening' || currentRecognition.state === 'starting') {
          currentRecognition.stop();
        }
        
        // Clear reference ngay lập tức
        recognitionRef.current = null;
      } catch (error) {
        // Bỏ qua lỗi "aborted" vì đó là hành vi mong muốn
        if (error.name !== 'InvalidStateError' && !error.message?.includes('aborted')) {
          console.warn('Failed to stop recognition for TTS:', error);
        }
        recognitionRef.current = null;
      }
    }
    
    // Đảm bảo không có recognition nào đang chạy
    isRestartingRef.current = false;
  };

  const resumeRecognitionAfterTTS = () => {
    if (!isMountedRef.current) return;
    
    // Đánh dấu thời điểm TTS kết thúc
    const ttsEndTime = Date.now();
    lastTtsFinishedRef.current = ttsEndTime;
    isSpeakingRef.current = false;
    
    if (listeningRef.current) {
      // Đợi 2 giây sau khi TTS kết thúc trước khi restart recognition
      setTimeout(() => {
        // Kiểm tra lại các điều kiện trước khi restart
        if (!isMountedRef.current || !listeningRef.current || isSpeakingRef.current) {
          return;
        }
        
        // Kiểm tra xem đã đủ 2 giây chưa
        const timeSinceTTS = Date.now() - ttsEndTime;
        if (timeSinceTTS >= 2000) {
          // Đảm bảo không có recognition nào đang chạy
          if (!recognitionRef.current && !isRestartingRef.current) {
            startSpeechRecognition();
          }
        }
      }, 2000); // Đợi đúng 2 giây
    }
  };

  const handleTranscript = async (transcript) => {
    // Filter: Kiểm tra tiếng ồn trước (đã được kiểm tra trong onresult nhưng kiểm tra lại để chắc chắn)
    if (isNoise(transcript)) {
      return;
    }
    
    // Filter: Bỏ qua transcript quá ngắn hoặc không có ý nghĩa
    if (shouldIgnoreTranscript(transcript)) {
      return;
    }

    // Xử lý lệnh điều khiển nhạc trước (không cần phân tích cảm xúc)
    if (handleVoiceCommand(transcript)) {
      return;
    }

    // KHÔNG phân tích cảm xúc từ text nữa - chỉ dùng SER (từ audio)
    // analyzeEmotionFromText(transcript); // ĐÃ TẮT - Chỉ dùng SER

    const userMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: transcript,
      timestamp: new Date()
    };
    setMessages((prev) => [...prev, userMessage]);
    lastTranscriptTimeRef.current = Date.now(); // Cập nhật thời gian transcript

    try {
      // CHỈ dùng cảm xúc từ SER (đã được phát hiện từ audio) - KHÔNG dùng text analysis
      // Nếu chưa có cảm xúc từ SER, dùng cảm xúc gần nhất từ history hoặc neutral
      const emotionToUse = detectedEmotion || (emotionHistory.length > 0 
        ? emotionHistory[emotionHistory.length - 1].emotion 
        : 'neutral');
      const confidenceToUse = emotionConfidence || (emotionHistory.length > 0 
        ? emotionHistory[emotionHistory.length - 1].confidence 
        : 0.5);
      
      console.log('🎤 Chatbot using emotion from SER:', emotionToUse, 'confidence:', confidenceToUse);

      const response = await chatbotAPI.sendMessage(
        transcript, 
        sessionId,
        emotionToUse, // Gửi cảm xúc từ SER (không phải từ text)
        confidenceToUse // Gửi độ tin cậy từ SER
      );
      if (response.success) {
        const botMessage = {
          id: `bot_${Date.now()}`,
          sender: 'bot',
          text: response.data.message,
          timestamp: new Date(),
          emotion: response.data.emotion
        };
        setMessages((prev) => [...prev, botMessage]);
        lastBotUtteranceRef.current = response.data.message || '';
        speakText(response.data.message);

        // Kiểm tra xem chatbot có gợi ý nhạc trong phản hồi không
        const botText = response.data.message.toLowerCase();
        const musicKeywords = ['nhạc', 'playlist', 'bài hát', 'bật', 'mở', 'phát'];
        const hasMusicSuggestion = musicKeywords.some(keyword => botText.includes(keyword));
        
        // Nếu chatbot gợi ý nhạc và có cảm xúc rõ ràng, tự động set pending consent
        if (hasMusicSuggestion && detectedEmotion && emotionConfidence > 0.5 && !pendingConsent) {
          setPendingConsent(true);
        }
      } else {
        throw new Error(response.message || 'Chatbot failed');
      }
    } catch (error) {
      console.error('Voice chat error:', error);
      
      // Xử lý lỗi cụ thể cho OpenRouter
      if (error.response?.status === 500 && error.response?.data?.message?.includes('OPENROUTER_API_KEY')) {
        toast.error(
          'Chưa cấu hình OpenRouter API Key. Vui lòng thêm OPENROUTER_API_KEY vào file backend/.env',
          { duration: 8000 }
        );
        const errorMessage = {
          id: `bot_error_${Date.now()}`,
          sender: 'bot',
          text: 'Xin lỗi, hệ thống chưa được cấu hình đầy đủ. Vui lòng liên hệ quản trị viên.',
          timestamp: new Date()
        };
        setMessages((prev) => [...prev, errorMessage]);
      } else if (error.response?.status === 503) {
        toast.error('OpenRouter đang bận, vui lòng thử lại sau vài giây...');
        const errorMessage = {
          id: `bot_error_${Date.now()}`,
          sender: 'bot',
          text: 'Xin lỗi, tôi đang gặp một chút khó khăn kỹ thuật. Hãy thử lại sau nhé! 💙',
          timestamp: new Date()
        };
        setMessages((prev) => [...prev, errorMessage]);
      } else {
        toast.error('MindBot đang bận, thử lại sau nhé!');
        const errorMessage = {
          id: `bot_error_${Date.now()}`,
          sender: 'bot',
          text: 'Xin lỗi, tôi đang gặp một chút khó khăn. Nhưng tôi vẫn ở đây để lắng nghe bạn. Hãy chia sẻ cảm xúc của bạn nhé! 💙',
          timestamp: new Date()
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    }
  };

  const speakText = (text) => {
    if (!supports.tts) return;
    
    // Dừng recognition NGAY LẬP TỨC trước khi bắt đầu nói
    pauseRecognitionForTTS();
    
    // Hủy bất kỳ TTS nào đang chạy
    window.speechSynthesis.cancel();
    
    // Tạo utterance mới
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    utterance.rate = 1;
    utterance.pitch = 1;
    
    // Khi TTS kết thúc, đợi 2 giây rồi mới resume recognition
    utterance.onend = () => {
      resumeRecognitionAfterTTS();
    };
    
    // Nếu có lỗi, vẫn resume sau 2 giây
    utterance.onerror = () => {
      resumeRecognitionAfterTTS();
    };
    
    // Bắt đầu nói
    window.speechSynthesis.speak(utterance);
  };

  const normalize = (str = '') =>
    str
      .toLowerCase()
      .replace(/[.,!?"'’]/g, '')
      .trim();

  // Kiểm tra xem transcript có phải là tiếng ồn không
  const isNoise = (transcript) => {
    const normalized = transcript.toLowerCase().trim();
    
    // Bỏ qua nếu quá ngắn (< 2 ký tự)
    if (normalized.length < 2) {
      return true;
    }
    
    // Danh sách từ vô nghĩa (mở rộng)
    const noiseWords = [
      'phẩy', 'phẩy phẩy', 'phẩy phẩy phẩy', 'phẩy phẩy phẩy phẩy',
      'ừ', 'ừm', 'à', 'ờ', 'hả', 'gì', 'sao',
      'ok', 'ok ok', 'ừ ừ', 'à à', 'ờ ờ', 
      'hmm', 'hmmm', 'uh', 'uhm', 'ah', 'ahh', 'oh', 'ohh', 'eh', 'ehh', 
      'um', 'umm', 'er', 'err', 'a', 'e', 'i', 'o', 'u', 
      'aa', 'ee', 'ii', 'oo', 'uu', 'aaa', 'eee', 'iii', 'ooo', 'uuu'
    ];
    
    // Kiểm tra nếu transcript chỉ là từ vô nghĩa (chính xác)
    if (noiseWords.includes(normalized)) {
      return true;
    }
    
    // Kiểm tra nếu transcript bắt đầu bằng từ vô nghĩa và quá ngắn
    const words = normalized.split(' ');
    if (words.length === 1 && noiseWords.some(word => normalized.startsWith(word))) {
      return true;
    }
    
    // Kiểm tra nếu transcript quá ngắn và chỉ là ký tự lặp lại
    if (normalized.length < 5) {
      const chars = normalized.replace(/\s/g, '').split('');
      if (chars.length > 0 && chars.every((char, i, arr) => char === arr[0])) {
        return true;
      }
    }
    
    // Kiểm tra pattern "phẩy" với các biến thể
    if (/^phẩy\s*phẩy*$/i.test(normalized) || /^phẩy+$/i.test(normalized)) {
      return true;
    }
    
    return false;
  };

  const shouldIgnoreTranscript = (transcript) => {
    if (!transcript) return true;
    
    // Bỏ qua nếu đang nói
    if (isSpeakingRef.current) {
      return true;
    }
    
    const now = Date.now();
    const timeSinceTTS = now - lastTtsFinishedRef.current;
    
    // Bỏ qua transcript trong vòng 3 giây sau khi bot nói xong (tăng từ 2s lên 3s để an toàn hơn)
    if (timeSinceTTS < 3000) {
      return true;
    }
    
    // Bỏ qua transcript quá ngắn (có thể là echo)
    if (transcript.trim().length < 3) {
      return true;
    }
    
    const normalizedTranscript = normalize(transcript);
    const normalizedBot = normalize(lastBotUtteranceRef.current);
    
    if (!normalizedBot) return false;
    
    // Bỏ qua nếu transcript giống hệt bot message
    if (normalizedTranscript === normalizedBot) {
      return true;
    }
    
    // Bỏ qua nếu transcript chứa phần lớn nội dung bot message
    if (
      normalizedTranscript.length > 8 &&
      normalizedBot.length > 8 &&
      (normalizedTranscript.includes(normalizedBot) ||
        normalizedBot.includes(normalizedTranscript))
    ) {
      return true;
    }
    
    // Bỏ qua nếu transcript bắt đầu bằng 5 từ đầu của bot message
    const firstWordsBot = normalizedBot.split(' ').slice(0, 5).join(' ');
    if (firstWordsBot && firstWordsBot.length > 10 && normalizedTranscript.startsWith(firstWordsBot)) {
      return true;
    }
    
    // Bỏ qua nếu transcript chỉ là một vài từ đầu của bot message (có thể là echo)
    if (normalizedBot.length > 20 && normalizedTranscript.length < 15) {
      const botWords = normalizedBot.split(' ');
      const transcriptWords = normalizedTranscript.split(' ');
      if (transcriptWords.length <= 3 && botWords.slice(0, transcriptWords.length).join(' ') === normalizedTranscript) {
        return true;
      }
    }
    
    return false;
  };

  // Hàm parse tên bài hát/ca sĩ từ yêu cầu
  const parseSongRequest = (text) => {
    // Pattern: "mở bài [tên]", "phát [tên]", "nghe [tên]", "bật [tên]"
    const patterns = [
      /(?:mở|phát|nghe|bật)\s+(?:bài|nhạc|bài hát)?\s*(.+)/i,
      /(?:mở|phát|nghe|bật)\s+(.+)/i,
      /(?:cho|muốn)\s+(?:nghe|mở|phát|bật)\s+(?:bài|nhạc|bài hát)?\s*(.+)/i
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        let songName = match[1].trim();
        
        // Loại bỏ các từ thừa ở cuối
        songName = songName.replace(/\s+(đi|nào|cho tôi|cho mình)$/i, '').trim();
        
        // Nếu còn lại ít nhất 2 ký tự, coi như là tên bài hát
        if (songName.length >= 2) {
          return songName;
        }
      }
    }

    return null;
  };

  // Hàm parse emotion từ yêu cầu của người dùng
  const parseEmotionFromRequest = (text) => {
    const emotionKeywords = {
      // Happy
      happy: ['vui', 'vui vẻ', 'hạnh phúc', 'tích cực', 'happy', 'joy'],
      // Sad
      sad: ['buồn', 'sad', 'buồn bã', 'thất vọng'],
      // Angry
      angry: ['tức giận', 'giận', 'angry', 'bực', 'tức'],
      // Fearful
      fearful: ['sợ', 'lo lắng', 'fear', 'anxious', 'worried'],
      // Excited
      excited: ['hứng khởi', 'phấn khích', 'excited', 'sôi động', 'năng động'],
      // Content
      content: ['bình yên', 'thư giãn', 'content', 'calm', 'peaceful', 'nhẹ nhàng'],
      // Surprised
      surprised: ['ngạc nhiên', 'surprised', 'bất ngờ'],
      // Neutral
      neutral: ['bình thường', 'neutral', 'thường', 'nhẹ nhàng']
    };

    // Tìm emotion trong text
    for (const [emotion, keywords] of Object.entries(emotionKeywords)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        return emotion;
      }
    }

    // Tìm loại nhạc cụ thể
    const musicTypes = {
      sad: ['nhạc buồn', 'nhạc ballad', 'nhạc tình buồn'],
      happy: ['nhạc vui', 'nhạc sôi động', 'nhạc remix', 'nhạc dance'],
      angry: ['nhạc rock', 'nhạc metal', 'nhạc mạnh'],
      fearful: ['nhạc piano', 'nhạc thư giãn', 'nhạc không lời'],
      excited: ['nhạc edm', 'nhạc điện tử', 'nhạc sôi động'],
      content: ['nhạc nhẹ nhàng', 'nhạc acoustic', 'nhạc chill'],
      neutral: ['nhạc nhẹ nhàng', 'nhạc background']
    };

    for (const [emotion, types] of Object.entries(musicTypes)) {
      if (types.some(type => text.includes(type))) {
        return emotion;
      }
    }

    return null;
  };

  const handleVoiceCommand = (transcript = '') => {
    const text = normalize(transcript);
    if (!text) return false;

    // Mở rộng từ khóa để nhận diện tốt hơn
    const requestMusicKeywords = [
      'mở nhạc', 'bật nhạc', 'phát nhạc', 'nghe nhạc', 'cho nghe nhạc', 'muốn nghe nhạc',
      'mở nhạc đi', 'bật nhạc đi', 'phát nhạc đi', 'nghe nhạc đi',
      'cho tôi nghe nhạc', 'muốn nghe nhạc', 'cho nghe', 'mở bài hát'
    ];
    const acceptKeywords = [
      'đồng ý', 'ok', 'ừ', 'ừm', 'có', 'được', 'mở đi', 'bật đi', 'phát đi', 
      'chơi đi', 'ok mở', 'ok bật', 'được mở', 'được bật', 'có mở', 'có bật',
      'mở nhạc đi', 'bật nhạc đi', 'phát nhạc đi', 'nghe nhạc đi'
    ];
    const rejectKeywords = ['không', 'thôi', 'để sau', 'khỏi', 'không cần', 'không muốn', 'thôi đi'];
    
    // Lệnh điều khiển nhạc - mở rộng từ khóa
    const nextMusicKeywords = [
      'bài tiếp', 'bài tiếp theo', 'bài sau', 'skip', 'next', 'đổi bài', 
      'chuyển bài', 'bài khác', 'bài mới', 'tiếp theo', 'sang bài', 'bài kế',
      'đổi nhạc', 'chuyển nhạc', 'nhạc khác', 'bài hát khác', 'bài tiếp theo đi'
    ];
    const prevMusicKeywords = [
      'bài trước', 'bài trước đó', 'back', 'previous', 'lùi lại', 'quay lại',
      'bài trước đi', 'quay lại bài trước'
    ];
    const stopMusicKeywords = [
      'tắt nhạc', 'dừng nhạc', 'stop', 'pause', 'tạm dừng', 'ngừng nhạc',
      'dừng lại', 'tắt đi', 'dừng đi', 'không nghe nữa', 'thôi nghe'
    ];

    const includesAny = (keywords) => keywords.some((kw) => text.includes(kw));

    // Xử lý đồng ý/từ chối gợi ý nhạc
    if (pendingConsent) {
      if (includesAny(acceptKeywords)) {
        handleMusicConsent(true);
        addSystemMessage('Đã nhận lệnh: bật nhạc phù hợp với cảm xúc của bạn.');
        return true;
      }

      if (includesAny(rejectKeywords)) {
        handleMusicConsent(false);
        addSystemMessage('Đã tạm hoãn phát nhạc theo yêu cầu của bạn.');
        return true;
      }
    }

    // Xử lý lệnh điều khiển nhạc
    // Lệnh chuyển bài tiếp theo / đổi nhạc
    if (includesAny(nextMusicKeywords)) {
      if (musicVideos.length > 0) {
        // Nếu đã có nhạc, chuyển bài
        nextVideo();
        const nextIndex = (currentVideoIndex + 1) % musicVideos.length;
        const nextVideoTitle = musicVideos[nextIndex]?.title || 'bài tiếp theo';
        addSystemMessage(`Đã chuyển sang: ${nextVideoTitle}`);
        speakText(`Đã chuyển sang bài tiếp theo`);
        return true;
      } else {
        // Nếu chưa có nhạc, tự động mở nhạc
        addSystemMessage('Đang mở nhạc cho bạn...');
        handleMusicConsent(true);
        return true;
      }
    }
    
    // Lệnh chuyển bài trước
    if (includesAny(prevMusicKeywords)) {
      if (musicVideos.length > 0) {
        prevVideo();
        const prevIndex = currentVideoIndex === 0 ? musicVideos.length - 1 : currentVideoIndex - 1;
        const prevVideoTitle = musicVideos[prevIndex]?.title || 'bài trước';
        addSystemMessage(`Đã chuyển về: ${prevVideoTitle}`);
        speakText(`Đã chuyển về bài trước`);
        return true;
      } else {
        // Nếu chưa có nhạc, tự động mở nhạc
        addSystemMessage('Đang mở nhạc cho bạn...');
        handleMusicConsent(true);
        return true;
      }
    }
    
    // Lệnh tắt/dừng nhạc
    if (includesAny(stopMusicKeywords)) {
      if (musicVideos.length > 0) {
        setMusicVideos([]);
        setCurrentVideoIndex(0);
        addSystemMessage('Đã tắt nhạc theo yêu cầu của bạn.');
        speakText('Đã tắt nhạc');
        toast.success('Đã tắt nhạc');
        return true;
      }
    }

    // Xử lý yêu cầu mở nhạc trực tiếp - TỰ ĐỘNG MỞ NGAY
    if (includesAny(requestMusicKeywords)) {
      // Kiểm tra xem có yêu cầu bài nhạc cụ thể không
      const songName = parseSongRequest(text);
      
      if (songName) {
        // Nếu có tên bài hát cụ thể, tìm kiếm và mở bài đó
        handleSearchAndPlaySong(songName);
        return true;
      }
      
      // Nếu không có tên bài cụ thể, kiểm tra emotion
      const requestedEmotion = parseEmotionFromRequest(text);
      
      if (requestedEmotion) {
        // Nếu có yêu cầu cụ thể về loại nhạc/emotion
        addSystemMessage(`Đang tải nhạc ${getEmotionName(requestedEmotion)} cho bạn...`);
        handleMusicConsent(true, requestedEmotion, 0.8);
        return true;
      } else {
        // Nếu không có yêu cầu cụ thể, dùng cảm xúc hiện tại hoặc neutral
        const emotionToUse = detectedEmotion || (emotionHistory.length > 0 ? emotionHistory[emotionHistory.length - 1].emotion : 'neutral');
        addSystemMessage('Đang tải playlist cho bạn...');
        handleMusicConsent(true, emotionToUse, emotionConfidence || 0.7);
        return true;
      }
    }

    return false;
  };

  const addSystemMessage = (text) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `system_${Date.now()}`,
        sender: 'bot',
        text,
        timestamp: new Date()
      }
    ]);
  };

  // Phân tích cảm xúc từ audio chunk bằng SER (Speech Emotion Recognition)
  const analyzeEmotionFromAudioChunk = async (audioBlob = null) => {
    // Throttle: chỉ phân tích mỗi 2 giây
    const now = Date.now();
    if (lastSERAnalysisRef.current && now - lastSERAnalysisRef.current < 2000) {
      return;
    }
    lastSERAnalysisRef.current = now;

    if (!audioBlob) {
      // Nếu không có audioBlob được truyền vào, thử lấy từ audioChunksRef
      if (audioChunksRef.current.length === 0) return;
      audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
    }
    
    if (isSpeakingRef.current) return; // Không phân tích khi AI đang nói

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      
      // Lấy audio features nếu có
      let audioFeatures = null;
      if (audioAnalyzerRef.current && audioChunkRef.current.length > 0) {
        const recentFeatures = audioChunkRef.current.slice(-30);
        const avgFeatures = audioAnalyzerRef.current.averageFeatures(recentFeatures);
        if (avgFeatures && avgFeatures.energy > 0.01) {
          audioFeatures = avgFeatures;
        }
      }

      // Gửi audio lên backend để phân tích bằng SER
      const response = await voiceAPI.analyzeAudioEmotion(audioBlob, audioFeatures);
      
      if (response.success && response.data) {
        const { emotion, confidence, method } = response.data;
        setDetectedEmotion(emotion);
        setEmotionConfidence(confidence);
        
        // Hiển thị method
        if (method && method.includes('ser')) {
          toast.success(`🎤 Đã phân tích cảm xúc từ giọng nói (SER)`, { duration: 2000 });
        }
        
        const newEmotionEntry = {
          emotion,
          confidence,
          timestamp: new Date()
        };
        
        setEmotionHistory((prev) => [
          ...prev.slice(-19),
          newEmotionEntry
        ]);
        
        // Update emotion statistics
        setEmotionStats((prev) => ({
          ...prev,
          total: prev.total + 1,
          [emotion]: (prev[emotion] || 0) + 1
        }));
        
        maybeSaveEmotion(emotion, confidence);
        maybeAskForMusic(emotion, confidence);

        // Trò chuyện trực tiếp dựa trên cảm xúc từ SER (tự động)
        if (confidence >= 0.6) {
          await chatBasedOnEmotion(emotion, confidence);
        }
      }
    } catch (error) {
      console.error('SER analysis error:', error);
      // Không hiển thị lỗi cho user vì đây là background process
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Trò chuyện trực tiếp dựa trên cảm xúc từ SER
  const chatBasedOnEmotion = async (emotion, confidence) => {
    // Chỉ trò chuyện nếu confidence đủ cao và chưa có transcript gần đây
    if (confidence < 0.6) return;
    
    const now = Date.now();
    const timeSinceLastChat = now - lastTranscriptTimeRef.current;
    
    // Chỉ trò chuyện nếu không có transcript trong 3 giây (tránh trùng lặp)
    if (timeSinceLastChat < 3000) return;

    try {
      // Tạo message dựa trên cảm xúc
      const emotionMessages = {
        happy: 'Bạn có vẻ đang vui vẻ! Mình rất vui khi thấy bạn hạnh phúc. Bạn muốn chia sẻ điều gì không?',
        sad: 'Mình cảm nhận bạn đang buồn. Mình ở đây để lắng nghe bạn. Bạn có muốn chia sẻ không?',
        angry: 'Mình thấy bạn có vẻ đang tức giận. Hãy hít thở sâu và chia sẻ với mình nhé.',
        fearful: 'Mình cảm nhận bạn đang lo lắng. Mình ở đây với bạn. Hãy nói cho mình biết bạn đang nghĩ gì.',
        excited: 'Bạn có vẻ đang rất hứng khởi! Mình rất vui khi thấy bạn tràn đầy năng lượng!',
        content: 'Mình cảm nhận bạn đang bình yên. Thật tuyệt khi bạn cảm thấy thoải mái như vậy.',
        neutral: 'Mình đang lắng nghe bạn. Hãy chia sẻ với mình bất cứ điều gì bạn muốn nhé.'
      };

      const message = emotionMessages[emotion] || emotionMessages.neutral;
      
      // Gửi message đến chatbot với cảm xúc đã phát hiện
      const response = await chatbotAPI.sendMessage(
        message,
        sessionId,
        emotion,
        confidence
      );

      if (response.success) {
        const botMessage = {
          id: `bot_ser_${Date.now()}`,
          sender: 'bot',
          text: response.data.message,
          timestamp: new Date(),
          emotion: response.data.emotion
        };
        setMessages((prev) => [...prev, botMessage]);
        lastBotUtteranceRef.current = response.data.message || '';
        speakText(response.data.message);
      }
    } catch (error) {
      console.error('SER chat error:', error);
      // Không hiển thị lỗi cho user
    }
  };

  // Phân tích cảm xúc từ text transcript (fallback, vẫn giữ lại)
  const analyzeEmotionFromText = async (text) => {
    if (!text || text.trim().length === 0) return;
    
    // Bỏ qua phân tích cảm xúc cho transcript quá ngắn hoặc vô nghĩa
    const normalized = text.toLowerCase().trim();
    if (normalized.length < 3 || isNoise(normalized)) {
      return;
    }
    
    // Không phân tích text nếu đã có SER analysis gần đây (ưu tiên SER)
    const now = Date.now();
    if (lastSERAnalysisRef.current && now - lastSERAnalysisRef.current < 3000) {
      return; // SER đã phân tích rồi, không cần text analysis
    }
    
    setIsAnalyzing(true);
    setAnalysisError(null);
    
    try {
      // Extract audio features từ audio chunk đã ghi
      // Lấy các features gần nhất (trong 2 giây trước khi có transcript)
      let audioFeatures = null;
      if (audioAnalyzerRef.current && audioChunkRef.current.length > 0) {
        // Lấy các features gần đây nhất (20-40 samples = 1-2 giây)
        const recentFeatures = audioChunkRef.current.slice(-30);
        const avgFeatures = audioAnalyzerRef.current.averageFeatures(recentFeatures);
        if (avgFeatures && avgFeatures.energy > 0.01) { // Chỉ dùng nếu có audio thực sự
          audioFeatures = avgFeatures;
        }
      }
      
      // Nếu không có chunk, thử extract features hiện tại
      if (!audioFeatures && audioAnalyzerRef.current) {
        const currentFeature = audioAnalyzerRef.current.extractFeatures();
        if (currentFeature && currentFeature.energy > 0.01) {
          audioFeatures = currentFeature;
        }
      }

      // Gửi cả text và audio features lên backend
      const response = await voiceAPI.analyzeEmotion(text, audioFeatures);
      if (response.success && response.data) {
        const { emotion, confidence, method } = response.data;
        setDetectedEmotion(emotion);
        setEmotionConfidence(confidence);
        
        // Hiển thị method nếu có
        if (method && method.includes('audio')) {
          toast.success(`🎵 Đã phân tích cảm xúc từ giọng nói (${method})`, { duration: 2000 });
        }
        
        const newEmotionEntry = {
          emotion,
          confidence,
          timestamp: new Date()
        };
        
        setEmotionHistory((prev) => [
          ...prev.slice(-19), // Keep last 20 entries
          newEmotionEntry
        ]);
        
        // Update emotion statistics
        setEmotionStats((prev) => ({
          ...prev,
          total: prev.total + 1,
          [emotion]: (prev[emotion] || 0) + 1
        }));
        
        maybeSaveEmotion(emotion, confidence);
        maybeAskForMusic(emotion, confidence);
      } else {
        setAnalysisError(response.message || 'Không thể phân tích cảm xúc');
      }
    } catch (error) {
      console.error('Voice emotion analyze error:', error);
      const errorMessage = error.response?.data?.message || 
                          error.message || 
                          'Lỗi khi phân tích cảm xúc. Vui lòng thử lại.';
      setAnalysisError(errorMessage);
      
      // Show user-friendly error messages
      if (error.response?.status === 503) {
        toast.error('OpenRouter đang bận, vui lòng đợi vài giây...');
      } else if (error.response?.status === 429) {
        toast.error('Quá nhiều yêu cầu. Vui lòng đợi một chút...');
      } else if (error.response?.status === 504) {
        toast.error('Hết thời gian chờ. Vui lòng thử lại...');
      } else if (error.response?.status === 500 && error.response?.data?.message?.includes('OPENROUTER_API_KEY')) {
        toast.error('Chưa cấu hình OpenRouter API Key. Vui lòng thêm OPENROUTER_API_KEY vào file backend/.env', { duration: 8000 });
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const maybeSaveEmotion = async (emotion, confidence) => {
    const now = Date.now();
    if (now - lastEmotionSaveRef.current < 15000) return;
    lastEmotionSaveRef.current = now;
    try {
      await createEmotion({
        emotion,
        confidence,
        source: 'voice',
        context: {
          timeOfDay: new Date().getHours(),
          activity: 'voice_session'
        }
      });
    } catch (error) {
      console.error('Failed to save voice emotion', error);
    }
  };

  const maybeAskForMusic = (emotion, confidence) => {
    // Chỉ gợi ý nếu confidence đủ cao và chưa có pending consent
    if (confidence < 0.5) return;
    if (pendingConsent) return;

    // Throttle: chỉ gợi ý mỗi 30 giây một lần
    const now = Date.now();
    if (lastMusicSuggestionRef.current && now - lastMusicSuggestionRef.current < 30000) {
      return;
    }
    lastMusicSuggestionRef.current = now;

    setPendingConsent(true);
    
    // Tạo message gợi ý nhạc phù hợp với cảm xúc
    const musicSuggestions = {
      happy: 'Bạn có muốn nghe nhạc vui tươi để giữ tâm trạng này không?',
      sad: 'Mình có thể bật một playlist nhạc nhẹ nhàng để bạn thư giãn không?',
      angry: 'Mình có thể bật nhạc thư giãn để bạn bình tĩnh lại không?',
      fearful: 'Bạn có muốn nghe nhạc piano nhẹ nhàng để thư giãn không?',
      excited: 'Bạn có muốn nghe nhạc sôi động để giữ năng lượng này không?',
      content: 'Bạn có muốn nghe nhạc nhẹ nhàng để thư giãn không?',
      neutral: 'Bạn có muốn nghe nhạc để thư giãn không?'
    };

    const suggestionText = musicSuggestions[emotion] || musicSuggestions.neutral;
    speakText(suggestionText);
    setMessages((prev) => [
      ...prev,
      {
        id: `bot_music_suggestion_${Date.now()}`,
        sender: 'bot',
        text: suggestionText,
        timestamp: new Date(),
        isMusicSuggestion: true
      }
    ]);
  };

  // Hàm tìm kiếm và phát bài nhạc cụ thể
  const handleSearchAndPlaySong = async (songName) => {
    setIsFetchingMusic(true);
    
    const loadingMessage = {
      id: `bot_searching_${Date.now()}`,
      sender: 'bot',
      text: `Đang tìm kiếm "${songName}" cho bạn... 🎵`,
      timestamp: new Date()
    };
    setMessages((prev) => [...prev, loadingMessage]);
    speakText(`Đang tìm kiếm ${songName} cho bạn.`);

    try {
      // Gọi API với query là tên bài hát (không dùng emotion)
      const response = await activitiesAPI.getYoutubeVideos(null, 0.8, songName);
      
      if (response.success && response.data?.length) {
        // Chỉ lấy bài đầu tiên (bài chính xác nhất)
        const firstVideo = response.data[0];
        setMusicVideos([firstVideo]);
        setCurrentVideoIndex(0);
        
        const successMessage = {
          id: `bot_song_found_${Date.now()}`,
          sender: 'bot',
          text: `Đã tìm thấy: ${firstVideo.title} 🎵`,
          timestamp: new Date()
        };
        setMessages((prev) => [...prev, successMessage]);
        speakText(`Đã tìm thấy ${firstVideo.title}. Đang phát cho bạn.`);
        toast.success(`Đã tìm thấy: ${firstVideo.title}`);
      } else {
        const errorMessage = {
          id: `bot_song_not_found_${Date.now()}`,
          sender: 'bot',
          text: `Xin lỗi, mình không tìm thấy "${songName}". Bạn thử tìm với tên khác nhé.`,
          timestamp: new Date()
        };
        setMessages((prev) => [...prev, errorMessage]);
        speakText(`Xin lỗi, mình không tìm thấy bài hát đó.`);
        toast.error('Không tìm thấy bài hát');
      }
    } catch (error) {
      console.error('Search song error:', error);
      const errorMessage = {
        id: `bot_song_error_${Date.now()}`,
        sender: 'bot',
        text: 'Xin lỗi, mình không thể tìm kiếm bài hát lúc này. Bạn thử lại sau nhé.',
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMessage]);
      speakText('Xin lỗi, mình không thể tìm kiếm bài hát lúc này.');
      toast.error('Không thể tìm kiếm bài hát');
    } finally {
      setIsFetchingMusic(false);
    }
  };

  const handleMusicConsent = async (accept, requestedEmotion = null, requestedConfidence = null) => {
    setPendingConsent(false);
    if (!accept) {
      return;
    }

    // Ưu tiên emotion được yêu cầu trực tiếp
    let emotionToUse = requestedEmotion || detectedEmotion;
    let confidenceToUse = requestedConfidence !== null ? requestedConfidence : emotionConfidence;

    if (!emotionToUse && emotionHistory.length > 0) {
      const latestEmotion = emotionHistory[emotionHistory.length - 1];
      emotionToUse = latestEmotion.emotion;
      confidenceToUse = latestEmotion.confidence;
    }

    if (!emotionToUse) {
      // Mặc định dùng neutral nếu không có cảm xúc
      emotionToUse = 'neutral';
      confidenceToUse = 0.5;
    }

    setIsFetchingMusic(true);
    
    // Thông báo đang tải
    const loadingMessage = {
      id: `bot_loading_music_${Date.now()}`,
      sender: 'bot',
      text: 'Đang tải playlist phù hợp với cảm xúc của bạn... 🎵',
      timestamp: new Date()
    };
    setMessages((prev) => [...prev, loadingMessage]);
    speakText('Đang tải playlist phù hợp với cảm xúc của bạn.');

    try {
      const response = await activitiesAPI.getYoutubeVideos(emotionToUse, confidenceToUse);
      if (response.success && response.data?.length) {
        setMusicVideos(response.data);
        setCurrentVideoIndex(0);
        
        const successMessage = {
          id: `bot_music_ready_${Date.now()}`,
          sender: 'bot',
          text: `Đã chuẩn bị ${response.data.length} bài nhạc phù hợp với cảm xúc ${getEmotionName(emotionToUse)} của bạn! 🎵`,
          timestamp: new Date()
        };
        setMessages((prev) => [...prev, successMessage]);
        speakText(`Đã chuẩn bị ${response.data.length} bài nhạc phù hợp với cảm xúc của bạn.`);
        toast.success(`Đã chuẩn bị ${response.data.length} bài nhạc phù hợp!`);
      } else {
        const errorMessage = {
          id: `bot_music_error_${Date.now()}`,
          sender: 'bot',
          text: 'Xin lỗi, mình không tìm thấy video phù hợp lúc này. Bạn thử lại sau nhé.',
          timestamp: new Date()
        };
        setMessages((prev) => [...prev, errorMessage]);
        speakText('Xin lỗi, mình không tìm thấy video phù hợp lúc này.');
        toast.error('Không tìm thấy video phù hợp');
      }
    } catch (error) {
      console.error('Music suggestion error:', error);
      const errorMessage = {
        id: `bot_music_error_${Date.now()}`,
        sender: 'bot',
        text: 'Xin lỗi, mình không thể lấy playlist lúc này. Bạn thử lại sau nhé.',
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMessage]);
      speakText('Xin lỗi, mình không thể lấy playlist lúc này.');
      toast.error('Không thể lấy playlist lúc này');
    } finally {
      setIsFetchingMusic(false);
    }
  };

  const nextVideo = () => {
    setCurrentVideoIndex((prev) => (prev + 1) % musicVideos.length);
  };

  const prevVideo = () => {
    setCurrentVideoIndex((prev) =>
      prev === 0 ? musicVideos.length - 1 : prev - 1
    );
  };

  const formatTimestamp = (date) => {
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEmotionEmoji = (emotion) => {
    const emojiMap = {
      happy: '😊',
      sad: '😢',
      angry: '😠',
      fearful: '😨',
      disgusted: '🤢',
      surprised: '😲',
      neutral: '😐'
    };
    return emojiMap[emotion] || '😐';
  };

  const getEmotionColor = (emotion) => {
    const colorMap = {
      happy: 'from-yellow-400 to-green-500',
      sad: 'from-blue-400 to-indigo-600',
      angry: 'from-red-400 to-red-600',
      fearful: 'from-purple-400 to-purple-600',
      disgusted: 'from-green-400 to-green-600',
      surprised: 'from-orange-400 to-yellow-500',
      neutral: 'from-gray-400 to-gray-600'
    };
    return colorMap[emotion] || 'from-gray-400 to-gray-600';
  };

  const getEmotionName = (emotion) => {
    const nameMap = {
      happy: 'Vui vẻ',
      sad: 'Buồn',
      angry: 'Tức giận',
      fearful: 'Sợ hãi',
      disgusted: 'Ghê tởm',
      surprised: 'Ngạc nhiên',
      neutral: 'Bình thường'
    };
    return nameMap[emotion] || emotion;
  };

  const getDominantEmotion = () => {
    const stats = emotionStats;
    const emotions = ['happy', 'sad', 'angry', 'fearful', 'surprised', 'disgusted', 'neutral'];
    let maxCount = 0;
    let dominant = 'neutral';
    
    emotions.forEach(emotion => {
      if (stats[emotion] > maxCount) {
        maxCount = stats[emotion];
        dominant = emotion;
      }
    });
    
    return { emotion: dominant, count: maxCount, total: stats.total };
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pt-28">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl font-bold text-gradient-neon mb-2">
          🎤 MindBot Voice
        </h1>
        <p className="text-white/80">
          Trò chuyện bằng giọng nói, MindBot sẽ lắng nghe, nhận diện cảm xúc và phản hồi lại bằng giọng nói.
        </p>
        {!supports.stt && (
          <p className="text-red-300 mt-2">
            Trình duyệt của bạn chưa hỗ trợ SpeechRecognition. Hãy dùng Chrome hoặc Edge nhé.
          </p>
        )}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <motion.div
            className="card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-semibold text-white">
                  Trợ lý giọng nói
                </h3>
                <p className="text-white/60 text-sm">
                  {isListening
                    ? isAnalyzing
                      ? 'Đang phân tích cảm xúc...'
                      : 'Đang lắng nghe và phân tích cảm xúc...'
                    : 'Nhấn bắt đầu để MindBot nghe bạn chia sẻ.'}
                </p>
                {isAnalyzing && (
                  <div className="flex items-center mt-2 space-x-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                    <span className="text-xs text-blue-300">Đang xử lý audio...</span>
                  </div>
                )}
                {analysisError && (
                  <p className="text-red-300 text-xs mt-1">{analysisError}</p>
                )}
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={startVoiceSession}
                  className={`btn-primary ${isListening ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isListening}
                >
                  {isListening ? (
                    <span className="flex items-center">
                      <span className="w-2 h-2 bg-red-400 rounded-full mr-2 animate-pulse"></span>
                      Đang nghe...
                    </span>
                  ) : (
                    'Bắt đầu nghe'
                  )}
                </button>
                {isListening && (
                  <button
                    onClick={stopVoiceSession}
                    className="btn-secondary"
                  >
                    Dừng lại
                  </button>
                )}
              </div>
            </div>

            <div className="h-80 overflow-y-auto space-y-4 pr-2">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs md:max-w-md px-4 py-2 rounded-2xl ${
                      message.sender === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'glass text-white'
                    }`}
                  >
                    <p className="text-sm">{message.text}</p>
                    <p className="text-xs opacity-75 mt-1">
                      {formatTimestamp(message.timestamp)}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {pendingConsent && (
            <motion.div
              className="card border border-pink-400/30"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h3 className="text-lg font-semibold text-white mb-2">
                MindBot muốn bật nhạc giúp bạn thư giãn?
              </h3>
              <p className="text-white/70 mb-4">
                Dựa trên cảm xúc hiện tại, tôi nghĩ một playlist phù hợp sẽ giúp bạn dễ chịu hơn.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => handleMusicConsent(true)}
                  className="btn-success flex-1"
                  disabled={isFetchingMusic}
                >
                  {isFetchingMusic ? 'Đang chuẩn bị...' : 'Đồng ý'}
                </button>
                <button
                  onClick={() => handleMusicConsent(false)}
                  className="btn-secondary flex-1"
                >
                  Để sau
                </button>
              </div>
            </motion.div>
          )}

          {musicVideos.length > 0 && (
            <motion.div
              className="card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gradient">🎵 Playlist theo cảm xúc</h3>
                <span className="text-white/60 capitalize">{detectedEmotion}</span>
              </div>
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-white/10">
                <iframe
                  title="YouTube player"
                  src={`https://www.youtube.com/embed/${musicVideos[currentVideoIndex].videoId}?autoplay=1`}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
              <p className="text-white font-medium mt-3">
                {musicVideos[currentVideoIndex].title}
              </p>
              <div className="flex justify-between mt-4">
                <button onClick={prevVideo} className="btn-secondary">
                  ◀ Trước
                </button>
                <button onClick={nextVideo} className="btn-secondary">
                  Tiếp ▶
                </button>
              </div>
            </motion.div>
          )}
        </div>

        <div className="space-y-6">
          <motion.div
            className="card"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h3 className="text-lg font-semibold text-gradient mb-4">
              🔍 Cảm xúc giọng nói
            </h3>
            {detectedEmotion ? (
              <motion.div
                className="text-center"
                key={detectedEmotion}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                <motion.div
                  className={`text-6xl mb-4 bg-gradient-to-br ${getEmotionColor(detectedEmotion)} bg-clip-text text-transparent`}
                  animate={{
                    scale: [1, 1.1, 1],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                >
                  {getEmotionEmoji(detectedEmotion)}
                </motion.div>
                <div className="text-white text-xl font-semibold mb-2">
                  {getEmotionName(detectedEmotion)}
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2 mb-2">
                  <motion.div
                    className={`h-2 rounded-full bg-gradient-to-r ${getEmotionColor(detectedEmotion)}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${emotionConfidence * 100}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                <p className="text-white/70 text-sm">
                  Độ tin cậy: {(emotionConfidence * 100).toFixed(1)}%
                </p>
              </motion.div>
            ) : (
              <div className="text-center py-8">
                <div className="text-4xl mb-3 opacity-50">🎤</div>
                <p className="text-white/60">
                  Chưa có dữ liệu. Hãy bắt đầu trò chuyện để MindBot phân tích cảm xúc của bạn.
                </p>
              </div>
            )}
          </motion.div>

          {emotionStats.total > 0 && (
            <motion.div
              className="card"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <h3 className="text-lg font-semibold text-gradient mb-4">
                📊 Thống kê phiên
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-white/80">Tổng phân tích:</span>
                  <span className="text-white font-semibold">{emotionStats.total}</span>
                </div>
                {(() => {
                  const dominant = getDominantEmotion();
                  return (
                    <div className="p-3 glass rounded-xl border border-white/10">
                      <div className="text-sm text-white/70 mb-1">Cảm xúc chủ đạo</div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="text-2xl">{getEmotionEmoji(dominant.emotion)}</span>
                          <span className="text-white font-medium">{getEmotionName(dominant.emotion)}</span>
                        </div>
                        <span className="text-white/80 text-sm">
                          {dominant.total > 0 ? ((dominant.count / dominant.total) * 100).toFixed(0) : 0}%
                        </span>
                      </div>
                    </div>
                  );
                })()}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {Object.entries(emotionStats)
                    .filter(([key]) => key !== 'total' && emotionStats[key] > 0)
                    .sort(([, a], [, b]) => b - a)
                    .map(([emotion, count]) => (
                      <div key={emotion} className="flex items-center justify-between p-2 glass rounded-lg">
                        <div className="flex items-center space-x-2">
                          <span>{getEmotionEmoji(emotion)}</span>
                          <span className="text-white/80 text-sm capitalize">{getEmotionName(emotion)}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-24 bg-gray-700 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full bg-gradient-to-r ${getEmotionColor(emotion)}`}
                              style={{ width: `${(count / emotionStats.total) * 100}%` }}
                            />
                          </div>
                          <span className="text-white/70 text-xs w-8 text-right">{count}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </motion.div>
          )}

          {emotionHistory.length > 0 && (
            <motion.div
              className="card"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <h3 className="text-lg font-semibold text-gradient mb-4">
                📈 Lịch sử cảm xúc gần đây
              </h3>
              
              {/* Mini timeline chart */}
              {emotionHistory.length >= 3 && (
                <div className="mb-4 p-3 glass rounded-xl border border-white/10">
                  <div className="flex items-end justify-between h-20 space-x-1">
                    {emotionHistory.slice(-10).map((item, idx) => (
                      <motion.div
                        key={`chart-${item.timestamp}-${idx}`}
                        className="flex-1 flex flex-col items-center"
                        initial={{ opacity: 0, scaleY: 0 }}
                        animate={{ opacity: 1, scaleY: 1 }}
                        transition={{ duration: 0.3 }}
                      >
                        <div
                          className={`w-full rounded-t bg-gradient-to-t ${getEmotionColor(item.emotion)}`}
                          style={{ height: `${item.confidence * 100}%` }}
                        />
                        <span className="text-xs mt-1">{getEmotionEmoji(item.emotion)}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
                {emotionHistory.slice().reverse().map((item, idx) => (
                  <motion.div
                    key={`${item.timestamp}-${idx}`}
                    className="flex items-center justify-between p-3 glass rounded-xl border border-white/10 hover:border-white/20 transition"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getEmotionEmoji(item.emotion)}</span>
                      <div>
                        <p className="text-white font-medium">{getEmotionName(item.emotion)}</p>
                        <p className="text-xs text-white/50">{formatTimestamp(item.timestamp)}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-16 bg-gray-700 rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full bg-gradient-to-r ${getEmotionColor(item.emotion)}`}
                          style={{ width: `${item.confidence * 100}%` }}
                        />
                      </div>
                      <span className="text-white/80 text-sm w-10 text-right">
                        {(item.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VoiceAssistant;

