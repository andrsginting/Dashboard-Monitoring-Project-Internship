import { Dialog, Transition } from "@headlessui/react";
import { Fragment, useState, useEffect } from "react";
import { X } from "lucide-react";
import { fetchData, API_ENDPOINTS } from "../dashboardcontent/data";
import { getCurrentUserPermissions } from '../../../utils/permissionCheck';
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);

export default function ProblemDetailModal({ show, setShow, groupName, selectedPeriod, selectedCriteria = "All" }) {
  const [eventDetails, setEventDetails] = useState([]);

  useEffect(() => {
    if (show && selectedPeriod) {
      fetchEventDetails();
    }
  }, [show, groupName, selectedPeriod]);

  const filterEventsByPeriod = (events) => {
    const now = dayjs();
    
    switch (selectedPeriod) {
      case "Today":
        return events.filter(event => {
          const eventTime = dayjs(event[5], "D MMM YYYY hh:mm:ss A");
          // Include all events from start of day up to current minute
          return eventTime.isAfter(now.startOf('day')) && eventTime.isBefore(now);
        });

      case "Last 1 Hour":
        return events.filter(event => {
          const eventTime = dayjs(event[5], "D MMM YYYY hh:mm:ss A");
          return eventTime.isAfter(now.subtract(1, 'hour'));
        });

      case "Last 3 Hour":
        return events.filter(event => {
          const eventTime = dayjs(event[5], "D MMM YYYY hh:mm:ss A");
          return eventTime.isAfter(now.subtract(3, 'hours'));
        });

      case "Last 6 Hour":
        return events.filter(event => {
          const eventTime = dayjs(event[5], "D MMM YYYY hh:mm:ss A");
          return eventTime.isAfter(now.subtract(6, 'hours'));
        });

      case "Last 12 Hour":
        return events.filter(event => {
          const eventTime = dayjs(event[5], "D MMM YYYY hh:mm:ss A");
          return eventTime.isAfter(now.subtract(12, 'hours'));
        });

      case "Daily":
        return events.filter(event => {
          const eventTime = dayjs(event[5], "D MMM YYYY hh:mm:ss A");
          return eventTime.isAfter(now.subtract(10, 'days'));
        });

      case "Weekly":
        return events.filter(event => {
          const eventTime = dayjs(event[5], "D MMM YYYY hh:mm:ss A");
          return eventTime.isAfter(now.subtract(4, 'weeks'));
        });

      default:
        return events;
    }
  };

  const fetchEventDetails = async () => {
    const userRole = localStorage.getItem('userRole');
    const permissions = getCurrentUserPermissions();
    
    try {
      let allEvents = [];

      if (groupName === "All" && userRole !== 'admin' && permissions !== 'all') {
        for (const permittedGroup of permissions) {
          const params = {
            reportID: 1,
            time: "thismonth", // We'll filter client-side for more precise control
            category: "Server",
            logicalGroup: permittedGroup,
            isExcludeDays: false,
            isBusinessHour: false,
            showType: 0,
            top: 1000,
            viewAs: "json"
          };

          try {
            const groupData = await fetchData(API_ENDPOINTS.getReportsData, params);
            if (groupData?.[0]?.graphDetails) {
              const filteredEvents = groupData[0].graphDetails.filter(event => {
                // First filter by criteria
                if (selectedCriteria === "All") {
                  return event[3] !== 'Clear';
                }
                return event[3] === selectedCriteria;
              });
              
              // Then filter by period
              const periodFilteredEvents = filterEventsByPeriod(filteredEvents);
              allEvents.push(...periodFilteredEvents);
            }
          } catch (error) {
            console.error(`Error fetching data for group ${permittedGroup}:`, error);
          }
        }
      } else {
        const params = {
          reportID: 1,
          time: "thismonth", // We'll filter client-side for more precise control
          category: "Server",
          logicalGroup: groupName,
          isExcludeDays: false,
          isBusinessHour: false,
          showType: 0,
          top: 1000,
          viewAs: "json"
        };

        const reportsData = await fetchData(API_ENDPOINTS.getReportsData, params);
        if (reportsData?.[0]?.graphDetails) {
          // First filter by criteria
          const criteriaFilteredEvents = reportsData[0].graphDetails.filter(event => {
            if (selectedCriteria === "All") {
              return event[3] !== 'Clear';
            }
            return event[3] === selectedCriteria;
          });
          
          // Then filter by period
          allEvents = filterEventsByPeriod(criteriaFilteredEvents);
        }
      }

      // Process events into display format and sort by time
      const processedEvents = allEvents
        .map(event => ({
          time: dayjs(event[5], "D MMM YYYY hh:mm:ss A").format("DD/MM/YYYY HH:mm:ss"),
          device: event[0], // Mengambil nama device dari index 0 (WISE-REPORT2-New)
          detail: event[2],
          criteria: event[3]
        }))
        .sort((a, b) => dayjs(b.time).valueOf() - dayjs(a.time).valueOf());

      setEventDetails(processedEvents);

    } catch (error) {
      console.error("Error fetching event details:", error);
      setEventDetails([]);
    }
  };

  const getCriteriaColor = (criteria) => {
    switch (criteria) {
      case "Critical":
        return "text-red-500";
      case "Attention":
        return "text-yellow-500";
      case "Trouble":
        return "text-orange-500";
      case "Service Down":
        return "text-purple-500";
      default:
        return "";
    }
  };

  return (
    <Transition appear show={show} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={() => setShow(false)}>
        <div className="fixed inset-0 flex items-center justify-center p-4 bg-gray-900/30 backdrop-blur-md transition-opacity">
          <Dialog.Panel className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-6xl w-full h-[85vh] max-h-screen overflow-hidden shadow-xl transition-all transform scale-95 hover:scale-100">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-4">
                <Dialog.Title className="text-xl font-semibold text-gray-900 dark:text-white">
                  Detail Problem - {groupName} ({selectedPeriod})
                  {selectedCriteria !== "All" && ` - ${selectedCriteria}`}
                </Dialog.Title>
                <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-md text-sm">
                  Total: {eventDetails.length} issues
                </span>
              </div>
              <button onClick={() => setShow(false)} className="p-2">
                <X className="w-6 h-6 text-gray-900 dark:text-white" />
              </button>
            </div>

            <div className="overflow-x-auto h-[70vh] overflow-y-auto">
              <table className="w-full border-collapse border border-gray-300 dark:border-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0 z-10">
                  <tr className="text-gray-900 dark:text-gray-200">
                    <th className="border p-2">Time</th>
                    <th className="border p-2">Device</th>
                    <th className="border p-2">Detail Issue</th>
                    <th className="border p-2">Criteria</th>
                  </tr>
                </thead>
                <tbody>
                  {eventDetails.length > 0 ? (
                    eventDetails.map((event, index) => (
                      <tr key={index} className="hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-200">
                        <td className="border p-2">{event.time}</td>
                        <td className="border p-2">{event.device}</td>
                        <td className="border p-2">{event.detail}</td>
                        <td className={`border p-2 font-semibold ${getCriteriaColor(event.criteria)}`}>{event.criteria}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="border p-4 text-center text-gray-900 dark:text-gray-200">
                        No data available for {groupName} ({selectedPeriod})
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Dialog.Panel>
        </div>
      </Dialog>
    </Transition>
  );
}