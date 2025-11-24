import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const AdminLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Đăng xuất thành công');
      navigate('/login');
    } catch (error) {
      toast.error('Lỗi khi đăng xuất');
    }
  };

  const adminNavItems = [
    { path: '/admin/overview', label: 'Tổng quan', icon: '📊', color: 'from-blue-500 to-cyan-500' },
    { path: '/admin/analytics', label: 'Phân tích', icon: '📈', color: 'from-indigo-500 to-purple-500' },
    { path: '/admin/users', label: 'Users', icon: '👥', color: 'from-purple-500 to-pink-500' },
    { path: '/admin/emotions', label: 'Emotions', icon: '😊', color: 'from-yellow-500 to-orange-500' },
    { path: '/admin/chats', label: 'Chats', icon: '💬', color: 'from-green-500 to-teal-500' },
    { path: '/admin/reports', label: 'Báo cáo', icon: '📄', color: 'from-teal-500 to-cyan-500' },
    { path: '/admin/system-health', label: 'System Health', icon: '🏥', color: 'from-red-500 to-orange-500' },
    { path: '/admin/settings', label: 'Cài đặt', icon: '⚙️', color: 'from-gray-500 to-gray-700' }
  ];

  const isActive = (path) => {
    if (path === '/admin/overview') {
      return location.pathname === '/admin' || location.pathname === '/admin/overview';
    }
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900">
      {/* Admin Header */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-dark border-b border-white/10 backdrop-blur-xl">
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo & Sidebar Toggle */}
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="lg:hidden text-white/80 hover:text-white p-2"
              >
                {isSidebarOpen ? '✕' : '☰'}
              </button>
              <Link to="/admin/overview" className="flex items-center space-x-2">
                <motion.div
                  className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="text-xl">🛡️</span>
                </motion.div>
                <div>
                  <span className="text-xl font-bold text-gradient-neon">Admin Panel</span>
                  <div className="text-xs text-white/60">MindMirror Management</div>
                </div>
              </Link>
            </div>

            {/* User Info & Actions */}
            <div className="flex items-center space-x-4">
              <Link
                to="/"
                className="hidden md:flex items-center space-x-2 px-4 py-2 text-sm glass rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
              >
                <span>🏠</span>
                <span>Về trang chủ</span>
              </Link>
              <div className="flex items-center space-x-3 px-4 py-2 glass rounded-lg">
                <div className="hidden md:block text-right">
                  <p className="text-sm font-medium text-white">{user?.firstName} {user?.lastName}</p>
                  <p className="text-xs text-white/60">{user?.email}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </div>
                <button
                  onClick={handleLogout}
                  className="px-3 py-1 text-sm bg-red-500/20 text-red-400 rounded hover:bg-red-500/30 transition"
                >
                  Đăng xuất
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex pt-16">
        {/* Sidebar */}
        <motion.aside
          className={`fixed left-0 top-16 bottom-0 w-64 glass-dark border-r border-white/10 overflow-y-auto z-40 transition-transform duration-300 ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0`}
          initial={false}
        >
          <nav className="p-4 space-y-2">
            {adminNavItems.map((item, index) => {
              const active = isActive(item.path);
              return (
                <motion.div
                  key={item.path}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link
                    to={item.path}
                    className={`group flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                      active
                        ? `bg-gradient-to-r ${item.color} text-white shadow-lg shadow-${item.color.split('-')[1]}-500/50`
                        : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`}
                    onClick={() => {
                      if (window.innerWidth < 1024) {
                        setIsSidebarOpen(false);
                      }
                    }}
                  >
                    <motion.span
                      className="text-xl"
                      animate={active ? { scale: 1.2, rotate: 5 } : { scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                    >
                      {item.icon}
                    </motion.span>
                    <span className="font-medium">{item.label}</span>
                    {active && (
                      <motion.div
                        className="ml-auto w-2 h-2 rounded-full bg-white"
                        layoutId="activeIndicator"
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      />
                    )}
                  </Link>
                </motion.div>
              );
            })}
          </nav>

          {/* Sidebar Footer */}
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
            <div className="text-center">
              <p className="text-xs text-white/40">MindMirror Admin</p>
              <p className="text-xs text-white/30 mt-1">v1.0.0</p>
            </div>
          </div>
        </motion.aside>

        {/* Overlay for mobile */}
        {isSidebarOpen && (
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className={`flex-1 transition-all duration-300 ${isSidebarOpen ? 'lg:ml-64' : 'lg:ml-0'} p-4 sm:p-6 lg:p-8`}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
