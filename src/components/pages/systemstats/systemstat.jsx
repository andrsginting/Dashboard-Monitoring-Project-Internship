import { useState, useEffect } from "react";
import Navbar from "../navbar/navbar";
import Headbar from "../headbar/headbar";
import { useNavigate } from 'react-router-dom';

// Prometheus API endpoints (adjust IP/port as needed)
const PROMETHEUS_BASE = "http://10.0.5.77:9090/api/v1/query";
const PROM_CPU = "/api/prometheus/cpu";
const PROM_MEM = "/api/prometheus/memory";
const PROM_DISK = "/api/prometheus/disk";
const DOCKERPS_API = "/api/system-stats"; // Use this for docker container stats

const SystemStat = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    disks: {},
    docker: [],
    dockerPs: [],
    hostname: 'Loading...',
    osInfo: 'Loading...',
    mainIp: 'Loading...'
  });
  const [promStats, setPromStats] = useState({
    cpu: null,
    memory: null,
    disk: null
  });
  const [dockerStats, setDockerStats] = useState([]);
  const [error, setError] = useState(null);

  // Fetch backend stats (for docker containers)
  useEffect(() => {
    const checkAccess = async () => {
      try {
        const role = localStorage.getItem('userRole');
        if (role === 'admin') {
          fetchStats();
        } else {
          setError('Access denied');
          navigate('/404');
        }
      } catch {
        setError('Access denied');
        navigate('/404');
      }
    };

    const fetchStats = async () => {
      try {
        const response = await fetch(DOCKERPS_API);
        if (!response.ok) throw new Error('Failed to fetch stats');
        const newData = await response.json();
        setStats(prev => ({
          ...prev,
          ...newData,
        }));
        // Set docker container stats for cards
        if (Array.isArray(newData.dockerPs) && newData.dockerPs.length > 0) {
          setDockerStats(newData.dockerPs);
        } else if (Array.isArray(newData.docker) && newData.docker.length > 0) {
          setDockerStats(newData.docker);
        } else {
          setDockerStats([]);
        }
        // Debug log
      } catch (e) {
        setError('Failed to fetch statistics');
        setDockerStats([]);
        console.error("Error fetching docker stats:", e);
      }
    };

    checkAccess();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, [navigate]);

  // Fetch Prometheus stats for host system (now via backend proxy)
  useEffect(() => {
    const fetchPrometheus = async () => {
      try {
        const [cpuRes, memRes, diskRes] = await Promise.all([
          fetch(PROM_CPU),
          fetch(PROM_MEM),
          fetch(PROM_DISK)
        ]);
        const cpuJson = await cpuRes.json();
        const memJson = await memRes.json();
        const diskJson = await diskRes.json();
        setPromStats({
          cpu: cpuJson.percent ? parseFloat(cpuJson.percent) : null,
          memory: memJson.percent ? parseFloat(memJson.percent) : null,
          memoryHuman: memJson.humanReadable || null,
          disk: diskJson.percent ? parseFloat(diskJson.percent) : null,
          diskHuman: diskJson.humanReadable || null
        });
      } catch {
        setPromStats({ cpu: null, memory: null, disk: null, memoryHuman: null, diskHuman: null });
      }
    };
    fetchPrometheus();
    const interval = setInterval(fetchPrometheus, 5000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (usage) => {
    if (usage >= 90) return 'text-red-500 bg-red-500';
    if (usage >= 70) return 'text-yellow-500 bg-yellow-500';
    return 'text-green-500 bg-green-500';
  };

  const safeValue = (value, suffix = '') => {
    if (typeof value === 'number' && !isNaN(value)) return value + suffix;
    if (typeof value === 'string' && value && value !== 'NaNGB') return value;
    return '-';
  };

  const ProgressBar = ({ value, className = '' }) => (
    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2.5 mt-2 relative overflow-hidden">
      <div
        className={`h-full rounded-full absolute left-0 top-0 ${className}`}
        style={{
          width: `${Math.max(0, Math.min(100, value || 0))}%`,
          transition: 'width 0.3s'
        }}
      />
    </div>
  );

  const ValueDisplay = ({ value, suffix = '', className = '' }) => (
    <span className={className}>{value}{suffix}</span>
  );
  
  const getColorClass = (value) => {
  if (!value || typeof value !== 'string' || value === '-') return 'text-gray-500';

  const match = value.match(/([\d.]+)%/);
  if (!match) return 'text-gray-500';

  const num = parseFloat(match[1]);
  if (isNaN(num)) return 'text-gray-500';
  if (num >= 90) return 'text-red-600';
  if (num >= 70) return 'text-yellow-500';
  return 'text-green-600';
};

  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900 overflow-x-hidden">
      <div className="sticky top-0 z-40">
        <Headbar />
      </div>
      <div className="flex-1 sm:ml-[125px]">
        <Navbar />
        <div className="container mx-auto px-4 py-6 overflow-x-hidden">
          {/* System Info + Docker Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 w-full">
            {/* System Info Card */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg w-full">
              <div className="p-4">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">System Information</h2>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Hostname</p>
                    <p className="text-base font-bold text-gray-900 dark:text-white truncate">{stats.hostname}</p>
                  </div>
                  <div className="p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Operating System</p>
                    <p className="text-base font-bold text-gray-900 dark:text-white truncate">{stats.osInfo}</p>
                  </div>
                  <div className="p-2 bg-gray-50 dark:bg-gray-700 rounded-lg col-span-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Main IP Address</p>
                    <p className="text-base font-bold text-gray-900 dark:text-white truncate">{stats.mainIp}</p>
                  </div>
                </div>
                {stats.osInfo?.toLowerCase().includes("windows") && (
                  <div className="mt-2 text-xs text-yellow-600 dark:text-yellow-400">
                    Disk info may not be available on Windows.<br />
                    <span className="text-gray-400">CPU/Memory may require additional permissions or WMI support.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Docker Info Card */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg w-full">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Docker Info</h2>
                <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-sm">
                  {stats?.docker?.length || 0} Containers
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Version</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{stats?.dockerVersion || "N/A"}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">API Version</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{stats?.apiVersion || "N/A"}</p>
                </div>
              </div>
              {stats?.docker?.length > 0 && (
                <div className="mt-4 overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr>
                        <th className="px-2 py-1 text-left">Name</th>
                        <th className="px-2 py-1 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.docker.map((container, idx) => (
                        <tr key={idx} className="border-t border-gray-200 dark:border-gray-700">
                          <td className="px-2 py-1">{container.name}</td>
                          <td className="px-2 py-1">{container.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* System Resources (from Prometheus) */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg w-full mb-6">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">System Resources (Host via Prometheus)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* CPU */}
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">CPU Usage</p>
                  <div className="flex items-baseline">
                    <ValueDisplay
                      value={promStats.cpu !== null ? promStats.cpu.toFixed(2) : '-'}
                      suffix="%"
                      className={`text-2xl font-bold ${getStatusColor(promStats.cpu).split(" ")[0]}`}
                    />
                  </div>
                  <ProgressBar
                    value={typeof promStats.cpu === "number" ? promStats.cpu : 0}
                    className={getStatusColor(promStats.cpu).split(" ")[1]}
                  />
                </div>
                {/* Memory */}
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Memory Usage</p>
                  <div className="flex items-baseline">
                    <ValueDisplay
                      value={promStats.memory !== null ? promStats.memory.toFixed(2) : '-'}
                      suffix="%"
                      className={`text-2xl font-bold ${getStatusColor(promStats.memory).split(" ")[0]}`}
                    />
                  </div>
                  <ProgressBar
                    value={typeof promStats.memory === "number" ? promStats.memory : 0}
                    className={getStatusColor(promStats.memory).split(" ")[1]}
                  />
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {promStats.memoryHuman || "-"}
                  </div>
                </div>
              </div>
              {/* Disk */}
              <div className="mt-6">
                <h3 className="text-md font-semibold text-gray-900 dark:text-white mb-3">Disk Usage</h3>
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">/ (root)</p>
                        <p className="text-xs text-gray-500">Root Filesystem</p>
                      </div>
                      <ValueDisplay
                        value={promStats.disk !== null ? promStats.disk.toFixed(2) : '-'}
                        suffix="%"
                        className={`text-sm font-bold ${getStatusColor(promStats.disk).split(" ")[0]}`}
                      />
                    </div>
                    <ProgressBar
                      value={typeof promStats.disk === "number" ? promStats.disk : 0}
                      className={getStatusColor(promStats.disk).split(" ")[1]}
                    />
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {promStats.diskHuman || "-"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          

          {/* All Docker Containers (with per-container stats if available) */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg w-full">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">All Docker Containers (docker ps -a)</h2>
            {error && (
              <div className="text-red-500 dark:text-red-400 mb-2">
                {error}
              </div>
            )}
            {dockerStats.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {dockerStats.map((container, idx) => (
                  <div key={container.name || idx} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 shadow">
                    <div className="flex justify-between items-center mb-2">
                      <div>
                        <div className="font-bold text-lg text-gray-900 dark:text-white">{container.name || '-'}</div>
                        <div className="text-xs text-gray-500">{container.image || '-'}</div>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${container.status?.toLowerCase().includes('up') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {container.status || '-'}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mb-2">Ports: {container.ports || '-'}</div>
                   <div className="space-y-1 text-sm">
                    <div>
                      <span className="text-xs text-gray-500">CPU:</span>{" "}
                      <span className={`font-semibold ${getColorClass(container.cpu)}`}>
                        {container.cpu && container.cpu !== '-' ? container.cpu : '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Memory:</span>{" "}
                      <span className={`font-semibold ${getColorClass(container.memory)}`}>
                        {container.memory && container.memory !== '-' ? container.memory : '-'}
                      </span>
                    </div>

                  </div>

                  </div>
                ))}
              </div>
            ) : (
              <div className="text-gray-500 dark:text-gray-400">
                {error ? "No container info available due to error." : "No container info available."}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemStat;
