# 📚 Tài Liệu Giải Thích Chi Tiết Code - MindMirror 2.0

## 📋 Mục Lục

1. [Tổng Quan Hệ Thống](#tổng-quan-hệ-thống)
2. [Kiến Trúc Hệ Thống](#kiến-trúc-hệ-thống)
3. [Các Chức Năng Chính](#các-chức-năng-chính)
4. [Công Nghệ Sử Dụng](#công-nghệ-sử-dụng)
5. [Hướng Dẫn Sử Dụng Chi Tiết](#hướng-dẫn-sử-dụng-chi-tiết)
6. [Giải Thích Code Theo Module](#giải-thích-code-theo-module)

---

## 🎯 Tổng Quan Hệ Thống

**MindMirror 2.0** là một ứng dụng web full-stack sử dụng AI để:
- Nhận diện cảm xúc qua camera (Face Emotion Recognition)
- Nhận diện cảm xúc qua giọng nói (Speech Emotion Recognition - SER)
- Chatbot AI thông minh để tâm sự
- Đề xuất và điều khiển nhạc theo cảm xúc
- Phân tích và thống kê cảm xúc theo thời gian

### Cấu Trúc Dự Án

```
Đồ Án Cơ Sở/
├── backend/          # Node.js + Express API Server
│   ├── controllers/ # Business logic xử lý requests
│   ├── models/      # Mongoose schemas (Database models)
│   ├── routes/      # API endpoints định nghĩa
│   ├── services/    # External services (YouTube, SER, etc.)
│   ├── middleware/  # Authentication, validation
│   └── utils/       # Helper functions
│
└── frontend/        # React Single Page Application
    ├── src/
    │   ├── pages/   # Các trang chính
    │   ├── components/ # Reusable components
    │   ├── contexts/ # React Context (State management)
    │   ├── services/ # API client
    │   └── utils/   # Helper functions
```

---

## 🏗️ Kiến Trúc Hệ Thống

### Backend Architecture

```
Client (Browser)
    ↓ HTTP/WebSocket
Express Server (server.js)
    ↓
Routes (routes/*.js)
    ↓
Middleware (authMiddleware.js)
    ↓
Controllers (controllers/*.js)
    ↓
Services (services/*.js) ← External APIs
    ↓
Models (models/*.js)
    ↓
MongoDB Database
```

### Frontend Architecture

```
React App (App.js)
    ↓
Router (React Router)
    ↓
Pages (pages/*.js)
    ↓
Components (components/*.js)
    ↓
Contexts (AuthContext, EmotionContext)
    ↓
API Services (services/api.js)
    ↓
Backend API
```

---

## 🎨 Các Chức Năng Chính

### 1. 🎭 Nhận Diện Cảm Xúc Qua Camera (CameraPage.js)

**Công nghệ sử dụng:**
- `face-api.js`: Thư viện JavaScript chạy trên browser để nhận diện khuôn mặt và cảm xúc
- `react-webcam`: Component React để truy cập webcam
- `TensorFlow.js`: Backend cho face-api.js (chạy trên WebGL hoặc CPU)

**Cách hoạt động:**

1. **Load AI Models** (dòng 35-77):
   ```javascript
   // Tải các model từ thư mục /public/models/
   - tinyFaceDetector: Phát hiện khuôn mặt
   - faceLandmark68Net: Nhận diện 68 điểm trên khuôn mặt
   - faceRecognitionNet: Nhận diện khuôn mặt
   - faceExpressionNet: Phân tích cảm xúc (happy, sad, angry, etc.)
   ```

2. **Nhận Diện Cảm Xúc** (dòng 79-166):
   ```javascript
   detectEmotion() {
     // 1. Lấy frame từ webcam
     // 2. Phát hiện khuôn mặt
     // 3. Phân tích biểu cảm (expressions)
     // 4. Tìm cảm xúc có confidence cao nhất
     // 5. Vẽ bounding box và landmarks lên canvas
   }
   ```

3. **Lưu Cảm Xúc** (dòng 313-347):
   - Tự động lưu mỗi 5 giây vào database
   - Gửi lên backend qua API `/api/emotions`

4. **AI Trò Chuyện** (dòng 349-392):
   - Khi cảm xúc thay đổi, AI tự động trò chuyện
   - Throttle 10 giây để tránh spam

5. **Điều Khiển Nhạc Bằng Giọng Nói** (dòng 394-486):
   - Sử dụng Web Speech Recognition API
   - Nhận lệnh: "mở nhạc", "đổi bài", "tắt nhạc"
   - Tự động tìm và phát nhạc phù hợp với cảm xúc

**Cách sử dụng:**
1. Vào trang `/camera`
2. Click "Bắt đầu phân tích"
3. Cho phép quyền truy cập camera
4. Hệ thống tự động nhận diện cảm xúc mỗi 5 giây
5. Nói lệnh để điều khiển nhạc: "mở nhạc", "đổi bài", "tắt nhạc"

---

### 2. 🎤 Nhận Diện Cảm Xúc Qua Giọng Nói (VoiceAssistant.js)

**Công nghệ sử dụng:**
- `MediaRecorder API`: Ghi âm audio chunks
- `Web Audio API`: Phân tích audio features (pitch, volume, etc.)
- `Speech Emotion Recognition (SER)`: Phân tích cảm xúc từ audio
- `Web Speech Recognition API`: Chuyển giọng nói thành text (STT)
- `Web Speech Synthesis API`: Chuyển text thành giọng nói (TTS)

**Cách hoạt động:**

1. **Khởi Tạo Audio Session** (dòng 86-150):
   ```javascript
   startVoiceSession() {
     // 1. Lấy quyền microphone
     // 2. Tạo MediaRecorder để ghi âm
     // 3. Gửi audio chunks lên backend mỗi 3 giây
     // 4. Backend phân tích cảm xúc bằng SER
   }
   ```

2. **Phân Tích Audio** (dòng 152-250):
   - Gửi audio blob lên `/api/voice/analyze-audio`
   - Backend sử dụng Hugging Face SER model
   - Trả về cảm xúc và confidence

3. **Chatbot Tương Tác** (dòng 252-400):
   - Nhận diện giọng nói → Text (STT)
   - Gửi text + cảm xúc → Chatbot API
   - Nhận phản hồi → Text to Speech (TTS)

4. **Điều Khiển Nhạc** (dòng 800-950):
   - Nhận lệnh giọng nói: "mở nhạc", "đổi bài", "tắt nhạc"
   - Tự động tìm và phát nhạc phù hợp

**Cách sử dụng:**
1. Vào trang `/voice`
2. Click "Bắt đầu trò chuyện"
3. Cho phép quyền microphone
4. Nói chuyện với AI, hệ thống tự động phân tích cảm xúc
5. Nói lệnh điều khiển nhạc khi cần

---

### 3. 🤖 Chatbot AI (Chatbot.js + chatbotController.js)

**Công nghệ sử dụng:**
- `OpenRouter API`: Kết nối với các LLM models (GPT, Claude, etc.)
- `Fallback responses`: Phản hồi khi API không khả dụng
- `Context-aware`: Chatbot biết cảm xúc hiện tại của người dùng

**Cách hoạt động:**

1. **Tạo Prompt Thông Minh** (chatbotController.js, dòng 36-120):
   ```javascript
   createPrompt(message, detectedEmotion, emotionConfidence) {
     // 1. Tạo system prompt với context về cảm xúc
     // 2. Thêm hướng dẫn gợi ý nhạc nếu cần
     // 3. Tạo conversation history
   }
   ```

2. **Gọi OpenRouter API** (dòng 122-214):
   ```javascript
   callOpenRouterAPI(message, emotion, confidence) {
     // 1. Lấy API key từ database
     // 2. Gửi request đến OpenRouter
     // 3. Nhận response từ LLM
     // 4. Lưu vào database
   }
   ```

3. **Fallback Mechanism** (dòng 24-34):
   - Nếu không có API key → Dùng fallback responses
   - Vẫn hoạt động được mà không cần API

**Cách sử dụng:**
1. Vào trang `/chatbot`
2. Gõ hoặc nói tin nhắn
3. AI sẽ phản hồi dựa trên cảm xúc hiện tại
4. Có thể gợi ý nhạc nếu phù hợp

---

### 4. 🎵 Đề Xuất và Điều Khiển Nhạc

**Công nghệ sử dụng:**
- `YouTube Data API v3`: Tìm kiếm video nhạc
- `YouTube IFrame Player`: Phát nhạc trực tiếp
- `Voice Commands`: Điều khiển bằng giọng nói

**Cách hoạt động:**

1. **Tìm Nhạc Theo Cảm Xúc** (activitiesController.js):
   ```javascript
   getYouTubeSuggestions(emotion, confidence) {
     // 1. Map cảm xúc → từ khóa tìm kiếm
     // 2. Gọi YouTube API
     // 3. Trả về danh sách video
   }
   ```

2. **Điều Khiển Bằng Giọng Nói** (CameraPage.js, dòng 445-486):
   ```javascript
   handleVoiceCommand(transcript) {
     if (text.includes('mở nhạc')) {
       // Tải và phát nhạc
     }
     if (text.includes('đổi bài')) {
       // Chuyển bài tiếp theo
     }
     if (text.includes('tắt nhạc')) {
       // Dừng phát nhạc
     }
   }
   ```

**Cách sử dụng:**
1. Trong CameraPage hoặc VoiceAssistant
2. Nói: "mở nhạc" → Tự động tìm và phát nhạc phù hợp
3. Nói: "đổi bài" → Chuyển bài tiếp theo
4. Nói: "tắt nhạc" → Dừng phát

---

### 5. 📊 Dashboard & Analytics

**Công nghệ sử dụng:**
- `Chart.js`: Vẽ biểu đồ thống kê
- `MongoDB Aggregation`: Tính toán thống kê từ database

**Các tính năng:**
- Happiness Index: Chỉ số hạnh phúc tổng thể
- Biểu đồ cảm xúc theo thời gian
- Thống kê cảm xúc theo ngày/tuần/tháng
- Phân tích xu hướng

---

## 🛠️ Công Nghệ Sử Dụng

### Backend Stack

| Công Nghệ | Mục Đích | File Sử Dụng |
|-----------|----------|-------------|
| **Node.js** | Runtime environment | - |
| **Express.js** | Web framework | `server.js` |
| **MongoDB** | Database | `models/*.js` |
| **Mongoose** | ODM (Object Document Mapper) | `models/*.js` |
| **JWT** | Authentication | `middleware/authMiddleware.js` |
| **bcryptjs** | Password hashing | `controllers/userController.js` |
| **Socket.io** | Real-time communication | `server.js` |
| **Axios** | HTTP client | `services/*.js` |
| **Helmet** | Security headers | `server.js` |
| **express-rate-limit** | Rate limiting | `server.js` |
| **multer** | File upload | `controllers/voiceController.js` |
| **dotenv** | Environment variables | `server.js` |

### Frontend Stack

| Công Nghệ | Mục Đích | File Sử Dụng |
|-----------|----------|-------------|
| **React** | UI framework | `src/*.js` |
| **React Router** | Routing | `App.js` |
| **Tailwind CSS** | Styling | `tailwind.config.js` |
| **face-api.js** | Face detection | `CameraPage.js` |
| **react-webcam** | Webcam access | `CameraPage.js` |
| **Web Speech API** | STT/TTS | `VoiceAssistant.js`, `CameraPage.js` |
| **MediaRecorder API** | Audio recording | `VoiceAssistant.js` |
| **Chart.js** | Data visualization | `EmotionChart.js` |
| **Axios** | HTTP client | `services/api.js` |
| **Socket.io-client** | Real-time | `services/api.js` |
| **react-hot-toast** | Notifications | Tất cả pages |
| **framer-motion** | Animations | Tất cả pages |

### External Services

| Service | Mục Đích | Cách Cấu Hình |
|---------|----------|---------------|
| **OpenRouter API** | Chatbot AI | Thêm API key trong Admin Settings |
| **YouTube Data API** | Tìm nhạc | Thêm API key trong Admin Settings |
| **Hugging Face API** | Speech Emotion Recognition | Thêm API key trong Admin Settings (tùy chọn) |

---

## 📖 Hướng Dẫn Sử Dụng Chi Tiết

### 1. Cài Đặt và Chạy

#### Bước 1: Cài Đặt Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

#### Bước 2: Cấu Hình Environment

Tạo file `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/mindmirror
JWT_SECRET=your_secret_key_here
CORS_ORIGIN=http://localhost:3000
```

#### Bước 3: Chạy Ứng Dụng

```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm start
```

### 2. Sử Dụng Các Tính Năng

#### 🎭 Nhận Diện Cảm Xúc Qua Camera

1. **Đăng nhập** vào hệ thống
2. Vào menu **"Camera"** hoặc truy cập `/camera`
3. Click **"Bắt đầu phân tích"**
4. Cho phép quyền truy cập **camera**
5. Hệ thống sẽ:
   - Nhận diện cảm xúc mỗi 5 giây
   - Hiển thị cảm xúc trên màn hình
   - Vẽ bounding box và landmarks
   - Tự động lưu vào database
   - AI tự động trò chuyện khi cảm xúc thay đổi

**Điều khiển nhạc bằng giọng nói:**
- Nói **"mở nhạc"** → Tự động tìm và phát nhạc phù hợp
- Nói **"đổi bài"** hoặc **"chuyển bài"** → Chuyển bài tiếp theo
- Nói **"bài trước"** → Quay lại bài trước
- Nói **"tắt nhạc"** → Dừng phát nhạc

#### 🎤 Nhận Diện Cảm Xúc Qua Giọng Nói

1. Vào menu **"Voice Assistant"** hoặc truy cập `/voice`
2. Click **"Bắt đầu trò chuyện"**
3. Cho phép quyền truy cập **microphone**
4. Hệ thống sẽ:
   - Ghi âm và phân tích cảm xúc từ giọng nói
   - Chuyển giọng nói thành text (STT)
   - Gửi đến chatbot AI
   - Phản hồi bằng giọng nói (TTS)
   - Tự động lưu cảm xúc vào database

**Điều khiển nhạc:**
- Nói **"mở nhạc"** → Tự động tìm và phát nhạc
- Nói **"đổi bài"** → Chuyển bài
- Nói **"tắt nhạc"** → Dừng nhạc

#### 🤖 Chatbot AI

1. Vào menu **"Chatbot"** hoặc truy cập `/chatbot`
2. Gõ hoặc nói tin nhắn
3. AI sẽ phản hồi dựa trên:
   - Nội dung tin nhắn
   - Cảm xúc hiện tại (nếu có)
   - Lịch sử trò chuyện

**Lưu ý:** Cần cấu hình OpenRouter API key trong Admin Settings để chatbot hoạt động tốt nhất.

#### 📊 Dashboard & Analytics

1. Vào **Dashboard** (trang chủ `/`)
2. Xem:
   - **Happiness Index**: Chỉ số hạnh phúc tổng thể
   - **Recent Emotions**: Cảm xúc gần đây
   - **Quick Actions**: Các hành động nhanh
   - **Weather Widget**: Thời tiết hiện tại

3. Vào **Analytics** (`/analytics`) để xem:
   - Biểu đồ cảm xúc theo thời gian
   - Thống kê chi tiết
   - Phân tích xu hướng

---

## 🔍 Giải Thích Code Theo Module

### Backend Modules

#### 1. server.js - Entry Point

```javascript
// Khởi tạo Express app
const app = express();

// Middleware
app.use(helmet());        // Security headers
app.use(cors());          // CORS configuration
app.use(rateLimit());     // Rate limiting
app.use(express.json());  // Parse JSON body

// Database connection
mongoose.connect(MONGODB_URI);

// Routes
app.use('/api/users', userRoutes);
app.use('/api/emotions', emotionRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/activities', activitiesRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/admin', adminRoutes);

// Socket.io for real-time
io.on('connection', (socket) => {
  // Handle real-time events
});

// Start server
server.listen(PORT);
```

**Chức năng:**
- Khởi tạo Express server
- Kết nối MongoDB
- Đăng ký routes
- Cấu hình middleware (security, CORS, rate limiting)
- Khởi động Socket.io cho real-time communication

#### 2. controllers/chatbotController.js

```javascript
// Tạo prompt thông minh với context cảm xúc
const createPrompt = (message, emotion, confidence) => {
  let systemPrompt = "Bạn là MindBot...";
  
  if (emotion && confidence > 0.5) {
    // Thêm hướng dẫn dựa trên cảm xúc
    systemPrompt += `Người dùng đang cảm thấy ${emotion}...`;
  }
  
  return {
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: message }
    ]
  };
};

// Gọi OpenRouter API
const callOpenRouterAPI = async (message, emotion, confidence) => {
  const prompt = createPrompt(message, emotion, confidence);
  
  const response = await axios.post(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      model: "openai/gpt-3.5-turbo",
      messages: prompt.messages,
      temperature: 0.8
    },
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    }
  );
  
  return response.data.choices[0].message.content;
};
```

**Chức năng:**
- Tạo system prompt thông minh với context cảm xúc
- Gọi OpenRouter API để lấy phản hồi từ LLM
- Fallback responses nếu API không khả dụng
- Lưu lịch sử trò chuyện vào database

#### 3. controllers/voiceController.js

```javascript
// Phân tích cảm xúc từ audio
const analyzeAudioEmotion = async (req, res) => {
  const audioFile = req.file; // Multer upload
  
  // Gọi SER service
  const result = await serService.analyzeEmotionFromAudio(audioFile);
  
  // Lưu vào database
  const emotion = await Emotion.create({
    userId: req.user.id,
    emotion: result.emotion,
    confidence: result.confidence,
    source: 'voice',
    voiceData: {
      audioFile: audioFile.path,
      duration: result.duration
    }
  });
  
  res.json({ success: true, data: emotion });
};
```

**Chức năng:**
- Nhận audio file từ frontend
- Phân tích cảm xúc bằng SER service
- Lưu kết quả vào database
- Trả về cảm xúc và confidence

#### 4. services/serService.js - Speech Emotion Recognition

```javascript
// Phân tích cảm xúc từ audio
const analyzeEmotionFromAudio = async (audioFile) => {
  // Option 1: Hugging Face SER model
  if (huggingFaceApiKey) {
    const result = await analyzeEmotionWithHuggingFace(audioFile);
    return normalizeEmotion(result);
  }
  
  // Option 2: Audio features analysis
  const features = extractAudioFeatures(audioFile);
  const emotion = classifyEmotionFromFeatures(features);
  return emotion;
};
```

**Chức năng:**
- Phân tích cảm xúc từ audio file
- Sử dụng Hugging Face SER model (nếu có API key)
- Fallback về audio features analysis
- Chuẩn hóa kết quả về format thống nhất

### Frontend Modules

#### 1. pages/CameraPage.js

**State Management:**
```javascript
const [isDetecting, setIsDetecting] = useState(false);
const [currentEmotion, setCurrentEmotion] = useState(null);
const [confidence, setConfidence] = useState(0);
const [ytVideos, setYtVideos] = useState([]);
const [isListening, setIsListening] = useState(false);
```

**Key Functions:**

1. **loadModels()** - Tải AI models:
```javascript
await Promise.all([
  faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
  faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
  faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
]);
```

2. **detectEmotion()** - Nhận diện cảm xúc:
```javascript
const detections = await faceapi
  .detectAllFaces(video, options)
  .withFaceLandmarks()
  .withFaceExpressions();

const expressions = detections[0].expressions;
// Tìm cảm xúc có confidence cao nhất
```

3. **handleVoiceCommand()** - Xử lý lệnh giọng nói:
```javascript
if (text.includes('mở nhạc')) {
  fetchMusicSuggestions(emotion, confidence);
}
if (text.includes('đổi bài')) {
  setCurrentYtIndex(prev => (prev + 1) % ytVideos.length);
}
```

#### 2. pages/VoiceAssistant.js

**State Management:**
```javascript
const [isListening, setIsListening] = useState(false);
const [detectedEmotion, setDetectedEmotion] = useState(null);
const [messages, setMessages] = useState([]);
const [musicVideos, setMusicVideos] = useState([]);
```

**Key Functions:**

1. **startVoiceSession()** - Khởi động session:
```javascript
// Lấy quyền microphone
const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

// Tạo MediaRecorder
const mediaRecorder = new MediaRecorder(stream);
mediaRecorder.ondataavailable = (event) => {
  // Gửi audio chunk lên backend
  voiceAPI.analyzeAudioEmotion(event.data);
};
```

2. **handleTranscript()** - Xử lý transcript từ STT:
```javascript
const response = await chatbotAPI.sendMessage(
  transcript,
  sessionId,
  detectedEmotion,
  emotionConfidence
);

// Phát âm phản hồi
speakText(response.data.message);
```

3. **speakText()** - Text to Speech:
```javascript
const utterance = new SpeechSynthesisUtterance(text);
utterance.lang = 'vi-VN';
window.speechSynthesis.speak(utterance);
```

#### 3. services/api.js - API Client

```javascript
// Cấu hình Axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Thêm token vào mọi request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Export API methods
export const chatbotAPI = {
  sendMessage: (message, sessionId, emotion, confidence) => {
    return api.post('/chatbot/message', {
      message,
      sessionId,
      detectedEmotion: emotion,
      emotionConfidence: confidence
    });
  }
};
```

**Chức năng:**
- Tạo Axios instance với base URL
- Thêm JWT token vào mọi request
- Export các API methods để sử dụng trong components

---

## 🔐 Bảo Mật

### Authentication Flow

1. **Đăng ký/Đăng nhập:**
   - User gửi email/password
   - Backend hash password bằng bcrypt
   - Tạo JWT token
   - Trả về token cho frontend

2. **Protected Routes:**
   - Frontend gửi token trong header: `Authorization: Bearer <token>`
   - Middleware `authMiddleware.js` verify token
   - Nếu hợp lệ → Cho phép truy cập
   - Nếu không → Trả về 401 Unauthorized

3. **Token Storage:**
   - Lưu trong `localStorage` (frontend)
   - Expire sau 7 ngày (có thể cấu hình)

### Security Headers (Helmet.js)

```javascript
app.use(helmet());
// Tự động thêm các security headers:
// - X-Content-Type-Options
// - X-Frame-Options
// - X-XSS-Protection
// - Strict-Transport-Security
```

### Rate Limiting

```javascript
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // 100 requests per window
});
```

---

## 📝 Best Practices

### 1. Error Handling

```javascript
try {
  // Code
} catch (error) {
  console.error('Error:', error);
  res.status(500).json({
    success: false,
    message: 'Server error',
    error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
  });
}
```

### 2. Async/Await

Luôn sử dụng async/await thay vì callbacks:
```javascript
// ✅ Good
const result = await someAsyncFunction();

// ❌ Bad
someAsyncFunction().then(result => { ... });
```

### 3. State Management

Sử dụng React Context cho global state:
```javascript
// contexts/AuthContext.js
const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // ...
  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};
```

### 4. Code Organization

- **Controllers**: Chỉ xử lý HTTP requests/responses
- **Services**: Business logic và external API calls
- **Models**: Database schemas và methods
- **Utils**: Helper functions tái sử dụng

---

## 🐛 Troubleshooting

### Lỗi Camera Không Hoạt Động

**Nguyên nhân:**
- Chưa cho phép quyền truy cập camera
- Camera đang được sử dụng bởi ứng dụng khác
- Trình duyệt không hỗ trợ

**Giải pháp:**
1. Kiểm tra quyền trong Settings > Privacy > Camera
2. Đóng các ứng dụng khác đang dùng camera
3. Sử dụng Chrome/Edge (khuyến nghị)

### Lỗi Microphone Không Hoạt Động

**Nguyên nhân:**
- Chưa cho phép quyền truy cập microphone
- Microphone bị tắt hoặc không kết nối

**Giải pháp:**
1. Kiểm tra quyền trong Settings > Privacy > Microphone
2. Kiểm tra microphone có hoạt động không
3. Thử refresh trang và cho phép lại

### Lỗi AI Models Không Tải

**Nguyên nhân:**
- File models bị thiếu trong `/public/models/`
- Network error khi tải models

**Giải pháp:**
1. Kiểm tra file models trong `frontend/public/models/`
2. Xóa cache trình duyệt và reload
3. Kiểm tra console để xem model nào bị lỗi

### Lỗi API Keys

**Nguyên nhân:**
- API key chưa được cấu hình
- API key hết hạn hoặc không hợp lệ
- Quota đã hết

**Giải pháp:**
1. Vào Admin Settings để thêm API keys
2. Kiểm tra API key còn hạn và có quota
3. Ứng dụng vẫn hoạt động với fallback nếu không có API keys

---

## 📚 Tài Liệu Tham Khảo

- [React Documentation](https://react.dev/)
- [Express.js Documentation](https://expressjs.com/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [face-api.js Documentation](https://github.com/justadudewhohacks/face-api.js)
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [OpenRouter API](https://openrouter.ai/docs)

---

## 🎓 Kết Luận

MindMirror 2.0 là một hệ thống phức tạp tích hợp nhiều công nghệ AI và web hiện đại. Tài liệu này cung cấp:

- ✅ Tổng quan về kiến trúc hệ thống
- ✅ Giải thích chi tiết từng chức năng
- ✅ Hướng dẫn sử dụng cụ thể
- ✅ Giải thích code theo module
- ✅ Best practices và troubleshooting

Nếu có thắc mắc, vui lòng xem code comments hoặc tạo issue trên repository.

**Chúc bạn code vui vẻ! 🚀**

