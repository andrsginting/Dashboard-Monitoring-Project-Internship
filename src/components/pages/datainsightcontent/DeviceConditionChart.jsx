import React, { useState, useEffect } from "react";
import { PieChart, Pie, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { fetchData, API_ENDPOINTS } from "../dashboardcontent/data";
import { getCurrentUserPermissions as getPermissions } from '../../../utils/permissionCheck';

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#A28BFE"];

export default function DeviceConditionChart({ userRole }) {
  const [selectedMetric, setSelectedMetric] = useState("cpu");
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const cardStyles = `
    bg-white dark:bg-gray-800 rounded-lg p-6 !inset-shadow-xs !shadow-md hover:shadow-lg transition-all duration-200 relative
  `;

  const fetchDeviceMetrics = async (deviceName) => {
    const monitors = await fetchData(API_ENDPOINTS.getDeviceMonitors, { name: deviceName });
    return {
      cpu: monitors?.performanceMonitors?.monitors?.find(m => 
        m.policyName === 'Win-CPUUtilization'
      )?.data?.[0]?.value || 0,
      memory: monitors?.performanceMonitors?.monitors?.find(m => 
        m.policyName === 'Win-MemoryUtilization'
      )?.data?.[0]?.value || 0,
      disk: monitors?.performanceMonitors?.monitors?.find(m => 
        m.policyName === 'DiskUtilization'
      )?.data?.[0]?.value || 0
    };
  };

  useEffect(() => {
    const fetchChartData = async () => {
      const userRole = localStorage.getItem('userRole');
      const permissions = getPermissions();

      if (userRole === 'admin' || permissions === 'all') {
        setLoading(true);
        try {
          let endpoint, widgetID;
          if (selectedMetric === "cpu") {
            endpoint = API_ENDPOINTS.getAvgCPU;
            widgetID = "627";
          } else if (selectedMetric === "memory") {
            endpoint = API_ENDPOINTS.getAvgMemory;
            widgetID = "628";
          } else if (selectedMetric === "disk") {
            endpoint = API_ENDPOINTS.getAvgDisk;
            widgetID = "630";
          }

          const data = await fetchData(endpoint, { widgetID });
          

          
          // Pastikan data yang diambil adalah WidgetData
          const widgetData = data[widgetID].WidgetData || [];
          
          // Ambil 5 data tertinggi
          const top5Data = widgetData.sort((a, b) => Number(b.value) - Number(a.value)).slice(0, 5);
          
     
          
          // Ubah data agar sesuai dengan format pie chart
          const formattedData = top5Data.map((item, index) => ({
            name: item.displayName,
            value: Number(item.value),
            color: COLORS[index % COLORS.length]
          }));

          setChartData(formattedData);
        } catch (error) {
          console.error("Error fetching data:", error);
        }
        setLoading(false);
      } else {
        // Use permissionCheck filtered data
        setLoading(true);
        try {
          const deviceMetrics = new Map();
          
          // Fetch data for each allowed group
          for (const groupName of permissions) {
            const members = await fetchData(API_ENDPOINTS.listGroupMembers, { groupName });
            if (Array.isArray(members)) {
              for (const device of members) {
                const metrics = await fetchDeviceMetrics(device.name);
                deviceMetrics.set(device.displayname, {
                  name: device.displayname,
                  ...metrics
                });
              }
            }
          }

          // Sort and get top 5 based on selected metric
          const sortedDevices = Array.from(deviceMetrics.values())
            .sort((a, b) => b[selectedMetric] - a[selectedMetric])
            .slice(0, 5);

          setChartData(sortedDevices.map(d => ({
            name: d.name,
            value: d[selectedMetric],
            color: COLORS[Math.floor(Math.random() * COLORS.length)]
          })));
        } catch (error) {
          console.error("Error fetching data:", error);
        }
        setLoading(false);
      }
    };

    fetchChartData();
  }, [selectedMetric]);

  return (
    <div className={cardStyles}>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
        Top 5 Device {selectedMetric === "cpu" ? "Average CPU Utilization" : selectedMetric === "memory" ? "Average Memory Utilization" : "Disk Usage Utilization"}
      </h2>
      <div className="mb-4 relative group">
        <select
          className="p-2 border rounded dark:bg-gray-700 dark:text-white"
          value={selectedMetric}
          onChange={(e) => setSelectedMetric(e.target.value)}
        >
          <option value="cpu">CPU Utilization</option>
          <option value="memory">Memory Utilization</option>
          <option value="disk">Disk Usage Utilization</option>
        </select>
        <span className="absolute left-1/2 transform -translate-x-1/2 bottom-full mb-1 hidden group-hover:block bg-gray-700 text-white text-xs rounded px-2 py-1 shadow-md">
          Choose Widget
        </span>
      </div>
      <div className="h-[260px]">
        {loading ? (
          <p className="text-gray-500 dark:text-gray-400">Loading data...</p>
        ) : (
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={70}
                label={({ name, value }) => `${name} (${value})`}
                labelStyle={{ fontSize: "6px" }}
              >
                {chartData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name) => [value, name]} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
