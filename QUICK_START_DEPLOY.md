# ⚡ Quick Start - Deploy MindMirror Lên VPS

Hướng dẫn nhanh để deploy MindMirror lên VPS trong 10 phút.

## 🎯 Yêu Cầu

- VPS Ubuntu 20.04+
- Quyền root/sudo
- Domain hoặc IP của VPS

## 🚀 5 Bước Deploy

### Bước 1: Chạy Script Cài Đặt Môi Trường

```bash
# SSH vào VPS
ssh root@your-vps-ip

# Tải và chạy script
wget https://raw.githubusercontent.com/yourusername/mindmirror/main/deploy-vps.sh
# Hoặc upload file deploy-vps.sh lên VPS
sudo bash deploy-vps.sh
```

### Bước 2: Upload Code

**Cách 1: Git (Khuyến nghị)**
```bash
cd /var/www
sudo mkdir -p mindmirror
sudo chown -R $USER:$USER mindmirror
cd mindmirror
git clone https://github.com/yourusername/mindmirror.git .
```

**Cách 2: SCP (Từ máy local)**
```bash
# Trên máy Windows (PowerShell)
scp -r "C:\Users\quyen\Documents\Đồ Án Cơ Sở\*" root@your-vps-ip:/var/www/mindmirror/
```

### Bước 3: Cấu Hình Backend

```bash
cd /var/www/mindmirror/backend

# Cài đặt dependencies
npm install --production

# Tạo file .env
cp env.example .env
nano .env
```

**Cấu hình tối thiểu trong `.env`:**
```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb://localhost:27017/mindmirror
JWT_SECRET=your_very_strong_secret_key_here_min_32_chars
CORS_ORIGIN=http://your-domain.com
FRONTEND_URL=http://your-domain.com
```

**Tạo JWT_SECRET mạnh:**
```bash
openssl rand -base64 32
```

### Bước 4: Build Frontend

```bash
cd /var/www/mindmirror/frontend

# Cài đặt dependencies
npm install

# Tạo .env (nếu cần)
echo "REACT_APP_API_URL=http://your-domain.com/api" > .env

# Build
npm run build
```

### Bước 5: Chạy Với PM2 và Cấu Hình Nginx

```bash
# Chạy backend với PM2
cd /var/www/mindmirror/backend
mkdir -p logs
pm2 start ecosystem.config.js
pm2 save
pm2 startup  # Chạy lệnh mà PM2 đưa ra

# Cấu hình Nginx
sudo nano /etc/nginx/sites-available/mindmirror
```

**Nội dung file Nginx (thay `your-domain.com`):**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        root /var/www/mindmirror/frontend/build;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

```bash
# Kích hoạt site
sudo ln -s /etc/nginx/sites-available/mindmirror /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Cấu hình firewall
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### Bước 6: Tạo Admin User

```bash
cd /var/www/mindmirror/backend
node scripts/createAdmin.js admin@example.com admin123 admin Admin User
```

## ✅ Kiểm Tra

1. Truy cập: `http://your-domain.com` hoặc `http://your-vps-ip`
2. Đăng nhập với admin account vừa tạo
3. Đổi mật khẩu ngay!

## 🔄 Cập Nhật Code Sau Này

```bash
# Chạy script tự động
bash /var/www/mindmirror/update-deploy.sh

# Hoặc thủ công:
cd /var/www/mindmirror
git pull
cd backend && npm install --production
cd ../frontend && npm install && npm run build
pm2 restart mindmirror-backend
sudo systemctl reload nginx
```

## 🔐 Cài Đặt SSL (HTTPS) - Tùy Chọn

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## 📚 Tài Liệu Chi Tiết

- **[HUONG_DAN_DEPLOY_VPS.md](./HUONG_DAN_DEPLOY_VPS.md)** - Hướng dẫn chi tiết đầy đủ
- **[DEPLOY_CHECKLIST.md](./DEPLOY_CHECKLIST.md)** - Checklist đầy đủ

## 🐛 Gặp Vấn Đề?

1. Xem logs: `pm2 logs mindmirror-backend`
2. Kiểm tra Nginx: `sudo nginx -t`
3. Kiểm tra MongoDB: `sudo systemctl status mongod`
4. Xem phần Troubleshooting trong [HUONG_DAN_DEPLOY_VPS.md](./HUONG_DAN_DEPLOY_VPS.md)

---

**Chúc bạn deploy thành công! 🎉**

