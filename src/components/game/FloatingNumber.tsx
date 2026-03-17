'use client';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface FloatingNumberProps {
  value: string;
  x: number;
  y: number;
  onAnimationEnd: () => void;
}

const FloatingNumber = ({ value, x, y, onAnimationEnd }: FloatingNumberProps) => {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Start animation on mount
    setIsAnimating(true);
    
    // Call onAnimationEnd after animation duration
    const timer = setTimeout(onAnimationEnd, 1500);
    return () => clearTimeout(timer);
  }, []);
  
  return (
    <div
      className={cn(
        "pointer-events-none absolute select-none text-2xl font-black text-white opacity-0 drop-shadow-lg transition-all duration-1500",
        isAnimating && "-translate-y-20 opacity-100 ease-out"
      )}
      style={{ left: x, top: y, textShadow: '1px 1px 2px hsl(var(--primary))' }}
      onTransitionEnd={() => setIsAnimating(false)} // Set animating to false, though component will be unmounted
    >
      {value}
    </div>
  );
};

export default FloatingNumber;
