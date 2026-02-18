import React, { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Text } from "recharts";
import { fetchData, API_ENDPOINTS } from "../dashboardcontent/data";
import { getCurrentUserPermissions } from '../../../utils/permissionCheck';
import { useTheme } from 'next-themes';

const COLORS = ["#FF0000", "#FF4500", "#FF8C00", "#FFD700", "#FFFF00"];

export default function AlertCountChart() {
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const cardStyles = `
    bg-white dark:bg-gray-800 rounded-lg p-5 !inset-shadow-xs !shadow-md hover:shadow-lg transition-all duration-200 relative
    h-[420px] max-h-[500px]
  `;
  const { theme } = typeof useTheme === "function" ? useTheme() : { theme: "light" };

  useEffect(() => {
    const fetchAlertData = async () => {
      const userRole = localStorage.getItem('userRole');
      const permissions = getCurrentUserPermissions();

      setLoading(true);
      try {
        // Map: deviceName -> { count, details[] }
        const deviceCriticalMap = new Map();

        const processGroupData = async (groupName) => {
          const params = {
            reportID: 1,
            time: "Today",
            category: "Server",
            logicalGroup: groupName,
            isExcludeDays: "False",
            timeWindow: "8-20",
            isBusinessHour: "True",
            showType: 0,
            top: 1000,
            viewAs: "json"
          };

          const reportsData = await fetchData(API_ENDPOINTS.getReportsData, params);

          if (reportsData?.[0]?.graphDetails) {
            reportsData[0].graphDetails.forEach(event => {
              // Pastikan perhitungan benar: hanya event[3] === "Critical"
              if (event[3] === "Critical") {
                const deviceName = event[0];
                const detail = event[2];
                const timeStr = event[5];
                // Ambil jam:menit:detik dari timeStr
                let timeOnly = "";
                if (typeof timeStr === "string") {
                  const match = timeStr.match(/(\d{2}:\d{2}:\d{2})/);
                  timeOnly = match ? match[1] : "";
                }
                const detailWithTime = `[${timeOnly}] ${detail}`;
                if (!deviceCriticalMap.has(deviceName)) {
                  deviceCriticalMap.set(deviceName, { count: 1, details: [detailWithTime] });
                } else {
                  const prev = deviceCriticalMap.get(deviceName);
                  deviceCriticalMap.set(deviceName, {
                    count: prev.count + 1,
                    details: [...prev.details, detailWithTime]
                  });
                }
              }
            });
          }
        };

        if (userRole === 'admin' || permissions === 'all') {
          const groups = await fetchData(API_ENDPOINTS.listAllGroups);
          for (const group of groups) {
            await processGroupData(group.groupName);
          }
        } else if (Array.isArray(permissions) && permissions.length > 0) {
          for (const groupName of permissions) {
            await processGroupData(groupName);
          }
        }

        // Ambil top 5 device dengan critical terbanyak
        const chartData = Array.from(deviceCriticalMap.entries())
          .map(([name, obj]) => ({
            name,
            value: obj.count,
            details: obj.details
          }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5);

        setChartData(chartData);

      } catch (error) {
        console.error('Error fetching alerts:', error);
        setChartData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAlertData();
  }, []);

  const renderCustomLabel = (props) => {
    const { x, y, width, height, value } = props;
    return (
      <Text
        x={x + width - 5}
        y={y + height / 2}
        fill="black"
        fontSize={14}
        textAnchor="end"
        dominantBaseline="middle"
      >
        {value}
      </Text>
    );
  };

  // Tooltip kecil, font kecil, padding kecil, lebar kecil
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length && payload[0].payload) {
      const { name, value, details } = payload[0].payload;
      return (
        <div
          style={{
            background: theme === "dark" ? "#222" : "#fff",
            color: theme === "dark" ? "#fff" : "#222",
            borderRadius: 6,
            padding: "8px 10px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            minWidth: 180,
            maxWidth: 220,
            fontSize: 12,
            border: "none",
            lineHeight: 1.3
          }}
        >
          <div style={{ fontWeight: "bold", marginBottom: 4, fontSize: 13 }}>{name}</div>
          <div style={{ fontWeight: "bold", marginBottom: 6, fontSize: 12 }}>
            Count {value} Critical Events
          </div>
          <ul style={{ paddingLeft: 16, margin: 0 }}>
            {details.map((d, idx) => (
              <li key={idx} style={{ marginBottom: 2, fontSize: 11, wordBreak: "break-word" }}>
                - {d}
              </li>
            ))}
          </ul>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`${cardStyles} pb-6`}>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
        Top Rank Devices Problem (Today)
      </h2>
      <div className="h-[340px] pl-0 pr-0"> {/* tambahkan pr-2 dan gunakan pl-6 agar chart lebih ke kiri */}
        {loading ? (
          <p className="text-gray-500 dark:text-gray-400">Loading data...</p>
        ) : chartData.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <span className="text-gray-500 dark:text-gray-400 text-lg font-semibold">No data Found</span>
          </div>
        ) : (
          <div className="w-full h-full" style={{ marginLeft: '-24px' }}> {/* geser chart ke kiri */}
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                <XAxis
                  type="number"
                  tick={{ fill: "currentColor", fontSize: 12 }}
                  className="text-black dark:text-white"
                  label={{ value: 'Critical Events Count', position: 'bottom', fill: 'currentColor', fontSize: 13, offset: 10 }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={170}
                  tick={{ fill: "currentColor", fontSize: 13 }}
                  className="text-black dark:text-white"
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" label={renderCustomLabel} barSize={22}>
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}