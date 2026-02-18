import React, { useEffect, useState } from 'react';
import ArrowPointer from './ArrowPointer';

const HighlightOverlay = ({
  selector,
  arrowDirection = 'down',
  arrowOffset = { xPercent: 0.5, yPercent: 0 },
  arrowParentSelector,
  arrowManualOffset = { x: 0, y: 0 }, // <-- add this prop
  arrowTop,
  arrowLeft,
  arrowConfig
}) => {
  const [position, setPosition] = useState(null);
  const [arrowParentPosition, setArrowParentPosition] = useState(null);

  useEffect(() => {
    if (!selector) return;

    const updatePosition = () => {
      const element = document.querySelector(selector);
      // Always update parent position first!
      if (arrowParentSelector) {
        const parent = document.querySelector(arrowParentSelector);
        if (parent) {
          const prect = parent.getBoundingClientRect();
          setArrowParentPosition({
            top: prect.top,
            left: prect.left,
            width: prect.width,
            height: prect.height,
            centerX: prect.left + prect.width / 2,
            centerY: prect.top + prect.height / 2
          });
        }
      } else {
        setArrowParentPosition(null);
      }
      if (element) {
        const rect = element.getBoundingClientRect();
        const isHeader = selector.includes('header');
        const padding = isHeader ? 16 : 4;
        setPosition({
          top: rect.top - padding,
          left: rect.left - padding,
          width: rect.width + (padding * 2),
          height: rect.height + (padding * 2),
          centerX: rect.left + rect.width / 2,
          centerY: rect.top + rect.height / 2,
          isHeader
        });
        if (isHeader) {
          element.classList.add('bg-transparent');
        }
      }
    };

    updatePosition();
    // Observe both element and parent for changes
    const element = document.querySelector(selector);
    const parent = arrowParentSelector ? document.querySelector(arrowParentSelector) : null;
    const observer = new ResizeObserver(updatePosition);
    if (element) observer.observe(element);
    if (parent) observer.observe(parent);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
      if (element && selector.includes('header')) {
        element.classList.remove('bg-transparent');
      }
    };
  }, [selector, arrowParentSelector]);

  if (!position) return null;

  // Use parent position if available, else fallback to element position
  const refPos = arrowParentPosition || position;

  const getArrowPosition = () => {
    if (!refPos) return { top: 0, left: 0 };
    let basePos;
    switch (arrowDirection) {
      case 'down':
        basePos = { top: refPos.top + refPos.height, left: refPos.left + refPos.width * (arrowOffset?.xPercent ?? 0.5) };
        break;
      case 'up':
        basePos = { top: refPos.top, left: refPos.left + refPos.width * (arrowOffset?.xPercent ?? 0.5) };
        break;
      case 'left':
        basePos = { top: refPos.top + refPos.height * (arrowOffset?.yPercent ?? 0.5), left: refPos.left };
        break;
      case 'right':
        basePos = { top: refPos.top + refPos.height * (arrowOffset?.yPercent ?? 0.5), left: refPos.left + refPos.width };
        break;
      default:
        basePos = { top: refPos.top + refPos.height, left: refPos.left + refPos.width * 0.5 };
    }
    // Add manual offset if provided
    return {
      top: basePos.top + (arrowManualOffset?.y || 0),
      left: basePos.left + (arrowManualOffset?.x || 0)
    };
  };

  const getArrowStyle = (direction, arrowOffset) => {
    const baseStyle = {
      position: 'absolute',
      width: 0,
      height: 0,
      borderStyle: 'solid',
    };

    switch (direction) {
      case 'top':
        return {
          ...baseStyle,
          borderWidth: '0 8px 8px 8px',
          borderColor: 'transparent transparent #000000 transparent',
          top: arrowOffset?.top || -8,
          left: arrowOffset?.left || '50%',
          transform: 'translateX(-50%)',
        };
      case 'bottom':
        return {
          ...baseStyle,
          borderWidth: '8px 8px 0 8px',
          borderColor: '#000000 transparent transparent transparent',
          bottom: arrowOffset?.top || -8,
          left: arrowOffset?.left || '50%',
          transform: 'translateX(-50%)',
        };
      default:
        return {};
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[9999] pointer-events-none">
        {/* Top overlay */}
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: position.top,
            background: 'rgba(0,0,0,0.5)',
          }}
        />
        {/* Left overlay */}
        <div
          style={{
            position: 'fixed',
            top: position.top,
            left: 0,
            width: position.left,
            height: position.height,
            background: 'rgba(0,0,0,0.5)',
          }}
        />
        {/* Right overlay */}
        <div
          style={{
            position: 'fixed',
            top: position.top,
            left: position.left + position.width,
            width: `calc(100vw - ${position.left + position.width}px)`,
            height: position.height,
            background: 'rgba(0,0,0,0.5)',
          }}
        />
        {/* Bottom overlay */}
        <div
          style={{
            position: 'fixed',
            top: position.top + position.height,
            left: 0,
            width: '100vw',
            height: `calc(100vh - ${position.top + position.height}px)`,
            background: 'rgba(0,0,0,0.5)',
          }}
        />
        {/* Highlight border */}
        <div
          style={{
            position: 'fixed',
            top: position.top - 4,
            left: position.left - 4,
            width: position.width + 8,
            height: position.height + 8,
            borderRadius: '8px',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            zIndex: 10000,
          }}
        />
      </div>
      <ArrowPointer 
        position={getArrowPosition()}
        direction={arrowDirection}
        {...(arrowConfig || {})}
      />
      <div 
        className="arrow"
        style={getArrowStyle(arrowDirection, {
          top: arrowTop,
          left: arrowLeft
        })}
      />
    </>
  );
};

export default HighlightOverlay;