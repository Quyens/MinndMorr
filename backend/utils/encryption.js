const crypto = require('crypto');

// Sử dụng JWT_SECRET hoặc tạo một key mặc định
const getEncryptionKey = () => {
  const key = process.env.ENCRYPTION_KEY || process.env.JWT_SECRET || 'default-encryption-key-mindmirror-2024';
  // Đảm bảo key có đủ 32 bytes cho AES-256
  return crypto.createHash('sha256').update(key).digest();
};

const ALGORITHM = 'aes-256-cbc';

/**
 * Mã hóa text
 */
const encrypt = (text) => {
  if (!text || text.trim() === '') {
    return '';
  }
  
  try {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // Trả về IV + encrypted data (IV cần để giải mã)
    return iv.toString('hex') + ':' + encrypted;
  } catch (error) {
    console.error('Encryption error:', error);
    return text; // Trả về text gốc nếu lỗi
  }
};

/**
 * Giải mã text
 */
const decrypt = (encryptedText) => {
  if (!encryptedText || encryptedText.trim() === '') {
    return '';
  }
  
  // Nếu không có dấu ':', có thể là text chưa được mã hóa (migration)
  if (!encryptedText.includes(':')) {
    return encryptedText;
  }
  
  try {
    const key = getEncryptionKey();
    const parts = encryptedText.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    // Nếu lỗi giải mã, có thể là text chưa được mã hóa
    return encryptedText;
  }
};

module.exports = { encrypt, decrypt };

