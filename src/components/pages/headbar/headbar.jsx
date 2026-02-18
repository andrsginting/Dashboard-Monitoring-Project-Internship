"use client"

import { useEffect, useState } from "react"
import { Sun, Moon, Menu, X, Home, LayoutDashboard, TrendingUp, LogOutIcon, UserCog } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useTheme } from "next-themes";
import { useAuth } from "../../../contexts/AuthContext";

const Headbar = ({ isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const { theme, setTheme } = useTheme();
  const { logout } = useAuth();
  const [currentDateTime, setCurrentDateTime] = useState(new Date())
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [username, setUsername] = useState('')
  const navigate = useNavigate()
  
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light"
    const loggedInUser = localStorage.getItem("loggedInUser")
    
    setTheme(savedTheme)
    setUsername(loggedInUser || 'Guest')
    
    // Ensure dark class is set on <html>
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
    const timer = setInterval(() => setCurrentDateTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  
  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark"
    setTheme(newTheme)
    localStorage.setItem("theme", newTheme)
    // Toggle dark class on <html>
    if (newTheme === "dark") {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
    document.documentElement.style.colorScheme = newTheme
  }
  
  const handleNavigation = (path) => {
    navigate(path)
    setMobileMenuOpen(false)
  }

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to logout?')) {
      await logout();
    }
  };

  return (
    <div className="header-theme headbar w-screen px-4 h-[94.86px] flex justify-start items-start gap-[18.34px] relative">
      {/* Logo / Burger: Show burger on mobile, DM on desktop */}
      <div className="flex items-center">
        {/* Burger Button for Mobile */}
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="block sm:hidden p-2" 
          aria-label="Open menu">
          <Menu className="h-[80px] w-[80px] mt-3 text-black dark:text-white rounded-[15.18px] bg-[#93a8dc]/25 dark:bg-gray-800 dark:border-2 dark:border-white" />
        </button>

        {/* DM Logo for Desktop */}
        <div 
          className="logo hidden sm:block w-[85px] h-[85px] relative shadow-lg mt-[18px] ml-[22px] cursor-pointer">
          <div className="w-[85px] h-[85px] absolute rounded-[15.18px] bg-[#93a8dc]/25 dark:bg-gray-800 dark:border-2 dark:border-white"></div>
          {/* Dynamically switch logo based on theme */}
          <img
            src={theme === "dark" ? "/dashtm.png" : "/dashrm.png"}
            alt="DashRM Logo"
            className="absolute left-[10px] top-[10px] dark:fill-white w-[65px] h-[65px] object-contain"
          />
        </div>
      </div>
      
      {/* Main content container (Calendar and theme toggle) */}
      <div className="flex-1 h-[58.32px] relative mt-[25px] ml-4 mr-4">
        <div className="w-full h-[58.32px] rounded-[14px] border-[2.02px] border-solid bg-[#93a8dc]/25 dark:bg-gray-800 border-[#5882c1] dark:border-white backdrop-blur-[16.87px]">
          <div className="w-full h-full flex items-center justify-between px-6">
            {/* DateTime display with responsive layout */}
            <div className="flex flex-col items-center">
              <span className="material-symbols-outlined text-[35px] text-black dark:text-white ml-[50px] hidden sm:block">
                calendar_month
              </span>
              <div className="text-[13px] font-normal font-['ADLaM Display'] text-black dark:text-white mt-1 sm:ml-[50px]">
                {currentDateTime.toLocaleString("en-US", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                })}
              </div>
            </div>
            {/* Theme toggle and Welcome text */}
            <div className="flex items-center gap-4">
              <button 
                onClick={toggleTheme} 
                className="p-2 rounded-full border border-black dark:border-white flex items-center gap-2" 
                aria-label="Toggle theme">
                {theme === "dark" ? (
                  <>
                    <Sun className="w-6 h-6 text-white" />
                    <span className="text-white text-sm hidden sm:inline">Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-6 h-6 text-black" />
                    <span className="text-black text-sm hidden sm:inline">Dark Mode</span>
                  </>
                )}
              </button>
              <div className="hidden sm:block text-black dark:text-white font-medium">
                Welcome, {username}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Mobile Menu Overlay */}
      <div 
        className={`fixed inset-0 z-50 transform transition-all duration-300 ease-in-out sm:hidden
          ${mobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      >
        {/* Add a backdrop with blur effect */}
        <div 
          className={`absolute inset-0 bg-black/30 backdrop-blur-sm transform transition-opacity duration-300
            ${mobileMenuOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setMobileMenuOpen(false)}
        />
        
        {/* Update the menu container */}
        <div 
          className={`absolute top-0 left-0 h-full w-72 bg-white dark:bg-gray-800
            backdrop-blur-md shadow-xl transform transition-all duration-300 ease-out
            ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="flex flex-col h-full">
            {/* Header section */}
            <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="text-xl font-semibold text-black dark:text-white ">Menu</div>
              <button 
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                aria-label="Close menu">
                <X className="w-6 h-6 text-black dark:text-white " />
              </button>
            </div>

            {/* Navigation section */}
            <nav className="flex-1 px-2 py-4 overflow-y-auto">
              <div className="space-y-2">
                <button 
                  onClick={() => handleNavigation("/dashboard")}
                  className="flex items-center w-full gap-3 px-4 py-4 rounded-lg 
                    text-gray-700 dark:text-white
                    transition-colors duration-200 mt-2">
                  <LayoutDashboard className="w-5 h-5"/>
                  <span>Dashboard</span>
                </button>

                <button 
                  onClick={() => handleNavigation("/datainsight")}
                  className="flex items-center w-full gap-3 px-4 py-4 rounded-lg
                    text-gray-700 dark:text-white
                    transition-colors duration-200 "
                    style={{ marginTop: "15px" }}>
                      
                  <TrendingUp className="w-5 h-5" />
                  <span>Data Insight</span>
                </button>


                <button 
                  onClick={() => handleNavigation("/user-management")}
                  className="flex items-center w-full gap-3 px-4 py-4 rounded-lg
                    text-gray-700 dark:text-white
                    transition-colors duration-200 "
                    style={{ marginTop: "15px" }}>
                      
                  <UserCog className="w-5 h-5" />
                  <span>User Management</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors duration-200"
                >
                  <LogOutIcon className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </div>
            </nav>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Headbar;