# 🚀 Hướng dẫn Deploy MindMirror lên VPS

## 📋 Yêu cầu

- VPS với Ubuntu 20.04+ (hoặc tương đương)
- Domain name (tùy chọn, có thể dùng IP)
- Quyền root hoặc sudo

## 🔧 Bước 1: Chuẩn bị VPS

### 1.1 Cập nhật hệ thống
```bash
sudo apt update && sudo apt upgrade -y
```

### 1.2 Cài đặt Node.js (v18+)
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
node --version
npm --version
```

### 1.3 Cài đặt MongoDB
```bash
# Import MongoDB GPG key
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# Thêm MongoDB repository
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Cài đặt MongoDB
sudo apt update
sudo apt install -y mongodb-org

# Khởi động MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Kiểm tra MongoDB
sudo systemctl status mongod
```

### 1.4 Cài đặt Nginx
```bash
sudo apt install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 1.5 Cài đặt PM2 (Process Manager)
```bash
sudo npm install -g pm2
```

### 1.6 Cài đặt Git
```bash
sudo apt install -y git
```

## 📦 Bước 2: Upload và Setup Project

### 2.1 Tạo thư mục cho project
```bash
sudo mkdir -p /var/www/mindmirror
sudo chown -R $USER:$USER /var/www/mindmirror
cd /var/www/mindmirror
```

### 2.2 Upload code lên VPS

**Cách 1: Sử dụng Git (khuyến nghị)**
```bash
# Trên máy local, push code lên GitHub/GitLab
# Sau đó trên VPS:
git clone https://github.com/yourusername/mindmirror.git .
```

**Cách 2: Sử dụng SCP**
```bash
# Từ máy local:
scp -r ./mindmirror/* user@your-vps-ip:/var/www/mindmirror/
```

**Cách 3: Sử dụng SFTP (FileZilla, WinSCP)**

### 2.3 Cài đặt dependencies

**Backend:**
```bash
cd /var/www/mindmirror/backend
npm install --production
```

**Frontend:**
```bash
cd /var/www/mindmirror/frontend
npm install
```

## ⚙️ Bước 3: Cấu hình Backend

### 3.1 Tạo file .env cho backend
```bash
cd /var/www/mindmirror/backend
nano .env
```

