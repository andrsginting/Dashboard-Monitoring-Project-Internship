import { PieChart, Pie, Cell, Customized } from "recharts";

const GaugeChart = ({ score }) => {
  const gaugeData = [
    { value: 25, color: "#b508d0" },
    { value: 25, color: "#f24822" },
    { value: 25, color: "#ffb02e" },
    { value: 25, color: "#14ae5c" },
  ];

  const CustomNeedle = ({ cx, cy, score }) => {
    // Don't render needle if score is null
    if (score === null) return null;

    const needleLength = 60;
    const angle = -180 + (score * 180) / 100;
    const rad = (angle * Math.PI) / 180;
    const x = cx + needleLength * Math.cos(rad);
    const y = cy + needleLength * Math.sin(rad);
    return (
      <g>
        <line
          x1={cx}
          y1={cy}
          x2={x}
          y2={y}
          stroke="#0f172a"
          strokeWidth="3"
          strokeLinecap="round"
          className="dark:stroke-white"
        />
        <circle cx={cx} cy={cy} r={6} fill="#0f172a" className="dark:fill-white" />
      </g>
    );
  };

  return (
    <div className="relative h-40 w-full mb-4">
      <div className="flex justify-center">
        <PieChart width={200} height={120} style={{ overflow: "visible" }}>
          <Pie
            data={gaugeData}
            cx={100}
            cy={85}
            startAngle={180}
            endAngle={0}
            innerRadius={50}
            outerRadius={70}
            paddingAngle={0}
            dataKey="value"
          >
            {gaugeData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Customized component={() => <CustomNeedle cx={100} cy={85} score={score} />} />
        </PieChart>
      </div>
      <div className="-translate-y-2 w-full flex justify-between px-8">
        <span className="text-xs font-medium text-[#c03dd4] -translate-x-2">Down</span>
        <span className="text-xs font-medium text-[#14ae5c] translate-x-2">Healthy</span>
      </div>
    </div>
  );
};

export default GaugeChart;
