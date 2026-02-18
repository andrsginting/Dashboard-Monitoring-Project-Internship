"use client"

import { Dialog, Transition } from "@headlessui/react"
import { Fragment, useState, useEffect } from "react"
import { CheckCircle2, XCircle, AlertTriangle, ArrowDownCircle, X, MinusCircle } from "lucide-react"
import { fetchData, API_ENDPOINTS } from "./data.js"

const getStatusDisplay = (statusStr, value = null) => {

  // For statuses
  switch(statusStr) {
    case 'Clear': 
      return { color: 'text-[#14ae5c]', icon: <CheckCircle2 className="w-5 h-5 text-[#14ae5c]" />, label: 'Healthy' };
    case 'Attention':
    case 'Trouble': 
      return { color: 'text-[#ffb02e]', icon: <AlertTriangle className="w-5 h-5 text-[#ffb02e]" />, label: 'Warning' };
    case 'Critical': 
      return { color: 'text-[#f24822]', icon: <XCircle className="w-5 h-5 text-[#f24822]" />, label: 'Problem' };
    case 'Service Down': 
      return { color: 'text-[#b508d0]', icon: <ArrowDownCircle className="w-5 h-5 text-[#b508d0]" />, label: 'Down' };
    default: 
      return { color: 'text-gray-500', icon: <MinusCircle className="w-5 h-5 text-gray-400" />, label: statusStr || 'Unknown' };
  }
};

const getStatusSeverity = (status) => {
  const severityMap = {
    'Service Down': 4,
    'Critical': 3,
    'Trouble': 2,
    'Attention': 2,
    'Clear': 1,
    'Unknown': 0
  };
  return severityMap[status] || 0;
};

