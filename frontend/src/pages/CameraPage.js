import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import Webcam from 'react-webcam';
import { useEmotion } from '../contexts/EmotionContext';
import toast from 'react-hot-toast';
import * as faceapi from 'face-api.js';
import { chatbotAPI } from '../services/api';

const CameraPage = () => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState(null);
  const [confidence, setConfidence] = useState(0);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [detectionHistory, setDetectionHistory] = useState([]);
  const [isLoadingMusic, setIsLoadingMusic] = useState(false);
  const [ytVideos, setYtVideos] = useState([]);
  const [currentYtIndex, setCurrentYtIndex] = useState(0);
  const [iframeKey, setIframeKey] = useState(0); // Key để force re-render iframe
  const [messages, setMessages] = useState([]);
  const [sessionId] = useState(`camera_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const detectionIntervalRef = useRef(null);
  const drawIntervalRef = useRef(null);
  const lastChatRef = useRef(0);
  const lastEmotionRef = useRef(null);
  const isDetectingRef = useRef(false);
  const currentEmotionRef = useRef(null);
  const confidenceRef = useRef(0);
  const { createEmotion } = useEmotion();

  // Load face-api models
  useEffect(() => {
    const loadModels = async () => {
      try {
        // Init TF backend for browser
        if (faceapi?.tf?.setBackend) {
          try {
            await faceapi.tf.setBackend('webgl');
          } catch (_) {
            await faceapi.tf.setBackend('cpu');
          }
          if (faceapi?.tf?.ready) {
            await faceapi.tf.ready();
          }
        }

        const MODEL_URL = (process.env.PUBLIC_URL || '') + '/models';
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
        ]);
        setIsModelLoaded(true);
        toast.success('AI models đã sẵn sàng!');
      } catch (error) {
        console.error('Error loading models:', error);
        toast.error('Không thể tải AI models');
      }
    };

    loadModels();
    
    // Cleanup khi unmount
    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
      if (drawIntervalRef.current) {
        clearInterval(drawIntervalRef.current);
      }
      stopVoiceCommands();
    };
  }, []);

  const detectEmotion = async () => {
    if (!webcamRef.current || !isModelLoaded) return;

    const video = webcamRef.current.video;
    const canvas = canvasRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    try {
      const detections = await faceapi
        .detectAllFaces(
          video,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 })
        )
        .withFaceLandmarks()
        .withFaceExpressions();

      if (detections.length > 0) {
        const detection = detections[0];
        const expressions = detection.expressions;
        
        // Find the emotion with highest confidence
        const emotionNames = {
          neutral: 'neutral',
          happy: 'happy',
          sad: 'sad',
          angry: 'angry',
          fearful: 'fearful',
          disgusted: 'disgusted',
          surprised: 'surprised'
        };

        let maxConfidence = 0;
        let detectedEmotion = 'neutral';

        Object.entries(expressions).forEach(([emotion, confidence]) => {
          if (confidence > maxConfidence) {
            maxConfidence = confidence;
            detectedEmotion = emotionNames[emotion] || 'neutral';
          }
        });

        // Cập nhật state để hiển thị
        setCurrentEmotion(detectedEmotion);
        setConfidence(maxConfidence);
        // Cập nhật ref để dùng trong interval
        currentEmotionRef.current = detectedEmotion;
        confidenceRef.current = maxConfidence;

        // Draw face landmarks and bounding box
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        // Always mirror canvas to match mirrored webcam
        ctx.scale(-1, 1);
        ctx.translate(-canvas.width, 0);
        
        const resizedDetections = faceapi.resizeResults(detections, {
          width: video.videoWidth,
          height: video.videoHeight
        });

        faceapi.draw.drawDetections(canvas, resizedDetections);
        faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
        faceapi.draw.drawFaceExpressions(canvas, resizedDetections);

        // Add emotion text
        if (resizedDetections[0]) {
          const box = resizedDetections[0].detection.box;
          ctx.fillStyle = '#FF6B6B';
          ctx.font = 'bold 20px Arial';
          ctx.fillText(
            `${detectedEmotion} (${Math.round(maxConfidence * 100)}%)`,
            box.x,
            box.y - 10
          );
        }
        ctx.restore();
      } else {
        // Không phát hiện khuôn mặt - xóa canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    } catch (error) {
      console.error('Detection error:', error);
    }
  };

  const fetchMusicSuggestions = async (emotion, conf = 0.5) => {
    try {
      if (!emotion) return;
      setIsLoadingMusic(true);
      // AI sẽ tính toán từ khóa tìm nhạc phù hợp dựa trên cảm xúc và độ tin cậy, chỉ dùng YouTube
      try {
        const yt = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/activities/youtube?emotion=${encodeURIComponent(emotion)}&confidence=${conf}`);
        const ytData = await yt.json();
        if (ytData?.success && ytData?.data) {
          const videos = Array.isArray(ytData.data) ? ytData.data : [ytData.data];
          const validVideos = videos.filter(v => v?.videoId);
          if (validVideos.length > 0) {
            setYtVideos(validVideos);
            setCurrentYtIndex(0);
            setIframeKey(prev => prev + 1); // Force re-render iframe
            toast.success(`Đã tìm thấy ${validVideos.length} video phù hợp! Tự động phát nhạc...`);
          } else {
            setYtVideos([]);
            setCurrentYtIndex(0);
            toast.error('Không tìm thấy video phù hợp');
          }
        } else {
          setYtVideos([]);
          setCurrentYtIndex(0);
          // Hiển thị thông báo lỗi nếu có
          if (ytData?.message) {
            if (ytData.code === 'MISSING_API_KEY') {
              toast.error(ytData.message, { duration: 5000 });
            } else {
              toast.error(ytData.message);
            }
          }
        }
      } catch (fetchError) {
        console.error('Fetch YouTube error:', fetchError);
        setYtVideos([]);
        setCurrentYtIndex(0);
        toast.error('Lỗi kết nối khi tải video. Vui lòng thử lại.');
      }
    } catch (e) {
      console.error('YouTube music suggestion error:', e);
      setYtVideos([]);
      toast.error('Lỗi khi tải gợi ý nhạc');
    } finally {
      setIsLoadingMusic(false);
    }
  };

  const getYoutubeQueryForEmotion = (emotion) => {
    const map = {
      happy: 'nhạc việt vui official audio',
      excited: 'nhạc việt sôi động official audio',
      content: 'nhạc việt nhẹ nhàng official audio',
      sad: 'nhạc việt buồn official audio',
      angry: 'nhạc việt rock official audio',
      fearful: 'nhạc việt piano thư giãn official audio',
      disgusted: 'nhạc việt chill official audio',
      surprised: 'nhạc việt remix official audio',
      neutral: 'nhạc việt nhẹ nhàng official audio'
    };
    return map[emotion] || `nhạc việt ${emotion} official audio`;
  };

  // Throttle: chỉ gọi khi cảm xúc thay đổi và cách lần trước >= 5s
  const lastFetchRef = useRef({ emotion: null, ts: 0 });
  useEffect(() => {
    if (!currentEmotion || confidence === 0) return;
    const now = Date.now();
    const { emotion: lastEmotion, ts } = lastFetchRef.current;
    if (lastEmotion === currentEmotion && now - ts < 5000) return;
    lastFetchRef.current = { emotion: currentEmotion, ts: now };
    // AI sẽ tính toán từ khóa tìm nhạc phù hợp dựa trên cảm xúc và độ tin cậy
    fetchMusicSuggestions(currentEmotion, confidence);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentEmotion, confidence]);

  // Nhận diện cảm xúc: vẽ liên tục trên canvas, nhưng chỉ lưu/phân tích mỗi 5 giây
  const startDetection = () => {
    setIsDetecting(true);
    isDetectingRef.current = true;
    
    // Dừng interval cũ nếu có
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
    if (drawIntervalRef.current) {
      clearInterval(drawIntervalRef.current);
      drawIntervalRef.current = null;
    }
    
    // Nhận diện và vẽ liên tục trên canvas (mỗi 100ms để mượt)
    drawIntervalRef.current = setInterval(() => {
      // Dùng ref thay vì state để tránh closure issue
      if (isDetectingRef.current && webcamRef.current && isModelLoaded) {
        detectEmotion(); // Vẽ và cập nhật state
      }
    }, 100);
    
    // Lưu và phân tích cảm xúc mỗi 5 giây
    detectionIntervalRef.current = setInterval(() => {
      // Dùng ref thay vì state để lấy giá trị mới nhất
      if (isDetectingRef.current && currentEmotionRef.current && confidenceRef.current > 0.5) {
        const emotion = currentEmotionRef.current;
        const conf = confidenceRef.current;
        
        // Lưu cảm xúc và trò chuyện với AI
        saveEmotionSilently(emotion, conf);
        
        // AI tự động trò chuyện (throttle 10 giây)
        const now = Date.now();
        if (now - lastChatRef.current > 10000 && emotion !== lastEmotionRef.current) {
          lastChatRef.current = now;
          lastEmotionRef.current = emotion;
          chatBasedOnEmotion(emotion, conf);
        }
        
        // Tự động tạo playlist nhạc theo cảm xúc
        fetchMusicSuggestions(emotion, conf);
      }
    }, 5000);
    
    // Nhận diện ngay lần đầu
    detectEmotion();
    
    // Tự động tạo playlist nhạc theo cảm xúc ban đầu sau 3 giây (đợi detectEmotion chạy)
    setTimeout(() => {
      if (currentEmotionRef.current && confidenceRef.current > 0.5) {
        fetchMusicSuggestions(currentEmotionRef.current, confidenceRef.current);
      }
    }, 3000);
    
    // Bắt đầu nhận lệnh điều khiển nhạc bằng giọng nói
    startVoiceCommands();
  };
  

  const stopDetection = () => {
    setIsDetecting(false);
    isDetectingRef.current = false;
    
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
    if (drawIntervalRef.current) {
      clearInterval(drawIntervalRef.current);
      drawIntervalRef.current = null;
    }
    // Xóa canvas khi dừng
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    stopVoiceCommands();
  };

  // Lưu cảm xúc tự động (không hiển thị toast)
  const saveEmotionSilently = async (emotion, conf) => {
    if (!emotion) return;

    try {
      const emotionData = {
        emotion: emotion,
        confidence: conf,
        source: 'face',
        faceData: {
          expressions: {}
        },
        context: {
          timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                    new Date().getHours() < 18 ? 'afternoon' : 'evening',
          activity: 'emotion_detection',
          socialContext: 'alone'
        },
        intensity: Math.round(conf * 10),
        mood: conf > 0.7 ? 'very_positive' : 
              conf > 0.5 ? 'positive' : 
              conf > 0.3 ? 'neutral' : 'negative'
      };

      await createEmotion(emotionData);
      
      setDetectionHistory(prev => [...prev.slice(-4), {
        emotion: emotion,
        confidence: conf,
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error('Save emotion error:', error);
    }
  };

  // AI trò chuyện dựa trên cảm xúc
  const chatBasedOnEmotion = async (emotion, conf) => {
    if (conf < 0.5) return;

    try {
      const emotionMessages = {
        happy: 'Mình thấy bạn đang vui vẻ! Thật tuyệt khi thấy bạn hạnh phúc như vậy.',
        sad: 'Mình cảm nhận bạn đang buồn. Mình ở đây để lắng nghe bạn.',
        angry: 'Mình thấy bạn có vẻ đang tức giận. Hãy hít thở sâu và bình tĩnh nhé.',
        fearful: 'Mình cảm nhận bạn đang lo lắng. Mình ở đây với bạn.',
        excited: 'Bạn có vẻ đang rất hứng khởi! Thật tuyệt!',
        content: 'Mình cảm nhận bạn đang bình yên. Thật tốt khi bạn cảm thấy thoải mái.',
        neutral: 'Mình đang quan sát cảm xúc của bạn. Hãy chia sẻ với mình nếu bạn muốn.'
      };

      const message = emotionMessages[emotion] || emotionMessages.neutral;
      
      const response = await chatbotAPI.sendMessage(
        message,
        sessionId,
        emotion,
        conf
      );

      if (response.success) {
        const botMessage = {
          id: `bot_${Date.now()}`,
          sender: 'bot',
          text: response.data.message,
          timestamp: new Date()
        };
        setMessages((prev) => [...prev.slice(-4), botMessage]);
        
        // Phát âm phản hồi
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(response.data.message);
          utterance.lang = 'vi-VN';
          window.speechSynthesis.speak(utterance);
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
    }
  };

  // Điều khiển nhạc bằng giọng nói
  const startVoiceCommands = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('Speech Recognition not supported');
      return;
    }

    if (recognitionRef.current) {
      return; // Đã chạy rồi
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'vi-VN';

    recognition.onresult = (event) => {
      const transcript = event.results[event.resultIndex][0].transcript.toLowerCase().trim();
      handleVoiceCommand(transcript);
    };

    recognition.onerror = (event) => {
      console.warn('Speech recognition error:', event.error);
    };

    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  };

  const stopVoiceCommands = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  // Xử lý lệnh điều khiển nhạc
  const handleVoiceCommand = (transcript) => {
    const text = transcript.toLowerCase();
    
    // Lệnh mở nhạc
    if (text.includes('mở nhạc') || text.includes('bật nhạc') || text.includes('phát nhạc')) {
      if (ytVideos.length > 0) {
        // Nếu đã có nhạc, force re-render để phát
        setIframeKey(prev => prev + 1);
        toast.success('Đã mở nhạc');
      } else if (currentEmotionRef.current && confidenceRef.current > 0.5) {
        fetchMusicSuggestions(currentEmotionRef.current, confidenceRef.current);
        toast.success('Đang tải nhạc phù hợp với cảm xúc của bạn...');
      } else {
        toast.error('Chưa phát hiện cảm xúc. Hãy bắt đầu phân tích trước.');
      }
      return true;
    }
    
    // Lệnh đổi bài / bài tiếp theo
    if (text.includes('đổi bài') || text.includes('bài tiếp') || text.includes('bài sau') || 
        text.includes('next') || text.includes('skip')) {
      if (ytVideos.length > 0) {
        setCurrentYtIndex(prev => (prev + 1) % ytVideos.length);
        setIframeKey(prev => prev + 1); // Force re-render để phát bài mới
        toast.success('Đã chuyển sang bài tiếp theo');
      } else {
        toast.error('Chưa có nhạc để chuyển');
      }
      return true;
    }
    
    // Lệnh bài trước
    if (text.includes('bài trước') || text.includes('previous') || text.includes('back')) {
      if (ytVideos.length > 0) {
        setCurrentYtIndex(prev => prev === 0 ? ytVideos.length - 1 : prev - 1);
        setIframeKey(prev => prev + 1); // Force re-render để phát bài mới
        toast.success('Đã chuyển về bài trước');
      } else {
        toast.error('Chưa có nhạc để chuyển');
      }
      return true;
    }
    
    // Lệnh tắt nhạc
    if (text.includes('tắt nhạc') || text.includes('dừng nhạc') || text.includes('stop')) {
      setYtVideos([]);
      setCurrentYtIndex(0);
      toast.success('Đã tắt nhạc');
      return true;
    }
    
    return false;
  };

  const saveEmotion = async () => {
    if (!currentEmotion) {
      toast.error('Không có cảm xúc nào được phát hiện');
      return;
    }

    try {
      const emotionData = {
        emotion: currentEmotion,
        confidence: confidence,
        source: 'face',
        faceData: {
          expressions: {
            neutral: 0,
            happy: 0,
            sad: 0,
            angry: 0,
            fearful: 0,
            disgusted: 0,
            surprised: 0
          }
        },
        context: {
          timeOfDay: new Date().getHours() < 12 ? 'morning' : 
                    new Date().getHours() < 18 ? 'afternoon' : 'evening',
          activity: 'emotion_detection',
          socialContext: 'alone'
        },
        intensity: Math.round(confidence * 10),
        mood: confidence > 0.7 ? 'very_positive' : 
              confidence > 0.5 ? 'positive' : 
              confidence > 0.3 ? 'neutral' : 'negative'
      };

      await createEmotion(emotionData);
      
      setDetectionHistory(prev => [...prev, {
        emotion: currentEmotion,
        confidence: confidence,
        timestamp: new Date()
      }]);

      toast.success(`Đã lưu cảm xúc: ${currentEmotion}`);
      setCurrentEmotion(null);
      setConfidence(0);
    } catch (error) {
      toast.error('Không thể lưu cảm xúc');
      console.error('Save emotion error:', error);
    }
  };

  const getEmotionEmoji = (emotion) => {
    const emojis = {
      happy: '😊',
      sad: '😢',
      angry: '😠',
      fearful: '😨',
      disgusted: '🤢',
      surprised: '😲',
      neutral: '😐'
    };
    return emojis[emotion] || '😐';
  };

  const getEmotionColor = (emotion) => {
    const colors = {
      happy: 'text-yellow-300 bg-yellow-500/20 border-yellow-400/50',
      sad: 'text-blue-300 bg-blue-500/20 border-blue-400/50',
      angry: 'text-red-300 bg-red-500/20 border-red-400/50',
      fearful: 'text-purple-300 bg-purple-500/20 border-purple-400/50',
      disgusted: 'text-green-300 bg-green-500/20 border-green-400/50',
      surprised: 'text-orange-300 bg-orange-500/20 border-orange-400/50',
      neutral: 'text-gray-300 bg-gray-500/20 border-gray-400/50'
    };
    return colors[emotion] || 'text-gray-300 bg-gray-500/20 border-gray-400/50';
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pt-28">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl font-bold text-gradient-neon mb-2">
          🎭 Phân tích cảm xúc khuôn mặt
        </h1>
        <p className="text-white/80">
          Sử dụng AI để nhận diện cảm xúc từ khuôn mặt của bạn
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Camera Section */}
        <div className="lg:col-span-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <div className="camera-container">
              <Webcam
                ref={webcamRef}
                audio={false}
                width={640}
                height={480}
                className="camera-video"
                mirrored={true}
              />
              <canvas
                ref={canvasRef}
                className="absolute top-0 left-0 w-full h-full"
                style={{ pointerEvents: 'none' }}
              />
              
              {!isModelLoaded && (
                <div className="emotion-overlay">
                  <div className="text-center text-white">
                    <div className="spinner mx-auto mb-4"></div>
                    <p>Đang tải AI models...</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex justify-center space-x-4">
              {!isDetecting ? (
                <button
                  onClick={startDetection}
                  disabled={!isModelLoaded}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Bắt đầu phân tích (mỗi 5s)
                </button>
              ) : (
                <button
                  onClick={stopDetection}
                  className="btn-danger"
                >
                  Dừng phân tích
                </button>
              )}
              
              {currentEmotion && (
                <button
                  onClick={saveEmotion}
                  className="btn-success"
                >
                  Lưu cảm xúc
                </button>
              )}
              
              {isListening && (
                <div className="flex items-center space-x-2 px-3 py-2 glass rounded border border-green-500/50">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm text-white">Đang lắng nghe lệnh</span>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Results Section */}
        <div className="space-y-6">
          {/* Current Detection */}
          {currentEmotion && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="card"
            >
              <h3 className="text-lg font-semibold mb-4 text-gradient">Cảm xúc hiện tại</h3>
              <div className="text-center">
                <div className="text-6xl mb-4">
                  {getEmotionEmoji(currentEmotion)}
                </div>
                <div className={`inline-flex items-center px-4 py-2 rounded-full border ${getEmotionColor(currentEmotion)}`}>
                  <span className="font-semibold capitalize text-white">{currentEmotion}</span>
                </div>
                <p className="text-sm text-white/60 mt-2">
                  Độ tin cậy: {Math.round(confidence * 100)}%
                </p>
              </div>
            </motion.div>
          )}

          {/* Detection History */}
          {detectionHistory.length > 0 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="card"
            >
            <h3 className="text-lg font-semibold mb-4 text-gradient">Lịch sử phát hiện</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {detectionHistory.slice(-5).reverse().map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 glass rounded-lg border border-white/10">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getEmotionEmoji(item.emotion)}</span>
                      <div>
                      <p className="font-medium capitalize text-white">{item.emotion}</p>
                      <p className="text-sm text-white/60">
                          {item.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  <div className="text-sm text-white/80">
                      {Math.round(item.confidence * 100)}%
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Chat Messages */}
          {messages.length > 0 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="card max-h-48 overflow-y-auto"
            >
              <h3 className="text-lg font-semibold mb-4 text-gradient">💬 AI Chat</h3>
              <div className="space-y-2">
                {messages.slice(-3).map((msg) => (
                  <div key={msg.id} className={`p-2 rounded ${msg.sender === 'bot' ? 'bg-blue-500/20' : 'bg-gray-500/20'}`}>
                    <p className="text-sm text-white">{msg.text}</p>
                    <p className="text-xs text-white/60 mt-1">{msg.timestamp.toLocaleTimeString()}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Music Suggestions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gradient">🎵 Nhạc theo cảm xúc</h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => fetchMusicSuggestions(currentEmotion, confidence)}
                  className="text-sm px-3 py-1 glass hover:bg-white/20 rounded border border-white/20 text-white"
                  disabled={!currentEmotion || isLoadingMusic}
                >
                  {isLoadingMusic ? 'Đang tải...' : 'Làm mới'}
                </button>
              </div>
            </div>
            <div className="mb-2 text-xs text-white/60">
              💡 Nói: "mở nhạc", "đổi bài", "tắt nhạc"
            </div>
            {/* YouTube Mode */}
            <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-white/80">Phát YouTube theo cảm xúc </p>
                </div>
                <div className="aspect-video w-full">
                  {ytVideos.length > 0 ? (
                    <>
                      <iframe
                        key={`${ytVideos[currentYtIndex]?.videoId}_${iframeKey}`}
                        className="w-full h-60 rounded"
                        src={`https://www.youtube.com/embed/${ytVideos[currentYtIndex]?.videoId}?rel=0&modestbranding=1&playlist=${ytVideos.map(v => v.videoId).join(',')}&loop=0&controls=1&autoplay=1&mute=0`}
                        title="YouTube player"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                      {ytVideos.length > 1 && (
                        <div className="flex items-center justify-between mt-2">
                          <button
                            onClick={() => setCurrentYtIndex(prev => Math.max(0, prev - 1))}
                            disabled={currentYtIndex === 0}
                            className="px-3 py-1 text-sm glass text-white rounded hover:bg-white/20 border border-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            ⏮️ Trước
                          </button>
                          <span className="text-xs text-white/80">
                            {currentYtIndex + 1} / {ytVideos.length}
                          </span>
                          <button
                            onClick={() => setCurrentYtIndex(prev => Math.min(ytVideos.length - 1, prev + 1))}
                            disabled={currentYtIndex === ytVideos.length - 1}
                            className="px-3 py-1 text-sm glass text-white rounded hover:bg-white/20 border border-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Tiếp ⏭️
                          </button>
                        </div>
                      )}
                      {ytVideos[currentYtIndex]?.title && (
                        <p className="text-xs text-white/80 mt-1 line-clamp-1">
                          {ytVideos[currentYtIndex].title}
                        </p>
                      )}
                    </>
                  ) : (
                    <iframe
                      className="w-full h-60 rounded"
                      src={`https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(getYoutubeQueryForEmotion(currentEmotion || 'neutral'))}`}
                      title="YouTube player"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )}
                </div>
              </div>
            {ytVideos.length === 0 && !isLoadingMusic && (
              <p className="text-sm text-white/60">Chưa có gợi ý. Hãy bắt đầu phân tích để nhận gợi ý nhạc.</p>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default CameraPage;
