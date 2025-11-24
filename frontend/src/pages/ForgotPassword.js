import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await authAPI.forgotPassword(email);
      toast.success(response.message || 'Đã gửi hướng dẫn đặt lại mật khẩu.');
      setSent(true);
    } catch (error) {
      toast.error(error.message || 'Không thể gửi yêu cầu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative pt-24">
      <div className="animated-bg"></div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-md w-full space-y-6 p-8 relative z-10 glass rounded-3xl border border-white/20"
      >
        <div className="text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 220 }}
            className="mx-auto h-16 w-16 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center"
          >
            <span className="text-2xl">🔐</span>
          </motion.div>
          <h2 className="mt-6 text-3xl font-bold text-gradient-neon">
            Quên mật khẩu?
          </h2>
          <p className="mt-2 text-sm text-white/70">
            Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="form-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className="form-input"
              placeholder="ban@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-2xl font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Đang gửi...' : 'Gửi hướng dẫn'}
          </button>
        </form>

        {sent && (
          <div className="p-4 rounded-2xl bg-green-500/10 border border-green-400/30 text-sm text-green-100">
            Vui lòng kiểm tra hộp thư (hoặc thư rác). Liên kết chỉ có hiệu lực trong 15 phút.
          </div>
        )}

        <div className="text-center text-sm text-white/70">
          <Link to="/login" className="text-blue-300 hover:text-blue-200 mr-4">
            ← Quay lại đăng nhập
          </Link>
          <Link to="/register" className="text-pink-300 hover:text-pink-200">
            Tạo tài khoản mới
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;