export default function DetailModal({ isOpen, onClose, system }) {
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [devices, setDevices] = useState([]);
  const [monitorData, setMonitorData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load devices list when modal opens
  useEffect(() => {
    if (isOpen && system?.members) {
      const sortedDevices = [...system.members].sort((a, b) => 
        getStatusSeverity(b.statusStr) - getStatusSeverity(a.statusStr)
      );
      setDevices(sortedDevices);
      setSelectedDevice(sortedDevices[0]);
    }
  }, [isOpen, system?.members]);

  // Optimize monitor data fetching
  const fetchMonitorData = async (deviceName) => {
    if (!deviceName) return;
    setIsLoading(true);
    
    try {
      const monitorResponse = await fetchData(API_ENDPOINTS.getDeviceMonitors, { name: deviceName });

      if (!monitorResponse || monitorResponse.error) {
        throw new Error(monitorResponse?.error?.message || 'Failed to fetch monitor data');
      }

      setMonitorData({
        performanceMonitors: monitorResponse?.performanceMonitors?.monitors || [],
        serverMonitors: monitorResponse?.serverMonitors?.monitors || [],
        urlMonitors: monitorResponse?.urlMonitors?.monitors || []
      });

    } catch (error) {
      console.error('Error fetching monitor data:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Load initial data when modal opens
  useEffect(() => {
    if (isOpen && selectedDevice?.name) {
      console.log('Selected device:', selectedDevice); // Debug log
      fetchMonitorData(selectedDevice.name);
    }
  }, [isOpen, selectedDevice]);

  // Handle device selection
  const handleDeviceChange = (e) => {
    const device = devices.find(d => d.displayname === e.target.value);
    setSelectedDevice(device);
  };

  // Clear state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setMonitorData(null);
      setSelectedDevice(null);
      setDevices([]);
      setError(null);
    }
  }, [isOpen]);

  const tableStyles = {
    container: "overflow-hidden rounded-lg !border border-gray-200 dark:border-gray-700",
    wrapper: "max-h-[300px] overflow-y-auto",
    table: "w-full table-fixed border-collapse",
    thead: "sticky top-0 bg-white dark:bg-gray-800 shadow-sm",
    th: "text-left py-3 px-4 bg-gray-100 dark:bg-gray-700 !border-b  last:border-r-0 border-gray-200 dark:border-gray-600 font-medium text-gray-600 dark:text-gray-300",
    td: "py-3 px-4 !border-b last:border-r-0 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 truncate",
    tdWithWrap: "py-3 px-4 !border-b !last:border-r-0 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 break-words",
    tr: "hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150",
    statusCell: "flex items-center justify-center h-full",
    trEmpty: "text-center text-gray-500"
  };

  const formatValue = (value, unit) => {
    if (unit?.toLowerCase().includes('percentage')) {
      return `${value}%`;
    }
    return `${value} ${unit || ''}`.trim();
  };

  const getResponseTimeStatus = (responseTime) => {
    // Add check for null/0 values
    if (!responseTime || responseTime === 0) {
      return {
        icon: <MinusCircle className="w-5 h-5 text-gray-400" />,
        color: 'text-gray-400',
        label: 'Not set'
      };
    }

    if (responseTime >= 500) {
      return {
        icon: <XCircle className="w-5 h-5 text-[#f24822]" />,
        color: 'text-[#f24822]',
        label: 'High'
      };
    } else if (responseTime >= 300) {
      return {
        icon: <AlertTriangle className="w-5 h-5 text-[#ffb02e]" />,
        color: 'text-[#ffb02e]',
        label: 'Medium'
      };
    } else {
      return {
        icon: <CheckCircle2 className="w-5 h-5 text-[#14ae5c]" />,
        color: 'text-[#14ae5c]',
        label: 'Good'
      };
    }
  };

  // Get status from thresholdImg directly without threshold checks
  const getPerformanceStatusFromImg = (thresholdImg) => {
    if (!thresholdImg) return { icon: <MinusCircle className="w-5 h-5 text-gray-400" /> };
    if (thresholdImg.includes('Critical')) return { icon: <XCircle className="w-5 h-5 text-[#f24822]" /> };
    if (thresholdImg.includes('Trouble') || thresholdImg.includes('Attention')) {
      return { icon: <AlertTriangle className="w-5 h-5 text-[#ffb02e]" /> };
    }
    if (thresholdImg.includes('Down')) return { icon: <ArrowDownCircle className="w-5 h-5 text-[#b508d0]" /> };
    return { icon: <CheckCircle2 className="w-5 h-5 text-[#14ae5c]" /> };
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm" />
        </Transition.Child>
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-0 sm:p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full h-full sm:h-auto sm:max-w-4xl transform overflow-hidden 
                bg-white dark:bg-gray-800 sm:rounded-lg p-4 sm:p-6 shadow-xl transition-all">
                {/* Header */}
                <div className="flex justify-between items-center mb-4 border-b border-gray-200 dark:border-gray-700 pb-4">
                  <Dialog.Title as="h3" className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">
                    {system.name} Details
                  </Dialog.Title>
                  <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    <X className="w-6 h-6 text-gray-500 dark:text-gray-400" />
                  </button>
                </div>

                {/* Device Selection */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-6">
                  <div className="relative">
                    <select 
                      onChange={handleDeviceChange}
                      value={selectedDevice?.displayname || ''}
                      className="w-full sm:w-[320px] rounded-md appearance-none
                        border border-gray-300 dark:border-gray-600 
                        bg-white dark:bg-gray-700 
                        text-gray-900 dark:text-white
                        py-2 px-3 text-sm
                        shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {devices.map((device) => (
                        // Update the key to use a combination of moid and displayname for uniqueness
                        <option key={`${device.moid}-${device.displayname}`} value={device.displayname}>
                          {device.displayname} ({getStatusDisplay(device.statusStr).label})
                        </option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2">
                      <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                      </svg>
                    </div>
                  </div>

                  {/* Device Status */}
                  <div className="flex items-center gap-2">
                    {selectedDevice && (
                      <>
                        {getStatusDisplay(selectedDevice.statusStr).icon}
                        <span className={`${getStatusDisplay(selectedDevice.statusStr).color} font-medium`}>
                          {getStatusDisplay(selectedDevice.statusStr).label}
                        </span>
                        <span className="text-black dark:text-white">
                          IP Address: {selectedDevice.name || 'No IP'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Error and Loading States */}
                {error && (
                  <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-md">
                    {error}
                  </div>
                )}

                {/* Content */}
                {isLoading ? (
                  <div className="flex justify-center p-8">
                    <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full"/>
                  </div>
                ) : (
                  monitorData && (
                    <div className="space-y-6">
                      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800">
                        <h3 className="font-medium mb-4 text-gray-900 dark:text-white">Server Monitor</h3>
                        <div className="overflow-x-auto">
                          <div className="inline-block min-w-full">
                            <div className={tableStyles.wrapper}>
                              <table className={tableStyles.table}>
                                <thead className={tableStyles.thead}>
                                  <tr>
                                    <th className={`${tableStyles.th} w-[35%]`}>Service Name</th>
                                    <th className={`${tableStyles.th} w-[15%]`}>Port</th>
                                    <th className={`${tableStyles.th} w-[25%] text-center`}>Response Time</th>
                                    <th className={`${tableStyles.th} w-[25%] text-center`}>Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {Array.isArray(monitorData.serverMonitors) && monitorData.serverMonitors.length > 0 ? (
                                    monitorData.serverMonitors.map((monitor) => {
                                      const responseStatus = getResponseTimeStatus(monitor.responseTime);
                                      return (
                                        <tr key={monitor.moid} className={tableStyles.tr}>
                                          <td className={tableStyles.tdWithWrap}>{monitor.name}</td>
                                          <td className={tableStyles.td}>{monitor.portNo}</td>
                                          <td className={`${tableStyles.td}`}>
                                            <div className="flex items-center justify-center gap-2">
                                              <span>{monitor.responseTime}ms</span>
                                              <div className="flex items-center gap-1">
                                                {responseStatus.icon}
                                                <span className={`text-xs ${responseStatus.color}`}>
                                                  {responseStatus.label}
                                                </span>
                                              </div>
                                            </div>
                                          </td>
                                          <td className={tableStyles.td}>
                                            <div className={tableStyles.statusCell}>
                                              {getStatusDisplay(monitor.statusStr).icon}
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })
                                  ) : (
                                    <tr className={tableStyles.trEmpty}>
                                      <td colSpan="4" className="py-4 text-center text-gray-500">
                                        No server monitors available
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800">
                        <h3 className="font-medium mb-4 text-gray-900 dark:text-white">Performance Monitor</h3>
                        <div className="overflow-x-auto">
                          <div className="inline-block min-w-full">
                            <div className={tableStyles.wrapper}>
                              <table className={tableStyles.table}>
                                <thead className={tableStyles.thead}>
                                  <tr>
                                    <th className={`${tableStyles.th} w-[50%]`}>Metric</th>
                                    <th className={`${tableStyles.th} w-[30%]`}>Value</th>
                                    <th className={`${tableStyles.th} w-[20%] text-center`}>Status</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                  {Array.isArray(monitorData.performanceMonitors) && monitorData.performanceMonitors.length > 0 ? (
                                    monitorData.performanceMonitors.map((monitor) => {
                                      const status = getPerformanceStatusFromImg(monitor.thresholdImg);
                                      return (
                                        <tr key={monitor.Id} className={tableStyles.tr}>
                                          <td className={tableStyles.tdWithWrap}>{monitor.DISPLAYNAME}</td>
                                          <td className={tableStyles.td}>
                                            {formatValue(monitor.data?.[0]?.value || '0', monitor.YAXISTEXT)}
                                          </td>
                                          <td className={tableStyles.td}>
                                            <div className={tableStyles.statusCell}>
                                              {status.icon}
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })
                                  ) : (
                                    <tr className={tableStyles.trEmpty}>
                                      <td colSpan="3" className="py-4 text-center text-gray-500">
                                        No performance monitors available
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800">
                        <h3 className="font-medium mb-4 text-gray-900 dark:text-white">URL Monitor</h3>
                        <div className="overflow-x-auto">
                          <div className="inline-block min-w-full">
                            <div className={tableStyles.wrapper}>
                              <table className={tableStyles.table}>
                                <thead className={tableStyles.thead}>
                                  <tr>
                                    <th className={`${tableStyles.th} w-[45%]`}>URL</th>
                                    <th className={`${tableStyles.th} w-[35%] text-center`}>Status</th>
                                    <th className={`${tableStyles.th} w-[20%] text-center`}>Response Time</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                  {Array.isArray(monitorData.urlMonitors) && monitorData.urlMonitors.map((monitor) => (
                                    <tr key={monitor.moid} className={tableStyles.tr}>
                                      <td className={tableStyles.tdWithWrap}>{monitor.name}</td>
                                      <td className={tableStyles.td}>
                                        <div className={tableStyles.statusCell}>
                                          {getStatusDisplay(monitor.stringstatus).icon}
                                          <span className={`${getStatusDisplay(monitor.stringstatus).color} ml-2`}>
                                            {getStatusDisplay(monitor.stringstatus).label}
                                          </span>
                                        </div>
                                      </td>
                                      <td className={`${tableStyles.td} text-center`}>{monitor.RESPONSETIME}({monitor.availPercentage}%)</td>
                                    </tr>
                                  ))}
                                  {(!Array.isArray(monitorData.urlMonitors) || monitorData.urlMonitors.length === 0) && (
                                    <tr className={tableStyles.trEmpty}>
                                      <td colSpan="3" className="py-4 text-center text-gray-500">No URL monitors available</td>
                                    </tr>
                                    
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}