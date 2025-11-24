const mongoose = require('mongoose');
const User = require('../models/userModel');
require('dotenv').config();

const updateUserToAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mindmirror', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');

    // Get email from command line
    const email = process.argv[2];

    if (!email) {
      console.error('❌ Vui lòng cung cấp email của user!');
      console.log('\n📖 Cách sử dụng:');
      console.log('   node scripts/updateUserToAdmin.js <email>');
      console.log('\n📝 Ví dụ:');
      console.log('   node scripts/updateUserToAdmin.js user@example.com');
      process.exit(1);
    }

    // Find user by email
    const user = await User.findOne({ email });

    if (!user) {
      console.error(`❌ Không tìm thấy user với email: ${email}`);
      process.exit(1);
    }

    // Check if already admin
    if (user.role === 'admin') {
      console.log(`✅ User ${email} đã là admin rồi!`);
      process.exit(0);
    }

    // Update role to admin
    user.role = 'admin';
    await user.save();

    console.log('\n✅ Đã cập nhật user thành admin!');
    console.log(`\n📋 Thông tin user:`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Username: ${user.username}`);
    console.log(`   Name: ${user.firstName} ${user.lastName}`);
    console.log(`   Role: ${user.role}`);
    console.log('\n🚀 Bây giờ bạn có thể:');
    console.log('   1. Đăng nhập với email trên');
    console.log('   2. Truy cập Admin Dashboard tại: http://localhost:3000/admin');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating user:', error.message);
    process.exit(1);
  }
};

// Run script
updateUserToAdmin();

