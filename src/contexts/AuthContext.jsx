import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { userPreferences } from '../services/userPreferencesService';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const token = localStorage.getItem('sessionToken');
    const username = localStorage.getItem('loggedInUser');
    const browserSession = sessionStorage.getItem('browserSession');
    return !!(token && username && browserSession);
  });
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  const login = (userData) => {
    localStorage.setItem('loggedInUser', userData.username);
    localStorage.setItem('userRole', userData.role);
    localStorage.setItem('sessionToken', 'token_' + Date.now());
    
    // Pastikan permissions disimpan dengan benar
    if (userData.role === 'admin' || userData.role === 'user') {
      localStorage.setItem('userPermissions', 'all');
    } else if (userData.permissions) {
      localStorage.setItem('userPermissions', 
        Array.isArray(userData.permissions)
          ? JSON.stringify(userData.permissions)
          : userData.permissions
      );
    }

    setUser(userData);
    setIsAuthenticated(true);
    navigate('/dashboard');
  };

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    setUser(null);
    setIsAuthenticated(false);
    navigate('/');
  };

  // Force immediate auth check on mount and redirect if not authenticated
  useEffect(() => {
    const browserSession = sessionStorage.getItem('browserSession');
    if (!browserSession && window.location.pathname !== '/') {
      handleLogout();
    }
  }, []);

  // Check if user has permission to access a specific group
  const hasGroupAccess = (groupName) => {
    if (!user) return false;
    
    // Admin or user with 'all' permissions has access to everything
    if (user.role === 'admin' || user.permissions === 'all') return true;
    
    // Check if group is in user's permissions
    try {
      const permissions = Array.isArray(user.permissions) 
        ? user.permissions 
        : [];
      return permissions.includes(groupName);
    } catch (error) {
      console.error('Error checking permissions:', error);
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ 
      isAuthenticated, 
      user, 
      login, 
      logout: handleLogout,
      hasGroupAccess
    }}>
      {children}
    </AuthContext.Provider>
  );
};