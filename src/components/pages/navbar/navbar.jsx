import React, { useState } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { resetTutorial } from '../../../components/Tutorial';
import { useAuth } from '../../../contexts/AuthContext';
import { LayoutDashboard, BarChart2, Activity, Settings, Info  } from 'lucide-react';

const Navbar = ({ isMobileMenuOpen, onCloseMobileMenu }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleMouseEnter = () => setIsExpanded(true);
  const handleMouseLeave = () => {
    setIsExpanded(false);
    setShowSettings(false);
  };

  const handleNavigate = (path) => {
    navigate(path);
    onCloseMobileMenu?.();
    setShowSettings(false);
  };

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to logout?')) {
      await logout();
    }
  };

  const userRole = localStorage.getItem('userRole');
  const isAdmin = userRole === 'admin';

  const navItems = [
    {
      path: '/dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
      label: 'Dashboard'
    },
    {
      path: '/data-insight',
      icon: <BarChart2 className="w-5 h-5" />,
      label: 'Data Insight'
    },
    // Only show SystemStat for admin
    ...(isAdmin ? [
      {
        path: '/systemstat',
        icon: <Activity className="w-5 h-5" />,
        label: 'System Stats'
      }
    ] : []),
    {
      path: '/user-management',
      icon: <Settings className="w-5 h-5" />,
      label: 'Settings'
    }
  ];

  const navItemClass = `w-[85px] h-[85px] relative flex items-center cursor-pointer`;
  const iconClass = `material-symbols-outlined absolute left-[25px] top-[22px] !text-[43px]
    text-black dark:text-white transition-colors z-10 duration-200 transition-all ease-in-out`;
  const bgClass = `h-[71px] w-[71px] absolute left-[12px] top-[7px]
    bg-[#93a8dc]/50 dark:bg-gray/30 rounded-[15.18px] shadow-md
    border border-[#5882c1]/50 dark:border-white/50 transition-all duration-700 ease-in-out`;
  const textClass = `ml-[85px] text-black dark:text-white transition-colors duration-200 z-10 transition-all ease-in-out`;

  return (
    <>
      {/* Desktop Navbar */}
      <div
        className="navbar-highlight fixed top-[18px] left-[34px] h-[82%] bg-[#93a8dc]/25 dark:bg-gray-800/70
          border-2 border-[#5882c1] dark:border-white !backdrop-blur-sm rounded-[19px]
          transition-all duration-700 ease-in-out z-[10001] pointer-events-none"
        style={{
          marginTop: '110px',
          width: isExpanded ? '250px' : '95px',
          boxShadow: isExpanded ? '0 0 0 4px #2563eb80' : 'none', // blue highlight when expanded
          outline: isExpanded ? '2px solid #2563eb' : 'none',
          outlineOffset: isExpanded ? '2px' : '0',
          display: 'none' // default hidden, will be shown by tutorial
        }}
        id="navbar-highlight"
      />
      <div className="navbar hidden sm:block"
           onMouseEnter={handleMouseEnter}
           onMouseLeave={handleMouseLeave}>
        <div className="navbar-inner fixed top-[18px] left-[34px] h-[82%] bg-[#93a8dc]/25 dark:bg-gray-800/70
          border-2 border-[#5882c1] dark:border-white !backdrop-blur-sm rounded-[19px]
          transition-all duration-700 ease-in-out"
          style={{ marginTop: '110px', width: isExpanded ? '250px' : '95px', zIndex: isExpanded ? 50 : 10 }}>
          <div className="relative w-full h-full flex flex-col gap-4 pt-4">
            {/* Dashboard Button */}
            <div onClick={() => handleNavigate('/dashboard')} className={navItemClass}>
              <span className={iconClass}>dataset</span>
              <div className={`${bgClass} ${isExpanded ? 'w-[175px]' : 'w-[71px]'}`}></div>
              {isExpanded && <span className={textClass}>Dashboard</span>}
            </div>

            {/* Data Insight Button */}
            <div onClick={() => handleNavigate('/datainsight')} className={navItemClass}>
              <span className={iconClass}>monitoring</span>
              <div className={`${bgClass} ${isExpanded ? 'w-[175px]' : 'w-[71px]'}`}></div>
              {isExpanded && <span className={textClass}>Data Insight</span>}
            </div>

            {/* System Stats Button (Admin only) */}
            {isAdmin && (
              <div onClick={() => handleNavigate('/systemstat')} className={navItemClass}>
                <span className={iconClass}>Info</span>
                <div className={`${bgClass} ${isExpanded ? 'w-[175px]' : 'w-[71px]'}`}></div>
                {isExpanded && <span className={textClass}>System Stats</span>}
              </div>
            )}

            {/* Settings Button with Dropdown */}
            <div className="relative">
              <div 
                onClick={() => setShowSettings(!showSettings)} 
                className={navItemClass}
              >
                <span className={iconClass}>settings</span>
                <div className={`${bgClass} ${isExpanded ? 'w-[175px]' : 'w-[71px]'}`}></div>
                {isExpanded && (
                  <span className={`${textClass} flex items-center justify-between w-[120px]`}>
                    Settings
                    <span className="material-symbols-outlined text-sm ml-2">
                      {showSettings ? 'expand_less' : 'expand_more'}
                    </span>
                  </span>
                )}
              </div>

              {/* Settings Dropdown */}
              {isExpanded && showSettings && (
                <div className="absolute left-[85px] ml-4 mt-2 w-[150px] bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-[10002]">
                  <div
                    onClick={() => handleNavigate('/user-management')}
                    className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer rounded-t-lg"
                  >
                    User Management
                  </div>
                  <div
                    onClick={resetTutorial}
                    className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer rounded-b-lg"
                  >
                    Reset Tutorial
                  </div>
                </div>
              )}
            </div>

            {/* Sign Out Button */}
            <div onClick={handleLogout} className={`${navItemClass} mt-auto mb-8`}>
              <span className={`${iconClass} !text-red-500 dark:!text-red-700`}>logout</span>
              <div className={`${bgClass} ${isExpanded ? 'w-[175px]' : 'w-[71px]'}`}></div>
              {isExpanded && <span className={`${textClass} !text-red-500 dark:!text-red-800`}>Sign Out</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <div 
        className={`fixed inset-0 z-50 transform transition-all duration-300 ease-in-out sm:hidden
          ${isMobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      >
        <div 
          className="absolute inset-0 bg-black/30 backdrop-blur-sm"
          onClick={() => onCloseMobileMenu?.()}
        />
        
        <div 
          className={`absolute top-0 left-0 h-full w-72 bg-white dark:bg-gray-800
            shadow-xl transform transition-all duration-300 ease-out
            ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="text-xl font-semibold text-black dark:text-white">Menu</div>
              <button 
                onClick={() => onCloseMobileMenu?.()}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X className="w-6 h-6 text-black dark:text-white" />
              </button>
            </div>

            {/* Navigation Items */}
            <nav className="flex-1 px-2 py-4">
              <div className="space-y-1">
                <button 
                  onClick={() => handleNavigate('/dashboard')}
                  className="flex items-center w-full gap-3 px-4 py-3 rounded-lg text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <span className="material-symbols-outlined">dataset</span>
                  <span>Dashboard</span>
                </button>

                <button 
                  onClick={() => handleNavigate('/datainsight')}
                  className="flex items-center w-full gap-3 px-4 py-3 rounded-lg text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <span className="material-symbols-outlined">monitoring</span>
                  <span>Data Insight</span>
                </button>

                {/* System Stats Button (Admin only) */}
                {isAdmin && (
                  <button 
                    onClick={() => handleNavigate('/systemstat')}
                    className="flex items-center w-full gap-3 px-4 py-3 rounded-lg text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <span className="material-symbols-outlined">activity</span>
                    <span>System Stats</span>
                  </button>
                )}

                {/* Settings Section */}
                <div className="py-2">
                  <div className="px-4 py-2 text-sm font-semibold text-gray-600 dark:text-gray-400">
                    Settings
                  </div>
                  <button 
                    onClick={() => handleNavigate('/user-management')}
                    className="flex items-center w-full gap-3 px-4 py-3 rounded-lg text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <span className="material-symbols-outlined">manage_accounts</span>
                    <span>User Management</span>
                  </button>
                  <button 
                    onClick={resetTutorial}
                    className="flex items-center w-full gap-3 px-4 py-3 rounded-lg text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <span className="material-symbols-outlined">school</span>
                    <span>Reset Tutorial</span>
                  </button>
                </div>

                {/* Sign Out Button */}
                <button 
                  onClick={handleLogout}
                  className="flex items-center w-full gap-3 px-4 py-3 rounded-lg text-red-500 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 mt-auto"
                >
                  <span className="material-symbols-outlined">logout</span>
                  <span>Sign Out</span>
                </button>
              </div>
            </nav>
          </div>
        </div>
      </div>
    </>
  );
};

export default Navbar;