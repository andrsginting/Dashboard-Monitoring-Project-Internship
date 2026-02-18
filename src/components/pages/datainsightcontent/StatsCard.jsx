import React, { useEffect, useState } from "react";
import { RefreshCcw } from "lucide-react";
import { fetchData, API_ENDPOINTS } from "../dashboardcontent/data";
import { getCurrentUserPermissions as getPermissions } from '../../../utils/permissionCheck';

export default function StatsCard({ isRefreshing, handleRefresh }) {
  const [stats, setStats] = useState({
    healthyPercentage: 0,
    clearCount: 0,
    warningCount: 0,
    problemCount: 0,
    downCount: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const userRole = localStorage.getItem('userRole');
        const permissions = getPermissions();

        if (userRole === 'admin' || permissions === 'all') {
          const response = await fetchData(`${API_ENDPOINTS.getWidgetHeatMap}?widgetID=624`);
          if (response && response["624"] && response["624"].WidgetData && response["624"].WidgetData.Details) {
            const details = response["624"].WidgetData.Details;

            let clear = 0,
              warning = 0,
              problem = 0,
              down = 0;

            details.forEach(({ Label, Count }) => {
              // Exclude Unknown status from counting
              if (Label === "Unknown") return;
              
              if (Label === "Clear") clear += Count;
              else if (Label === "Trouble" || Label === "Attention") warning += Count;
              else if (Label === "Critical") problem += Count;
              else if (Label === "Service Down") down += Count;
            });

            // Calculate percentage only from known statuses
            const totalKnown = clear + warning + problem + down;
            const healthyPercentage = totalKnown > 0 ? ((clear / totalKnown) * 100).toFixed(2) : 100;

            setStats({
              healthyPercentage,
              clearCount: clear,
              warningCount: warning,
              problemCount: problem,
              downCount: down,
            });
          }
        } else {
          // Handle each allowed group
          const allMembers = [];
          for (const groupName of permissions) {
            const members = await fetchData(API_ENDPOINTS.listGroupMembers, { groupName });
            if (Array.isArray(members)) {
              allMembers.push(...members);
            }
          }

          let totalStats = {
            clear: 0,
            warning: 0,
            problem: 0,
            down: 0
          };

          // Calculate stats from all members, excluding Unknown status
          allMembers.forEach(device => {
            // Skip Unknown status devices
            if (device.statusStr === 'Unknown') return;
            
            switch (device.statusStr) {
              case 'Clear':
                totalStats.clear++;
                break;
              case 'Attention':
              case 'Trouble':
                totalStats.warning++;
                break;
              case 'Critical':
                totalStats.problem++;
                break;
              case 'Service Down':
                totalStats.down++;
                break;
              // No default case needed as we're ignoring Unknown
            }
          });

          // Calculate percentage only from known statuses
          const totalKnown = Object.values(totalStats).reduce((a, b) => a + b, 0);
          const healthyPercentage = totalKnown > 0 ? 
            ((totalStats.clear / totalKnown) * 100).toFixed(2) : 100;

          setStats({
            healthyPercentage,
            clearCount: totalStats.clear,
            warningCount: totalStats.warning,
            problemCount: totalStats.problem,
            downCount: totalStats.down
          });
        }
      } catch (error) {
        console.error("Error fetching stats data:", error);
      }
    };

    fetchStats();
  }, [isRefreshing]);

  const cardStyles = `
    bg-white dark:bg-gray-800 rounded-lg p-6 !inset-shadow-xs !shadow-md hover:shadow-lg transition-all duration-200 relative
  `;

  const getColor = (type) => {
    switch (type) {
      case "Healthy": return "text-green-500";
      case "Warning": return "text-yellow-500";
      case "Problem": return "text-red-500";
      case "Down": return "text-purple-500";
      default: return "text-gray-900 dark:text-white";
    }
  };

  return (
    <div className={cardStyles}>
      {/* Header section with title and refresh button */}
      <div className="flex justify-between items-center mb-4">
        <div className="text-2xl text-gray-900 dark:text-white">Device Condition</div>
        <button
          onClick={handleRefresh}
          className={`p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 ${isRefreshing ? "animate-blink" : ""} relative group`}
        >
          <RefreshCcw className="w-6 h-6 text-black dark:text-white" />
          <span className="absolute left-1/2 transform -translate-x-1/2 bottom-full mb-1 hidden group-hover:block bg-gray-700 text-white text-xs rounded px-2 py-1 shadow-md">
            Refresh Data
          </span>
        </button>
      </div>

      {/* Stats content */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white transition-colors duration-200 relative group">
            {stats.healthyPercentage}%
            <span className="absolute left-0 bottom-full mb-1 hidden group-hover:block bg-gray-700 text-white text-xs rounded px-2 py-1 shadow-md">
              Device Healthy Percentage
            </span>
          </div>
          <div className="text-l text-gray-900 dark:text-white transition-colors duration-200">Healthy</div>
        </div>
        <div className="text-right">
          <div className="flex space-x-2 text-2xl font-bold text-gray-900 dark:text-white transition-colors duration-200">
            {[
              { label: "Healthy", value: stats.clearCount },
              { label: "Warning", value: stats.warningCount },
              { label: "Problem", value: stats.problemCount },
              { label: "Down", value: stats.downCount },
            ].map(({ label, value }, index, array) => (
              <React.Fragment key={label}>
                <div className={`relative group ${getColor(label)}`}>
                  {value}
                  <span className="absolute left-0 bottom-full mb-1 hidden group-hover:block bg-gray-700 text-white text-xs rounded px-2 py-1 shadow-md">
                    {label}
                  </span>
                </div>
                {index < array.length - 1 && (
                  <span className="text-gray-900 dark:text-white">|</span>
                )}
              </React.Fragment>
            ))}
          </div>
          <div className="text-l text-gray-900 dark:text-white transition-colors duration-200">Ratio Cond.</div>
        </div>
      </div>
    </div>
  );
}

// Add the following CSS to your global styles or a CSS module