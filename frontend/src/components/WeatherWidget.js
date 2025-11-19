import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const WeatherWidget = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [locationPermission, setLocationPermission] = useState(null);

  // Get location name from coordinates using reverse geocoding
  const getLocationName = async (lat, lon) => {
    try {
      // Using Nominatim (OpenStreetMap) - free and no API key required
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'MindMirror-WeatherWidget'
          }
        }
      );
      
      if (!response.ok) throw new Error('Reverse geocoding failed');
      
      const data = await response.json();
      
      // Extract city/town name (prioritize Vietnamese names)
      const address = data.address || {};
      const city = address.city || address.town || address.municipality || 
                   address.county || address.state_district || address.state || 
                   address.country || 'Không xác định';
      
      return city;
    } catch (err) {
      console.error('Error getting location name:', err);
      return `Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}`;
    }
  };

  // Get weather based on location (simulated for now, can be integrated with real weather API)
  const getWeatherByLocation = async (lat, lon) => {
    try {
      // For now, we'll simulate weather data
      // In production, you can integrate with OpenWeatherMap API or similar
      // Example: const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=YOUR_API_KEY&units=metric`);
      
      const locationName = await getLocationName(lat, lon);
      
      // Simulate realistic weather based on time of day and season
      const hour = new Date().getHours();
      const month = new Date().getMonth();
      const isSummer = month >= 3 && month <= 9; // April to October
      
      let baseTemp = isSummer ? 28 : 24;
      if (hour >= 6 && hour < 12) baseTemp += 2; // Morning warmer
      if (hour >= 12 && hour < 18) baseTemp += 5; // Afternoon hottest
      if (hour >= 18 || hour < 6) baseTemp -= 3; // Night cooler
      
      const tempVariation = Math.floor(Math.random() * 6) - 3; // ±3°C
      const temperature = Math.max(15, Math.min(40, baseTemp + tempVariation));
      
      // Determine condition based on temperature and random factor
      let condition;
      const random = Math.random();
      if (random > 0.7) {
        condition = 'rainy';
      } else if (random > 0.4) {
        condition = 'cloudy';
      } else if (random > 0.15) {
        condition = 'partly-cloudy';
      } else {
        condition = 'sunny';
      }
      
      // Adjust humidity based on condition
      let humidity = 50 + Math.floor(Math.random() * 30);
      if (condition === 'rainy') humidity = 70 + Math.floor(Math.random() * 20);
      if (condition === 'sunny') humidity = 40 + Math.floor(Math.random() * 25);
      
      // Wind speed
      const windSpeed = 5 + Math.floor(Math.random() * 20);
      
      return {
        temperature: Math.round(temperature),
        condition,
        humidity: Math.min(95, humidity),
        windSpeed,
        location: locationName
      };
    } catch (err) {
      console.error('Error getting weather:', err);
      throw err;
    }
  };

  useEffect(() => {
    const fetchWeather = async () => {
      setLoading(true);
      setError(null);

      // Check if geolocation is supported
      if (!navigator.geolocation) {
        setError('Trình duyệt của bạn không hỗ trợ định vị');
        setLoading(false);
        return;
      }

      // Request location permission
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const weatherData = await getWeatherByLocation(latitude, longitude);
            setWeather(weatherData);
            setLocationPermission('granted');
            setLoading(false);
          } catch (err) {
            setError('Không thể lấy dữ liệu thời tiết');
            setLoading(false);
          }
        },
        (err) => {
          console.error('Geolocation error:', err);
          if (err.code === 1) { // PERMISSION_DENIED
            setError('Bạn đã từ chối quyền truy cập vị trí');
            setLocationPermission('denied');
          } else if (err.code === 2) { // POSITION_UNAVAILABLE
            setError('Không thể xác định vị trí');
          } else {
            setError('Lỗi khi lấy vị trí');
          }
          setLoading(false);
          
          // Fallback: Use default location
          const defaultWeather = {
            temperature: 28,
            condition: 'sunny',
            humidity: 65,
            windSpeed: 12,
            location: 'Vị trí mặc định'
          };
          setWeather(defaultWeather);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 600000 // Cache for 10 minutes
        }
      );
    };

    fetchWeather();
  }, []);

  const getWeatherEmoji = (condition) => {
    const emojis = {
      sunny: '☀️',
      cloudy: '☁️',
      rainy: '🌧️',
      'partly-cloudy': '⛅'
    };
    return emojis[condition] || '🌤️';
  };

  const getWeatherColor = (condition) => {
    const colors = {
      sunny: 'text-yellow-300 bg-yellow-500/20 border-yellow-400/50',
      cloudy: 'text-gray-300 bg-gray-500/20 border-gray-400/50',
      rainy: 'text-blue-300 bg-blue-500/20 border-blue-400/50',
      'partly-cloudy': 'text-indigo-300 bg-indigo-500/20 border-indigo-400/50'
    };
    return colors[condition] || 'text-gray-300 bg-gray-500/20 border-gray-400/50';
  };

  const getWeatherMood = (condition, temperature) => {
    if (condition === 'sunny' && temperature > 25) {
      return { mood: 'Tích cực', message: 'Thời tiết đẹp, hãy ra ngoài tận hưởng!' };
    } else if (condition === 'rainy') {
      return { mood: 'Thư giãn', message: 'Thời tiết mát mẻ, thích hợp để nghỉ ngơi.' };
    } else if (condition === 'cloudy') {
      return { mood: 'Ổn định', message: 'Thời tiết dễ chịu, phù hợp cho các hoạt động.' };
    } else {
      return { mood: 'Bình thường', message: 'Thời tiết ổn định.' };
    }
  };

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-white/20 rounded"></div>
          <div className="h-8 bg-white/20 rounded"></div>
          <div className="h-3 bg-white/20 rounded"></div>
          <div className="text-center">
            <div className="text-sm text-white/60">Đang lấy vị trí...</div>
          </div>
        </div>
      </motion.div>
    );
  }

  if (error && !weather) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        <div className="text-center space-y-3">
          <div className="text-4xl">📍</div>
          <h3 className="text-lg font-semibold text-white">Không thể lấy vị trí</h3>
          <p className="text-sm text-white/60">{error}</p>
          {locationPermission === 'denied' && (
            <div className="text-xs text-white/50 mt-2 p-3 glass rounded-lg border border-white/10">
              <p>Vui lòng cho phép truy cập vị trí trong cài đặt trình duyệt để xem thời tiết chính xác.</p>
            </div>
          )}
          <button
            onClick={() => window.location.reload()}
            className="btn-primary text-sm px-4 py-2"
          >
            Thử lại
          </button>
        </div>
      </motion.div>
    );
  }

  const weatherMood = getWeatherMood(weather.condition, weather.temperature);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gradient">Thời tiết</h3>
        <span className="text-2xl">{getWeatherEmoji(weather.condition)}</span>
      </div>

      <div className="text-center mb-4">
        <div className="text-3xl font-bold text-white mb-1">
          {weather.temperature}°C
        </div>
        <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getWeatherColor(weather.condition)}`}>
          {weather.condition === 'sunny' ? 'Nắng' :
           weather.condition === 'cloudy' ? 'Nhiều mây' :
           weather.condition === 'rainy' ? 'Mưa' : 'Ít mây'}
        </div>
      </div>

      <div className="space-y-2 text-sm text-white/80 mb-4">
        <div className="flex justify-between">
          <span>💧 Độ ẩm</span>
          <span>{weather.humidity}%</span>
        </div>
        <div className="flex justify-between">
          <span>💨 Gió</span>
          <span>{weather.windSpeed} km/h</span>
        </div>
        <div className="flex justify-between">
          <span>📍 Vị trí</span>
          <span className="text-white font-medium">{weather.location}</span>
        </div>
      </div>

      <div className="p-3 glass rounded-lg border border-white/10">
        <div className="text-sm font-medium text-white mb-1">
          Tâm trạng: {weatherMood.mood}
        </div>
        <div className="text-xs text-white/60">
          {weatherMood.message}
        </div>
      </div>

      {/* Weather-based suggestions */}
      <div className="mt-4">
        <h4 className="text-sm font-medium text-white mb-2">💡 Gợi ý</h4>
        <div className="text-xs text-white/60 space-y-1">
          {weather.condition === 'sunny' && (
            <p>• Ra ngoài hít thở không khí trong lành</p>
          )}
          {weather.condition === 'rainy' && (
            <p>• Ở nhà thư giãn, đọc sách hoặc nghe nhạc</p>
          )}
          {weather.condition === 'cloudy' && (
            <p>• Thời tiết dễ chịu, thích hợp cho các hoạt động ngoài trời</p>
          )}
          <p>• Thời tiết có thể ảnh hưởng đến tâm trạng của bạn</p>
        </div>
      </div>
    </motion.div>
  );
};

export default WeatherWidget;
