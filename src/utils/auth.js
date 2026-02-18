import { cacheService } from '../services/cacheService';

const BACKEND_URL = '';

export const getAllUsers = async () => {
  try {
    const response = await fetch(`${BACKEND_URL}/db/users`);
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to fetch users');
    }

    // Only return username and role
    return {
      success: true,
      users: data.users.map(user => ({
        username: user.username,
        role: user.role
      }))
    };
  } catch (error) {
    console.error('Error fetching users:', error);
    return { success: false, users: [] };
  }
};

export const createUser = async (username, password, role = 'user') => {
  try {
    const response = await fetch(`${BACKEND_URL}/db/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, role })
    });

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.error || 'Failed to create user');
    }
    return true;
  } catch (error) {
    console.error('Create user error:', error);
    throw error;
  }
};

export const deleteUser = async (username) => {
  try {
    const response = await fetch(`${BACKEND_URL}/db/users/${username}`, {
      method: 'DELETE',
    });
    const data = await response.json();
    return data.success;
  } catch (error) {
    console.error('Error deleting user:', error);
    return false;
  }
};

export const resetPassword = async (username, oldPassword, newPassword) => {
  try {
    const response = await fetch(`${BACKEND_URL}/db/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, oldPassword, newPassword }),
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Reset password error:', error);
    return { success: false, error: 'Failed to reset password' };
  }
};

export const resetToDefault = async (username) => {
  try {
    const response = await fetch(`${BACKEND_URL}/db/reset-to-default`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username }),
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Reset to default error:', error);
    return { success: false, error: 'Failed to reset password' };
  }
};

export const verifyCredentials = async (username, password) => {
  try {
    const response = await fetch(`${BACKEND_URL}/db/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();
    
    if (data.success && data.user) {
      // Store auth data
      localStorage.setItem('loggedInUser', data.user.username);
      localStorage.setItem('userRole', data.user.role);
      
      // Store permissions
      if (data.user.role === 'admin') {
        localStorage.setItem('userPermissions', 'all');
      } else if (data.user.permissions) {
        localStorage.setItem('userPermissions', JSON.stringify(data.user.permissions));
      }
      
      localStorage.setItem('sessionToken', data.token || Math.random().toString(36).substring(2));
      localStorage.setItem('tokenTimestamp', Date.now().toString());
      sessionStorage.setItem('browserSession', 'active');

      // Only clear cache after successful login
      if (cacheService) {
        cacheService.clearCache();
      }
      
      return { success: true, user: data.user };
    }

    // Show alert for invalid credentials and return failure
    alert('Invalid username or password');
    return { success: false };

  } catch (error) {
    // Only show server connection error for actual network errors
    if (error.name === 'TypeError') {
      alert('Error connecting to server');
    }
    return { success: false };
  }
};

export const isAuthenticated = () => {
  const user = localStorage.getItem('loggedInUser');
  const token = localStorage.getItem('sessionToken');
  const tokenTimestamp = localStorage.getItem('tokenTimestamp');
  const browserSession = sessionStorage.getItem('browserSession');

  // If missing any auth data, not authenticated
  if (!browserSession || !user || !token || !tokenTimestamp) {
    clearAuthData();
    return false;
  }

  // Check token expiration (24 hours)
  const now = Date.now();
  const tokenAge = now - parseInt(tokenTimestamp);
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours

  if (tokenAge > maxAge) {
    clearAuthData();
    return false;
  }

  // If token is close to expiry (within 1 hour), refresh it
  if (maxAge - tokenAge < 60 * 60 * 1000) {
    refreshToken();
  }

  return true;
};

export const clearAuthData = () => {
  try {
    const keysToPreserve = ['theme', 'language'];
    const preserved = {};
    
    keysToPreserve.forEach(key => {
      const value = localStorage.getItem(key);
      if (value) preserved[key] = value;
    });

    localStorage.clear();
    sessionStorage.clear();
    
    // Only clear cache if available
    if (cacheService) {
      cacheService.clearCache();
    }

    Object.entries(preserved).forEach(([key, value]) => {
      localStorage.setItem(key, value);
    });
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
};

const refreshToken = () => {
  const timestamp = Date.now().toString();
  localStorage.setItem('tokenTimestamp', timestamp);
};
