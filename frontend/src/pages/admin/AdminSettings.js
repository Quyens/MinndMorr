import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminSettings = () => {
  const [settings, setSettings] = useState({
    system: {
      appName: 'MindMirror',
      maintenanceMode: false,
      registrationEnabled: true,
      maxUsers: 10000,
      sessionTimeout: 3600
    },
    email: {
      enabled: true,
      smtpHost: '',
      smtpPort: 587,
      smtpUser: '',
      smtpPass: '',
      smtpSecure: false,
      fromEmail: ''
    },
    api: {
      openRouterEnabled: true,
      openRouterModel: 'openai/gpt-3.5-turbo',
      openRouterApiKey: '',
      openRouterSiteUrl: 'http://localhost:3000',
      openRouterAppName: 'MindMirror',
      youtubeApiKey: '',
      youtubeRegion: 'VN',
      spotifyClientId: '',
      spotifyClientSecret: '',
      spotifyMarket: 'VN',
      rateLimitEnabled: true,
      rateLimitMax: 100
    },
    security: {
      passwordMinLength: 8,
      requireEmailVerification: false,
      twoFactorEnabled: false,
      sessionMaxAge: 7
    }
  });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('system');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getSettings();
      if (response.success && response.data) {
        // Khi load settings, giữ nguyên API keys đã nhập (không bị ghi đè bởi masked values)
        setSettings(prev => {
          const newSettings = response.data;
          
          // Nếu user đã nhập API keys (không phải masked), giữ nguyên
          if (prev.api) {
            const apiKeyFields = ['openRouterApiKey', 'youtubeApiKey', 'spotifyClientId', 'spotifyClientSecret'];
            apiKeyFields.forEach(field => {
              const prevValue = prev.api[field];
              const newValue = newSettings.api?.[field];
              
              // Nếu giá trị cũ không phải masked và có giá trị, giữ nguyên
              if (prevValue && !prevValue.startsWith('••••••••') && prevValue.length > 0) {
                newSettings.api[field] = prevValue;
              } else if (newValue && newValue.startsWith('••••••••')) {
                // Nếu là masked value từ server, set empty để user có thể nhập mới
                newSettings.api[field] = '';
              }
            });
          }
          
          return newSettings;
        });
      }
    } catch (error) {
      console.error('Load settings error:', error);
      toast.error('Không thể tải cài đặt');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (section = null) => {
    // Prevent multiple simultaneous saves
    if (loading) {
      return;
    }
    
    try {
      setLoading(true);
      
      let settingsToSend = { ...settings };
      
      // Nếu chỉ lưu một section cụ thể
      if (section === 'openRouter') {
        const apiData = {
          openRouterEnabled: settings.api.openRouterEnabled,
          openRouterModel: settings.api.openRouterModel,
          openRouterSiteUrl: settings.api.openRouterSiteUrl,
          openRouterAppName: settings.api.openRouterAppName
        };
        
        // Chỉ thêm API key nếu có giá trị thực (không phải masked và không empty)
        const openRouterKey = settings.api.openRouterApiKey?.startsWith('••••••••') ? undefined : (settings.api.openRouterApiKey || undefined);
        if (openRouterKey && openRouterKey.trim() !== '') {
          apiData.openRouterApiKey = openRouterKey.trim();
        }
        
        settingsToSend = { api: apiData };
      } else if (section === 'youtube') {
        const apiData = {
          youtubeRegion: settings.api.youtubeRegion
        };
        
        // Chỉ thêm API key nếu có giá trị thực
        const youtubeKey = settings.api.youtubeApiKey?.startsWith('••••••••') ? undefined : (settings.api.youtubeApiKey || undefined);
        if (youtubeKey && youtubeKey.trim() !== '') {
          apiData.youtubeApiKey = youtubeKey.trim();
        }
        
        settingsToSend = { api: apiData };
      } else if (section === 'spotify') {
        const apiData = {
          spotifyMarket: settings.api.spotifyMarket
        };
        
        // Chỉ thêm API keys nếu có giá trị thực
        const spotifyId = settings.api.spotifyClientId?.startsWith('••••••••') ? undefined : (settings.api.spotifyClientId || undefined);
        const spotifySecret = settings.api.spotifyClientSecret?.startsWith('••••••••') ? undefined : (settings.api.spotifyClientSecret || undefined);
        
        if (spotifyId && spotifyId.trim() !== '') {
          apiData.spotifyClientId = spotifyId.trim();
        }
        if (spotifySecret && spotifySecret.trim() !== '') {
          apiData.spotifyClientSecret = spotifySecret.trim();
        }
        
        settingsToSend = { api: apiData };
      } else {
        // Lưu tất cả (cho các section khác)
        settingsToSend = {
          ...settings,
          api: {
            ...settings.api,
            // Chỉ gửi API keys nếu không phải masked value
            openRouterApiKey: settings.api.openRouterApiKey?.startsWith('••••••••') ? '' : (settings.api.openRouterApiKey || ''),
            youtubeApiKey: settings.api.youtubeApiKey?.startsWith('••••••••') ? '' : (settings.api.youtubeApiKey || ''),
            spotifyClientId: settings.api.spotifyClientId?.startsWith('••••••••') ? '' : (settings.api.spotifyClientId || ''),
            spotifyClientSecret: settings.api.spotifyClientSecret?.startsWith('••••••••') ? '' : (settings.api.spotifyClientSecret || '')
          }
        };
      }
      
      const response = await adminAPI.updateSettings(settingsToSend);
      if (response.success) {
        toast.success(section ? `Đã lưu cài đặt ${section === 'openRouter' ? 'OpenRouter' : section === 'youtube' ? 'YouTube' : 'Spotify'} thành công` : 'Đã lưu cài đặt thành công');
        // Reload settings to get updated data
        await loadSettings();
      } else {
        toast.error(response.message || 'Không thể lưu cài đặt');
      }
    } catch (error) {
      console.error('Save settings error:', error);
      toast.error(error.response?.data?.message || 'Không thể lưu cài đặt');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (section, field, value) => {
    setSettings(prev => {
      // Nếu là API key field và user đang nhập, xóa masked value
      const apiKeyFields = ['openRouterApiKey', 'youtubeApiKey', 'spotifyClientId', 'spotifyClientSecret'];
      if (section === 'api' && apiKeyFields.includes(field)) {
        // Nếu giá trị mới không bắt đầu bằng ••••••••, đó là giá trị thực từ user
        const isMaskedValue = typeof value === 'string' && value.startsWith('••••••••');
        if (isMaskedValue && value.length > 12) {
          // Đây là masked value từ server, không cập nhật
          return prev;
        }
      }
      
      return {
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value
        }
      };
    });
  };

  const tabs = [
    { id: 'system', label: 'Hệ thống', icon: '⚙️' },
    { id: 'email', label: 'Email', icon: '📧' },
    { id: 'api', label: 'API', icon: '🔌' },
    { id: 'security', label: 'Bảo mật', icon: '🔒' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gradient-neon mb-2">
            ⚙️ Cài đặt hệ thống
          </h1>
          <p className="text-white/60">Quản lý cấu hình và thiết lập hệ thống</p>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleSave();
          }}
          disabled={loading}
          className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg text-white font-medium hover:from-blue-600 hover:to-purple-600 transition disabled:opacity-50"
        >
          {loading ? 'Đang lưu...' : '💾 Lưu tất cả'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-white/10">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-3 font-medium transition ${
              activeTab === tab.id
                ? 'text-white border-b-2 border-blue-500'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <span className="mr-2">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Settings Content */}
      <motion.div
        className="card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        key={activeTab}
      >
        {activeTab === 'system' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white mb-4">Cài đặt hệ thống</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-white/80 mb-2">Tên ứng dụng</label>
                <input
                  type="text"
                  value={settings.system.appName}
                  onChange={(e) => handleChange('system', 'appName', e.target.value)}
                  className="w-full form-input"
                />
              </div>

              <div className="flex items-center justify-between p-4 glass rounded-xl">
                <div>
                  <label className="block text-white font-medium mb-1">Chế độ bảo trì</label>
                  <p className="text-sm text-white/60">Tạm dừng truy cập của users</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.system.maintenanceMode}
                    onChange={(e) => handleChange('system', 'maintenanceMode', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 glass rounded-xl">
                <div>
                  <label className="block text-white font-medium mb-1">Cho phép đăng ký</label>
                  <p className="text-sm text-white/60">Cho phép users mới đăng ký</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.system.registrationEnabled}
                    onChange={(e) => handleChange('system', 'registrationEnabled', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                </label>
              </div>

              <div>
                <label className="block text-white/80 mb-2">Số users tối đa</label>
                <input
                  type="number"
                  value={settings.system.maxUsers}
                  onChange={(e) => handleChange('system', 'maxUsers', parseInt(e.target.value))}
                  className="w-full form-input"
                />
              </div>

              <div>
                <label className="block text-white/80 mb-2">Session Timeout (giây)</label>
                <input
                  type="number"
                  value={settings.system.sessionTimeout}
                  onChange={(e) => handleChange('system', 'sessionTimeout', parseInt(e.target.value))}
                  className="w-full form-input"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'email' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white mb-4">Cài đặt Email</h2>
            
            <div className="flex items-center justify-between p-4 glass rounded-xl mb-6">
              <div>
                <label className="block text-white font-medium mb-1">Bật Email Service</label>
                <p className="text-sm text-white/60">Gửi email thông báo và reset password</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.email.enabled}
                  onChange={(e) => handleChange('email', 'enabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-white/80 mb-2">SMTP Host</label>
                <input
                  type="text"
                  value={settings.email.smtpHost}
                  onChange={(e) => handleChange('email', 'smtpHost', e.target.value)}
                  className="w-full form-input"
                  placeholder="smtp.gmail.com"
                />
              </div>

              <div>
                <label className="block text-white/80 mb-2">SMTP Port</label>
                <input
                  type="number"
                  value={settings.email.smtpPort}
                  onChange={(e) => handleChange('email', 'smtpPort', parseInt(e.target.value))}
                  className="w-full form-input"
                />
              </div>

              <div>
                <label className="block text-white/80 mb-2">SMTP Username</label>
                <input
                  type="text"
                  value={settings.email.smtpUser}
                  onChange={(e) => handleChange('email', 'smtpUser', e.target.value)}
                  className="w-full form-input"
                />
              </div>

              <div>
                <label className="block text-white/80 mb-2">SMTP Password</label>
                <input
                  type="password"
                  value={settings.email.smtpPass || ''}
                  onChange={(e) => handleChange('email', 'smtpPass', e.target.value)}
                  className="w-full form-input"
                  placeholder={settings.email.smtpPassConfigured ? 'Password đã được cấu hình' : 'Nhập SMTP password'}
                />
                <p className="text-xs text-white/40 mt-1">
                  {settings.email.smtpPassConfigured ? '✅ Password đã được cấu hình' : 'Password sẽ được mã hóa khi lưu'}
                </p>
              </div>

              <div>
                <label className="block text-white/80 mb-2">From Email</label>
                <input
                  type="email"
                  value={settings.email.fromEmail}
                  onChange={(e) => handleChange('email', 'fromEmail', e.target.value)}
                  className="w-full form-input"
                  placeholder="noreply@mindmirror.com"
                />
              </div>

              <div className="flex items-center justify-between p-4 glass rounded-xl">
                <div>
                  <label className="block text-white font-medium mb-1">SMTP Secure (TLS/SSL)</label>
                  <p className="text-sm text-white/60">Sử dụng kết nối bảo mật</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.email.smtpSecure || false}
                    onChange={(e) => handleChange('email', 'smtpSecure', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                </label>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'api' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white mb-4">Cài đặt API</h2>
            
            <div className="space-y-6">
              {/* OpenRouter API */}
              <div className="p-4 glass rounded-xl border border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-white">🤖 OpenRouter API</h3>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.api.openRouterEnabled}
                      onChange={(e) => handleChange('api', 'openRouterEnabled', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                  </label>
                </div>
                <p className="text-sm text-white/60 mb-4">Sử dụng OpenRouter cho chatbot và emotion analysis</p>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-white/80 mb-2">OpenRouter API Key</label>
                    <input
                      type="password"
                      value={settings.api.openRouterApiKey || ''}
                      onChange={(e) => handleChange('api', 'openRouterApiKey', e.target.value)}
                      onFocus={(e) => {
                        // Nếu giá trị là masked, clear nó khi user focus
                        if (e.target.value.startsWith('••••••••')) {
                          handleChange('api', 'openRouterApiKey', '');
                        }
                      }}
                      className="w-full form-input"
                      placeholder={settings.api.openRouterApiKeyConfigured ? 'API key đã được cấu hình - nhập để thay đổi' : 'Nhập API key (sk-or-v1-...)'}
                    />
                    <p className="text-xs text-white/40 mt-1">
                      {settings.api.openRouterApiKeyConfigured ? '✅ API key đã được cấu hình' : 'Lấy API key tại: https://openrouter.ai/keys'}
                    </p>
                  </div>
                  
                  <div>
                    <label className="block text-white/80 mb-2">OpenRouter Model</label>
                    <select
                      value={settings.api.openRouterModel}
                      onChange={(e) => handleChange('api', 'openRouterModel', e.target.value)}
                      className="w-full form-input"
                    >
                      <option value="openai/gpt-3.5-turbo">GPT-3.5 Turbo</option>
                      <option value="openai/gpt-4">GPT-4</option>
                      <option value="anthropic/claude-3-haiku">Claude 3 Haiku</option>
                      <option value="google/gemini-pro">Google Gemini Pro</option>
                    </select>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-white/80 mb-2">Site URL</label>
                      <input
                        type="text"
                        value={settings.api.openRouterSiteUrl || ''}
                        onChange={(e) => handleChange('api', 'openRouterSiteUrl', e.target.value)}
                        className="w-full form-input"
                        placeholder="http://localhost:3000"
                      />
                    </div>
                    <div>
                      <label className="block text-white/80 mb-2">App Name</label>
                      <input
                        type="text"
                        value={settings.api.openRouterAppName || ''}
                        onChange={(e) => handleChange('api', 'openRouterAppName', e.target.value)}
                        className="w-full form-input"
                        placeholder="MindMirror"
                      />
                    </div>
                  </div>
                  
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleSave('openRouter');
                      }}
                      disabled={loading}
                      className="px-6 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg font-medium hover:from-blue-600 hover:to-cyan-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {loading ? '⏳ Đang lưu...' : '💾 Lưu OpenRouter Settings'}
                    </button>
                  </div>
                </div>
              </div>

              {/* YouTube API */}
              <div className="p-4 glass rounded-xl border border-white/10">
                <h3 className="text-xl font-bold text-white mb-4">📺 YouTube Data API</h3>
                <p className="text-sm text-white/60 mb-4">Sử dụng để tìm kiếm và embed video YouTube</p>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-white/80 mb-2">YouTube API Key</label>
                    <input
                      type="password"
                      value={settings.api.youtubeApiKey || ''}
                      onChange={(e) => handleChange('api', 'youtubeApiKey', e.target.value)}
                      onFocus={(e) => {
                        // Nếu giá trị là masked, clear nó khi user focus
                        if (e.target.value.startsWith('••••••••')) {
                          handleChange('api', 'youtubeApiKey', '');
                        }
                      }}
                      className="w-full form-input"
                      placeholder={settings.api.youtubeApiKeyConfigured ? 'API key đã được cấu hình - nhập để thay đổi' : 'Nhập YouTube API Key'}
                    />
                    <p className="text-xs text-white/40 mt-1">
                      {settings.api.youtubeApiKeyConfigured ? '✅ API key đã được cấu hình' : 'Lấy API key tại: https://console.cloud.google.com/apis/credentials'}
                    </p>
                  </div>
                  
                  <div>
                    <label className="block text-white/80 mb-2">Region</label>
                    <select
                      value={settings.api.youtubeRegion || 'VN'}
                      onChange={(e) => handleChange('api', 'youtubeRegion', e.target.value)}
                      className="w-full form-input"
                    >
                      <option value="VN">Việt Nam</option>
                      <option value="US">United States</option>
                      <option value="GB">United Kingdom</option>
                      <option value="JP">Japan</option>
                    </select>
                  </div>
                  
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleSave('youtube');
                      }}
                      disabled={loading}
                      className="px-6 py-2 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-lg font-medium hover:from-red-600 hover:to-pink-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {loading ? '⏳ Đang lưu...' : '💾 Lưu YouTube Settings'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Spotify API */}
              <div className="p-4 glass rounded-xl border border-white/10">
                <h3 className="text-xl font-bold text-white mb-4">🎵 Spotify API</h3>
                <p className="text-sm text-white/60 mb-4">Sử dụng để tìm kiếm và gợi ý nhạc</p>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-white/80 mb-2">Spotify Client ID</label>
                    <input
                      type="password"
                      value={settings.api.spotifyClientId || ''}
                      onChange={(e) => handleChange('api', 'spotifyClientId', e.target.value)}
                      onFocus={(e) => {
                        // Nếu giá trị là masked, clear nó khi user focus
                        if (e.target.value.startsWith('••••••••')) {
                          handleChange('api', 'spotifyClientId', '');
                        }
                      }}
                      className="w-full form-input"
                      placeholder={settings.api.spotifyApiKeyConfigured ? 'Client ID đã được cấu hình - nhập để thay đổi' : 'Nhập Spotify Client ID'}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-white/80 mb-2">Spotify Client Secret</label>
                    <input
                      type="password"
                      value={settings.api.spotifyClientSecret || ''}
                      onChange={(e) => handleChange('api', 'spotifyClientSecret', e.target.value)}
                      onFocus={(e) => {
                        // Nếu giá trị là masked, clear nó khi user focus
                        if (e.target.value.startsWith('••••••••')) {
                          handleChange('api', 'spotifyClientSecret', '');
                        }
                      }}
                      className="w-full form-input"
                      placeholder={settings.api.spotifyApiKeyConfigured ? 'Client Secret đã được cấu hình - nhập để thay đổi' : 'Nhập Spotify Client Secret'}
                    />
                    <p className="text-xs text-white/40 mt-1">
                      {settings.api.spotifyApiKeyConfigured ? '✅ API keys đã được cấu hình' : 'Lấy API keys tại: https://developer.spotify.com/dashboard'}
                    </p>
                  </div>
                  
                  <div>
                    <label className="block text-white/80 mb-2">Market</label>
                    <select
                      value={settings.api.spotifyMarket || 'VN'}
                      onChange={(e) => handleChange('api', 'spotifyMarket', e.target.value)}
                      className="w-full form-input"
                    >
                      <option value="VN">Việt Nam</option>
                      <option value="US">United States</option>
                      <option value="GB">United Kingdom</option>
                      <option value="JP">Japan</option>
                    </select>
                  </div>
                  
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleSave('spotify');
                      }}
                      disabled={loading}
                      className="px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-medium hover:from-green-600 hover:to-emerald-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {loading ? '⏳ Đang lưu...' : '💾 Lưu Spotify Settings'}
                    </button>
                  </div>
                  
                  <div>
                    <label className="block text-white/80 mb-2">Market</label>
                    <select
                      value={settings.api.spotifyMarket || 'VN'}
                      onChange={(e) => handleChange('api', 'spotifyMarket', e.target.value)}
                      className="w-full form-input"
                    >
                      <option value="VN">Việt Nam</option>
                      <option value="US">United States</option>
                      <option value="GB">United Kingdom</option>
                      <option value="JP">Japan</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Rate Limiting */}
              <div className="p-4 glass rounded-xl border border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-white">🛡️ Rate Limiting</h3>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.api.rateLimitEnabled}
                      onChange={(e) => handleChange('api', 'rateLimitEnabled', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                  </label>
                </div>
                <p className="text-sm text-white/60 mb-4">Giới hạn số request mỗi IP</p>
                
                <div>
                  <label className="block text-white/80 mb-2">Rate Limit Max Requests</label>
                  <input
                    type="number"
                    value={settings.api.rateLimitMax}
                    onChange={(e) => handleChange('api', 'rateLimitMax', parseInt(e.target.value))}
                    className="w-full form-input"
                    min="1"
                    max="1000"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white mb-4">Cài đặt Bảo mật</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-white/80 mb-2">Độ dài mật khẩu tối thiểu</label>
                <input
                  type="number"
                  value={settings.security.passwordMinLength}
                  onChange={(e) => handleChange('security', 'passwordMinLength', parseInt(e.target.value))}
                  className="w-full form-input"
                  min="6"
                  max="20"
                />
              </div>

              <div className="flex items-center justify-between p-4 glass rounded-xl">
                <div>
                  <label className="block text-white font-medium mb-1">Yêu cầu xác thực email</label>
                  <p className="text-sm text-white/60">Users phải xác thực email khi đăng ký</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.security.requireEmailVerification}
                    onChange={(e) => handleChange('security', 'requireEmailVerification', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 glass rounded-xl">
                <div>
                  <label className="block text-white font-medium mb-1">Two-Factor Authentication</label>
                  <p className="text-sm text-white/60">Bật 2FA cho tất cả users</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.security.twoFactorEnabled}
                    onChange={(e) => handleChange('security', 'twoFactorEnabled', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                </label>
              </div>

              <div>
                <label className="block text-white/80 mb-2">Session Max Age (ngày)</label>
                <input
                  type="number"
                  value={settings.security.sessionMaxAge}
                  onChange={(e) => handleChange('security', 'sessionMaxAge', parseInt(e.target.value))}
                  className="w-full form-input"
                  min="1"
                  max="30"
                />
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default AdminSettings;

