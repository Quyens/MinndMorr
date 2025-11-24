const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/userModel');
require('dotenv').config();

const createAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mindmirror', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('⚠️  Admin user already exists:');
      console.log(`   Email: ${existingAdmin.email}`);
      console.log(`   Username: ${existingAdmin.username}`);
      console.log('\n💡 Bạn có thể:');
      console.log('   1. Đăng nhập với email trên');
      console.log('   2. Hoặc cập nhật role của user khác thành admin qua MongoDB');
      process.exit(0);
    }

    // Get admin details from command line or use defaults
    const args = process.argv.slice(2);
    const email = args[0] || 'admin@mindmirror.com';
    const password = args[1] || 'admin123';
    const username = args[2] || 'admin';
    const firstName = args[3] || 'Admin';
    const lastName = args[4] || 'User';

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create admin user
    const admin = await User.create({
      username,
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role: 'admin',
      isActive: true
    });

    console.log('\n✅ Admin user created successfully!');
    console.log('\n📋 Thông tin đăng nhập:');
    console.log(`   Email: ${admin.email}`);
    console.log(`   Username: ${admin.username}`);
    console.log(`   Password: ${password}`);
    console.log(`   Role: ${admin.role}`);
    console.log('\n⚠️  LƯU Ý: Đổi mật khẩu ngay sau khi đăng nhập!');
    console.log('\n🚀 Bây giờ bạn có thể:');
    console.log('   1. Đăng nhập tại: http://localhost:3000/login');
    console.log('   2. Truy cập Admin Dashboard tại: http://localhost:3000/admin');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  }
};

// Run script
createAdmin();

