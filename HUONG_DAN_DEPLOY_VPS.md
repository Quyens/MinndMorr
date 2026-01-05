# 🚀 Hướng Dẫn Deploy MindMirror Lên VPS - Chi Tiết Từng Bước

Hướng dẫn này sẽ giúp bạn deploy dự án MindMirror lên VPS một cách chi tiết và dễ hiểu nhất.

## 📋 Mục Lục

1. [Chuẩn Bị](#chuẩn-bị)
2. [Kết Nối VPS](#kết-nối-vps)
3. [Cài Đặt Môi Trường](#cài-đặt-môi-trường)
4. [Upload Code Lên VPS](#upload-code-lên-vps)
5. [Cấu Hình Backend](#cấu-hình-backend)
6. [Build Frontend](#build-frontend)
7. [Chạy Ứng Dụng Với PM2](#chạy-ứng-dụng-với-pm2)
8. [Cấu Hình Nginx](#cấu-hình-nginx)
9. [Cài Đặt SSL (HTTPS)](#cài-đặt-ssl-https)
10. [Kiểm Tra và Test](#kiểm-tra-và-test)
11. [Cập Nhật Code Sau Này](#cập-nhật-code-sau-này)
12. [Troubleshooting](#troubleshooting)

---

## 🎯 Chuẩn Bị

### Yêu Cầu:
- ✅ VPS với Ubuntu 20.04+ (hoặc tương đương)
- ✅ Domain name (tùy chọn, có thể dùng IP)
- ✅ Quyền root hoặc sudo
- ✅ Thông tin đăng nhập VPS (IP, username, password hoặc SSH key)

### Công Cụ Cần Thiết:
- **Trên máy local (Windows):**
  - PuTTY hoặc Windows Terminal (để SSH vào VPS)
  - WinSCP hoặc FileZilla (để upload file, tùy chọn)
  - Git (nếu dùng Git để push code)

---

## 🔌 Kết Nối VPS

### Cách 1: Sử dụng PuTTY (Windows)

1. Tải PuTTY: https://www.putty.org/
2. Mở PuTTY, nhập:
   - **Host Name**: IP của VPS (ví dụ: `123.456.789.0`)
   - **Port**: 22
   - **Connection Type**: SSH
3. Click **Open**
4. Nhập username (thường là `root` hoặc `ubuntu`)
5. Nhập password (hoặc sử dụng SSH key nếu có)

### Cách 2: Sử dụng Windows Terminal / PowerShell

```bash
ssh root@your-vps-ip
# hoặc
ssh ubuntu@your-vps-ip
```

Nhập password khi được yêu cầu.

---

## ⚙️ Cài Đặt Môi Trường

### Bước 1: Cập Nhật Hệ Thống

```bash
sudo apt update && sudo apt upgrade -y
```

### Bước 2: Cài Đặt Node.js (v18+)

```bash
# Tải script cài đặt Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -

# Cài đặt Node.js
sudo apt install -y nodejs

# Kiểm tra phiên bản
node --version
npm --version
```

**Kết quả mong đợi:**
- Node.js: v18.x.x hoặc cao hơn
- npm: 9.x.x hoặc cao hơn

### Bước 3: Cài Đặt MongoDB

```bash
# Import MongoDB GPG key
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# Thêm MongoDB repository
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Cập nhật và cài đặt MongoDB
sudo apt update
sudo apt install -y mongodb-org

# Khởi động MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Kiểm tra MongoDB đang chạy
sudo systemctl status mongod
```

**Kiểm tra:** Nếu thấy `active (running)` là thành công!

### Bước 4: Cài Đặt Nginx

```bash
sudo apt install -y nginx

# Khởi động Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Kiểm tra Nginx
sudo systemctl status nginx
```

### Bước 5: Cài Đặt PM2 (Process Manager)

```bash
sudo npm install -g pm2

# Kiểm tra PM2
pm2 --version
```

### Bước 6: Cài Đặt Git

```bash
sudo apt install -y git

# Kiểm tra Git
git --version
```

---

## 📤 Upload Code Lên VPS

### Cách 1: Sử dụng Git (Khuyến Nghị)

**Trên máy local của bạn:**

1. Tạo repository trên GitHub/GitLab (nếu chưa có)
2. Push code lên repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/mindmirror.git
   git push -u origin main
   ```

**Trên VPS:**

```bash
# Tạo thư mục cho project
sudo mkdir -p /var/www/mindmirror
sudo chown -R $USER:$USER /var/www/mindmirror
cd /var/www/mindmirror

# Clone code từ Git
git clone https://github.com/yourusername/mindmirror.git .

# Hoặc nếu đã có code, pull mới nhất
git pull origin main
```

### Cách 2: Sử dụng SCP (Từ máy local Windows)

**Mở PowerShell trên máy local:**

```powershell
# Upload toàn bộ thư mục
scp -r "C:\Users\quyen\Documents\Đồ Án Cơ Sở\*" root@your-vps-ip:/var/www/mindmirror/
```

**Trên VPS:**

```bash
sudo mkdir -p /var/www/mindmirror
sudo chown -R $USER:$USER /var/www/mindmirror
```

### Cách 3: Sử dụng WinSCP / FileZilla

1. Tải WinSCP: https://winscp.net/
2. Kết nối đến VPS:
   - **Host name**: IP của VPS
   - **Username**: root hoặc ubuntu
   - **Password**: password của VPS
3. Kéo thả toàn bộ thư mục dự án vào `/var/www/mindmirror/`

---

## 🔧 Cấu Hình Backend

### Bước 1: Cài Đặt Dependencies

```bash
cd /var/www/mindmirror/backend
npm install --production
```

### Bước 2: Tạo File .env

```bash
cd /var/www/mindmirror/backend
nano .env
```

**Nội dung file `.env` (thay đổi các giá trị phù hợp):**

```env
# Server Configuration
PORT=5000
NODE_ENV=production

# Database
MONGODB_URI=mongodb://localhost:27017/mindmirror

# JWT (QUAN TRỌNG: Tạo một chuỗi ngẫu nhiên mạnh!)
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_2024
JWT_EXPIRE=7d

# CORS (Thay your-domain.com bằng domain của bạn hoặc IP)
CORS_ORIGIN=http://your-domain.com
FRONTEND_URL=http://your-domain.com

# Encryption Key
ENCRYPTION_KEY=your_encryption_key_here

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**Lưu ý:**
- Thay `your-domain.com` bằng domain của bạn (ví dụ: `mindmirror.com`) hoặc IP (ví dụ: `http://123.456.789.0`)
- Tạo `JWT_SECRET` mạnh bằng cách chạy: `openssl rand -base64 32`
- Nhấn `Ctrl + X`, sau đó `Y`, rồi `Enter` để lưu file

### Bước 3: Tạo Thư Mục Uploads

```bash
mkdir -p /var/www/mindmirror/backend/uploads
```

### Bước 4: Test Backend (Tùy chọn)

```bash
cd /var/www/mindmirror/backend
node server.js
```

Nếu thấy `✅ Connected to MongoDB` và không có lỗi, nhấn `Ctrl + C` để dừng.

---

## 🎨 Build Frontend

### Bước 1: Cài Đặt Dependencies

```bash
cd /var/www/mindmirror/frontend
npm install
```

### Bước 2: Tạo File .env (Nếu cần)

```bash
cd /var/www/mindmirror/frontend
nano .env
```

**Nội dung:**

```env
REACT_APP_API_URL=http://your-domain.com/api
# Hoặc nếu dùng IP:
# REACT_APP_API_URL=http://your-vps-ip/api
```

**Lưu ý:** Thay `your-domain.com` hoặc `your-vps-ip` bằng giá trị thực tế.

### Bước 3: Build React App

```bash
cd /var/www/mindmirror/frontend
npm run build
```

Quá trình build có thể mất vài phút. Sau khi hoàn thành, bạn sẽ thấy thư mục `build/` chứa các file tĩnh.

---

## 🔄 Chạy Ứng Dụng Với PM2

### Bước 1: Kiểm Tra File ecosystem.config.js

File này đã có sẵn trong `backend/ecosystem.config.js`. Kiểm tra:

```bash
cat /var/www/mindmirror/backend/ecosystem.config.js
```

### Bước 2: Tạo Thư Mục Logs

```bash
mkdir -p /var/www/mindmirror/backend/logs
```

### Bước 3: Khởi Động Backend Với PM2

```bash
cd /var/www/mindmirror/backend
pm2 start ecosystem.config.js
```

### Bước 4: Lưu Cấu Hình PM2

```bash
# Lưu cấu hình hiện tại
pm2 save

# Thiết lập tự động khởi động khi server reboot
pm2 startup
```

**Lưu ý:** PM2 sẽ đưa ra một lệnh, bạn cần copy và chạy lệnh đó.

### Bước 5: Kiểm Tra PM2

```bash
# Xem trạng thái
pm2 status

# Xem logs
pm2 logs mindmirror-backend

# Xem thông tin chi tiết
pm2 info mindmirror-backend
```

**Kết quả mong đợi:**
- Status: `online`
- Uptime: thời gian đã chạy
- Restarts: 0

---

## 🌐 Cấu Hình Nginx

### Bước 1: Tạo File Cấu Hình Nginx

```bash
sudo nano /etc/nginx/sites-available/mindmirror
```

**Nội dung (thay `your-domain.com` bằng domain của bạn hoặc IP):**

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

    # Uploads
    location /uploads {
        alias /var/www/mindmirror/backend/uploads;
        expires 7d;
    }
}
```

**Lưu ý:**
- Thay `your-domain.com` bằng domain thực tế hoặc IP
- Nhấn `Ctrl + X`, `Y`, `Enter` để lưu

### Bước 2: Kích Hoạt Site

```bash
# Tạo symbolic link
sudo ln -s /etc/nginx/sites-available/mindmirror /etc/nginx/sites-enabled/

# Xóa cấu hình mặc định (tùy chọn)
sudo rm /etc/nginx/sites-enabled/default

# Kiểm tra cấu hình Nginx
sudo nginx -t
```

**Kết quả mong đợi:** `syntax is ok` và `test is successful`

### Bước 3: Reload Nginx

```bash
sudo systemctl reload nginx
```

---

## 🔒 Cấu Hình Firewall

```bash
# Cho phép SSH (quan trọng!)
sudo ufw allow 22/tcp

# Cho phép HTTP
sudo ufw allow 80/tcp

# Cho phép HTTPS
sudo ufw allow 443/tcp

# Kích hoạt firewall
sudo ufw enable

# Kiểm tra trạng thái
sudo ufw status
```

---

## 🔐 Cài Đặt SSL (HTTPS) - Tùy Chọn Nhưng Khuyến Nghị

### Bước 1: Cài Đặt Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
```

### Bước 2: Lấy SSL Certificate

**Nếu có domain:**

```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

**Nếu chỉ có IP:** Không thể dùng Let's Encrypt, cần domain.

### Bước 3: Tự Động Gia Hạn

Certbot tự động cấu hình cron job để gia hạn. Kiểm tra:

```bash
sudo certbot renew --dry-run
```

---

## ✅ Kiểm Tra và Test

### 1. Kiểm Tra Backend

```bash
# Xem logs
pm2 logs mindmirror-backend

# Test API (từ VPS)
curl http://localhost:5000/api/health
```

### 2. Kiểm Tra Frontend

Truy cập từ trình duyệt:
- `http://your-domain.com` hoặc `http://your-vps-ip`

### 3. Kiểm Tra Nginx Logs

```bash
# Error logs
sudo tail -f /var/log/nginx/error.log

# Access logs
sudo tail -f /var/log/nginx/access.log
```

### 4. Tạo Admin User

```bash
cd /var/www/mindmirror/backend
node scripts/createAdmin.js admin@example.com admin123 admin Admin User
```

**Lưu ý:** Đổi mật khẩu ngay sau khi đăng nhập!

---

## 🔄 Cập Nhật Code Sau Này

### Cách 1: Sử dụng Git

```bash
cd /var/www/mindmirror

# Pull code mới nhất
git pull origin main

# Cài đặt dependencies mới (nếu có)
cd backend
npm install --production

cd ../frontend
npm install
npm run build

# Khởi động lại backend
pm2 restart mindmirror-backend

# Reload Nginx
sudo systemctl reload nginx
```

### Cách 2: Upload File Mới

1. Upload file mới lên VPS (SCP, WinSCP, hoặc Git)
2. Build lại frontend (nếu có thay đổi)
3. Restart PM2
4. Reload Nginx

---

## 🐛 Troubleshooting

### Backend Không Chạy

```bash
# Xem logs chi tiết
pm2 logs mindmirror-backend --lines 50

# Chạy trực tiếp để xem lỗi
cd /var/www/mindmirror/backend
node server.js
```

**Các lỗi thường gặp:**
- MongoDB không kết nối: Kiểm tra `sudo systemctl status mongod`
- Port đã được sử dụng: Kiểm tra `lsof -i :5000`
- Thiếu file .env: Tạo file `.env` từ `env.example`

### Frontend Không Load

```bash
# Kiểm tra file build
ls -la /var/www/mindmirror/frontend/build

# Kiểm tra Nginx logs
sudo tail -f /var/log/nginx/error.log

# Kiểm tra cấu hình Nginx
sudo nginx -t
```

### MongoDB Không Kết Nối

```bash
# Kiểm tra MongoDB đang chạy
sudo systemctl status mongod

# Khởi động lại MongoDB
sudo systemctl restart mongod

# Kiểm tra kết nối
mongosh mongodb://localhost:27017
```

### Nginx 502 Bad Gateway

```bash
# Kiểm tra backend đang chạy
pm2 status

# Kiểm tra port 5000
curl http://localhost:5000/api/health

# Kiểm tra Nginx config
sudo nginx -t
```

### PM2 Không Tự Động Khởi Động

```bash
# Thiết lập lại startup
pm2 startup
# Chạy lệnh mà PM2 đưa ra

# Lưu lại cấu hình
pm2 save
```

---

## 📝 Các Lệnh Hữu Ích

### PM2

```bash
pm2 status                    # Xem trạng thái
pm2 logs mindmirror-backend   # Xem logs
pm2 restart mindmirror-backend # Khởi động lại
pm2 stop mindmirror-backend    # Dừng
pm2 delete mindmirror-backend  # Xóa
pm2 monit                      # Monitor real-time
```

### Nginx

```bash
sudo systemctl status nginx   # Trạng thái
sudo systemctl restart nginx  # Khởi động lại
sudo systemctl reload nginx   # Reload config
sudo nginx -t                 # Kiểm tra config
```

### MongoDB

```bash
sudo systemctl status mongod  # Trạng thái
sudo systemctl restart mongod # Khởi động lại
mongosh                       # Vào MongoDB shell
```

### System

```bash
# Xem dung lượng đĩa
df -h

# Xem RAM
free -h

# Xem CPU
top

# Xem process đang dùng port
sudo lsof -i :5000
```

---

## 🔒 Bảo Mật Bổ Sung

### 1. Đổi Mật Khẩu Root

```bash
sudo passwd root
```

### 2. Tạo User Mới (Khuyến Nghị)

```bash
# Tạo user mới
sudo adduser yourusername

# Thêm vào sudo group
sudo usermod -aG sudo yourusername

# Sau đó đăng nhập bằng user mới và disable root login
```

### 3. Cấu Hình MongoDB Authentication (Production)

```bash
# Tạo admin user trong MongoDB
mongosh
use admin
db.createUser({
  user: "admin",
  pwd: "strong_password_here",
  roles: ["root"]
})
exit

# Cập nhật MongoDB config
sudo nano /etc/mongod.conf
# Thêm: security: authorization: enabled

# Restart MongoDB
sudo systemctl restart mongod
```

### 4. Backup Database

```bash
# Tạo script backup
sudo nano /usr/local/bin/backup-mindmirror.sh
```

**Nội dung:**

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/mindmirror"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR
mongodump --db mindmirror --out $BACKUP_DIR/mindmirror-$DATE
# Xóa backup cũ hơn 7 ngày
find $BACKUP_DIR -type d -mtime +7 -exec rm -rf {} +
```

```bash
# Cấp quyền thực thi
sudo chmod +x /usr/local/bin/backup-mindmirror.sh

# Thêm vào crontab (backup hàng ngày lúc 2h sáng)
sudo crontab -e
# Thêm dòng: 0 2 * * * /usr/local/bin/backup-mindmirror.sh
```

---

## 📞 Hỗ Trợ

Nếu gặp vấn đề:

1. Kiểm tra logs:
   - PM2: `pm2 logs mindmirror-backend`
   - Nginx: `sudo tail -f /var/log/nginx/error.log`
   - MongoDB: `sudo tail -f /var/log/mongodb/mongod.log`

2. Kiểm tra trạng thái services:
   - `pm2 status`
   - `sudo systemctl status nginx`
   - `sudo systemctl status mongod`

3. Kiểm tra firewall:
   - `sudo ufw status`

4. Kiểm tra cấu hình:
   - Nginx: `sudo nginx -t`
   - Backend: `cd /var/www/mindmirror/backend && node server.js`

---

## ✅ Checklist Deploy

- [ ] VPS đã được cài đặt và kết nối
- [ ] Node.js và npm đã cài đặt
- [ ] MongoDB đã cài đặt và chạy
- [ ] Nginx đã cài đặt và chạy
- [ ] PM2 đã cài đặt
- [ ] Code đã được upload lên VPS
- [ ] Backend dependencies đã cài đặt
- [ ] Frontend dependencies đã cài đặt
- [ ] File .env backend đã được tạo và cấu hình
- [ ] File .env frontend đã được tạo (nếu cần)
- [ ] Frontend đã được build
- [ ] Backend đã chạy với PM2
- [ ] Nginx đã được cấu hình
- [ ] Firewall đã được cấu hình
- [ ] SSL đã được cài đặt (nếu có domain)
- [ ] Admin user đã được tạo
- [ ] Ứng dụng đã hoạt động trên trình duyệt

---

**Chúc bạn deploy thành công! 🎉**

Nếu có vấn đề, hãy kiểm tra phần Troubleshooting hoặc xem logs để tìm nguyên nhân.