Nội dung `.env`:
```env
# Server Configuration
PORT=5000
NODE_ENV=production

# Database
MONGODB_URI=mongodb://localhost:27017/mindmirror

# JWT (THAY ĐỔI THÀNH KEY MẠNH!)
JWT_SECRET=your_super_secret_jwt_key_here_change_this_in_production
JWT_EXPIRE=7d

# CORS
CORS_ORIGIN=http://your-domain.com
FRONTEND_URL=http://your-domain.com

# Encryption Key (có thể dùng JWT_SECRET)
ENCRYPTION_KEY=your_encryption_key_here

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**⚠️ QUAN TRỌNG:** Thay đổi `JWT_SECRET` và `ENCRYPTION_KEY` thành các giá trị ngẫu nhiên mạnh!

### 3.2 Tạo thư mục uploads
```bash
mkdir -p /var/www/mindmirror/backend/uploads
```

### 3.3 Test backend
```bash
cd /var/www/mindmirror/backend
node server.js
# Nếu chạy OK, nhấn Ctrl+C để dừng
```

## 🎨 Bước 4: Build Frontend

### 4.1 Tạo file .env cho frontend
```bash
cd /var/www/mindmirror/frontend
nano .env
```

Nội dung `.env`:
```env
REACT_APP_API_URL=http://your-domain.com/api
# Hoặc nếu dùng IP:
# REACT_APP_API_URL=http://your-vps-ip/api
```

### 4.2 Build React app
```bash
cd /var/www/mindmirror/frontend
npm run build
```

Sau khi build xong, thư mục `build/` sẽ chứa các file tĩnh.

## 🔄 Bước 5: Chạy với PM2

### 5.1 Tạo file ecosystem.config.js
```bash
cd /var/www/mindmirror
nano ecosystem.config.js
```

Nội dung:
```javascript
module.exports = {
  apps: [{
    name: 'mindmirror-backend',
    script: './backend/server.js',
    cwd: '/var/www/mindmirror',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/backend-error.log',
    out_file: './logs/backend-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    max_memory_restart: '1G'
  }]
};
```

### 5.2 Tạo thư mục logs
```bash
mkdir -p /var/www/mindmirror/logs
```

### 5.3 Khởi động với PM2
```bash
cd /var/www/mindmirror
pm2 start ecosystem.config.js
pm2 save
pm2 startup
# Chạy lệnh mà PM2 đưa ra để tự động khởi động khi server reboot
```

### 5.4 Kiểm tra PM2
```bash
pm2 status
pm2 logs mindmirror-backend
```

## 🌐 Bước 6: Cấu hình Nginx

### 6.1 Tạo file cấu hình Nginx
```bash
sudo nano /etc/nginx/sites-available/mindmirror
```

Nội dung (thay `your-domain.com` bằng domain của bạn hoặc IP):
```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    # Hoặc nếu dùng IP: server_name your-vps-ip;

    # Frontend (React build)
    location / {
        root /var/www/mindmirror/frontend/build;
        try_files $uri $uri/ /index.html;
        index index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Static files
    location /static {
        root /var/www/mindmirror/frontend/build;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # Models folder (for face-api)
    location /models {
        root /var/www/mindmirror/frontend/public;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

### 6.2 Kích hoạt site
```bash
sudo ln -s /etc/nginx/sites-available/mindmirror /etc/nginx/sites-enabled/
sudo nginx -t  # Kiểm tra cấu hình
sudo systemctl reload nginx
```

## 🔒 Bước 7: Cấu hình Firewall

```bash
# Cho phép HTTP, HTTPS, và SSH
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

## 🔐 Bước 8: Cài đặt SSL với Let's Encrypt (Tùy chọn nhưng khuyến nghị)

### 8.1 Cài đặt Certbot
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### 8.2 Lấy SSL certificate
```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

Certbot sẽ tự động cấu hình Nginx để sử dụng HTTPS.

## ✅ Bước 9: Kiểm tra và Test

1. Truy cập `http://your-domain.com` hoặc `http://your-vps-ip`
2. Kiểm tra API: `http://your-domain.com/api/admin/stats` (cần đăng nhập)
3. Kiểm tra logs:
   ```bash
   pm2 logs mindmirror-backend
   sudo tail -f /var/log/nginx/error.log
   ```

## 🔧 Bước 10: Tạo Admin User

```bash
cd /var/www/mindmirror/backend
node scripts/createAdmin.js admin@example.com admin123 admin Admin User
```

Sau đó đăng nhập và đổi mật khẩu ngay!

## 📝 Các lệnh hữu ích

### PM2
```bash
pm2 status                    # Xem trạng thái
pm2 logs mindmirror-backend  # Xem logs
pm2 restart mindmirror-backend  # Khởi động lại
pm2 stop mindmirror-backend     # Dừng
pm2 delete mindmirror-backend   # Xóa
```

### Nginx
```bash
sudo systemctl status nginx   # Trạng thái
sudo systemctl restart nginx  # Khởi động lại
sudo nginx -t                 # Kiểm tra cấu hình
```

### MongoDB
```bash
sudo systemctl status mongod  # Trạng thái
sudo systemctl restart mongod # Khởi động lại
mongo                         # Vào MongoDB shell
```

### Update code
```bash
cd /var/www/mindmirror
git pull                      # Nếu dùng Git
cd frontend
npm run build                 # Build lại frontend
pm2 restart mindmirror-backend # Khởi động lại backend
```

## 🔒 Bảo mật

1. **Đổi mật khẩu mặc định của VPS**
2. **Cấu hình MongoDB authentication** (khuyến nghị cho production)
3. **Sử dụng firewall (UFW)**
4. **Cài đặt SSL/HTTPS**
5. **Thay đổi JWT_SECRET mạnh**
6. **Không commit .env vào Git**
7. **Backup database thường xuyên**

## 📊 Backup Database

```bash
# Backup
mongodump --db mindmirror --out /var/backups/mindmirror-$(date +%Y%m%d)

# Restore
mongorestore --db mindmirror /var/backups/mindmirror-YYYYMMDD/mindmirror
```

## 🐛 Troubleshooting

### Backend không chạy
```bash
pm2 logs mindmirror-backend
cd /var/www/mindmirror/backend
node server.js  # Chạy trực tiếp để xem lỗi
```

### Frontend không load
```bash
# Kiểm tra Nginx logs
sudo tail -f /var/log/nginx/error.log

# Kiểm tra file build
ls -la /var/www/mindmirror/frontend/build
```

### MongoDB không kết nối
```bash
sudo systemctl status mongod
mongo --eval "db.adminCommand('ismaster')"
```

## 📞 Hỗ trợ

Nếu gặp vấn đề, kiểm tra:
1. Logs của PM2: `pm2 logs`
2. Logs của Nginx: `sudo tail -f /var/log/nginx/error.log`
3. Logs của MongoDB: `sudo tail -f /var/log/mongodb/mongod.log`

