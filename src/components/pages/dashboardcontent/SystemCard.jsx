"use client"

import { useState, useRef, useEffect, useMemo } from "react";
import { CheckCircle2, AlertTriangle, XCircle, ArrowDownCircle, MinusCircle } from "lucide-react";
import DetailModal from "./DetailModal";
import { fetchData, API_ENDPOINTS } from "./data.js";
import { checkAndSendEmailAlert, checkStatusChange } from "../../email/emailalert";
import { 
  isDBDevice,
  getSystemStatus, 
  getSystemCounts 
} from '../../../utils/systemStatusLogic';
import { Tooltip } from '../../ui/Tooltip';
import GaugeChart from '../../ui/GaugeChart';

const fetchMonitorData = async (deviceName) => {
  try {
    const response = await fetchData(API_ENDPOINTS.getDeviceMonitors, { 
      name: deviceName 
    });
    if (!response || response.error) return null;
    return {
      performanceMonitors: response.performanceMonitors || {},
      serverMonitors: response.serverMonitors || {},
      urlMonitors: response.urlMonitors || {}
    };
  } catch (error) {
    console.error('Error fetching monitor data:', error);
    return null;
  }
};

const getDeviceIP = (device) => {
  return device?.name || null; // name berisi IP address
};

export default function SystemCard({ name, members = [], membersByStatus = {} }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const timeoutRef = useRef(null);
  const [showHealthyTooltip, setShowHealthyTooltip] = useState(false);
  const [monitorData, setMonitorData] = useState({});
  const [deviceMonitors, setDeviceMonitors] = useState({});

  // Validate props
  if (!name || !Array.isArray(members)) {
    console.error('SystemCard: Invalid props', { name, members });
    return null;
  }

  // Get memoized status
  const status = useMemo(() => getSystemStatus(members, name), [members, name]);
  const systemCounts = useMemo(() => getSystemCounts(members, name), [members, name]);

  const processedMembers = members;
  const processedMembersByStatus = membersByStatus;

  // Safe count calculation
  const {
    healthy: finalHealthy = 0,
    warning: finalWarning = 0,
    problem: finalProblem = 0,
    down: finalDown = 0
  } = useMemo(() => {
    try {
      return processedMembers.reduce((acc, member) => {
        const st = member?.statusStr;
        if (st === 'Clear') acc.healthy++;
        else if (st === 'Attention' || st === 'Trouble') acc.warning++;
        else if (st === 'Critical') acc.problem++;
        else if (st === 'Service Down') acc.down++;
        return acc;
      }, { healthy: 0, warning: 0, problem: 0, down: 0 });
    } catch (err) {
      console.error('Error calculating counts:', err);
      return { healthy: 0, warning: 0, problem: 0, down: 0 };
    }
  }, [processedMembers]);

  // Use safe values


  const downCount = finalDown;

  const calculateScore = () => {
    const total = finalHealthy + finalWarning + finalProblem + downCount;
    
    // Return null for unmanaged systems (will hide needle)
    if (total === 0 || (members.length > 0 && members.every(m => m.statusStr === 'Unknown'))) {
      return null;
    }
    
    // Base positions for each section
    const positions = {
      down: 12.5,      // Purple section (0-25)
      problem: 30,     // Red section (25-50)
      warning: 62.5,   // Yellow section (50-75)
      healthy: 100     // Green section (75-100)
    };

    // Maximum rightward adjustment within each section
    const maxAdjustment = 10; // Maximum 10 points right movement
    
    // Calculate healthy ratio for minor adjustments
    const healthyRatio = total > 0 ? finalHealthy / total : 0;
  
    // If no devices, default to unmanaged position
    if (total === 0) return positions.healthy;
  
    // Determine base position and adjustment
    if (downCount > 0) {
      // Down status - stays in purple section
      return positions.down;
    } else if (finalProblem > 0) {
      // Problem status - red section with small adjustment
      const adjustment = healthyRatio * maxAdjustment;
      return Math.min(positions.problem + adjustment, 47.5); // Cap at 47.5 to stay in red
    } else if (finalWarning > 0) {
      // Warning status - yellow section with small adjustment
      const adjustment = healthyRatio * maxAdjustment;
      return Math.min(positions.warning + adjustment, 72.5); // Cap at 72.5 to stay in yellow
    } else {
      // All healthy - full green
      return positions.healthy;
    }
  };

const determineStatus = () => {
    if (!members || members.length === 0) return 'default';

    // First check for critical down conditions
    const hasDBDown = members.some(device => 
      isDBDevice(device.name) && device.statusStr === 'Service Down'
    );

    const allDevicesDown = members.length === 1 ? 
      members[0].statusStr === 'Service Down' : 
      members.every(device => device.statusStr === 'Service Down');

    // Return status based on conditions
    if (hasDBDown || allDevicesDown) {
      return 'down';
    } else if (members.some(m => m.statusStr === 'Critical' || 
              (m.statusStr === 'Service Down' && !isDBDevice(m.name)))) {
      return 'error';
    } else if (members.some(m => ['Attention', 'Trouble'].includes(m.statusStr))) {
      return 'warning';
    } else if (members.some(m => m.statusStr === 'Clear')) {
      return 'success';
    }
    return 'default';
};


  // Use counts directly
  const score = calculateScore();  // Remove counts parameter
  
  const statusKey = determineStatus();
  const statusIcon = {
    success: <CheckCircle2 className="w-8 h-8 text-[#14ae5c] dark:text-green-400" />,
    warning: <AlertTriangle className="w-8 h-8 text-[#ffb02e] dark:text-yellow-400" />,
    error: <XCircle className="w-8 h-8 text-[#f24822] dark:text-red-400" />,
    down: <ArrowDownCircle className="w-8 h-8 text-[#b508d0] dark:text-purple-400" />,
    default: <MinusCircle className="w-8 h-8 text-gray-400 dark:text-gray-500" />
  };

  const statusIconComponent = statusIcon[statusKey] || statusIcon.default;

  const tooltipStyles = "absolute mt-1 px-2 py-1 bg-black/90 text-white text-xs rounded opacity-0 group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-100 z-[60] shadow-lg";
  const tooltipContentStyles = "max-h-[200px] overflow-y-auto";

  useEffect(() => {
    // Defensive check for status changes
    try {
      checkStatusChange(name, { 
        healthy: finalHealthy, 
        warning: finalWarning, 
        problem: finalProblem, 
        down: finalDown,
        unmanaged: finalHealthy
      });
      
      const checkAlerts = async () => {
        if (finalWarning > 0 || finalProblem > 0 || finalDown > 0) {
          try {
            setIsLoading(true);
            await checkAndSendEmailAlert(name);
          } catch (error) {
            console.error('Failed to send alert email:', error);
            setError(error.message);
          } finally {
            setIsLoading(false);
          }
        }
      };

      checkAlerts();
    } catch (err) {
      console.error('Error in SystemCard effect:', err);
    }
  }, [name, finalHealthy, finalWarning, finalProblem, finalDown]);

  useEffect(() => {
    const fetchAllMonitorData = async () => {
      if (!members || !membersByStatus) return;

      const problemDevices = members.filter(device => 
        ['Critical', 'Service Down', 'Trouble', 'Attention'].includes(device.statusStr)
      );

      const monitorResults = {};
      for (const device of problemDevices) {
        const deviceIP = getDeviceIP(device);
        if (deviceIP) {
          const data = await fetchMonitorData(deviceIP);
          if (data) {
            // Store using displayname as key but use IP for fetching
            monitorResults[device.displayname] = data;
          }
        }
      }
      
      setMonitorData(monitorResults);
    };

    if (membersByStatus && Object.keys(membersByStatus).length > 0) {
      fetchAllMonitorData();
    }
  }, [members, membersByStatus]);

  useEffect(() => {
    const fetchMonitors = async () => {
      const problematicDevices = [
        ...(membersByStatus['Service Down'] || []),
        ...(membersByStatus['Critical'] || []),
        ...((membersByStatus['Trouble'] || []).concat(membersByStatus['Attention'] || []))
      ];

      const monitors = {};
      for (const displayName of problematicDevices) {
        // Penting: Cari device berdasarkan displayname untuk mendapatkan IP
        const device = members.find(m => m.displayname === displayName);
        if (device?.name) { // Gunakan device.name yang berisi IP address
          const data = await fetchMonitorData(device.name);
          if (data) {
            monitors[displayName] = data;
          }
        }
      }
      setDeviceMonitors(monitors);
    };

    if (members.length > 0 && Object.keys(membersByStatus).length > 0) {
      fetchMonitors();
    }
  }, [members, membersByStatus]);

  if (error) {
    return (
      <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
        <p className="text-red-600 dark:text-red-400">Error loading system data</p>
      </div>
    );
  }

  // 1. Whole System Status - based on DB/Down rules
  const systemStatus = useMemo(() => {
    // Check for DB down or all devices down
    const hasDBDown = members.some(device => 
      isDBDevice(device.name) && device.statusStr === 'Service Down'
    );
    const allDevicesDown = members.every(device => device.statusStr === 'Service Down');

    // Only return down if DB is down or all devices are down
    if (hasDBDown || allDevicesDown) return 'down';

    // Everything else (including service monitor down) counts as problem
    if (members.some(device => 
      device.statusStr === 'Service Down' || 
      device.statusStr === 'Critical' ||
      device.monitorData?.serverMonitors?.some(monitor => monitor.statusStr === 'Service Down')
    )) return 'problem';

    if (members.some(device => ['Attention', 'Trouble'].includes(device.statusStr))) return 'warning';
    return 'success';
  }, [members]);

  // 2. Tooltip Status - uses service exceptions
  const tooltipStatuses = useMemo(() => {
    return members.reduce((acc, device) => {
      const status = device.statusStr;
        
      acc[status] = acc[status] || [];
      acc[status].push(device.displayname || device.name);
      return acc;
    }, {});
  }, [members, name]);

  // 3. Gauge Chart data - uses exception-processed counts
  const chartCounts = useMemo(() => {
    return members.reduce((acc, device) => {
      const status = device.statusStr;

      if (status === 'Clear') acc.healthy++;
      else if (status === 'Service Down') acc.down++;
      else if (status === 'Critical') acc.problem++;
      else if (['Attention', 'Trouble'].includes(status)) acc.warning++;
      return acc;
    }, { healthy: 0, warning: 0, problem: 0, down: 0 });
  }, [members, name]);

  return (
    <>
      <div
        className="relative bg-white dark:bg-gray-800 rounded-xl p-4 
!shadow-[0_2px_6px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.06)] 
!dark:shadow-[0_2px_6px_rgba(0,0,0,0.3),0_0_0_1px_rgba(255,255,255,0.1)] 
!hover:shadow-[0_4px_12px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.08)] 
dark:hover:shadow-[0_4px_12px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.15)] 
!border border-gray-200 dark:border-none 
 transform hover:scale-[1.03] transition-all duration-200"
        onMouseEnter={() => timeoutRef.current = setTimeout(() => setIsHovered(true), 50)}
        onMouseLeave={() => { clearTimeout(timeoutRef.current); setIsHovered(false),200 }}
      >
        <div className="flex justify-between items-start mb-4">
          <h3 className="font-medium text-gray-900 dark:text-white transition-colors duration-200">
            {name}
          </h3>
          <div>{statusIconComponent}</div>
        </div>

        <div className="space-y-1 mb-4">
          <div className="flex justify-between text-xs">
            <Tooltip 
              triggerText={
                <div className="flex flex-col items-start">
                  <span className="text-base font-semibold">
                    {membersByStatus['Service Down']?.length ?? '-'}
                  </span>
                  <span className="text-[11px] leading-tight">Down</span>
                </div>
              }
              items={membersByStatus['Service Down'] || []}
              monitorData={deviceMonitors}
              showMonitors={true}
              textColor="text-[#b508d0] dark:text-purple-400"
              position="left"
            />
            <Tooltip 
              triggerText={
                <div className="flex flex-col items-start">
                  <span className="text-base font-semibold">
                    {membersByStatus['Critical']?.length ?? '-'}
                  </span>
                  <span className="text-[11px] leading-tight">Problem</span>
                </div>
              }
              items={membersByStatus['Critical'] || []}
              monitorData={deviceMonitors}
              showMonitors={true}
              textColor="text-[#f24822] dark:text-red-400"
              position="left"
            />
            <Tooltip 
              triggerText={
                <div className="flex flex-col items-start">
                  <span className="text-base font-semibold">
                    {((membersByStatus['Trouble']?.length || 0) + (membersByStatus['Attention']?.length || 0)) || '-'}
                  </span>
                  <span className="text-[11px] leading-tight">Warning</span>
                </div>
              }
              items={[...(membersByStatus['Trouble'] || []), ...(membersByStatus['Attention'] || [])]}
              monitorData={deviceMonitors}
              showMonitors={true}
              textColor="text-[#ffb02e] dark:text-yellow-400"
              position="right"
            />
            <Tooltip 
              triggerText={
                <div className="flex flex-col items-start">
                  <span className="text-base font-semibold">
                  {membersByStatus['Clear']?.length ?? '-'}
                  </span>
                  <span className="text-[11px] leading-tight">Healthy</span>
                </div>
              }
              items={membersByStatus['Clear'] || []} // Remove Unknown status devices
              monitorData={deviceMonitors}
              showMonitors={false} // Don't show monitors for healthy devices
              textColor="text-[#14ae5c] dark:text-green-400"
              position="right"
            />
          </div>
        </div>
        
        <GaugeChart score={score} />
        
        <button
          onClick={() => setIsDetailOpen(true)}
          className="view-detail-btn w-full inline-flex items-center justify-center 
          !bg-blue-600 !hover:bg-blue-700 
          dark:bg-blue-700 dark:hover:bg-blue-800
           !text-white !py-2 !px-4 !rounded-md hover:shadow-lg 
           !transition-colors duration-200">
          View Detail
        </button>
      </div>
      <DetailModal 
        isOpen={isDetailOpen} 
        onClose={() => setIsDetailOpen(false)} 
        system={{ 
          name, 
          healthy: finalHealthy, 
          warning: finalWarning, 
          problem: finalProblem, 
          status,
          members: processedMembers,  // Pass the full members array
          membersByStatus: processedMembersByStatus  // Pass processed version
        }} 
      />
    </>
  );
}

