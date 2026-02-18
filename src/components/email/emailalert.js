import { fetchData, API_ENDPOINTS } from "../pages/dashboardcontent/data.js";

// Store previous states
const previousStates = new Map();

const getStatusLevel = (counts) => {
  if (counts.down > 0) return 'Down';
  if (counts.problem > 0) return 'Problem';
  if (counts.warning > 0) return 'Warning';
  return 'Healthy';
};

// Log status changes
const logStatusChange = (groupName, oldStatus, newStatus) => {
  console.log('%c Status Change Detected!', 'background: #222; color: #bada55; padding: 4px; border-radius: 4px;');
  console.log(`%c System: ${groupName}`, 'color: #4ecdc4; font-weight: bold;');
  console.log(`%c Changed from ${oldStatus} to ${newStatus}`, 'color: #ff6b6b; font-weight: bold;');
  console.log(`%c Time: ${new Date().toLocaleString()}`, 'color: #45aaf2');
  console.log('-'.repeat(50));
};

export const checkStatusChange = (groupName, counts) => {
  const currentStatus = getStatusLevel(counts);
  const previousStatus = previousStates.get(groupName);
  
  // If we have a previous state and it's different from current
  if (previousStatus && previousStatus !== currentStatus) {
    logStatusChange(groupName, previousStatus, currentStatus);
    
    // Here you would typically send an email
    const subject = `Status Change Alert: ${groupName}`;
    const message = `
System: ${groupName}
Previous Status: ${previousStatus}
New Status: ${currentStatus}
Time: ${new Date().toLocaleString()}

Current State:
- Healthy: ${counts.healthy}
- Warning: ${counts.warning}
- Problem: ${counts.problem}
- Down: ${counts.down}
`;
    
    console.log('%c Would send email:', 'background: #2ecc71; color: white; padding: 2px;');
    console.log('%c Subject:', 'font-weight: bold;', subject);
    console.log('%c Message:', 'font-weight: bold;', message);
  }

  // Update the stored state
  previousStates.set(groupName, currentStatus);
};

// Dummy email sender with more visible logging
const sendEmail = (subject, message) => {
  console.log('%c Email Alert', 'background: #222; color: #bada55');
  console.log('%c Subject:', 'color: #ff6b6b', subject);
  console.log('%c Message:', 'color: #4ecdc4', message);
  return Promise.resolve({ success: true });
};

const formatAlertMessage = (alerts) => {
  return alerts
    .map((alert) => {
      return `
Device: ${alert.displayName}
IP: ${alert.name}
Severity: ${alert.severity}
Message: ${alert.message}
Time: ${alert.modTime}
${'-'.repeat(50)}`;
    })
    .join('\n');
};

const createEmailContent = (groupName, alerts) => {
  const criticalCount = alerts.filter(a => a.severity === "Critical").length;
  const warningCount = alerts.filter(a => ["Attention", "Trouble"].includes(a.severity)).length;
  const downCount = alerts.filter(a => a.severity === "Service Down").length;

  const subject = `Alert: Status Changes in ${groupName} - ${criticalCount} Critical, ${warningCount} Warning, ${downCount} Down`;
  
  const message = `
Status Alert for ${groupName}

Summary:
- Critical Issues: ${criticalCount}
- Warnings: ${warningCount}
- Services Down: ${downCount}

Detailed Alerts:
${formatAlertMessage(alerts)}
`;

  return { subject, message };
};

// Dummy implementation for email alert without calling an API endpoint

export const checkAndSendEmailAlert = async (groupName) => {
  // Instead of calling an endpoint, simply log the message and simulate a success response.
  return Promise.resolve({ success: true });
};

// If you have other email alert functions, leave them here.
// ...existing code (if any)...
