import React from 'react';

const ArrowPointer = ({ 
  position, 
  direction = 'down',
  size = 'w-16 h-16',
  color = 'text-blue-500',
  shadowColor = 'rgba(59,130,246,0.5)',
  strokeWidth = '3',
  transformX = '-50%',
  transformY = '-50%',
}) => {
  // Calculate rotation based on direction
  const rotation = {
    up: 'rotate(0deg)',
    down: 'rotate(180deg)',
    left: 'rotate(-90deg)',
    right: 'rotate(90deg)'
  }[direction];

  return (
    <div 
      className="fixed z-[10000] pointer-events-none"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        transform: `translate(${transformX}, ${transformY}) ${rotation}`,
      }}
    >
      <div className={`${size} animate-bounce`}>
        <svg 
        viewBox="0 0 24 24" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className={`${color} drop-shadow-[0_0_8px_${shadowColor}]`}
        >
        <path 
            d="M12 4L12 20M12 4L6 10M12 4L18 10" 
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        </svg>
      </div>
    </div>
  );
};

export default ArrowPointer;