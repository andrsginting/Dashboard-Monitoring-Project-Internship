import React, { useState, useEffect } from "react";
import SummaryCard from "./SummaryCard";
import { fetchData, API_ENDPOINTS } from "./data.js";
import { getGroupStatus, isValidStatus } from '../../../utils/systemStatusLogic';

export default function DashboardContentTop({ onFilterChange, activeFilter }) {
  const [totals, setTotals] = useState({
    total: 0,
    healthy: 0,
    warning: 0,
    problem: 0,
    down: 0
  });
  const userRole = localStorage.getItem('userRole');

  useEffect(() => {
    const fetchTotals = async () => {
      try {
        let groups = await fetchData(API_ENDPOINTS.listAllGroups);
        
        // Filter for IT DEV role
        if (userRole === 'itdev') {
          groups = groups.filter(group => group.groupName === 'wise-1090');
        }
        
        if (Array.isArray(groups)) {
          const counts = {
            total: groups.length,
            healthy: 0,
            warning: 0,
            problem: 0,
            down: 0
          };

          await Promise.all(groups.map(async (group) => {
            const members = await fetchData(API_ENDPOINTS.listGroupMembers, {
              groupName: group.groupName
            });

            if (!Array.isArray(members) || members.length === 0) return;

            const status = getGroupStatus(group.statusLabel, members);
            
            // Only count if it's a valid status (not unknown/unmanaged)
            if (isValidStatus(group.statusLabel)) {
              switch(status) {
                case 'down':
                  counts.down++;
                  break;
                case 'problem':
                  counts.problem++;
                  break;
                case 'warning':
                  counts.warning++;
                  break;
                case 'healthy':
                  counts.healthy++;
                  break;
              }
            }
          }));

          setTotals(counts);
        }
      } catch (error) {
        console.error('Error fetching totals:', error);
      }
    };

    fetchTotals();
    const polling = setInterval(fetchTotals, 30000);
    return () => clearInterval(polling);
  }, [userRole]);

  return (
    <div className="dashboard-content-top mb-8">
      <div className="condition-cards grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        <div 
          onClick={() => onFilterChange('all')} 
          className={`cursor-pointer transition-all ${activeFilter === 'all' ? 'scale-105 ring-2 ring-blue-500' : ''}`}
        >
          <SummaryCard title="Total Systems" count={totals.total} type="default" />
        </div>
        <div 
          onClick={() => onFilterChange('down')} 
          className={`cursor-pointer transition-all ${activeFilter === 'down' ? 'scale-105 ring-2 ring-purple-500' : ''}`}
        >
          <SummaryCard title="Down" count={totals.down} type="servicedown" />
        </div>
        <div 
          onClick={() => onFilterChange('problem')} 
          className={`cursor-pointer transition-all ${activeFilter === 'problem' ? 'scale-105 ring-2 ring-red-500' : ''}`}
        >
          <SummaryCard title="Problem" count={totals.problem} type="error" />
        </div>
        <div 
          onClick={() => onFilterChange('warning')} 
          className={`cursor-pointer transition-all ${activeFilter === 'warning' ? 'scale-105 ring-2 ring-yellow-500' : ''}`}
        >
          <SummaryCard title="Warning" count={totals.warning} type="warning" />
        </div>
        <div 
          onClick={() => onFilterChange('healthy')} 
          className={`cursor-pointer transition-all ${activeFilter === 'healthy' ? 'scale-105 ring-2 ring-green-500' : ''}`}
        >
          <SummaryCard title="Healthy" count={totals.healthy} type="success" />
        </div>
      </div>
    </div>
  );
}
