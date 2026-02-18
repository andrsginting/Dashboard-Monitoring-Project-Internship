class ClientCacheService {
  constructor() {
    this.memoryCache = new Map();
    this.cacheTimeout = 2 * 60 * 1000; // 2 minutes
    this.lastClearTime = Date.now();
    this.clearCooldown = 2 * 60 * 1000; // 2 minutes cooldown
    this.backupCacheKey = 'dashboard_backup_data';
    this.staleTimeout = 30 * 60 * 1000; // 30 minutes for stale data
    this.setupTokenRefresh();
  }

  setupTokenRefresh() {
    setInterval(() => {
      const token = localStorage.getItem('sessionToken');
      const tokenTimestamp = localStorage.getItem('tokenTimestamp');
      
      if (token && tokenTimestamp) {
        const age = Date.now() - parseInt(tokenTimestamp);
        // Refresh token 5 minutes before expiry
        if (age > (12 * 60 - 5) * 60 * 1000) {
          this.refreshToken();
        }
      }
    }, 60000); // Check every minute
  }

  async refreshToken() {
    try {
      const response = await fetch('/api/refresh-token', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('sessionToken')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('sessionToken', data.token);
        localStorage.setItem('tokenTimestamp', Date.now().toString());
        console.log('Token refreshed successfully');
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
    }
  }

  getData(key) {
    try {
      // Try primary cache
      const stored = localStorage.getItem(key);
      if (stored) {
        const { data, timestamp } = JSON.parse(stored);
        const age = Date.now() - timestamp;
        
        // If data is fresh, return it
        if (age < this.cacheTimeout) {
          return data;
        }
        
        // If data is stale but not too old, use it but trigger refresh
        if (age < this.staleTimeout) {
          console.log(`Using stale data for ${key}, triggering refresh`);
          this.triggerBackgroundRefresh(key);
          return data;
        }
      }
      
      // Try backup cache
      const backup = this.getBackupData(key);
      if (backup) {
        return backup;
      }
      
      return null;
    } catch (e) {
      console.warn('Cache read failed:', e);
      return this.getBackupData(key);
    }
  }

  setData(key, data) {
    try {
      if (!data) {
        console.warn('Attempting to cache null/undefined data');
        return;
      }

      const cacheData = {
        data,
        timestamp: Date.now()
      };
      
      // Save to both primary and backup cache
      localStorage.setItem(key, JSON.stringify(cacheData));
      this.saveToBackup(key, data);
      this.memoryCache.set(key, data);
      
    } catch (e) {
      console.warn('Cache write failed:', e);
    }
  }

  saveToBackup(key, data) {
    try {
      const backup = JSON.parse(localStorage.getItem(this.backupCacheKey) || '{}');
      backup[key] = {
        data,
        timestamp: Date.now()
      };
      localStorage.setItem(this.backupCacheKey, JSON.stringify(backup));
    } catch (error) {
      console.error('Backup save failed:', error);
    }
  }

  getBackupData(key) {
    try {
      const backup = JSON.parse(localStorage.getItem(this.backupCacheKey) || '{}');
      return backup[key]?.data;
    } catch (error) {
      console.error('Backup read failed:', error);
      return null;
    }
  }

clearCache() {
  try {
    const keysToPreserve = [
      'sessionToken',
      'tokenTimestamp',
      'userRole',
      'userPermissions',
      'loggedInUser',
      'theme',
      'userPreferences'
    ];

    Object.keys(localStorage).forEach((key) => {
      if (!keysToPreserve.includes(key)) {
        localStorage.removeItem(key);
      }
    });

    this.memoryCache.clear();
    console.log('Selective cache cleared.');
  } catch (e) {
    console.warn('Selective cache clear failed:', e);
  }
}

  // Add method to validate cache keys
  validateCacheKey(key, params) {
    // Special handling for getDeviceMonitors endpoint
    if (key.includes('getDeviceAssociatedMonitors') && params.name) {
      // Ensure name parameter is an IP address
      const ipRegex = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/;
      if (!ipRegex.test(params.name)) {
        console.warn('Invalid IP address in cache key:', params.name);
        return false;
      }
    }
    return true;
  }
}

export const cacheService = new ClientCacheService();

// Setup cross-tab communication
const broadcastChannel = new BroadcastChannel('monitor_data_channel');
broadcastChannel.onmessage = (event) => {
  if (event.data.type === 'CACHE_CLEARED') {
    cacheService.clearCache();
  }
};

