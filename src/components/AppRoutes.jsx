import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../contexts/AuthContext';
import LoginPage from "./pages/login/LoginPage";
import DashboardPage from "./pages/dashboard/DashboardPage";
import DataInsight from "./pages/datainsight/datainsight";
import UserManagement from "./pages/UserManagement/UserManagement";
import RoleManagement from './pages/RoleManagement/RoleManagement';
import SystemStat from './pages/systemstats/systemstat';
import { isAuthenticated } from '../utils/auth';
const PrivateRoute = ({ children }) => {
  const authenticated = isAuthenticated();
  const location = useLocation();

  if (!authenticated) {
    // Store attempted location
    sessionStorage.setItem('redirectTo', location.pathname);
    return <Navigate to="/" />;
  }

  return children;
};

const AppRoutes = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <Routes>
      <Route 
        path="/" 
        element={
          isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LoginPage />
          )
        } 
      />
      <Route 
        path="/login" 
        element={
          isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LoginPage />
          )
        } 
      />
      <Route 
        path="/dashboard/*" 
        element={
          isAuthenticated ? (
            <DashboardPage />
          ) : (
            <Navigate to="/login" replace />
          )
        } 
      />
      <Route
        path="/datainsight"
        element={
          <ProtectedRoute>
            <DataInsight />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user-management"
        element={
          <ProtectedRoute>
            <UserManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/role-management"
        element={
          <ProtectedRoute>
            <RoleManagement />
          </ProtectedRoute>
        }
      />
         <Route
        path="/systemstat"
        element={
          <ProtectedRoute>
            <SystemStat />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
