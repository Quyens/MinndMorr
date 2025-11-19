# 🧠 MindMirror Backend API

Backend API cho nền tảng MindMirror 2.0 - Phân tích cảm xúc và sức khỏe tinh thần.

## 🚀 Tính năng chính

- **Authentication & Authorization** - JWT-based user management
- **Emotion Tracking** - Lưu trữ và phân tích cảm xúc từ nhiều nguồn
- **Real-time Communication** - Socket.io cho tính năng real-time
- **AI Integration** - Tích hợp OpenRouter API cho chatbot và gợi ý nội dung
- **Voice Emotion Recognition** - Nhận diện cảm xúc từ giọng nói qua Hugging Face
- **Analytics** - Thống kê và phân tích dữ liệu cảm xúc
- **File Upload** - Hỗ trợ upload ảnh và audio

## 🛠️ Công nghệ sử dụng

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Socket.io** - Real-time communication
- **OpenRouter API** - AI chatbot và gợi ý nội dung
- **Hugging Face API** - Voice emotion recognition
- **Multer** - File upload

## 📁 Cấu trúc dự án

```
backend/
├── server.js              # Entry point
├── .env                   # Environment variables
├── models/                # Database models
│   ├── userModel.js       # User schema
│   └── emotionModel.js    # Emotion schema
├── routes/                # API routes
│   ├── userRoutes.js      # User endpoints
│   └── emotionRoutes.js   # Emotion endpoints
├── controllers/           # Business logic
│   ├── userController.js  # User operations
│   └── emotionController.js # Emotion operations
└── middleware/            # Custom middleware
    └── authMiddleware.js  # Authentication
```

## 🔧 Cài đặt

### Yêu cầu hệ thống
- Node.js >= 16.0.0
- MongoDB >= 4.4
- npm hoặc yarn

### Cài đặt dependencies
```bash
npm install
```

### Cấu hình môi trường
```bash
# Copy file cấu hình
cp env.example .env

# Cập nhật các biến môi trường trong .env
```

### Biến môi trường cần thiết
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/mindmirror
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d
OPENROUTER_API_KEY=your_openrouter_api_key_here
OPENROUTER_MODEL=openai/gpt-3.5-turbo
HUGGINGFACE_API_KEY=your_huggingface_api_key_here
CORS_ORIGIN=http://localhost:3000
```

### Chạy ứng dụng
```bash
# Development mode
npm run dev

# Production mode
npm start
```

## 📚 API Endpoints

### Authentication
- `POST /api/users/register` - Đăng ký user mới
- `POST /api/users/login` - Đăng nhập
- `GET /api/users/profile` - Lấy thông tin profile
- `PUT /api/users/profile` - Cập nhật profile
- `DELETE /api/users/profile` - Xóa tài khoản

### Emotions
- `POST /api/emotions` - Tạo emotion mới
- `GET /api/emotions/my-emotions` - Lấy danh sách emotions của user
- `GET /api/emotions/:id` - Lấy chi tiết emotion
- `PUT /api/emotions/:id` - Cập nhật emotion
- `DELETE /api/emotions/:id` - Xóa emotion
- `GET /api/emotions/stats` - Thống kê emotions
- `GET /api/emotions/trends` - Xu hướng emotions theo ngày
- `GET /api/emotions/patterns` - Patterns của emotions

### Admin
- `GET /api/users` - Lấy tất cả users (Admin only)
- `GET /api/users/:id` - Lấy user theo ID (Admin only)
- `GET /api/emotions/admin/all` - Lấy tất cả emotions (Admin only)

## 🔐 Authentication

API sử dụng JWT (JSON Web Token) cho authentication:

```javascript
// Header cần thiết cho protected routes
Authorization: Bearer <jwt_token>
```

## 📊 Database Schema

### User Model
```javascript
{
  username: String,
  email: String,
  password: String,
  firstName: String,
  lastName: String,
  avatar: String,
  dateOfBirth: Date,
  gender: String,
  preferences: Object,
  happinessIndex: Number,
  lastActive: Date,
  isActive: Boolean,
  role: String
}
```

### Emotion Model
```javascript
{
  userId: ObjectId,
  emotion: String,
  confidence: Number,
  source: String,
  faceData: Object,
  voiceData: Object,
  context: Object,
  notes: String,
  imageUrl: String,
  audioUrl: String,
  tags: [String],
  mood: String,
  intensity: Number,
  triggers: [String],
  copingStrategies: [String],
  isPublic: Boolean
}
```

## 🧪 Testing

```bash
# Chạy tất cả tests
npm test

# Chạy tests với watch mode
npm run test:watch
```

## 📈 Monitoring

- Health check: `GET /api/health`
- Real-time metrics qua Socket.io
- Error logging và monitoring

## 🚀 Deployment

### Production Checklist
- [ ] Cập nhật NODE_ENV=production
- [ ] Cấu hình MongoDB production
- [ ] Thiết lập JWT_SECRET mạnh
- [ ] Cấu hình CORS cho domain production
- [ ] Thiết lập rate limiting phù hợp
- [ ] Backup database thường xuyên

### Docker Support
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork repository
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

## 📞 Support

- Email: backend@mindmirror.com
- Documentation: [API Docs](https://docs.mindmirror.com)
- Issues: [GitHub Issues](https://github.com/mindmirror/backend/issues)
