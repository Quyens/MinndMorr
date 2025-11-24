const mongoose = require('mongoose');
const { encrypt, decrypt } = require('../utils/encryption');

const settingsSchema = new mongoose.Schema({
  // System settings
  system: {
    appName: {
      type: String,
      default: 'MindMirror'
    },
    maintenanceMode: {
      type: Boolean,
      default: false
    },
    registrationEnabled: {
      type: Boolean,
      default: true
    },
    maxUsers: {
      type: Number,
      default: 10000
    },
    sessionTimeout: {
      type: Number,
      default: 3600 // seconds
    }
  },
  // Email settings (lưu trong database, mã hóa password)
  email: {
    enabled: {
      type: Boolean,
      default: true
    },
    smtpHost: {
      type: String,
      default: ''
    },
    smtpPort: {
      type: Number,
      default: 587
    },
    smtpUser: {
      type: String,
      default: ''
    },
    smtpPass: {
      type: String,
      default: '',
      select: false // Không trả về mặc định
    },
    smtpSecure: {
      type: Boolean,
      default: false
    },
    fromEmail: {
      type: String,
      default: ''
    }
  },
  // API settings
  api: {
    openRouterEnabled: {
      type: Boolean,
      default: true
    },
    openRouterModel: {
      type: String,
      default: 'openai/gpt-3.5-turbo'
    },
    openRouterApiKey: {
      type: String,
      default: '',
      select: false // Don't return by default for security
    },
    openRouterSiteUrl: {
      type: String,
      default: 'http://localhost:3000'
    },
    openRouterAppName: {
      type: String,
      default: 'MindMirror'
    },
    youtubeApiKey: {
      type: String,
      default: '',
      select: false
    },
    youtubeRegion: {
      type: String,
      default: 'VN'
    },
    spotifyClientId: {
      type: String,
      default: '',
      select: false
    },
    spotifyClientSecret: {
      type: String,
      default: '',
      select: false
    },
    spotifyMarket: {
      type: String,
      default: 'VN'
    },
    rateLimitEnabled: {
      type: Boolean,
      default: true
    },
    rateLimitMax: {
      type: Number,
      default: 100
    }
  },
  // Security settings
  security: {
    passwordMinLength: {
      type: Number,
      default: 8,
      min: 6,
      max: 20
    },
    requireEmailVerification: {
      type: Boolean,
      default: false
    },
    twoFactorEnabled: {
      type: Boolean,
      default: false
    },
    sessionMaxAge: {
      type: Number,
      default: 7, // days
      min: 1,
      max: 30
    }
  }
}, {
  timestamps: true
});

// Ensure only one settings document exists
settingsSchema.statics.getSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

// Update settings
settingsSchema.statics.updateSettings = async function(updates) {
  // QUAN TRỌNG: Load settings với tất cả API keys (select: false) để giữ lại khi merge
  let settings = await this.findOne().select('+api.openRouterApiKey +api.youtubeApiKey +api.spotifyClientId +api.spotifyClientSecret');
  if (!settings) {
    settings = await this.create({});
  }
  
  // Deep merge updates
  if (updates.system) {
    settings.system = { ...settings.system, ...updates.system };
  }
  if (updates.email) {
    settings.email = { ...settings.email, ...updates.email };
  }
  if (updates.api) {
    // Only update API keys if they are provided (not empty string from UI)
    const apiUpdates = { ...updates.api };
    
    // Nếu API key fields là empty strings hoặc undefined, không update chúng (giữ nguyên giá trị cũ)
    // Chỉ xóa khỏi apiUpdates để không ghi đè giá trị cũ
    if (apiUpdates.openRouterApiKey === '' || apiUpdates.openRouterApiKey === undefined) {
      delete apiUpdates.openRouterApiKey;
    }
    if (apiUpdates.youtubeApiKey === '' || apiUpdates.youtubeApiKey === undefined) {
      delete apiUpdates.youtubeApiKey;
    }
    if (apiUpdates.spotifyClientId === '' || apiUpdates.spotifyClientId === undefined) {
      delete apiUpdates.spotifyClientId;
    }
    if (apiUpdates.spotifyClientSecret === '' || apiUpdates.spotifyClientSecret === undefined) {
      delete apiUpdates.spotifyClientSecret;
    }
    
    // Merge updates - đảm bảo API keys được giữ lại
    // QUAN TRỌNG: Giữ nguyên tất cả các trường hiện có, chỉ update các trường trong apiUpdates
    const currentApi = settings.api || {};
    
    // Merge từng trường một, chỉ update các trường có trong apiUpdates
    // Giữ nguyên tất cả các trường khác từ currentApi
    settings.api = { ...currentApi };
    Object.keys(apiUpdates).forEach(key => {
      // Chỉ update nếu giá trị không phải undefined
      if (apiUpdates[key] !== undefined) {
        settings.api[key] = apiUpdates[key];
      }
    });
  }
  if (updates.security) {
    settings.security = { ...settings.security, ...updates.security };
  }
  
  // Mã hóa API keys và SMTP password trước khi lưu
  if (settings.api) {
    if (settings.api.openRouterApiKey && !settings.api.openRouterApiKey.includes(':')) {
      // Chỉ mã hóa nếu chưa được mã hóa (không có dấu ':')
      settings.api.openRouterApiKey = encrypt(settings.api.openRouterApiKey);
    }
    if (settings.api.youtubeApiKey && !settings.api.youtubeApiKey.includes(':')) {
      settings.api.youtubeApiKey = encrypt(settings.api.youtubeApiKey);
    }
    if (settings.api.spotifyClientId && !settings.api.spotifyClientId.includes(':')) {
      settings.api.spotifyClientId = encrypt(settings.api.spotifyClientId);
    }
    if (settings.api.spotifyClientSecret && !settings.api.spotifyClientSecret.includes(':')) {
      settings.api.spotifyClientSecret = encrypt(settings.api.spotifyClientSecret);
    }
  }
  
  // Mã hóa SMTP password
  if (settings.email && settings.email.smtpPass && !settings.email.smtpPass.includes(':')) {
    settings.email.smtpPass = encrypt(settings.email.smtpPass);
  }
  
  await settings.save();
  return settings;
};

