#!/bin/bash

# ============================================
# Script Deploy MindMirror Lên VPS
# Chạy: bash deploy-vps.sh
# ============================================

set -e  # Dừng nếu có lỗi

echo "🚀 MindMirror VPS Deployment Script"
echo "===================================="
echo ""

# Màu sắc cho output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Kiểm tra quyền root
if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}⚠️  Vui lòng chạy với sudo: sudo bash deploy-vps.sh${NC}"
    exit 1
fi

# Biến cấu hình
PROJECT_DIR="/var/www/mindmirror"
DOMAIN=""
BACKEND_PORT=5000

# Hàm in thông báo
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ️  $1${NC}"
}

# Hàm kiểm tra command có tồn tại
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Bước 1: Cập nhật hệ thống
echo "📦 Bước 1: Cập nhật hệ thống..."
apt update && apt upgrade -y
print_success "Hệ thống đã được cập nhật"

# Bước 2: Cài đặt Node.js
echo ""
echo "📦 Bước 2: Cài đặt Node.js..."
if ! command_exists node; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
    apt install -y nodejs
    print_success "Node.js đã được cài đặt: $(node --version)"
else
    print_info "Node.js đã được cài đặt: $(node --version)"
fi

# Bước 3: Cài đặt MongoDB
echo ""
echo "📦 Bước 3: Cài đặt MongoDB..."
if ! command_exists mongod; then
    wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | apt-key add -
    echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-6.0.list
    apt update
    apt install -y mongodb-org
    systemctl start mongod
    systemctl enable mongod
    print_success "MongoDB đã được cài đặt và khởi động"
else
    print_info "MongoDB đã được cài đặt"
    systemctl start mongod || true
fi

# Bước 4: Cài đặt Nginx
echo ""
echo "📦 Bước 4: Cài đặt Nginx..."
if ! command_exists nginx; then
    apt install -y nginx
    systemctl start nginx
    systemctl enable nginx
    print_success "Nginx đã được cài đặt và khởi động"
else
    print_info "Nginx đã được cài đặt"
    systemctl start nginx || true
fi

# Bước 5: Cài đặt PM2
echo ""
echo "📦 Bước 5: Cài đặt PM2..."
if ! command_exists pm2; then
    npm install -g pm2
    print_success "PM2 đã được cài đặt: $(pm2 --version)"
else
    print_info "PM2 đã được cài đặt: $(pm2 --version)"
fi

# Bước 6: Cài đặt Git
echo ""
echo "📦 Bước 6: Cài đặt Git..."
if ! command_exists git; then
    apt install -y git
    print_success "Git đã được cài đặt: $(git --version)"
else
    print_info "Git đã được cài đặt: $(git --version)"
fi

# Bước 7: Tạo thư mục project
echo ""
echo "📁 Bước 7: Tạo thư mục project..."
if [ ! -d "$PROJECT_DIR" ]; then
    mkdir -p "$PROJECT_DIR"
    print_success "Đã tạo thư mục $PROJECT_DIR"
else
    print_info "Thư mục $PROJECT_DIR đã tồn tại"
fi

# Bước 8: Cấu hình Firewall
echo ""
echo "🔥 Bước 8: Cấu hình Firewall..."
ufw allow 22/tcp || true
ufw allow 80/tcp || true
ufw allow 443/tcp || true
ufw --force enable || true
print_success "Firewall đã được cấu hình"

echo ""
echo "===================================="
print_success "Hoàn tất cài đặt môi trường!"
echo "===================================="
echo ""
echo "📝 Các bước tiếp theo:"
echo ""
echo "1. Upload code lên $PROJECT_DIR"
echo "   - Sử dụng Git: git clone <repo-url> $PROJECT_DIR"
echo "   - Hoặc SCP/WinSCP để upload file"
echo ""
echo "2. Cài đặt dependencies:"
echo "   cd $PROJECT_DIR/backend && npm install --production"
echo "   cd $PROJECT_DIR/frontend && npm install"
echo ""
echo "3. Tạo file .env cho backend:"
echo "   cd $PROJECT_DIR/backend"
echo "   cp env.example .env"
echo "   nano .env  # Cấu hình các biến môi trường"
echo ""
echo "4. Build frontend:"
echo "   cd $PROJECT_DIR/frontend"
echo "   npm run build"
echo ""
echo "5. Chạy backend với PM2:"
echo "   cd $PROJECT_DIR/backend"
echo "   pm2 start ecosystem.config.js"
echo "   pm2 save"
echo "   pm2 startup"
echo ""
echo "6. Cấu hình Nginx (xem file HUONG_DAN_DEPLOY_VPS.md)"
echo ""
echo "📖 Xem hướng dẫn chi tiết trong file: HUONG_DAN_DEPLOY_VPS.md"
echo ""

