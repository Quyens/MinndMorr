import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }
    };

    if (isProfileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileMenuOpen]);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Đăng xuất thành công');
      navigate('/login');
      setIsProfileMenuOpen(false);
      setIsMobileMenuOpen(false);
    } catch (error) {
      toast.error('Lỗi khi đăng xuất');
    }
  };

  const navItems = [
    { path: '/', label: 'Dashboard', icon: '🏠' },
    { path: '/camera', label: 'Camera', icon: '📷' },
    { path: '/voice', label: 'Giọng nói', icon: '🎤' },
    { path: '/analytics', label: 'Phân tích', icon: '📊' },
    { path: '/journal', label: 'Nhật ký', icon: '📝' },
    { path: '/chatbot', label: 'Chatbot', icon: '🤖' },
    ...(user?.role === 'admin' ? [{ path: '/admin/overview', label: 'Admin', icon: '🛡️' }] : [])
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled 
          ? 'glass-dark shadow-2xl backdrop-blur-xl' 
          : 'bg-transparent backdrop-blur-none'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link to="/" className="flex items-center space-x-3 group">
                <div className="relative">
                  <motion.div 
                    className="w-12 h-12 bg-gradient-to-br from-purple-500 via-pink-500 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300"
                    whileHover={{ 
                      boxShadow: '0 0 30px rgba(168, 85, 247, 0.6)',
                      rotate: 6 
                    }}
                  >
                    <span className="text-2xl relative z-10">🧠</span>
                  </motion.div>
                  <motion.div 
                    className="absolute inset-0 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl blur-xl opacity-0"
                    whileHover={{ opacity: 0.5 }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <div>
                  <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
                    MindMirror
                  </span>
                  <div className="text-xs text-white/60 font-medium">AI Emotion Tracker</div>
                </div>
              </Link>
            </motion.div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-2">
              {navItems.map((item, index) => (
                <motion.div
                  key={item.path}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link
                    to={item.path}
                    className={`relative flex items-center space-x-2 px-4 py-2.5 rounded-xl transition-all duration-300 ${
                      isActive(item.path)
                        ? 'glass text-white'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {isActive(item.path) && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute inset-0 glass rounded-xl border border-white/20"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                    <span className="relative z-10 text-xl">{item.icon}</span>
                    <span className="relative z-10 font-medium">{item.label}</span>
                    {isActive(item.path) && (
                      <motion.div
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full"
                        layoutId="underline"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                  </Link>
                </motion.div>
              ))}
            </div>

            {/* User Menu - Desktop */}
            <div className="hidden md:flex items-center space-x-4">
              {user ? (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center space-x-4"
                >
                  {/* Happiness Badge */}
                  <motion.div 
                    className="glass px-4 py-2 rounded-xl border border-white/20"
                    whileHover={{ scale: 1.05, borderColor: 'rgba(255, 255, 255, 0.4)' }}
                  >
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">😊</span>
                      <div>
                        <div className="text-xs text-white/60">Happiness</div>
                        <div className="text-sm font-bold text-gradient-neon">
                          {user.happinessIndex || 50}%
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  {/* Profile Dropdown */}
                  <div className="relative" ref={profileMenuRef}>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                      className="relative w-12 h-12 rounded-xl overflow-hidden glass border border-white/20 transition-all duration-300"
                    >
                      <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-pink-500"></div>
                      <span className="relative z-10 text-white font-bold text-lg">
                        {user.firstName?.charAt(0).toUpperCase() || 'U'}
                      </span>
                      {isProfileMenuOpen && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute inset-0 bg-white/20"
                        />
                      )}
                    </motion.button>

                    <AnimatePresence>
                      {isProfileMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.95 }}
                          transition={{ type: "spring", bounce: 0.2, duration: 0.3 }}
                          className="absolute right-0 mt-2 w-56 glass rounded-2xl shadow-2xl overflow-hidden border border-white/20"
                        >
                          <div className="p-4 border-b border-white/10">
                            <div className="font-semibold text-white">{user.firstName} {user.lastName}</div>
                            <div className="text-sm text-white/60 truncate">{user.email}</div>
                          </div>
                          <div className="p-2">
                            <Link
                              to="/profile"
                              className="flex items-center space-x-3 px-4 py-3 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-all duration-200"
                              onClick={() => setIsProfileMenuOpen(false)}
                            >
                              <span className="text-xl">👤</span>
                              <span className="font-medium">Hồ sơ</span>
                            </Link>
                            <hr className="my-2 border-white/10" />
                            <button
                              onClick={handleLogout}
                              className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-red-400 hover:bg-red-500/20 transition-all duration-200"
                            >
                              <span className="text-xl">🚪</span>
                              <span className="font-medium">Đăng xuất</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ) : (
                <Link to="/login" className="btn-primary">
                  Đăng nhập
                </Link>
              )}
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="glass p-2.5 rounded-xl text-white border border-white/20"
              >
                <motion.svg 
                  className="h-6 w-6" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                  animate={{ rotate: isMobileMenuOpen ? 180 : 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {isMobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </motion.svg>
              </motion.button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, x: '100%' }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: '100%' }}
              transition={{ type: "spring", bounce: 0, duration: 0.3 }}
              className="fixed top-20 right-0 bottom-0 w-80 max-w-[85vw] z-40 md:hidden glass-dark shadow-2xl"
            >
              <div className="px-4 py-6 space-y-2 overflow-y-auto h-full">
                {/* User Info */}
                {user && (
                  <div className="mb-6 pb-6 border-b border-white/10">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="relative w-12 h-12 rounded-xl overflow-hidden glass border border-white/20">
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-pink-500"></div>
                        <span className="relative z-10 text-white font-bold text-lg flex items-center justify-center h-full">
                          {user.firstName?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-white">{user.firstName} {user.lastName}</div>
                        <div className="text-sm text-white/60 truncate">{user.email}</div>
                      </div>
                    </div>
                    <div className="glass px-3 py-2 rounded-lg border border-white/10">
                      <div className="text-xs text-white/60 mb-1">Happiness Index</div>
                      <div className="flex items-center justify-between">
                        <div className="text-lg font-bold text-gradient-neon">
                          {user.happinessIndex || 50}%
                        </div>
                        <span className="text-xl">😊</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Items */}
                {navItems.map((item, index) => (
                  <motion.div
                    key={item.path}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      to={item.path}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                        isActive(item.path)
                          ? 'glass text-white border border-white/30'
                          : 'text-white/70 hover:text-white hover:bg-white/10'
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <span className="text-2xl">{item.icon}</span>
                      <span className="font-medium flex-1">{item.label}</span>
                      {isActive(item.path) && (
                        <motion.div
                          className="w-2 h-2 rounded-full bg-gradient-to-r from-purple-400 to-pink-400"
                          layoutId="mobileActiveDot"
                        />
                      )}
                    </Link>
                  </motion.div>
                ))}

                {/* Actions */}
                {user ? (
                  <>
                    <hr className="my-4 border-white/10" />
                    <Link
                      to="/profile"
                      className="flex items-center space-x-3 px-4 py-3 rounded-xl text-white/80 hover:text-white hover:bg-white/10"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <span className="text-2xl">👤</span>
                      <span className="font-medium">Hồ sơ cá nhân</span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/20 transition-all duration-200"
                    >
                      <span className="text-2xl">🚪</span>
                      <span className="font-medium">Đăng xuất</span>
                    </button>
                  </>
                ) : (
                  <div className="mt-4">
                    <Link
                      to="/login"
                      className="block w-full btn-primary text-center"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Đăng nhập
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
