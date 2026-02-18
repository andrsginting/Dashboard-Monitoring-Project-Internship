import { useState, useRef } from 'react';

export const Tooltip = ({ 
  triggerText, 
  items = [], 
  monitorData = {}, 
  textColor, 
  position = 'right',
  showMonitors = false 
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const timeoutRef = useRef(null);

  const positionClasses = {
    left: "left-0 top-full mt-1",
    right: "right-0 top-full mt-1"
  };

  const getStatusFromThresholdImg = (thresholdImg) => {
    if (!thresholdImg) return null;
    
    if (thresholdImg.includes('Critical')) return 'Critical';
    if (thresholdImg.includes('Trouble')) return 'Trouble';
    if (thresholdImg.includes('Attention')) return 'Attention';
    if (thresholdImg.includes('down') || thresholdImg.includes('Down')) return 'Service Down';
    return null;
  };

  const renderMonitorInfo = (deviceName) => {
    if (!showMonitors || !monitorData[deviceName]) return null;
    const deviceMonitors = monitorData[deviceName];
    const problemMonitors = [];

    // Process performance monitors with new approach
    deviceMonitors.performanceMonitors?.monitors?.forEach(monitor => {
      const status = getStatusFromThresholdImg(monitor.thresholdImg);
      if (status) {
        problemMonitors.push({
          name: monitor.DISPLAYNAME,
          value: `${monitor.data?.[0]?.value}${monitor.YAXISTEXT === 'Percentage' ? '%' : ' ' + monitor.YAXISTEXT}`,
          status,
          type: 'performance'
        });
      }
    });

    // Process server monitors
    deviceMonitors.serverMonitors?.monitors?.forEach(monitor => {
      if (['Critical', 'Trouble', 'Attention', 'Service Down'].includes(monitor.statusStr)) {
        problemMonitors.push({
          name: monitor.name,
          port: monitor.portNo,
          status: monitor.statusStr,
          type: 'server'
        });
      }
    });

    // Process URL monitors
    deviceMonitors.urlMonitors?.monitors?.forEach(monitor => {
      if (['Critical', 'Trouble', 'Attention', 'Service Down'].includes(monitor.stringstatus)) {
        problemMonitors.push({
          name: monitor.name,
          url: monitor.compactURL,
          status: monitor.stringstatus,
          type: 'url'
        });
      }
    });


    return problemMonitors.length > 0 ? (
      <div className="ml-4 text-xs text-gray-400 mt-1">
        {problemMonitors.map((monitor, idx) => (
          <div key={`${monitor.name}-${idx}`} className="mb-1">
            {monitor.type === 'performance' ? (
              <div className="flex items-center">
                → {monitor.name}
                <span className={`ml-1 ${getStatusColor(monitor.status)}`}>
                  ({monitor.value})
                </span>
              </div>
            ) : monitor.type === 'server' ? (
              <div>
                → {monitor.name}
                <span className="ml-1">Port: {monitor.port}</span>
                <span className={`ml-1 ${getStatusColor(monitor.status)}`}>
                  ({monitor.status})
                </span>
              </div>
            ) : (
              <div>
                → {monitor.name}
                <span className={`ml-1 ${getStatusColor(monitor.status)}`}>
                  ({monitor.status})
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    ) : null;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Critical':
        return 'text-[#f24822]';
      case 'Trouble':
      case 'Attention':
        return 'text-[#ffb02e]';
      case 'Service Down':
        return 'text-[#b508d0]';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className="relative">
      <span
        className={`${textColor} hover:underline cursor-pointer`}
        onMouseEnter={() => {
          clearTimeout(timeoutRef.current);
          setIsHovered(true);
        }}
        onMouseLeave={() => {
          timeoutRef.current = setTimeout(() => setIsHovered(false), 50);
        }}
      >
        {triggerText}
      </span>
      {isHovered && (
        <div
          className={`absolute ${positionClasses[position]} 
            px-2 py-1 bg-black/90 text-white rounded 
            shadow-lg min-w-[180px] max-w-[280px]
            z-[9999] pointer-events-auto
            max-h-[250px] overflow-y-auto`}
          onMouseEnter={() => {
            clearTimeout(timeoutRef.current);
            setIsHovered(true);
          }}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="max-h-full text-[10px]">
            {items.length > 0 ? (
              items.map((name, i) => (
                <div key={i} className="py-1 hover:bg-white/10 border-b border-gray-700 last:border-0">
                  <div className="font-medium text-[11px]">{name}</div>
                  {renderMonitorInfo(name)}
                </div>
              ))
            ) : (
              <div className="text-gray-400 italic py-1">--No Device--</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
