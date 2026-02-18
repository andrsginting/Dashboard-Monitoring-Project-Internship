import React, { useState } from 'react';

// Example of adjusting top and left positioning
const styles = {
  position: 'absolute',
  top: '50px',    // Adjust the distance from the top
  left: '100px',  // Adjust the distance from the left
};

const PositionExample = () => {
  return (
    <div style={styles}>
      This element is positioned 50px from top and 100px from left
    </div>
  );
};

// You can also adjust positioning dynamically
const DynamicPosition = () => {
  const [position, setPosition] = useState({ top: 50, left: 100 });

  const moveElement = () => {
    setPosition({
      top: position.top + 10,
      left: position.left + 20
    });
  };

  return (
    <div style={{
      position: 'absolute',
      top: `${position.top}px`,
      left: `${position.left}px`
    }}>
      <button onClick={moveElement}>Move Element</button>
    </div>
  );
};

const arrowStyles = {
  position: 'absolute',
  top: '20px',  // Adjust this value to move arrow up/down
  left: '15px', // Adjust this value to move arrow left/right
};

export { PositionExample, DynamicPosition, arrowStyles };