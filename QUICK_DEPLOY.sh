#!/bin/bash

# Quick Deployment Script for MindMirror
# Chạy: bash QUICK_DEPLOY.sh

echo "🚀 MindMirror Deployment Script"
echo "================================"

# Kiểm tra quyền root
if [ "$EUID" -ne 0 ]; then 
    echo "⚠️  Vui lòng chạy với sudo"
    exit 1
fi

# Cập nhật hệ thống
echo "📦 Cập nhật hệ thống..."
apt update && apt upgrade -y

# Cài đặt Node.js
echo "📦 Cài đặt Node.js..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
    apt install -y nodejs
else
    echo "✅ Node.js đã được cài đặt"
fi

# Cài đặt MongoDB
echo "📦 Cài đặt MongoDB..."
if ! command -v mongod &> /dev/null; then
    wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | apt-key add -
    echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-6.0.list
    apt update
    apt install -y mongodb-org
    systemctl start mongod
    systemctl enable mongod
else
    echo "✅ MongoDB đã được cài đặt"
fi

# Cài đặt Nginx
echo "📦 Cài đặt Nginx..."
if ! command -v nginx &> /dev/null; then
    apt install -y nginx
    systemctl start nginx
    systemctl enable nginx
else
    echo "✅ Nginx đã được cài đặt"
fi

# Cài đặt PM2
echo "📦 Cài đặt PM2..."
if ! command -v pm2 &> /dev/null; then
    npm install -g pm2
else
    echo "✅ PM2 đã được cài đặt"
fi

# Cài đặt Git
echo "📦 Cài đặt Git..."
if ! command -v git &> /dev/null; then
    apt install -y git
else
    echo "✅ Git đã được cài đặt"
fi

echo ""
echo "✅ Hoàn tất cài đặt!"
echo ""
echo "📝 Các bước tiếp theo:"
echo "1. Upload code lên /var/www/mindmirror"
echo "2. Cài đặt dependencies: cd backend && npm install"
echo "3. Tạo file .env trong backend/"
echo "4. Build frontend: cd frontend && npm run build"
echo "5. Chạy PM2: pm2 start ecosystem.config.js"
echo "6. Cấu hình Nginx (xem DEPLOYMENT.md)"
echo ""
echo "📖 Xem hướng dẫn chi tiết trong DEPLOYMENT.md"

