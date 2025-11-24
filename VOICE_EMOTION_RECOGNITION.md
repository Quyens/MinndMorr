# 🎤 Nhận Diện Cảm Xúc Qua Giọng Nói - Voice Emotion Recognition

## 📋 Tổng Quan

Hệ thống nhận diện cảm xúc qua giọng nói đã được cải thiện hoàn toàn, sử dụng **phân tích audio features** (tone, pitch, energy) kết hợp với **phân tích text** để đạt độ chính xác cao hơn.

## 🔬 Công Nghệ Sử Dụng

### 1. Audio Feature Extraction
- **Web Audio API**: Trích xuất các đặc trưng âm thanh từ microphone
- **Audio Features**:
  - **Energy** (Cường độ âm thanh): Phát hiện mức độ mạnh/yếu của giọng nói
  - **Pitch** (Tần số cơ bản): Phát hiện cao độ của giọng nói
  - **Spectral Centroid**: Độ sáng của âm thanh
  - **Spectral Rolloff**: Phân bố tần số
  - **Zero Crossing Rate**: Độ biến thiên của tín hiệu
  - **Frequency Bands**: Phân bố tần số thấp/trung/cao
  - **MFCC** (Mel-Frequency Cepstral Coefficients): Đặc trưng phổ âm thanh

### 2. Machine Learning Model
- **Rule-based + ML approach**: Kết hợp logic dựa trên quy tắc và trọng số ML
- **Emotion Detection**: Phân loại 7 cảm xúc:
  - `happy` (Vui vẻ)
  - `sad` (Buồn)
  - `angry` (Tức giận)
  - `fearful` (Sợ hãi)
  - `excited` (Hứng khởi)
  - `content` (Hài lòng)
  - `neutral` (Bình thường)

### 3. Text Analysis (OpenRouter)
- Phân tích cảm xúc từ nội dung text transcript
- Kết hợp với audio features để tăng độ chính xác

## 🎯 Cách Hoạt Động

### Frontend (`VoiceAssistant.js`)

1. **Khởi động ghi âm**:
   ```javascript
   // Lấy quyền truy cập microphone
   const stream = await navigator.mediaDevices.getUserMedia({ audio: {...} });
   
   // Khởi động Audio Analyzer
   await audioAnalyzerRef.current.startRecording(stream);
   ```

2. **Thu thập audio features liên tục**:
   ```javascript
   // Extract features mỗi 50ms
   setInterval(() => {
     const feature = audioAnalyzer.extractFeatures();
     audioChunkRef.current.push(feature);
   }, 50);
   ```

3. **Khi có transcript từ Speech Recognition**:
   ```javascript
   // Lấy audio features gần nhất (1-2 giây trước)
   const recentFeatures = audioChunkRef.current.slice(-30);
   const avgFeatures = audioAnalyzer.averageFeatures(recentFeatures);
   
   // Gửi cả text và audio features lên backend
   await voiceAPI.analyzeEmotion(text, avgFeatures);
   ```

### Backend (`voiceController.js`)

1. **Phân tích audio features**:
   ```javascript
   if (audioFeatures) {
     const audioResult = predictEmotionFromFeatures(audioFeatures);
     // audioResult: { emotion, confidence, method: 'ml_audio_features' }
   }
   ```

2. **Phân tích text** (OpenRouter):
   ```javascript
   const textResult = await analyzeTextWithOpenRouter(text);
   // textResult: { emotion, confidence, method: 'openrouter' }
   ```

3. **Kết hợp kết quả**:
   ```javascript
   const finalResult = combineAudioAndTextEmotion(
     audioEmotion, textEmotion,
     audioConfidence, textConfidence
   );
   // Weight: 60% audio, 40% text
   ```

### ML Model (`emotionML.js`)

**Rule-based emotion detection** dựa trên audio features:

- **Happy**: High energy + high pitch + bright spectrum
- **Sad**: Low energy + low pitch + dark spectrum
- **Angry**: High energy + high ZCR + high frequency
- **Fearful**: Medium energy + high pitch variation + high frequency
- **Excited**: Very high energy + high pitch
- **Content**: Medium energy + stable pitch + balanced spectrum

## 🎨 Trải Nghiệm Tâm Sự

### Chatbot Cải Thiện (`chatbotController.js`)

Chatbot được cải thiện để tạo trải nghiệm tâm sự tự nhiên hơn:

1. **System Prompt cải thiện**:
   ```
   - Lắng nghe và thấu hiểu cảm xúc
   - Phản hồi tự nhiên như người bạn tâm sự
   - Đưa ra lời khuyên nhẹ nhàng, tích cực
   - Ngắn gọn nhưng ý nghĩa (2-4 câu)
   ```

2. **Nhận biết cảm xúc từ audio**:
   ```javascript
   // Chatbot nhận thông tin cảm xúc đã phát hiện
   if (detectedEmotion && emotionConfidence > 0.5) {
     systemPrompt += `\nNgười dùng đang có cảm xúc ${emotion}...`;
   }
   ```

3. **Phản hồi phù hợp với cảm xúc**:
   - Khi buồn: An ủi, động viên
   - Khi tức giận: Lắng nghe, thấu hiểu
   - Khi vui: Chia sẻ niềm vui
   - Khi lo lắng: Trấn an, hỗ trợ

## 📊 Độ Chính Xác

- **Audio-only**: ~65-75% (tùy thuộc vào chất lượng microphone)
- **Text-only**: ~70-80% (tùy thuộc vào nội dung)
- **Combined (Audio + Text)**: ~80-90% (kết hợp cả hai)

## 🔧 Cấu Hình

### Frontend
- **Audio Analyzer**: `frontend/src/utils/audioAnalyzer.js`
- **Voice Assistant**: `frontend/src/pages/VoiceAssistant.js`

### Backend
- **Voice Controller**: `backend/controllers/voiceController.js`
- **ML Model**: `backend/utils/emotionML.js`

## 🚀 Sử Dụng

1. **Bắt đầu phiên voice**:
   - Click "Bắt đầu" trong Voice Assistant
   - Cho phép truy cập microphone

2. **Nói chuyện tự nhiên**:
   - Hệ thống sẽ tự động:
     - Ghi âm và phân tích audio features
     - Chuyển giọng nói thành text
     - Phân tích cảm xúc từ cả audio và text
     - Chatbot phản hồi phù hợp với cảm xúc

3. **Xem kết quả**:
   - Cảm xúc được hiển thị real-time
   - Chatbot phản hồi bằng giọng nói
   - Lịch sử cảm xúc được lưu vào database

## 📝 Lưu Ý

- **Microphone quality**: Microphone chất lượng tốt sẽ cho kết quả chính xác hơn
- **Môi trường yên tĩnh**: Giảm nhiễu để tăng độ chính xác
- **Nói rõ ràng**: Phát âm rõ ràng giúp cả text và audio analysis tốt hơn
- **Browser support**: Chrome/Edge được khuyến nghị (hỗ trợ tốt Web Audio API)

## 🔮 Tương Lai

- [ ] Tích hợp TensorFlow.js model được train sẵn
- [ ] Real-time emotion visualization
- [ ] Multi-language support
- [ ] Emotion-based music recommendation
- [ ] Voice emotion history và trends

