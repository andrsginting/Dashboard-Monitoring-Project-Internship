// Add persistent storage key
const PERMISSIONS_STORAGE_KEY = 'dashboard_user_permissions';
const PERMISSIONS_BACKUP_KEY = 'dashboard_permissions_backup';
const USER_PERMISSIONS_KEY = 'userPermissions';

const backupPermissions = (permissions) => {
  try {
    const backup = {
      permissions,
      timestamp: Date.now(),
      userRole: localStorage.getItem('userRole'),
      username: localStorage.getItem('loggedInUser')
    };
    localStorage.setItem(PERMISSIONS_BACKUP_KEY, JSON.stringify(backup));
    console.log('Permissions backed up:', backup);
  } catch (error) {
    console.error('Failed to backup permissions:', error);
  }
};

export const getCurrentUserPermissions = () => {
  const userRole = localStorage.getItem('userRole');
  const username = localStorage.getItem('loggedInUser');


  if (userRole === 'admin') {
    return 'all';
  }

  try {
    // Check multiple storage locations in order
    const sources = [
      // 1. Primary storage
      { key: USER_PERMISSIONS_KEY, value: localStorage.getItem(USER_PERMISSIONS_KEY) },
      // 2. Backup storage
      { key: PERMISSIONS_BACKUP_KEY, value: localStorage.getItem(PERMISSIONS_BACKUP_KEY) },
      // 3. Legacy storage
      { key: PERMISSIONS_STORAGE_KEY, value: localStorage.getItem(PERMISSIONS_STORAGE_KEY) }
    ];

    for (const source of sources) {
      if (source.value) {
        try {
          let permissions;
          
          if (source.value === 'all') {
            return 'all';
          }

          // Parse the permissions
          if (source.key === PERMISSIONS_BACKUP_KEY) {
            const backup = JSON.parse(source.value);
            if (backup.userRole === userRole && backup.username === username) {
              permissions = backup.permissions;
            }
          } else {
            permissions = JSON.parse(source.value);
          }

          // Validate permissions
          if (Array.isArray(permissions) && permissions.length > 0) {
            // Found valid permissions - restore to all storage locations
            restorePermissions(permissions, userRole, username);
            return permissions;
          }
        } catch (e) {
          console.warn(`Failed to parse permissions from ${source.key}:`, e);
        }
      }
    }

    console.warn('No valid permissions found for user:', userRole);
    return [];

  } catch (error) {
    console.error('Error handling permissions:', error);
    return [];
  }
};

const restorePermissions = (permissions, userRole, username) => {
  try {
    // Store in primary storage
    localStorage.setItem(USER_PERMISSIONS_KEY, JSON.stringify(permissions));

    // Store in backup with metadata
    const backup = {
      permissions,
      timestamp: Date.now(),
      userRole,
      username
    };
    localStorage.setItem(PERMISSIONS_BACKUP_KEY, JSON.stringify(backup));

    // Store in legacy storage
    localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(permissions));

    console.log('Permissions restored to all storage locations:', permissions);
  } catch (error) {
    console.error('Failed to restore permissions:', error);
  }
};

export const filterDataByPermissions = (data, endpoint) => {
  const permissions = getCurrentUserPermissions();
  const userRole = localStorage.getItem('userRole');

  // Debug log
  console.log('Filtering data:', { endpoint, permissions, userRole });

  if (userRole === 'admin' || userRole === 'user' || permissions === 'all') {
    return data;
  }

  if (!Array.isArray(permissions) || permissions.length === 0) {
    return [];
  }

  // Handle different endpoints
  if (endpoint.includes('listAllLogicalGroups')) {
    return Array.isArray(data) ? data.filter(group => permissions.includes(group.groupName)) : [];
  }

  if (endpoint.includes('listLogicalGroupMembers')) {
    return data;
  }

  if (endpoint.includes('getWidgetData')) {
    if (!data || !data["624"] || !data["624"].WidgetData) return data;
    
    const filteredDetails = data["624"].WidgetData.Details.filter(detail => 
      permissions.some(p => detail.groupName?.includes(p))
    );
    
    return {
      "624": {
        ...data["624"],
        WidgetData: { ...data["624"].WidgetData, Details: filteredDetails }
      }
    };
  }

  return data;
};
