import { useState } from "react";
import Headbar from "../headbar/headbar";
import Navbar from "../navbar/navbar";
import AlertCountChart from "../datainsightcontent/AlertCountChart";
import DeviceConditionChart from "../datainsightcontent/DeviceConditionChart";
import ProblemCountChart from "../datainsightcontent/ProblemCountChart";
import ProblemDetailModal from "../datainsightcontent/ProblemDetailModal";
import StatsCard from "../datainsightcontent/StatsCard";
import SystemConditionChart from "../datainsightcontent/SystemConditionChart";
import { useTheme } from "next-themes";

export default function DataInsight() {
  const { theme } = useTheme();
  const [selectedDate, setSelectedDate] = useState("1 Hour");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showProblemDetail, setShowProblemDetail] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [selectedCriteria, setSelectedCriteria] = useState("All");
  const userRole = localStorage.getItem('userRole');

  const handleShowProblemDetail = (show, groupName, period, criteria) => {
    setShowProblemDetail(show);
    setSelectedGroup(groupName);
    setSelectedPeriod(period);
    setSelectedCriteria(criteria);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsRefreshing(false);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white dark:bg-[#121212] transition-colors duration-200">
      <Headbar />
      <div className="flex-1 overflow-auto overflow-x-hidden mt-4 p-6 pb-10 sm:ml-[125px]">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white transition-colors duration-200">Data Insights</h1>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <SystemConditionChart userRole={userRole} />
            <ProblemCountChart 
              userRole={userRole}
              selectedDate={selectedDate} 
              setSelectedDate={setSelectedDate} 
              handleShowProblemDetail={handleShowProblemDetail}
            />
          </div>
          <div className="space-y-6">
            <StatsCard isRefreshing={isRefreshing} handleRefresh={handleRefresh} userRole={userRole} />
            <DeviceConditionChart userRole={userRole} />
            {userRole !== 'itdev' && <AlertCountChart />}
          </div>
        </div>
      </div>
      <Navbar />
      {/* Modal Problem Detail */}
      <ProblemDetailModal 
        show={showProblemDetail} 
        setShow={setShowProblemDetail} 
        groupName={selectedGroup} 
        selectedPeriod={selectedPeriod} 
        selectedCriteria={selectedCriteria} 
      />
    </div>
  );
}