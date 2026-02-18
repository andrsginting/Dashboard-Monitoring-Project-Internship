import React, { useState, useEffect } from 'react';
import { ArrowLeft, Search, Plus, Users, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Headbar from '../headbar/headbar';
import Navbar from '../navbar/navbar';
import { roleService } from '../../../services/roleService';
import RoleDetail from './RoleDetail';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

export default function RoleManagement() {
  const [roles, setRoles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState(null);
  const [availableGroups, setAvailableGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch roles
        const rolesResponse = await fetch(`${BACKEND_URL}/api/db/roles`);
        if (!rolesResponse.ok) throw new Error(`HTTP error! status: ${rolesResponse.status}`);
        const rolesData = await rolesResponse.json();
        
        // Fetch groups from OpManager API
        const groupsResponse = await fetch('/api/json/admin/listAllLogicalGroups');
        if (!groupsResponse.ok) throw new Error(`Groups API error! status: ${groupsResponse.status}`);
        const groupsData = await groupsResponse.json();
        
        setRoles(rolesData.roles || []);
        setAvailableGroups(groupsData.map(group => group.groupName) || []);
        
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter roles based on search query
  const filteredRoles = roles.filter(role => 
    role?.name?.toLowerCase().includes(searchQuery?.toLowerCase() || '') || false
  );

  const handleSaveRole = async (roleData) => {
    try {
      if (roleData.name && roles.find(r => r.name === roleData.name)) {
        // Update existing role
        await roleService.updateRole(roleData.name, roleData.permissions);
      } else {
        // Create new role
        await roleService.createRole(roleData.name, roleData.permissions);
      }
      
      // Refresh roles list after save
      const rolesResponse = await fetch(`${BACKEND_URL}/api/db/roles`);
      const rolesData = await rolesResponse.json();
      if (rolesData.success) {
        setRoles(rolesData.roles);
      }
      setSelectedRole(null);
    } catch (error) {
      console.error('Error saving role:', error);
      alert(error.message || 'Failed to save role');
    }
  };

  const handleDeleteRole = async (roleName) => {
    if (roleName === 'admin') {
      alert('Cannot delete admin role');
      return;
    }
    
    if (window.confirm(`Are you sure you want to delete the role "${roleName}"?`)) {
      try {
        await roleService.deleteRole(roleName);
        
        // Refresh roles list after delete
        const rolesResponse = await fetch(`${BACKEND_URL}/api/db/roles`);
        const rolesData = await rolesResponse.json();
        if (rolesData.success) {
          setRoles(rolesData.roles);
        }
        
        if (selectedRole?.name === roleName) {
          setSelectedRole(null);
        }
      } catch (error) {
        console.error('Error deleting role:', error);
        alert(error.message || 'Failed to delete role');
      }
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-[#121212]">
      <Headbar />
      {/* Main content area - Scrollable on mobile only */}
      <div className="flex-1 p-4 lg:p-6 sm:ml-[125px] md:overflow-hidden overflow-y-auto">
        {/* Header section */}
        <div className="flex items-center gap-4 mb-6">
          <button 
            onClick={() => navigate('/user-management')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-300" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
            <Shield className="w-7 h-7 mr-2 text-blue-600" />
            Role Management
          </h1>
        </div>

        {/* Main grid container - Modified for better responsiveness */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 h-[calc(100vh-180px)] lg:h-[calc(100vh-220px)] lg:overflow-hidden">
          {/* Left panel - Role list with independent scroll */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 
            border border-gray-200/50 dark:border-gray-700/50 flex
             flex-col
                       !shadow-[0_4px_12px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]
                       !inset-shadow-xs
                       !drop-shadow-md
            h-[600px] lg:h-full overflow-hidden">
            {/* Fixed header section */}
            <div className="p-4 lg:p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center">
                  <Users className="w-5 h-5 mr-2 text-blue-600" />
                  Roles
                </h2>
                <button 
                  onClick={() => setSelectedRole({ name: '', permissions: [] })}
                  className="flex items-center gap-2 px-4 py-2 !bg-gray-20 !text-green-600 rounded-lg hover:bg-green-700 transition-colors shadow-md hover:shadow-lg"
                >
                  <Plus className="w-4 h-4" />
                  Create Role
                </button>
              </div>
              {/* Search box */}
              <div className="relative">
                <input
                  type="text"
                  placeholder=" 🔍 Search roles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 
                    text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent
                    transition-shadow duration-200 shadow-sm hover:shadow-md"
                />
              </div>
            </div>

            {/* Scrollable role list */}
            <div className="flex-1 overflow-y-auto p-4 lg:p-6">
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">Role Name</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700 dark:text-gray-300">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {loading ? (
                      <tr>
                        <td colSpan="2" className="text-center py-4">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                        </td>
                      </tr>
                    ) : filteredRoles.length === 0 ? (
                      <tr>
                        <td colSpan="2" className="text-center py-4 text-gray-500 dark:text-gray-400">
                          No roles found
                        </td>
                      </tr>
                    ) : (
                      filteredRoles.map(role => (
                        <tr 
                          key={role.name}
                          onClick={() => setSelectedRole(role)}
                          className={`cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50
                            ${selectedRole?.name === role.name ? 'bg-blue-50 dark:bg-blue-900/30' : ''}
                          `}
                        >
                          <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                            {role.name}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {role.is_system_role && (
                              <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full">
                                System Role
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right panel - Role details */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 
            border border-gray-200/50 dark:border-gray-700/50
                      !shadow-[0_4px_12px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]
                      !inset-shadow-xs
                      !drop-shadow-md
            h-[600px] lg:h-full overflow-hidden">
            {selectedRole ? (
              <div className="h-full overflow-y-auto">
                <RoleDetail 
                  role={selectedRole} 
                  availableGroups={availableGroups}
                  onSave={handleSaveRole}
                  onCancel={() => setSelectedRole(null)}
                  onDelete={handleDeleteRole}
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400 space-y-4">
                <Shield className="w-16 h-16 text-blue-200 dark:text-blue-900" />
                <p className="text-lg">Select a role or create a new one</p>
                <p className="text-sm text-center max-w-md">
                  Roles determine which groups a user can access in the dashboard
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      <Navbar />
    </div>
  );
}