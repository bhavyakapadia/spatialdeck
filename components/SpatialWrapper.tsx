import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, useSpring } from 'framer-motion';

interface SpatialWrapperProps {
  children: React.ReactNode;
  onNext: () => void;
  onPrev: () => void;
}

export const SpatialWrapper: React.FC<SpatialWrapperProps> = ({ children, onNext, onPrev }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Mouse position values
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Smooth spring physics for rotation
  const rotateX = useSpring(useTransform(y, [-300, 300], [8, -8]), { stiffness: 150, damping: 20 });
  const rotateY = useSpring(useTransform(x, [-300, 300], [-8, 8]), { stiffness: 150, damping: 20 });

  // Zoom state (wheel)
  const [zoom, setZoom] = useState(1);
  const scale = useSpring(zoom, { stiffness: 200, damping: 20 });

  const handleMouseMove = (event: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    x.set(event.clientX - centerX);
    y.set(event.clientY - centerY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const handleWheel = (event: React.WheelEvent) => {
    // Zoom between 0.9 and 1.1
    const newZoom = Math.min(Math.max(zoom - event.deltaY * 0.001, 0.9), 1.1);
    setZoom(newZoom);
  };

  return (
    <div 
      ref={containerRef}
      className="w-full h-full flex items-center justify-center perspective-1000"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onWheel={handleWheel}
      style={{ perspective: 1200 }}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          scale,
          width: '600px', // Fixed executive card size
          height: '420px',
          transformStyle: 'preserve-3d',
        }}
        className="relative"
        // Simple drag to navigate logic
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.2}
        onDragEnd={(e, { offset, velocity }) => {
          if (offset.x < -50 || velocity.x < -500) onNext();
          if (offset.x > 50 || velocity.x > 500) onPrev();
        }}
      >
        {children}
      </motion.div>
    </div>
  );
};