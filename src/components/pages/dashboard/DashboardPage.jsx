import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
// Remove clearCache import
import Headbar from "../headbar/headbar";
import DashboardContentTop from "../dashboardcontent/dashboardcontenttop";
import DashboardContentBottom from "../dashboardcontent/dashboardcontentbottom";
import Navbar from "../navbar/navbar";
import Tutorial from "../../Tutorial";

export default function DashboardContent() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [activeFilter, setActiveFilter] = useState('all'); // Add this
  const location = useLocation();

  useEffect(() => {
    setIsLoading(true);

    // Set a minimum loading time to prevent flashing
    const minLoadingTime = setTimeout(() => {
      setIsLoading(false);
    }, 500);

    return () => {
      clearTimeout(minLoadingTime);
    };
  }, [location.pathname]);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleFilterChange = (filter) => {
    setActiveFilter(filter);
  };


  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white dark:bg-[#121212]">
      <Headbar />
      <div className="flex-1 overflow-x-hidden p-4 sm:p-2 mt-4 sm:mt-4 pb-10 sm:ml-[125px]">
        <div className="container mx-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          ) : (
            <>
              <DashboardContentTop onFilterChange={handleFilterChange} activeFilter={activeFilter} />
              <DashboardContentBottom filter={activeFilter} />

            </>
          )}
        </div>
      </div>
      <Navbar 
        isMobileMenuOpen={isMobileMenuOpen}
        onCloseMobileMenu={closeMobileMenu}
      />
      <Tutorial />
    </div>
  );
}