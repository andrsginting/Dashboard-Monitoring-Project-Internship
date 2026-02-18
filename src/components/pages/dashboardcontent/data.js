import { cacheService } from '../../../services/cacheService';
import { getCurrentUserPermissions, filterDataByPermissions } from '../../../utils/permissionCheck';

// API endpoints object
const API_ENDPOINTS = {
  listAllGroups: "/api/json/admin/listAllLogicalGroups",
  listGroupMembers: "/api/json/admin/listLogicalGroupMembers",
  getDeviceMonitors: "/api/json/device/getDeviceAssociatedMonitors",
  listEvents: "/api/json/events/listEvents",
  getWidgetHeatMap: "/api/json/v2/dashboard/getWidgetData",
  getAvgCPU: "/api/json/v2/dashboard/getWidgetData",
  getAvgMemory: "/api/json/v2/dashboard/getWidgetData",
  getAvgDisk: "/api/json/v2/dashboard/getWidgetData",
  getReportsData: "/api/json/reports/getReportsData",
  getLogicalGroupAlerts: "/api/json/admin/getLogicalGroupAlerts"
  
};

const PROXY_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

// Add persistent storage for permissions
const PERMISSIONS_BACKUP_KEY = 'dashboard_permissions_backup';

const savePermissionsBackup = (permissions) => {
  try {
    localStorage.setItem(PERMISSIONS_BACKUP_KEY, JSON.stringify({
      permissions,
      timestamp: Date.now()
    }));
  } catch (error) {
    console.error('Failed to save permissions backup:', error);
  }
};

const getPermissionsBackup = () => {
  try {
    const backup = localStorage.getItem(PERMISSIONS_BACKUP_KEY);
    if (backup) {
      const { permissions, timestamp } = JSON.parse(backup);
      // Only use backup if less than 24 hours old
      if (Date.now() - timestamp < 24 * 60 * 60 * 1000) {
        return permissions;
      }
    }
  } catch (error) {
    console.error('Failed to read permissions backup:', error);
  }
  return null;
};

// Data fetching function with retry mechanism
const fetchData = async (endpoint, params = {}) => {
  const userRole = localStorage.getItem('userRole');
  const permissions = (() => {
    const perms = localStorage.getItem('userPermissions');
    if (perms === 'all' || userRole === 'admin') return 'all';
    try {
      return JSON.parse(perms || '[]');
    } catch {
      return [];
    }
  })();

  const queryString = new URLSearchParams(params).toString();
  const cacheKey = `${userRole}_${endpoint}${queryString ? `?${queryString}` : ''}`;

  // Check cache first
  const cachedData = cacheService.getData(cacheKey);
  if (cachedData) return cachedData;

  try {
    const response = await fetch(`${PROXY_URL}${endpoint}${queryString ? `?${queryString}` : ''}`, {
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('sessionToken')}`,
        'Cache-Control': 'no-cache'
      }
    });

    if (!response.ok) throw new Error(`API request failed: ${response.status}`);

    let data = await response.json();
    
    // Filter data based on permissions
    if (endpoint === API_ENDPOINTS.listAllGroups && permissions !== 'all') {
      data = Array.isArray(data) ? data.filter(group => 
        Array.isArray(permissions) && permissions.includes(group.groupName)
      ) : [];
    }

    // Cache the filtered data with user context
    cacheService.setData(cacheKey, data);
    return data;

  } catch (error) {
    console.error(`Fetch error:`, error);
    return getFallbackData(endpoint);
  }
};

// Add permission validation on cache write
const validateAndCacheData = (key, data, permissions) => {
  if (!data || !permissions) {
    console.warn('Invalid data or permissions for caching');
    return;
  }

  // Only cache if we have valid permissions
  if (permissions === 'all' || (Array.isArray(permissions) && permissions.length > 0)) {
    cacheService.setData(key, data);
    console.log('Cached data with permissions:', { key, dataLength: data.length, permissions });
  } else {
    console.warn('Skipping cache due to missing permissions');
  }
};

// Fix refreshDataInBackground function
const refreshDataInBackground = async (endpoint, params, cacheKey) => {
  const queryParams = new URLSearchParams(params).toString();
  try {
    const response = await fetch(`${PROXY_URL}${endpoint}${queryParams ? `?${queryParams}` : ''}`, {
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('sessionToken')}`,
        'Cache-Control': 'no-cache'
      }
    });

    if (response.ok) {
      const data = await response.json();
      if (data && (!Array.isArray(data) || data.length > 0)) {
        const filteredData = filterDataByPermissions(data, endpoint);
        cacheService.setData(cacheKey, filteredData);
      }
    }
  } catch (error) {
    console.warn('Background refresh failed:', error);
  }
};

const getFallbackData = (endpoint) => {
  if (endpoint === API_ENDPOINTS.listAllGroups) {
    return [{
      groupName: 'Loading...',
      groupDisplayName: 'Please wait...',
      statusStr: 'Unknown'
    }];
  }
  return [];
};

// Cache management
const clearLocalCache = () => {
  cacheService.clearCache();
};

// Refresh mechanism
let refreshTimer;
const REFRESH_INTERVAL = 2 * 60 * 1000; // 2 minutes

const startDataRefresh = () => {
  if (refreshTimer) return;
  refreshTimer = setInterval(clearLocalCache, REFRESH_INTERVAL);
};

const stopDataRefresh = () => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
};

// Initialize refresh
startDataRefresh();

// Export only once
export {
  API_ENDPOINTS,
  fetchData,
  startDataRefresh,
  stopDataRefresh
};