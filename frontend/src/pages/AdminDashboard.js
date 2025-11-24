import React from 'react';
import { Navigate } from 'react-router-dom';

const AdminDashboard = () => {
  // Redirect to overview page
  return <Navigate to="/admin/overview" replace />;
};

export default AdminDashboard;
