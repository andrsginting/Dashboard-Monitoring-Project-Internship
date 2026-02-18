import React, { useEffect, useState } from "react";
import { fetchData, API_ENDPOINTS } from "../dashboardcontent/data";
import { BarChart, Bar, Legend, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function SystemConditionChart({ userRole }) {
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const cardStyles = "bg-white dark:bg-gray-800 rounded-lg p-4 !inset-shadow-xs !shadow-md hover:shadow-lg transition-all duration-200 relative";

  useEffect(() => {
    const fetchSystemData = async () => {
      try {
        let groups = await fetchData(API_ENDPOINTS.listAllGroups);
        
        // Filter for IT DEV role - only show wise-1090
        if (userRole === 'itdev') {
          groups = groups.filter(group => group.groupName === 'wise-1090');
        }
        
        if (Array.isArray(groups)) {
          const processedData = await Promise.all(groups.map(async (group) => {
            const members = await fetchData(API_ENDPOINTS.listGroupMembers, {
              groupName: group.groupName
            });

            if (!Array.isArray(members)) return null;

            const counts = { healthy: 0, warning: 0, problem: 0, down: 0 };
            
            members.forEach(member => {
              const status = member.statusStr;
              if (status === 'Clear') counts.healthy++;
              else if (status === 'Attention' || status === 'Trouble') counts.warning++;
              else if (status === 'Critical') counts.problem++;
              else if (status === 'Service Down') counts.down++;
            });

            return {
              name: group.groupDisplayName,
              healthy: counts.healthy,
              warning: counts.warning,
              problem: counts.problem,
              down: counts.down
            };
          }));

          setChartData(processedData.filter(Boolean));
        }
      } catch (error) {
        console.error("Error fetching system data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSystemData();
  }, [userRole]);

  if (loading) return <div className="text-center p-4 text-black dark:text-white">Loading chart...</div>;

  return (
    <div className={cardStyles}>
      <div className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="text-2xl text-gray-900 dark:text-white mb-4">System Condition Chart</div>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart
            layout="vertical"
            data={chartData}
            margin={{ top: 20, right: 20, left: -20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.2} />
            <XAxis type="number" tick={{ fill: "currentColor" }} className="text-black dark:text-white" />
            <YAxis type="category" dataKey="name" width={160} tick={{ fill: "currentColor" }} className="text-black dark:text-white" interval={0} />
            <Tooltip contentStyle={{ backgroundColor: "#fff", color: "#000" }} wrapperStyle={{ backgroundColor: "#374151", color: "#fff" }} />
            <Legend wrapperStyle={{ color: "#000" }} className="dark:text-white" />
            <Bar dataKey="healthy" fill="#4CAF50" stackId="a" />
            <Bar dataKey="warning" fill="#FFC107" stackId="a" />
            <Bar dataKey="problem" fill="#F44336" stackId="a" />
            <Bar dataKey="down" fill="#A28BFE" stackId="a" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}