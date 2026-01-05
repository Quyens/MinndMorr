# 🧠 MindMirror 2.0 - Hệ Thống Nhận Diện Cảm Xúc và Hỗ Trợ Sức Khỏe Tâm Thần

MindMirror là một nền tảng web hiện đại sử dụng AI để nhận diện cảm xúc qua camera và giọng nói, cung cấp chatbot tâm sự thông minh, và đề xuất nhạc phù hợp với tâm trạng của người dùng.

## 📋 Mục Lục

- [Tính Năng](#-tính-năng)
- [Yêu Cầu Hệ Thống](#-yêu-cầu-hệ-thống)
- [Cài Đặt](#-cài-đặt)
- [Cấu Hình](#-cấu-hình)
- [Chạy Ứng Dụng](#-chạy-ứng-dụng)
- [Deploy Lên VPS](#-deploy-lên-vps)
- [Cấu Trúc Dự Án](#-cấu-trúc-dự-án)
- [API Documentation](#-api-documentation)
- [Troubleshooting](#-troubleshooting)

## ✨ Tính Năng

### 🎭 Nhận Diện Cảm Xúc
- **Nhận diện qua Camera**: Sử dụng `face-api.js` để nhận diện cảm xúc từ khuôn mặt mỗi 5 giây
- **Nhận diện qua Giọng Nói**: Phân tích cảm xúc trực tiếp từ audio (Speech Emotion Recognition - SER)
- **Lưu trữ và Phân tích**: Lưu lịch sử cảm xúc và tạo biểu đồ thống kê

### 🤖 Chatbot AI
- Trò chuyện tự nhiên với AI dựa trên cảm xúc hiện tại
- Tích hợp OpenRouter API để phản hồi thông minh
- Phản hồi fallback khi API không khả dụng

### 🎵 Đề Xuất Nhạc
- Tự động đề xuất nhạc dựa trên cảm xúc
- Tìm kiếm nhạc theo yêu cầu cụ thể
- Điều khiển nhạc bằng giọng nói (mở, đổi bài, tắt)
- Tích hợp YouTube API để phát nhạc

### 📊 Dashboard & Analytics
- Dashboard cá nhân với Happiness Index
- Biểu đồ thống kê cảm xúc theo thời gian
- Phân tích xu hướng và patterns

### 🔐 Bảo Mật
- Xác thực JWT
- Mã hóa mật khẩu bằng bcrypt
- Rate limiting và CORS protection
- Helmet.js cho security headers

## 💻 Yêu Cầu Hệ Thống

### Phần Mềm
- **Node.js**: >= 16.0.0
- **npm**: >= 8.0.0 (hoặc yarn)
- **MongoDB**: >= 4.4.0
- **Git**: Để clone repository

### Trình Duyệt
- Chrome/Edge (khuyến nghị) - để sử dụng Web Speech API và Webcam
- Firefox
- Safari (có thể có giới hạn với một số tính năng)

### API Keys (Tùy chọn nhưng khuyến nghị)
- **OpenRouter API Key**: Cho chatbot AI
- **YouTube Data API Key**: Cho tính năng đề xuất nhạc
- **Hugging Face API Key**: Cho Speech Emotion Recognition (tùy chọn)

## 🚀 Cài Đặt

### 1. Clone Repository

```bash
git clone <repository-url>
cd "Đồ Án Cơ Sở"
```

### 2. Cài Đặt Backend Dependencies

```bash
cd backend
npm install
```

### 3. Cài Đặt Frontend Dependencies

```bash
cd ../frontend
npm install
```

### 4. Cài Đặt MongoDB

#### Windows:
1. Tải MongoDB Community Server từ [mongodb.com](https://www.mongodb.com/try/download/community)
2. Cài đặt và khởi động MongoDB service

#### macOS:
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

#### Linux (Ubuntu/Debian):
```bash
sudo apt-get update
sudo apt-get install -y mongodb
sudo systemctl start mongodb
sudo systemctl enable mongodb
```

## ⚙️ Cấu Hình

### 1. Tạo File Environment Variables

Trong thư mục `backend`, tạo file `.env` từ file mẫu:

```bash
cd backend
cp env.example .env
```

### 2. Cấu Hình Backend (.env)

Mở file `backend/.env` và cấu hình các biến sau:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/mindmirror

# JWT (BẮT BUỘC - tạo một chuỗi ngẫu nhiên mạnh)
JWT_SECRET=your_super_secret_jwt_key_here_mindmirror_2024
JWT_EXPIRE=7d

# CORS
CORS_ORIGIN=http://localhost:3000
FRONTEND_URL=http://localhost:3000

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**⚠️ QUAN TRỌNG**: 
- Thay đổi `JWT_SECRET` thành một chuỗi ngẫu nhiên mạnh (ít nhất 32 ký tự)
- Đảm bảo MongoDB đang chạy và `MONGODB_URI` đúng

### 3. Cấu Hình Frontend (Tùy chọn)

Nếu backend chạy trên port khác, tạo file `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

Mặc định, frontend sẽ sử dụng `http://localhost:5000/api` (đã cấu hình trong `package.json` proxy).

### 4. Cấu Hình API Keys (Sau khi chạy ứng dụng)

Sau khi chạy server và đăng nhập, bạn có thể thêm API keys qua Admin Settings (nếu có quyền admin) hoặc cấu hình trực tiếp trong code:

**Các API Keys tùy chọn:**
- **OpenRouter API Key**: Để chatbot hoạt động tốt hơn
  - Đăng ký tại: https://openrouter.ai/
  - Thêm vào Admin Settings hoặc code

- **YouTube Data API Key**: Để đề xuất nhạc
  - Tạo tại: https://console.cloud.google.com/
  - Enable YouTube Data API v3
  - Thêm vào Admin Settings hoặc code

- **Hugging Face API Key**: Cho Speech Emotion Recognition
  - Đăng ký tại: https://huggingface.co/
  - Thêm vào Admin Settings hoặc code

## 🏃 Chạy Ứng Dụng

### Chạy Backend

```bash
cd backend

# Development mode (với nodemon - tự động restart)
npm run dev

# Production mode
npm start
```

Backend sẽ chạy tại: `http://localhost:5000`

### Chạy Frontend

Mở terminal mới:

```bash
cd frontend
npm start
```

Frontend sẽ tự động mở tại: `http://localhost:3000`

### Kiểm Tra Kết Nối

- Backend Health Check: http://localhost:5000/api/health
- Frontend: http://localhost:3000

## 🚀 Deploy Lên VPS

Để deploy MindMirror lên VPS (Virtual Private Server), vui lòng xem hướng dẫn chi tiết:

### Tài Liệu Deploy

- **[HUONG_DAN_DEPLOY_VPS.md](./HUONG_DAN_DEPLOY_VPS.md)** - Hướng dẫn chi tiết từng bước
- **[DEPLOY_CHECKLIST.md](./DEPLOY_CHECKLIST.md)** - Checklist để đảm bảo không bỏ sót bước nào
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Hướng dẫn deploy (phiên bản tiếng Anh)

### Script Tự Động

1. **Cài đặt môi trường tự động:**
   ```bash
   # Trên VPS
   sudo bash deploy-vps.sh
   ```

2. **Cập nhật code sau này:**
   ```bash
   # Trên VPS
   bash update-deploy.sh
   ```

### Tóm Tắt Các Bước

1. ✅ Chuẩn bị VPS (Ubuntu 20.04+)
2. ✅ Cài đặt Node.js, MongoDB, Nginx, PM2
3. ✅ Upload code lên VPS
4. ✅ Cấu hình backend (.env)
5. ✅ Build frontend
6. ✅ Chạy với PM2
7. ✅ Cấu hình Nginx
8. ✅ Cài đặt SSL (nếu có domain)
9. ✅ Tạo admin user

**Xem chi tiết trong [HUONG_DAN_DEPLOY_VPS.md](./HUONG_DAN_DEPLOY_VPS.md)**

## 📁 Cấu Trúc Dự Án

```
Đồ Án Cơ Sở/
├── backend/
│   ├── controllers/          # Business logic
│   │   ├── userController.js
│   │   ├── emotionController.js
│   │   ├── chatbotController.js
│   │   └── activitiesController.js
│   ├── models/               # Mongoose schemas
│   │   ├── userModel.js
│   │   ├── emotionModel.js
│   │   └── chatModel.js
│   ├── routes/               # API routes
│   │   ├── userRoutes.js
│   │   ├── emotionRoutes.js
│   │   ├── chatbotRoutes.js
│   │   └── activitiesRoutes.js
│   ├── middleware/           # Custom middleware
│   │   └── authMiddleware.js
│   ├── services/             # External services
│   │   ├── youtubeService.js
│   │   └── suggestionService.js
│   ├── utils/                # Utilities
│   ├── server.js             # Entry point
│   ├── package.json
│   └── .env                  # Environment variables
│
├── frontend/
│   ├── public/
│   │   ├── models/           # face-api.js models
│   │   └── index.html
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── pages/            # Page components
│   │   │   ├── Dashboard.js
│   │   │   ├── CameraPage.js
│   │   │   ├── Chatbot.js
│   │   │   └── ...
│   │   ├── services/         # API services
│   │   │   └── api.js
│   │   ├── contexts/         # React contexts
│   │   ├── App.js
│   │   └── index.js
│   ├── package.json
│   └── tailwind.config.js
│
└── README.md
```

## 📡 API Documentation

### Authentication

#### Đăng Ký
```http
POST /api/users/register
Content-Type: application/json

{
  "username": "user123",
  "email": "user@example.com",
  "password": "password123",
  "firstName": "Nguyen",
  "lastName": "Van A",
  "dateOfBirth": "2000-01-01",
  "gender": "male"
}
```

#### Đăng Nhập
```http
POST /api/users/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

### Emotions

#### Lưu Cảm Xúc
```http
POST /api/emotions
Authorization: Bearer <token>
Content-Type: application/json

{
  "emotion": "happy",
  "confidence": 0.85,
  "source": "camera",
  "faceData": { ... }
}
```

#### Lấy Lịch Sử Cảm Xúc
```http
GET /api/emotions?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

### Chatbot

#### Gửi Tin Nhắn
```http
POST /api/chatbot/message
Authorization: Bearer <token>
Content-Type: application/json

{
  "message": "Hôm nay tôi cảm thấy buồn",
  "detectedEmotion": "sad",
  "emotionConfidence": 0.75
}
```

### Activities

#### Lấy Đề Xuất Nhạc
```http
GET /api/activities/youtube?emotion=happy
Authorization: Bearer <token>
```

## 🔧 Troubleshooting

### Lỗi Kết Nối MongoDB

**Vấn đề**: `MongoDB connection error`

**Giải pháp**:
1. Kiểm tra MongoDB đang chạy:
   ```bash
   # Windows
   net start MongoDB
   
   # macOS/Linux
   sudo systemctl status mongodb
   ```

2. Kiểm tra `MONGODB_URI` trong `.env` đúng format:
   ```
   mongodb://localhost:27017/mindmirror
   ```

3. Thử kết nối thủ công:
   ```bash
   mongosh mongodb://localhost:27017
   ```

### Lỗi Port Đã Được Sử Dụng

**Vấn đề**: `Port 5000 is already in use`

**Giải pháp**:
1. Tìm process đang dùng port:
   ```bash
   # Windows
   netstat -ano | findstr :5000
   
   # macOS/Linux
   lsof -i :5000
   ```

2. Đổi port trong `backend/.env`:
   ```
   PORT=5001
   ```

3. Cập nhật `CORS_ORIGIN` và `FRONTEND_URL` nếu cần

### Lỗi CORS

**Vấn đề**: `CORS policy blocked`

**Giải pháp**:
1. Kiểm tra `CORS_ORIGIN` trong `backend/.env` khớp với frontend URL
2. Đảm bảo backend đang chạy trước khi mở frontend
3. Xóa cache trình duyệt

### Lỗi Camera/Microphone Permission

**Vấn đề**: Không thể truy cập camera/microphone

**Giải pháp**:
1. Cho phép quyền trong trình duyệt (Settings > Privacy > Camera/Microphone)
2. Sử dụng HTTPS hoặc localhost (một số trình duyệt yêu cầu HTTPS)
3. Kiểm tra camera/microphone không bị ứng dụng khác sử dụng

### Lỗi face-api.js Models Không Tải

**Vấn đề**: Models không tải hoặc lỗi 404

**Giải pháp**:
1. Kiểm tra file models trong `frontend/public/models/` đã có đầy đủ
2. Xóa cache trình duyệt và reload
3. Kiểm tra console để xem model nào bị thiếu

### Lỗi API Keys

**Vấn đề**: Chatbot hoặc YouTube không hoạt động

**Giải pháp**:
1. Kiểm tra API keys đã được cấu hình đúng
2. Kiểm tra API keys còn hạn và có đủ quota
3. Xem logs trong console để biết lỗi cụ thể
4. Ứng dụng vẫn hoạt động với fallback responses nếu không có API keys

### Lỗi npm install

**Vấn đề**: Lỗi khi cài đặt dependencies

**Giải pháp**:
1. Xóa `node_modules` và `package-lock.json`:
   ```bash
   rm -rf node_modules package-lock.json
   ```

2. Cài đặt lại:
   ```bash
   npm install
   ```

3. Nếu vẫn lỗi, thử:
   ```bash
   npm cache clean --force
   npm install
   ```

### Lỗi React Scripts

**Vấn đề**: Frontend không start được

**Giải pháp**:
1. Kiểm tra Node.js version >= 16:
   ```bash
   node --version
   ```

2. Xóa cache và cài đặt lại:
   ```bash
   cd frontend
   rm -rf node_modules package-lock.json
   npm install
   ```

3. Nếu vẫn lỗi, thử:
   ```bash
   npm install react-scripts@latest
   ```

## 📝 Scripts Hữu Ích

### Backend

```bash
# Development với auto-reload
npm run dev

# Production
npm start

# Chạy tests
npm test

# Watch mode cho tests
npm run test:watch
```

### Frontend

```bash
# Development server
npm start

# Build cho production
npm run build

# Chạy tests
npm test
```

## 🛠️ Công Nghệ Sử Dụng

### Backend
- **Express.js**: Web framework
- **MongoDB + Mongoose**: Database
- **Socket.io**: Real-time communication
- **JWT**: Authentication
- **bcryptjs**: Password hashing
- **Axios**: HTTP client
- **Helmet**: Security headers
- **express-rate-limit**: Rate limiting

### Frontend
- **React**: UI framework
- **React Router**: Routing
- **Tailwind CSS**: Styling
- **face-api.js**: Face detection & emotion recognition
- **Chart.js**: Data visualization
- **Axios**: HTTP client
- **Socket.io-client**: Real-time communication
- **React Webcam**: Webcam access
- **React Hot Toast**: Notifications

## 📄 License

MIT License

## 👥 Contributors

MindMirror Team

## 📧 Support

Nếu gặp vấn đề, vui lòng tạo issue trên repository hoặc liên hệ team phát triển.

---

**Chúc bạn sử dụng MindMirror thành công! 🎉**

