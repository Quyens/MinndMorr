#!/bin/bash

# ============================================
# Script Cập Nhật Code Trên VPS
# Chạy: bash update-deploy.sh
# ============================================

set -e

echo "🔄 MindMirror Update Script"
echo "==========================="
echo ""

# Màu sắc
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

PROJECT_DIR="/var/www/mindmirror"

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Kiểm tra thư mục project
if [ ! -d "$PROJECT_DIR" ]; then
    print_error "Thư mục $PROJECT_DIR không tồn tại!"
    exit 1
fi

cd "$PROJECT_DIR"

# Bước 1: Pull code mới (nếu dùng Git)
if [ -d ".git" ]; then
    echo "📥 Pull code mới từ Git..."
    git pull origin main || git pull origin master
    print_success "Đã pull code mới"
else
    print_info "Không phát hiện Git repository, bỏ qua bước pull"
fi

# Bước 2: Cài đặt dependencies backend
echo ""
echo "📦 Cài đặt dependencies backend..."
cd "$PROJECT_DIR/backend"
npm install --production
print_success "Backend dependencies đã được cài đặt"

# Bước 3: Cài đặt dependencies frontend
echo ""
echo "📦 Cài đặt dependencies frontend..."
cd "$PROJECT_DIR/frontend"
npm install
print_success "Frontend dependencies đã được cài đặt"

# Bước 4: Build frontend
echo ""
echo "🏗️  Build frontend..."
npm run build
print_success "Frontend đã được build"

# Bước 5: Restart backend với PM2
echo ""
echo "🔄 Khởi động lại backend..."
pm2 restart mindmirror-backend || pm2 start ecosystem.config.js
print_success "Backend đã được khởi động lại"

# Bước 6: Reload Nginx
echo ""
echo "🔄 Reload Nginx..."
systemctl reload nginx
print_success "Nginx đã được reload"

echo ""
echo "==========================="
print_success "Cập nhật hoàn tất!"
echo "==========================="
echo ""
echo "Kiểm tra ứng dụng tại: http://your-domain.com"
echo "Xem logs: pm2 logs mindmirror-backend"

