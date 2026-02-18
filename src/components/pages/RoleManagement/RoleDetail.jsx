import React, { useState, useEffect } from 'react';
import { Trash2, Search, Save, Send, CheckSquare, Square, X } from 'lucide-react';

export default function RoleDetail({ role, availableGroups, onSave, onCancel, onDelete }) {
  const [roleName, setRoleName] = useState(role?.name || '');
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSelected, setShowSelected] = useState(false);

  const filteredGroups = availableGroups.filter(group => 
    group.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedGroups = showSelected
    ? filteredGroups.filter(group => selectedGroups.includes(group))
    : filteredGroups;

  useEffect(() => {
    // Handle initial permissions with error handling
    if (role?.permissions) {
      try {
        const perms = role.permissions === 'all' 
          ? availableGroups 
          : typeof role.permissions === 'string'
            ? JSON.parse(role.permissions)
            : Array.isArray(role.permissions)
              ? role.permissions
              : [];
        setSelectedGroups(perms);
      } catch (error) {
        console.error('Error parsing permissions:', error);
        setSelectedGroups([]);
      }
    } else {
      setSelectedGroups([]);
    }
    
    // Set role name
    setRoleName(role?.name || '');
  }, [role, availableGroups]);

  const handleGroupToggle = (group) => {
    setSelectedGroups(prev => 
      prev.includes(group)
        ? prev.filter(g => g !== group)
        : [...prev, group]
    );
  };

  const handleSelectAll = () => {
    setSelectedGroups(availableGroups);
  };

  const handleDeselectAll = () => {
    setSelectedGroups([]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      name: roleName,
      permissions: selectedGroups
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Fixed header - shorter padding */}
      <div className="flex-none p-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="w-2 h-6 bg-blue-600 rounded-sm"></span>
            {role.name ? (
              <>Edit Role: <span className="text-blue-600">{role.name}</span></>
            ) : (
              'Create New Role'
            )}
          </h2>
          
          {role.name && !role.is_system_role && (
            <button
              type="button"
              onClick={() => onDelete(role.name)}
              className="px-4 py-2 bg-red hover:bg-red-50 border border-red-500 !text-red-600 rounded-lg 
                transition-all duration-200 flex items-center gap-2 shadow-md hover:shadow-lg"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Role</span>
            </button>
          )}
        </div>
      </div>

      {/* Main content - No scroll */}
      <div className="flex-1 p-4">
        <div className="space-y-4">
          {/* Role Name Input - More compact */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Role Name
            </label>
            <input
              type="text"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              disabled={role.is_system_role || role.name}
              className="w-full px-3 py-1.5 !border border-gray-300 dark:border-gray-600 rounded-lg
                bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                focus:ring-2 focus:ring-blue-500 focus:border-transparent
                disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-gray-100 dark:disabled:bg-gray-800
                shadow-sm text-sm"
              placeholder="Enter role name"
              required
            />
          </div>

          {/* Search and Filter Controls - More compact */}
          <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3">
            <div className="flex gap-3 mb-3">
              <div className="flex-1 relative shadow-sm">
                <input
                  type="text"
                  placeholder=" 🔍 Search groups..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 !border border-gray-300 dark:border-gray-600 rounded-lg
                    bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                    focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowSelected(prev => !prev)}
                className={`px-4 py-2 rounded-lg border shadow-sm hover:shadow-md transition-all duration-200
                  ${showSelected 
                    ? 'bg-blue-100 border-blue-500 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
                  }`}
              >
                Selected ({selectedGroups.length})
              </button>
            </div>

            {/* Quick Actions */}
            <div className="flex justify-between">
              <button
                type="button"
                onClick={handleSelectAll}
                className="px-3 py-1 text-sm bg-blue-50 hover:bg-blue-100 text-blue-600 
                  rounded-md transition-colors dark:bg-blue-900/20 dark:text-blue-400 flex items-center gap-1"
              >
                <CheckSquare className="w-4 h-4" />
                Select All Groups
              </button>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="px-3 py-1 text-sm bg-red-50 hover:bg-red-100 text-red-600 
                  rounded-md transition-colors dark:bg-red-900/20 dark:text-red-400 flex items-center gap-1"
              >
                <Square className="w-4 h-4" />
                Clear Selection
              </button>
            </div>
          </div>

          {/* Group Permissions - Fixed height */}
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-gray-800 dark:text-gray-200 flex items-center">
              Group Permissions
              {showSelected && (
                <span className="ml-2 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs rounded-full">
                  Showing Selected Only
                </span>
              )}
            </h3>
            
            {/* Fixed height container */}
            <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-md">
              <div className="h-[280px] overflow-y-auto p-3 space-y-1.5">
                {sortedGroups.map(group => (
                  <label 
                    key={group} 
                    className={`flex items-center p-2 rounded-lg border transition-colors cursor-pointer text-sm
                      ${selectedGroups.includes(group) 
                        ? 'bg-blue-50 border-blue-300 dark:bg-blue-900/20 dark:border-blue-800' 
                        : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}
                      shadow-sm hover:shadow-md`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedGroups.includes(group)}
                      onChange={() => handleGroupToggle(group)}
                      className="w-5 h-5 rounded border-gray-300 text-blue-600 
                        focus:ring-blue-500 focus:ring-offset-0"
                    />
                    <span className="ml-3 text-sm text-gray-900 dark:text-gray-300">{group}</span>
                  </label>
                ))}
                
                {sortedGroups.length === 0 && (
                  <div className="text-center py-4 text-gray-500 dark:text-gray-400 text-sm">
                    {showSelected ? 'No groups selected' : 'No groups found'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed footer */}
      <div className="flex-none border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3">
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200
              dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600
              rounded-lg transition-all duration-200 shadow-sm hover:shadow-md
              flex items-center gap-2"
          >
            <X className=" text-red-500 w-4 h-4" />
            Cancel
          </button>
          {!role.is_system_role && (
            <button
              onClick={handleSubmit}
              className={`px-6 py-2 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg hover:-translate-y-0.5
                flex items-center gap-2 text-white
                ${role.name ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'}`}
            >
              <Save className="w-4 h-4 text-green-700 " />
              {role.name ? 'Save Changes' : 'Create Role'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}