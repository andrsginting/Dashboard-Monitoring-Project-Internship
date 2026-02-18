import React, { useState, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { API_ENDPOINTS, fetchData } from "../dashboardcontent/data";
import { Info } from "lucide-react";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import isBetween from "dayjs/plugin/isBetween";
import { getCurrentUserPermissions as getPermissions } from '../../../utils/permissionCheck';

dayjs.extend(customParseFormat);
dayjs.extend(isBetween);

export default function ProblemCountChart({ handleShowProblemDetail, userRole }) {
  const [selectedDate, setSelectedDate] = useState("Last 1 Hour");
  const [groupData, setGroupData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [currentGroupIndex, setCurrentGroupIndex] = useState(0);
  const [selectedCriteria, setSelectedCriteria] = useState("All");

  const cardStyles = "bg-white dark:bg-gray-800 rounded-lg p-6 !inset-shadow-xs !shadow-md hover:shadow-lg transition-all duration-200 relative";

  const criteriaOptions = [
    { value: "All", label: "All Criteria" },
    { value: "Service Down", label: "Service Down" },
    { value: "Critical", label: "Critical" },
    { value: "Trouble", label: "Trouble" },
    { value: "Attention", label: "Attention" }
  ];

  // Define filter function
  const filterEventsByCriteria = (events, criteria) => {
    // Filter out Clear status for all criteria except when explicitly selected
    const problemEvents = events.filter(event => event[3] !== 'Clear');

    if (criteria === "All") {
      // For "All", return all problem events (excluding Clear)
      return problemEvents;
    }
    
    // For specific criteria, filter by that criteria
    return events.filter(event => event[3] === criteria);
  };

  // Define processEventsData function
  const processEventsData = (groupEvents) => {
    const filteredEvents = filterEventsByCriteria(groupEvents, selectedCriteria);
    let formattedData = [];
    const now = dayjs();

    if (selectedDate === "Today") {
      // Get current hour plus 1 to include partial current hour
      const startOfDay = now.startOf('day');
      const currentHour = now.hour();
      
      // Create array for all hours up to current hour (inclusive)
      for (let i = 0; i <= currentHour; i++) {
        const timeSlot = startOfDay.add(i, 'hour');
        const nextSlot = timeSlot.add(1, 'hour');
        
        // Count events in this hour's time slot
        const count = filteredEvents.filter(event => {
          const eventTime = dayjs(event[5], "D MMM YYYY hh:mm:ss A");
          // Include events up to current minute in current hour
          if (i === currentHour) {
            return eventTime.isAfter(timeSlot) && eventTime.isBefore(now);
          }
          return eventTime.isAfter(timeSlot) && eventTime.isBefore(nextSlot);
        }).length;

        formattedData.push({
          date: timeSlot.format("HH:mm"),
          issues: count
        });
      }
    } else if (selectedDate === "Last 12 Hour") {
      for (let i = 0; i < 12; i++) {
        const timeSlot = now.subtract(i, "hour").startOf("hour");
        const count = filteredEvents.filter(event =>
          dayjs(event[5], "D MMM YYYY hh:mm:ss A").startOf("hour").isSame(timeSlot)
        ).length;
        formattedData.unshift({ 
          date: timeSlot.format("hh:mm A"), 
          issues: count 
        });
      }
    } else if (selectedDate === "Last 6 Hour") {
      for (let i = 0; i < 12; i++) {
        const timeSlot = now.subtract(i * 30, "minute").startOf("minute").format("hh:mm A");
        const count = filteredEvents.filter(event =>
          dayjs(event[5], "D MMM YYYY hh:mm:ss A").isBetween(now.subtract((i + 1) * 30, "minute"), now.subtract(i * 30, "minute"))
        ).length;
        formattedData.unshift({ date: timeSlot, issues: count });
      }
    } else if (selectedDate === "Last 3 Hour") {
      for (let i = 0; i < 12; i++) {
        const timeSlot = now.subtract(i * 15, "minute").startOf("minute").format("hh:mm A");
        const count = filteredEvents.filter(event =>
          dayjs(event[5], "D MMM YYYY hh:mm:ss A").isBetween(now.subtract((i + 1) * 15, "minute"), now.subtract(i * 15, "minute"))
        ).length;
        formattedData.unshift({ date: timeSlot, issues: count });
      }
    } else if (selectedDate === "Last 1 Hour") {
      for (let i = 0; i < 12; i++) {
        const timeSlot = now.subtract(i * 5, "minute").startOf("minute").format("hh:mm A");
        const count = filteredEvents.filter(event =>
          dayjs(event[5], "D MMM YYYY hh:mm:ss A").isBetween(now.subtract((i + 1) * 5, "minute"), now.subtract(i * 5, "minute"))
        ).length;
        formattedData.unshift({ date: timeSlot, issues: count });
      }
    } else if (selectedDate === "Daily") {
      formattedData = Array.from({ length: 10 }, (_, i) => {
        const daySlot = now.subtract(i, "day").format("DD/MM/YYYY");
        const count = filteredEvents.filter(event =>
          dayjs(event[5], "D MMM YYYY hh:mm:ss A").format("DD/MM/YYYY") === daySlot
        ).length;
        return { date: daySlot, issues: count };
      }).reverse();
    } else if (selectedDate === "Weekly") {
      formattedData = Array.from({ length: 4 }, (_, i) => {
        const startOfWeek = now.subtract(i * 7, "day").startOf("week").format("DD/MM/YYYY");
        const endOfWeek = dayjs(startOfWeek, "DD/MM/YYYY").add(6, "day").format("DD/MM/YYYY");
        const count = filteredEvents.filter(event => {
          const eventDate = dayjs(event[5], "D MMM YYYY hh:mm:ss A");
          return eventDate.isAfter(dayjs(startOfWeek, "DD/MM/YYYY").startOf("day")) &&
                 eventDate.isBefore(dayjs(endOfWeek, "DD/MM/YYYY").endOf("day"));
        }).length;
        return { date: `${startOfWeek} - ${endOfWeek}`, issues: count };
      }).reverse();
    }

    // Add console log untuk debugging

    setFilteredData(formattedData);
  };

  // Define processChartData function
  const processChartData = async () => {
    if (!groupData.length) return;

    const currentGroup = groupData[currentGroupIndex];
    const permissions = getPermissions();

    if (!currentGroup) return;

    const period = selectedDate === "Today" ? "Today" : "thismonth";
    
    try {
      // Jika "All Groups" dipilih dan bukan admin/user
      if (currentGroup.groupName === "All" && userRole !== 'admin' && permissions !== 'all') {
        let allEvents = [];
        
        // Ambil data hanya untuk groups yang diizinkan
        for (const groupName of permissions) {
          const groupData = await fetchData(API_ENDPOINTS.getReportsData, {
            reportID: 1,
            time: period,
            category: "Server",
            logicalGroup: groupName,
            isExcludeDays: false,
            isBusinessHour: false,
            showType: 0,
            top: 1000,
            viewAs: "json"
          });

          if (groupData?.[0]?.graphDetails) {
            allEvents.push(...groupData[0].graphDetails);
          }
        }

        // Proses data gabungan
        processEventsData(allEvents);
      } else {
        // Existing logic for single group or admin/user
        const params = {
          reportID: 1,
          time: period,
          category: "Server",
          logicalGroup: currentGroup.groupName,
          isExcludeDays: false,
          isBusinessHour: false,
          showType: 0,
          top: 1000,
          viewAs: "json"
        };

        const reportsData = await fetchData(API_ENDPOINTS.getReportsData, params);
        if (reportsData?.[0]?.graphDetails) {
          processEventsData(reportsData[0].graphDetails);
        }
      }
    } catch (error) {
      console.error("Error fetching reports data:", error);
    }
  };

  // Fetch groups on mount
  useEffect(() => {
    const fetchDataAsync = async () => {
      const permissions = getPermissions();

      try {
        let groups = await fetchData(API_ENDPOINTS.listAllGroups);
        
        // Filter groups based on permissions
        if (userRole !== 'admin' && permissions !== 'all') {
          groups = groups.filter(group => 
            Array.isArray(permissions) && permissions.includes(group.groupName)
          );
        }

        setGroupData([
          ...(groups.length > 1 ? [{ groupDisplayName: "All Groups", groupName: "All" }] : []),
          ...groups
        ]);
      } catch (error) {
        console.error("Error fetching groups:", error);
      }
    };

    fetchDataAsync();
  }, [userRole]);

  // Process chart data when dependencies change
  useEffect(() => {
    if (groupData.length > 0) {
      processChartData();
    }
  }, [selectedDate, currentGroupIndex, groupData, selectedCriteria]);

  const handleGroupChange = (e) => {
    const groupIndex = groupData.findIndex(group => group.groupDisplayName === e.target.value);
    setCurrentGroupIndex(groupIndex);
  };

  // Hide group selector for IT DEV role
  const renderGroupSelector = () => {
    if (userRole === 'itdev') return null;

    return (
      <div className="relative group">
        <select 
          value={groupData[currentGroupIndex]?.groupDisplayName || ""} 
          onChange={handleGroupChange} 
          className="bg-transparent text-gray-900 dark:text-white font-bold text-lg border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1"
        >
          {groupData.map((group, index) => (
            <option key={index} value={group.groupDisplayName}>
              {group.groupDisplayName}
            </option>
          ))}
        </select>
        <span className="absolute left-1/2 transform -translate-x-1/2 bottom-full mb-1 hidden group-hover:block bg-gray-700 text-white text-xs rounded px-2 py-1 shadow-md">
          Choose Group
        </span>
      </div>
    );
  };

  return (
    <div className={cardStyles}>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">System Issue Count</h2>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className="relative group">
            <select 
              value={selectedDate} 
              onChange={(e) => setSelectedDate(e.target.value)} 
              className="bg-transparent text-gray-900 dark:text-white font-bold text-lg border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1"
            >
              <option value="Last 1 Hour">Last 1 Hour</option>
              <option value="Last 3 Hour">Last 3 Hour</option>
              <option value="Last 6 Hour">Last 6 Hour</option>
              <option value="Last 12 Hour">Last 12 Hour</option>
              <option value="Today">Today</option>
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
            </select>
            <span className="absolute left-1/2 transform -translate-x-1/2 bottom-full mb-1 hidden group-hover:block bg-gray-700 text-white text-xs rounded px-2 py-1 shadow-md">
              Choose Period
            </span>
          </div>
          {renderGroupSelector()}
          <div className="relative group">
            <select 
              value={selectedCriteria} 
              onChange={(e) => {
                setSelectedCriteria(e.target.value);
                processChartData(); // Immediate refresh when criteria changes
              }} 
              className="bg-transparent text-gray-900 dark:text-white font-bold text-lg border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1"
            >
              {criteriaOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <span className="absolute left-1/2 transform -translate-x-1/2 bottom-full mb-1 hidden group-hover:block bg-gray-700 text-white text-xs rounded px-2 py-1 shadow-md">
              Choose Criteria
            </span>
          </div>
        </div>
        {groupData.length > 0 && (
          <div className="relative group">
            <button 
              onClick={() => handleShowProblemDetail(
                true, 
                groupData[currentGroupIndex].groupName, 
                selectedDate,
                selectedCriteria
              )}
              className="p-2"
            >
              <Info className="w-5 h-5 text-orange-500" />
            </button>
            <span className="absolute left-1/2 transform -translate-x-1/2 bottom-full mb-1 hidden group-hover:block bg-gray-700 text-white text-xs rounded px-2 py-1 shadow-md">
              See Detail Issues
            </span>
          </div>
        )}
      </div>
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">{groupData[currentGroupIndex]?.groupDisplayName || "No Data Available"}</h2>
      <div className="h-[400px]"> {/* Increased height */}
        <ResponsiveContainer>
          <LineChart data={filteredData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis domain={[0, dataMax => (dataMax ? dataMax + 5 : 10)]} /> {/* Added extra space */}
            <Tooltip 
            contentStyle={{
              backgroundColor: "rgba(0, 0, 0, 0.75)", // Warna background semi-transparan
              borderRadius: "8px",
              border: "none",
              color: "white", // Default untuk dark mode
            }}
            wrapperStyle={{
              color: "black",
            }}
            formatter={(value, name, props) => (
              <span className="text-white">{`${value} Issues`}</span>
            )}
          />
            <Line type="monotone" dataKey="issues" stroke="#ff7300" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Add indicator for current filter */}
      {selectedCriteria !== "All" && (
        <div className="mb-2 text-sm text-gray-500 dark:text-gray-400">
          Showing issues with criteria: {selectedCriteria}
        </div>
      )}
    </div>
  );
}