import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const initialState = {
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  dateOfBirth: '',
  gender: 'prefer-not-to-say'
};

const Register = () => {
  const [formData, setFormData] = useState(initialState);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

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
      const payload = { ...formData };
      delete payload.confirmPassword;
      await register(payload);
      toast.success('Đăng ký thành công! Chào mừng bạn đến với MindMirror.');
      navigate('/');
    } catch (error) {
      toast.error(error.message || 'Đăng ký thất bại');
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
        className="max-w-3xl w-full space-y-8 p-8 relative z-10 glass rounded-3xl border border-white/20"
      >
        <div className="text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="mx-auto h-16 w-16 bg-gradient-to-r from-green-500 to-teal-500 rounded-full flex items-center justify-center"
          >
            <span className="text-2xl">🚀</span>
          </motion.div>
          <h2 className="mt-6 text-3xl font-bold text-gradient-neon">
            Bắt đầu hành trình cùng MindMirror
          </h2>
          <p className="mt-2 text-sm text-white/80">
            Tạo tài khoản để lưu lại cảm xúc, trò chuyện với AI và khám phá các gợi ý phù hợp cho bạn.
          </p>
        </div>

        <form className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6" onSubmit={handleSubmit}>
          <div>
            <label className="form-label" htmlFor="firstName">
              Họ
            </label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              required
              className="form-input"
              placeholder="Nguyễn"
              value={formData.firstName}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="form-label" htmlFor="lastName">
              Tên
            </label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              required
              className="form-input"
              placeholder="An"
              value={formData.lastName}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="form-label" htmlFor="username">
              Tên người dùng
            </label>
            <input
              id="username"
              name="username"
              type="text"
              required
              className="form-input"
              placeholder="mindmirror_an"
              value={formData.username}
              onChange={handleChange}
            />
          </div>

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
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="form-label" htmlFor="password">
              Mật khẩu
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              className="form-input"
              placeholder="Nhập mật khẩu"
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

          <div>
            <label className="form-label" htmlFor="dateOfBirth">
              Ngày sinh
            </label>
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              required
              className="form-input"
              value={formData.dateOfBirth}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="form-label" htmlFor="gender">
              Giới tính
            </label>
            <select
              id="gender"
              name="gender"
              className="form-input"
              value={formData.gender}
              onChange={handleChange}
            >
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
              <option value="other">Khác</option>
              <option value="prefer-not-to-say">Không muốn tiết lộ</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-2xl font-medium text-white bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Đang đăng ký...' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>

        <div className="text-center text-sm text-white/70">
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-blue-300 hover:text-blue-200 font-semibold">
            Đăng nhập ngay
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
