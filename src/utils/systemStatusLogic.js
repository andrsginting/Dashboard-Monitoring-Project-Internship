export const computeGroupStatus = (members = []) => {
  if (members.length === 0) return 'healthy';

  // Check for down conditions only:
  // 1. All devices are down
  // 2. Any DB device is down
  const hasDBDown = members.some(device => 
    isDBDevice(device.name) && device.statusStr === 'Service Down'
  );

  const allDevicesDown = members.every(device => 
    device.statusStr === 'Service Down'
  );

  if (hasDBDown || allDevicesDown) {
    return 'down';
  }

  // If not down, show as problem if any device has issues
  if (members.some(m => 
    m.statusStr === 'Service Down' || 
    m.statusStr === 'Critical'
  )) {
    return 'problem';
  }

  // Show warning if any device has warnings
  if (members.some(m => 
    ['Attention', 'Trouble'].includes(m.statusStr)
  )) {
    return 'warning';
  }

  return 'healthy';
};

export const isDBDevice = (deviceName = '') => {
  return deviceName.toLowerCase().includes('db') || 
         deviceName.toLowerCase().includes('database');
};

export const getSystemStatus = (devices = [], groupName) => {
  if (devices.length === 0) return 'success';

  const hasServiceMonitorDown = devices.some(device => 
    device.monitorData?.serverMonitors?.some(monitor => 
      monitor.statusStr === 'Service Down'
    )
  );

  // Check for DB device down
  if (hasServiceMonitorDown || devices.some(device => 
    device.name?.toLowerCase().includes('db') &&
    device.statusStr === 'Service Down')) {
    return 'down';
  }

  // Return 'problem' for non-DB Service Down and Critical
  if (devices.some(device => ['Service Down', 'Critical'].includes(device.statusStr))) {
    return 'problem';
  }
  if (devices.some(device => ['Attention', 'Trouble'].includes(device.statusStr))) {
    return 'warning';
  }
  
  return 'success';
};

export const getSystemCounts = (devices = [], groupName) => {
  return devices.reduce((acc, device) => {
    if (!device.statusStr || device.statusStr === 'Clear' || device.statusStr === 'Unmanaged') {
      acc.healthy++;
    } else if (device.statusStr === 'Service Down') {
      if (isDBDevice(device.name)) {
        acc.down++;
      } else {
        acc.problem++;
      }
    } else if (device.statusStr === 'Critical') {
      acc.problem++;
    } else if (['Attention', 'Trouble'].includes(device.statusStr)) {
      acc.warning++;
    } else {
      acc.healthy++;
    }
    return acc;
  }, { healthy: 0, warning: 0, problem: 0, down: 0 });
};

export const getGroupStatus = (groupStatus, members = []) => {
  if (members.length === 0) return 'unknown';

  // Check for unmanaged/unknown first
  if (groupStatus === 'Unmanaged' || groupStatus === 'Unknown') {
    return 'unknown';
  }

  // Check if any DB is down or all devices are down
  const hasDBDown = members.some(device => 
    isDBDevice(device.name) && device.statusStr === 'Service Down'
  );

  const allDevicesDown = members.every(device => 
    device.statusStr === 'Service Down'
  );

  // If group status is down but not all devices are down and no DB is down
  // then mark as problem
  if (groupStatus === 'Service Down' && !allDevicesDown && !hasDBDown) {
    return 'problem';
  }

  // If there's a device down but group is not down, respect the group status
  const hasDeviceDown = members.some(m => m.statusStr === 'Service Down');
  if (hasDeviceDown && groupStatus !== 'Service Down') {
    switch(groupStatus) {
      case 'Critical': return 'problem';
      case 'Attention':
      case 'Trouble': return 'warning';
      case 'Clear': return 'healthy';
      default: return 'problem';
    }
  }

  // Otherwise use the standard logic
  if (hasDBDown || allDevicesDown) {
    return 'down';
  }

  if (members.some(m => 
    m.statusStr === 'Critical' || 
    m.statusStr === 'Service Down'
  )) {
    return 'problem';
  }

  if (members.some(m => 
    ['Attention', 'Trouble'].includes(m.statusStr)
  )) {
    return 'warning';
  }

  return 'healthy';
};

export const isValidStatus = (status) => {
  return status !== 'Unmanaged' && 
         status !== 'Unknown' && 
         status !== null && 
         status !== undefined;
};
