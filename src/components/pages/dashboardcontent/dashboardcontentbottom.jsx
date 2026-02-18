import React, { useState, useEffect } from "react";
import SystemCard from "./SystemCard";
import { fetchData, API_ENDPOINTS } from "./data.js";
import { getGroupStatus, isValidStatus } from '../../../utils/systemStatusLogic';

// Add processMembers function
const processMembers = (members) => {
  if (!Array.isArray(members)) return {};
  
  return members.reduce((acc, member) => {
    const status = member.statusStr;
    if (!acc[status]) {
      acc[status] = [];
    }
    acc[status].push(member.displayname);
    return acc;
  }, {});
};

export default function DashboardContentBottom({ filter = 'all' }) {
  const [systems, setSystems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const userRole = localStorage.getItem('userRole');

    const fetchSystems = async () => {
      try {
        let groups = await fetchData(API_ENDPOINTS.listAllGroups);
        
        // Filter for IT DEV role
        if (userRole === 'itdev') {
          groups = groups.filter(group => group.groupName === 'wise-1090');
        }

        // Process groups in batches of 5
        const batchSize = 5;
        const systemsData = [];
        
        for (let i = 0; i < groups.length; i += batchSize) {
          const batch = groups.slice(i, i + batchSize);
          const batchPromises = batch.map(async (group) => {
            try {
              const members = await fetchData(API_ENDPOINTS.listGroupMembers, {
                groupName: group.groupName
              });
              
              return {
                name: group.groupDisplayName || group.groupName,
                members,
                membersByStatus: processMembers(members),
                status: group.statusLabel || 'Unknown'
              };
            } catch (error) {
              console.error(`Error fetching members for ${group.groupName}:`, error);
              return null;
            }
          });
          
          const batchResults = await Promise.all(batchPromises);
          systemsData.push(...batchResults.filter(Boolean));
          
          // Small delay between batches
          if (i + batchSize < groups.length) {
            await new Promise(resolve => setTimeout(resolve, 500));
          }
        }

        if (isMounted) {
          setSystems(systemsData);
          setLoading(false);
          setError(null);
        }

      } catch (error) {
        console.error('Error fetching systems:', error);
        if (isMounted) {
          setError(error.message);
          setLoading(false);
        }
      }
    };

    fetchSystems();
  }, []);

  const isDBDevice = (deviceName) => {
    return deviceName?.toLowerCase().includes('db');
  };

  const getSeverityScore = (system) => {
    if (!system.members || system.members.length === 0) return -1;

    const members = system.members || [];
    
    // Check for down conditions first
    const hasDBDown = members.some(device => 
      isDBDevice(device.name) && device.statusStr === 'Service Down'
    );

    const allDevicesDown = members.length === 1 ? 
      members[0].statusStr === 'Service Down' : 
      members.every(device => device.statusStr === 'Service Down');

    // Highest priority: Down status
    if (hasDBDown || allDevicesDown) {
      return 5;
    }

    // Next priority: Problem/Critical
    if (members.some(m => 
      m.statusStr === 'Critical' || 
      (m.statusStr === 'Service Down' && !isDBDevice(m.name))
    )) {
      return 4;
    }

    // Warning priority
    if (members.some(m => ['Attention', 'Trouble'].includes(m.statusStr))) {
      return 3;
    }

    // Healthy priority
    if (members.some(m => m.statusStr === 'Clear')) {
      return 2;
    }

    return 1; // Unknown/Unmanaged - lowest priority
  };

  const filterAndSortSystems = (systems) => {
    const filteredSystems = systems.filter(system => {
      if (filter === 'all') return true;
      
      // Don't include unmanaged/unknown in any filtered view except 'all'
      if (!isValidStatus(system.status)) return false;
      
      const status = getGroupStatus(system.status, system.members);
      
      switch (filter) {
        case 'down':
          return status === 'down';
        case 'problem':
          return status === 'problem';
        case 'warning':
          return status === 'warning';
        case 'healthy':
          return status === 'healthy';
        default:
          return true;
      }
    });

    // Sort filtered systems by severity
    return filteredSystems.sort((a, b) => {
      const statusA = getGroupStatus(a.status, a.members);
      const statusB = getGroupStatus(b.status, b.members);
      
      const severityMap = { 
        down: 5, 
        problem: 4, 
        warning: 3, 
        healthy: 2, 
        unknown: 1 
      };
      
      if (severityMap[statusB] !== severityMap[statusA]) {
        return severityMap[statusB] - severityMap[statusA];
      }
      
      return a.name.localeCompare(b.name);
    });
  };

  const filteredAndSortedSystems = filterAndSortSystems(systems);

  return (
    <div className="system-grid grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 mt-8">
      {error && (
        <div className="col-span-full text-red-500 text-center py-4">
          Error: {error}
        </div>
      )}
      
      {loading ? (
        <div className="col-span-full text-center py-4">
          Loading systems...
        </div>
      ) : filteredAndSortedSystems.length === 0 ? (
        <div className="col-span-full text-center text-gray-500 py-4">
          {filter === 'all' 
            ? 'No systems found'
            : `No systems currently have ${filter} status`}
        </div>
      ) : (
        filteredAndSortedSystems.map((system) => (
          <SystemCard 
            key={system.name} 
            {...system}
          />
        ))
      )}
    </div>
  );
}