import React, { useState, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);

  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const disabled = useMemo(() => !token || !email, [token, email]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }

    setLoading(true);
    try {
      await authAPI.resetPassword({
        token,
        email,
        password: formData.password,
        confirmPassword: formData.confirmPassword
      });
      toast.success('Đặt lại mật khẩu thành công. Vui lòng đăng nhập.');
      navigate('/login');
    } catch (error) {
      toast.error(error.message || 'Không thể đặt lại mật khẩu.');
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
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="mx-auto h-16 w-16 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full flex items-center justify-center"
          >
            <span className="text-2xl">✨</span>
          </motion.div>
          <h2 className="mt-6 text-3xl font-bold text-gradient-neon">
            Tạo mật khẩu mới
          </h2>
          <p className="mt-2 text-sm text-white/70">
            Mật khẩu nên dài tối thiểu 8 ký tự và chứa chữ hoa, chữ thường, số hoặc ký tự đặc biệt.
          </p>
        </div>

        {disabled ? (
          <div className="p-4 bg-red-500/10 border border-red-400/30 rounded-2xl text-sm text-red-100">
            Liên kết đặt lại không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu lại từ trang{' '}
            <Link to="/forgot-password" className="underline">
              quên mật khẩu
            </Link>.
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="form-label" htmlFor="password">
                Mật khẩu mới
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="form-input"
                placeholder="Nhập mật khẩu mới"
                value={formData.password}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="form-label" htmlFor="confirmPassword">
                Xác nhận mật khẩu
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                className="form-input"
                placeholder="Nhập lại mật khẩu"
                value={formData.confirmPassword}
                onChange={handleChange}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-2xl font-semibold text-white bg-gradient-to-r from-purple-500 to-indigo-500 hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Đang xử lý...' : 'Cập nhật mật khẩu'}
            </button>
          </form>
        )}

        <div className="text-center text-sm text-white/70">
          <Link to="/login" className="text-blue-300 hover:text-blue-200">
            ← Quay lại đăng nhập
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default ResetPassword;

