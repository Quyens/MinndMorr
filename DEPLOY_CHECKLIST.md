# ✅ Checklist Deploy MindMirror Lên VPS

Sử dụng checklist này để đảm bảo bạn không bỏ sót bước nào khi deploy.

## 📋 Trước Khi Bắt Đầu

- [ ] Đã có VPS với Ubuntu 20.04+
- [ ] Đã có thông tin đăng nhập VPS (IP, username, password/SSH key)
- [ ] Đã có domain name (tùy chọn, có thể dùng IP)
- [ ] Đã cài đặt PuTTY hoặc công cụ SSH khác

## 🔧 Cài Đặt Môi Trường

- [ ] Đã cập nhật hệ thống (`sudo apt update && sudo apt upgrade -y`)
- [ ] Đã cài đặt Node.js v18+ (`node --version`)
- [ ] Đã cài đặt MongoDB (`sudo systemctl status mongod`)
- [ ] Đã cài đặt Nginx (`sudo systemctl status nginx`)
- [ ] Đã cài đặt PM2 (`pm2 --version`)
- [ ] Đã cài đặt Git (`git --version`)

**Hoặc chạy script tự động:**
- [ ] Đã chạy `sudo bash deploy-vps.sh`

## 📤 Upload Code

- [ ] Đã tạo thư mục `/var/www/mindmirror`
- [ ] Đã upload code lên VPS (Git/SCP/WinSCP)
- [ ] Đã kiểm tra code đã có đầy đủ file

## ⚙️ Cấu Hình Backend

- [ ] Đã cài đặt backend dependencies (`cd backend && npm install --production`)
- [ ] Đã tạo file `.env` từ `env.example`
- [ ] Đã cấu hình `MONGODB_URI` trong `.env`
- [ ] Đã tạo `JWT_SECRET` mạnh (ít nhất 32 ký tự)
- [ ] Đã cấu hình `CORS_ORIGIN` và `FRONTEND_URL` trong `.env`
- [ ] Đã tạo thư mục `uploads` (`mkdir -p backend/uploads`)
- [ ] Đã test backend chạy được (`node server.js`)

## 🎨 Build Frontend

- [ ] Đã cài đặt frontend dependencies (`cd frontend && npm install`)
- [ ] Đã tạo file `.env` cho frontend (nếu cần)
- [ ] Đã cấu hình `REACT_APP_API_URL` trong `.env`
- [ ] Đã build frontend (`npm run build`)
- [ ] Đã kiểm tra thư mục `build/` đã được tạo

## 🔄 PM2

- [ ] Đã tạo thư mục `logs` (`mkdir -p backend/logs`)
- [ ] Đã khởi động backend với PM2 (`pm2 start ecosystem.config.js`)
- [ ] Đã lưu cấu hình PM2 (`pm2 save`)
- [ ] Đã thiết lập auto-start (`pm2 startup` và chạy lệnh được đưa ra)
- [ ] Đã kiểm tra backend đang chạy (`pm2 status`)

## 🌐 Nginx

- [ ] Đã tạo file cấu hình Nginx (`/etc/nginx/sites-available/mindmirror`)
- [ ] Đã cấu hình `server_name` (domain hoặc IP)
- [ ] Đã cấu hình `root` cho frontend (`/var/www/mindmirror/frontend/build`)
- [ ] Đã cấu hình `proxy_pass` cho backend API
- [ ] Đã kích hoạt site (`sudo ln -s /etc/nginx/sites-available/mindmirror /etc/nginx/sites-enabled/`)
- [ ] Đã kiểm tra cấu hình Nginx (`sudo nginx -t`)
- [ ] Đã reload Nginx (`sudo systemctl reload nginx`)

## 🔒 Firewall

- [ ] Đã mở port 22 (SSH)
- [ ] Đã mở port 80 (HTTP)
- [ ] Đã mở port 443 (HTTPS)
- [ ] Đã kích hoạt firewall (`sudo ufw enable`)

## 🔐 SSL (Nếu có domain)

- [ ] Đã cài đặt Certbot (`sudo apt install -y certbot python3-certbot-nginx`)
- [ ] Đã lấy SSL certificate (`sudo certbot --nginx -d your-domain.com`)
- [ ] Đã kiểm tra SSL hoạt động (truy cập https://your-domain.com)

## ✅ Kiểm Tra

- [ ] Backend đang chạy (`pm2 status` hiển thị `online`)
- [ ] Frontend load được (truy cập http://your-domain.com hoặc http://your-vps-ip)
- [ ] API hoạt động (test endpoint `/api/health`)
- [ ] Đã tạo admin user (`node scripts/createAdmin.js`)
- [ ] Đã đăng nhập thành công và đổi mật khẩu admin

## 🔄 Sau Khi Deploy

- [ ] Đã backup database (nếu cần)
- [ ] Đã ghi lại thông tin đăng nhập admin
- [ ] Đã kiểm tra logs không có lỗi (`pm2 logs mindmirror-backend`)
- [ ] Đã test các tính năng chính:
  - [ ] Đăng ký/Đăng nhập
  - [ ] Nhận diện cảm xúc qua camera
  - [ ] Chatbot
  - [ ] Dashboard

## 📝 Ghi Chú

- Domain/IP của bạn: _______________________
- Admin email: _______________________
- Admin password: _______________________
- JWT_SECRET: _______________________ (lưu an toàn!)

---

**Nếu tất cả đã được đánh dấu ✅, bạn đã deploy thành công! 🎉**