// Pre-save hook để mã hóa API keys và SMTP password
settingsSchema.pre('save', function(next) {
  if (this.isModified('api')) {
    if (this.api?.openRouterApiKey && !this.api.openRouterApiKey.includes(':')) {
      this.api.openRouterApiKey = encrypt(this.api.openRouterApiKey);
    }
    if (this.api?.youtubeApiKey && !this.api.youtubeApiKey.includes(':')) {
      this.api.youtubeApiKey = encrypt(this.api.youtubeApiKey);
    }
    if (this.api?.spotifyClientId && !this.api.spotifyClientId.includes(':')) {
      this.api.spotifyClientId = encrypt(this.api.spotifyClientId);
    }
    if (this.api?.spotifyClientSecret && !this.api.spotifyClientSecret.includes(':')) {
      this.api.spotifyClientSecret = encrypt(this.api.spotifyClientSecret);
    }
  }
  
  if (this.isModified('email') && this.email?.smtpPass && !this.email.smtpPass.includes(':')) {
    this.email.smtpPass = encrypt(this.email.smtpPass);
  }
  
  next();
});

// Post-find hook để giải mã API keys khi đọc
settingsSchema.post(['findOne', 'find'], function(docs) {
  if (!docs) return;
  
  const documents = Array.isArray(docs) ? docs : [docs];
  documents.forEach(doc => {
    if (doc && doc.api) {
      if (doc.api.openRouterApiKey) {
        doc.api.openRouterApiKey = decrypt(doc.api.openRouterApiKey);
      }
      if (doc.api.youtubeApiKey) {
        doc.api.youtubeApiKey = decrypt(doc.api.youtubeApiKey);
      }
      if (doc.api.spotifyClientId) {
        doc.api.spotifyClientId = decrypt(doc.api.spotifyClientId);
      }
      if (doc.api.spotifyClientSecret) {
        doc.api.spotifyClientSecret = decrypt(doc.api.spotifyClientSecret);
      }
    }
  });
});

// Get API keys (chỉ từ database, không fallback về .env)
settingsSchema.statics.getApiKeys = async function() {
  const settings = await this.findOne().select('+api.openRouterApiKey +api.youtubeApiKey +api.spotifyClientId +api.spotifyClientSecret');
  
  if (!settings || !settings.api) {
    return {
      openRouterApiKey: '',
      openRouterModel: 'openai/gpt-3.5-turbo',
      openRouterSiteUrl: 'http://localhost:3000',
      openRouterAppName: 'MindMirror',
      youtubeApiKey: '',
      youtubeRegion: 'VN',
      spotifyClientId: '',
      spotifyClientSecret: '',
      spotifyMarket: 'VN'
    };
  }
  
  // Giải mã API keys trực tiếp (không dùng post hook vì có thể không chạy với select)
  const decryptedKeys = {
    openRouterApiKey: settings.api.openRouterApiKey ? decrypt(settings.api.openRouterApiKey) : '',
    openRouterModel: settings.api.openRouterModel || 'openai/gpt-3.5-turbo',
    openRouterSiteUrl: settings.api.openRouterSiteUrl || 'http://localhost:3000',
    openRouterAppName: settings.api.openRouterAppName || 'MindMirror',
    youtubeApiKey: settings.api.youtubeApiKey ? decrypt(settings.api.youtubeApiKey) : '',
    youtubeRegion: settings.api.youtubeRegion || 'VN',
    spotifyClientId: settings.api.spotifyClientId ? decrypt(settings.api.spotifyClientId) : '',
    spotifyClientSecret: settings.api.spotifyClientSecret ? decrypt(settings.api.spotifyClientSecret) : '',
    spotifyMarket: settings.api.spotifyMarket || 'VN'
  };
  
  return decryptedKeys;
};

// Get SMTP settings (chỉ từ database)
settingsSchema.statics.getSmtpSettings = async function() {
  const settings = await this.findOne().select('+email.smtpPass');
  
  if (!settings || !settings.email) {
    return null;
  }
  
  return {
    host: settings.email.smtpHost,
    port: settings.email.smtpPort,
    user: settings.email.smtpUser,
    pass: settings.email.smtpPass ? decrypt(settings.email.smtpPass) : '',
    secure: settings.email.smtpSecure,
    from: settings.email.fromEmail,
    enabled: settings.email.enabled
  };
};

module.exports = mongoose.model('Settings', settingsSchema);

