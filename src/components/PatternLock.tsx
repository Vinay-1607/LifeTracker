
import React, { useState, useRef, useEffect } from 'react';
import { Lock, ShieldCheck, RefreshCw } from 'lucide-react';

interface Props {
  onComplete: (pattern: number[]) => void;
  title?: string;
  subTitle?: string;
  isError?: boolean;
  isSuccess?: boolean;
  onReset?: () => void;
}

const PatternLock: React.FC<Props> = ({ onComplete, title = "Draw Pattern", subTitle, isError, isSuccess, onReset }) => {
  const [path, setPath] = useState<number[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // 3x3 Grid Points (0-8)
  const POINTS = Array.from({ length: 9 }, (_, i) => i);

  const getPointPosition = (index: number) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    // Assuming 300x300 container
    // Gap approx 100px
    return { x: 50 + col * 100, y: 50 + row * 100 };
  };

  const getTouchedPoint = (clientX: number, clientY: number) => {
    if (!containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    for (let i = 0; i < 9; i++) {
      const pos = getPointPosition(i);
      const dist = Math.sqrt(Math.pow(x - pos.x, 2) + Math.pow(y - pos.y, 2));
      if (dist < 30) return i; // 30px hit radius
    }
    return null;
  };

  const handleStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault(); // Prevent scroll
    setIsDrawing(true);
    setPath([]);
    
    // Determine coordinates
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const point = getTouchedPoint(clientX, clientY);
    if (point !== null) {
      setPath([point]);
    }
  };

  const handleMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDrawing) return;
    e.preventDefault();

    let clientX, clientY;
    if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = (e as React.MouseEvent).clientX;
        clientY = (e as React.MouseEvent).clientY;
      }

    const point = getTouchedPoint(clientX, clientY);
    if (point !== null && !path.includes(point)) {
      // Connect to new point
      setPath(prev => [...prev, point]);
    }
  };

  const handleEnd = () => {
    setIsDrawing(false);
    if (path.length > 0) {
      onComplete(path);
    }
  };

  // Prevent default scrolling when touching the lock area
  useEffect(() => {
    const current = containerRef.current;
    if(!current) return;
    const prevent = (e: TouchEvent) => e.preventDefault();
    current.addEventListener('touchmove', prevent, { passive: false });
    return () => current.removeEventListener('touchmove', prevent);
  }, []);

  const getLineColor = () => {
    if (isError) return '#ef4444'; // Red-500
    if (isSuccess) return '#10b981'; // Emerald-500
    return '#2563eb'; // Blue-600
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full animate-in fade-in duration-300">
      <div className="mb-6 text-center space-y-2">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto transition-colors duration-300 ${isError ? 'bg-red-100 text-red-600' : isSuccess ? 'bg-green-100 text-green-600' : 'bg-blue-50 text-blue-600'}`}>
            {isSuccess ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
        </div>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        <p className={`text-xs font-medium transition-colors ${isError ? 'text-red-500' : 'text-slate-400'}`}>
            {subTitle || (isError ? "Incorrect pattern" : "Draw pattern to continue")}
        </p>
      </div>

      <div 
        ref={containerRef}
        className="relative w-[300px] h-[300px] touch-none select-none"
        onTouchStart={handleStart}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
        onMouseDown={handleStart}
        onMouseMove={handleMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
      >
        {/* SVG Lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
            <polyline 
                points={path.map(i => {
                    const pos = getPointPosition(i);
                    return `${pos.x},${pos.y}`;
                }).join(' ')}
                fill="none"
                stroke={getLineColor()}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-all duration-100"
            />
        </svg>

        {/* Dots */}
        {POINTS.map(i => {
            const isActive = path.includes(i);
            const pos = getPointPosition(i);
            return (
                <div 
                    key={i}
                    className={`absolute w-4 h-4 rounded-full -ml-2 -mt-2 transition-all duration-300 ${isActive ? '' : 'bg-slate-300'}`}
                    style={{ 
                        left: pos.x, 
                        top: pos.y,
                        backgroundColor: isActive ? getLineColor() : undefined,
                        transform: isActive ? 'scale(1.5)' : 'scale(1)',
                        boxShadow: isActive ? `0 0 15px ${getLineColor()}` : 'none'
                    }}
                />
            );
        })}
      </div>

      {onReset && (
          <button 
            onClick={onReset}
            className="mt-8 flex items-center gap-2 text-slate-400 hover:text-slate-600 text-xs font-medium px-4 py-2 rounded-lg hover:bg-slate-100 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Setup
          </button>
      )}
    </div>
  );
};

export default PatternLock;
