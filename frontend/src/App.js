import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { EmotionProvider } from './contexts/EmotionContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import Navbar from './components/Navbar';
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import CameraPage from './pages/CameraPage';
import VoiceAssistant from './pages/VoiceAssistant';
import Profile from './pages/Profile';
import Analytics from './pages/Analytics';
import Journal from './pages/Journal';
import Chatbot from './pages/Chatbot';
import AdminDashboard from './pages/AdminDashboard';
import AdminOverview from './pages/admin/AdminOverview';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminUsers from './pages/admin/AdminUsers';
import AdminEmotions from './pages/admin/AdminEmotions';
import AdminChats from './pages/admin/AdminChats';
import AdminReports from './pages/admin/AdminReports';
import AdminSystemHealth from './pages/admin/AdminSystemHealth';
import AdminSettings from './pages/admin/AdminSettings';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <EmotionProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            {/* Admin Routes - Separate Layout (No Navbar) */}
            <Route path="/admin" element={
              <AdminRoute>
                <AdminLayout>
                  <AdminDashboard />
                </AdminLayout>
              </AdminRoute>
            } />
            <Route path="/admin/overview" element={
              <AdminRoute>
                <AdminLayout>
                  <AdminOverview />
                </AdminLayout>
              </AdminRoute>
            } />
            <Route path="/admin/users" element={
              <AdminRoute>
                <AdminLayout>
                  <AdminUsers />
                </AdminLayout>
              </AdminRoute>
            } />
            <Route path="/admin/emotions" element={
              <AdminRoute>
                <AdminLayout>
                  <AdminEmotions />
                </AdminLayout>
              </AdminRoute>
            } />
            <Route path="/admin/chats" element={
              <AdminRoute>
                <AdminLayout>
                  <AdminChats />
                </AdminLayout>
              </AdminRoute>
            } />
            <Route path="/admin/analytics" element={
              <AdminRoute>
                <AdminLayout>
                  <AdminAnalytics />
                </AdminLayout>
              </AdminRoute>
            } />
            <Route path="/admin/reports" element={
              <AdminRoute>
                <AdminLayout>
                  <AdminReports />
                </AdminLayout>
              </AdminRoute>
            } />
            <Route path="/admin/system-health" element={
              <AdminRoute>
                <AdminLayout>
                  <AdminSystemHealth />
                </AdminLayout>
              </AdminRoute>
            } />
            <Route path="/admin/settings" element={
              <AdminRoute>
                <AdminLayout>
                  <AdminSettings />
                </AdminLayout>
              </AdminRoute>
            } />
            
            {/* Protected Routes - With Navbar */}
            <Route path="/*" element={
              <div className="App min-h-screen relative">
                <Navbar />
                <main className="container mx-auto px-4 py-8 relative z-10">
                  <Routes>
                    <Route path="/" element={
                      <ProtectedRoute>
                        <Dashboard />
                      </ProtectedRoute>
                    } />
                    <Route path="/camera" element={
                      <ProtectedRoute>
                        <CameraPage />
                      </ProtectedRoute>
                    } />
                    <Route path="/voice" element={
                      <ProtectedRoute>
                        <VoiceAssistant />
                      </ProtectedRoute>
                    } />
                    <Route path="/profile" element={
                      <ProtectedRoute>
                        <Profile />
                      </ProtectedRoute>
                    } />
                    <Route path="/analytics" element={
                      <ProtectedRoute>
                        <Analytics />
                      </ProtectedRoute>
                    } />
                    <Route path="/journal" element={
                      <ProtectedRoute>
                        <Journal />
                      </ProtectedRoute>
                    } />
                    <Route path="/chatbot" element={
                      <ProtectedRoute>
                        <Chatbot />
                      </ProtectedRoute>
                    } />
                  </Routes>
                </main>
              </div>
            } />
          </Routes>
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'rgba(30, 30, 30, 0.95)',
                color: '#fff',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '16px',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#38ef7d',
                  secondary: '#fff',
                },
                style: {
                  background: 'rgba(30, 30, 30, 0.95)',
                  border: '1px solid rgba(56, 239, 125, 0.3)',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#eb3349',
                  secondary: '#fff',
                },
                style: {
                  background: 'rgba(30, 30, 30, 0.95)',
                  border: '1px solid rgba(235, 51, 73, 0.3)',
                },
              },
            }}
          />
        </Router>
      </EmotionProvider>
    </AuthProvider>
  );
}

export default App;
