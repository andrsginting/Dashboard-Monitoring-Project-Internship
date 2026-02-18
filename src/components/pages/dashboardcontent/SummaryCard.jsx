import { CheckCircle2, AlertTriangle, XCircle, ArrowDownCircle } from "lucide-react"

export default function SummaryCard({ title, count, type = "default" }) {
  const cardStyles = `rounded-lg p-4 
    bg-white dark:bg-gray-800 
          !shadow-[0_4px_12px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]
          !inset-shadow-xs
          !drop-shadow-md
    hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)]
    hover:border-gray-200 dark:hover:border-gray-600
    transform hover:scale-[1.01]
    transition-all duration-200`;

  const statusStyles = {
    default: "text-gray-900 dark:text-gray-100",
    success: "text-[#14ae5c] dark:text-green-400", // Clear/Healthy
    warning: "text-[#ffb02e] dark:text-yellow-400", // Attention/Trouble
    error: "text-[#f24822] dark:text-red-400", // Critical/Problem
    servicedown: "text-[#b508d0] dark:text-purple-400" // Service Down
  };

  const statusIcons = {
    default: null,
    success: <CheckCircle2 className="w-6 h-6 text-[#14ae5c] dark:text-green-400" />,
    warning: <AlertTriangle className="w-6 h-6 text-[#ffb02e] dark:text-yellow-400" />,
    error: <XCircle className="w-6 h-6 text-[#f24822] dark:text-red-400" />,
    servicedown: <ArrowDownCircle className="w-6 h-6 text-[#b508d0] dark:text-purple-400" />
  };

  return (
    <div className={cardStyles}>
      <div className="flex justify-between items-center mb-2">
        <div className="text-3xl font-bold text-gray-900 dark:text-white">
          {count}
        </div>
        {statusIcons[type]}
      </div>
      <div className={`text-sm font-medium ${statusStyles[type]}`}>
        {title}
      </div>
    </div>
  );
}

