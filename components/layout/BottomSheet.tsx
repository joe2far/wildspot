'use client';

import { useState, useRef, useEffect, ReactNode } from 'react';

interface BottomSheetProps {
  children: ReactNode;
  snapPoints?: { collapsed: number; half: string; expanded: string };
}

export function BottomSheet({
  children,
  snapPoints = { collapsed: 120, half: '50%', expanded: '75%' },
}: BottomSheetProps) {
  const [height, setHeight] = useState<number | string>(snapPoints.collapsed);
  const [isDragging, setIsDragging] = useState(false);
  const [startY, setStartY] = useState(0);
  const [startHeight, setStartHeight] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setStartY(e.touches[0].clientY);
    setStartHeight(
      typeof height === 'string'
        ? sheetRef.current?.offsetHeight || 0
        : height
    );
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;

    const currentY = e.touches[0].clientY;
    const diff = startY - currentY;
    const newHeight = startHeight + diff;

    // Constrain height
    const windowHeight = window.innerHeight;
    const maxHeight = windowHeight * 0.75;
    const minHeight = snapPoints.collapsed;

    setHeight(Math.max(minHeight, Math.min(maxHeight, newHeight)));
  };

  const handleTouchEnd = () => {
    setIsDragging(false);

    // Snap to nearest point
    const windowHeight = window.innerHeight;
    const currentHeight =
      typeof height === 'string'
        ? sheetRef.current?.offsetHeight || 0
        : height;

    if (currentHeight < windowHeight * 0.3) {
      setHeight(snapPoints.collapsed);
    } else if (currentHeight < windowHeight * 0.7) {
      setHeight(snapPoints.half);
    } else {
      setHeight(snapPoints.expanded);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartY(e.clientY);
    setStartHeight(
      typeof height === 'string'
        ? sheetRef.current?.offsetHeight || 0
        : height
    );
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const currentY = e.clientY;
      const diff = startY - currentY;
      const newHeight = startHeight + diff;

      const windowHeight = window.innerHeight;
      const maxHeight = windowHeight * 0.75;
      const minHeight = snapPoints.collapsed;

      setHeight(Math.max(minHeight, Math.min(maxHeight, newHeight)));
    };

    const handleMouseUp = () => {
      setIsDragging(false);

      const windowHeight = window.innerHeight;
      const currentHeight =
        typeof height === 'string'
          ? sheetRef.current?.offsetHeight || 0
          : height;

      if (currentHeight < windowHeight * 0.3) {
        setHeight(snapPoints.collapsed);
      } else if (currentHeight < windowHeight * 0.7) {
        setHeight(snapPoints.half);
      } else {
        setHeight(snapPoints.expanded);
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, startY, startHeight, height, snapPoints]);

  return (
    <div
      ref={sheetRef}
      className="bottom-sheet"
      data-testid="bottom-sheet"
      style={{
        height: typeof height === 'string' ? height : `${height}px`,
      }}
    >
      <div
        className="bottom-sheet-handle"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
      />
      <div className="overflow-y-auto h-full px-4 pb-4">{children}</div>
    </div>
  );
}
