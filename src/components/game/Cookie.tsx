'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useCallback, useRef, useEffect } from 'react';
import Image from 'next/image';

interface CookieProps {
  onTap: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onLongPress?: () => void;
  isBroken: boolean; 
  setBrokenState: (state: boolean) => void; 
  animationDuration: number; 
}

interface Wave {
  id: number;
}

const Cookie = ({ onTap, onLongPress, isBroken, setBrokenState, animationDuration }: CookieProps) => {
  const [waves, setWaves] = useState<Wave[]>([]);
  const [shatterEffectActive, setShatterEffectActive] = useState(false); 
  const [longPressActive, setLongPressActive] = useState(false); // Refers to visual state during long press
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const primaryPointerId = useRef<number | null>(null);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const id = Date.now();
    setWaves(prev => [...prev, { id }]);
    setTimeout(() => {
      setWaves(prev => prev.filter(w => w.id !== id));
    }, 600);
    onTap(e);

    if (onLongPress && primaryPointerId.current === null) {
      primaryPointerId.current = e.pointerId;
      setLongPressActive(true);

      timerRef.current = setTimeout(() => {
        setShatterEffectActive(true); 
        setBrokenState(true); 
        setLongPressActive(false);
        
        if ((window as any).Telegram?.WebApp?.HapticFeedback) {
            (window as any).Telegram.WebApp.HapticFeedback.notificationOccurred('error');
        }

        setTimeout(() => {
          setShatterEffectActive(false); 
          if (onLongPress) {
            onLongPress();
          }
          if ((window as any).Telegram?.WebApp?.HapticFeedback) {
            (window as any).Telegram.WebApp.HapticFeedback.notificationOccurred('success');
          }
        }, animationDuration); 
        
        primaryPointerId.current = null;
        timerRef.current = null;
      }, 10000); 
    }
  }, [onTap, onLongPress, setBrokenState, animationDuration]);

  const clearLongPress = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setLongPressActive(false);
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId === primaryPointerId.current) {
      clearLongPress();
      primaryPointerId.current = null;
    }
    
    if (!isBroken && !shatterEffectActive) { 
      setShatterEffectActive(false);
      setBrokenState(false);
    }
  }, [isBroken, setBrokenState, shatterEffectActive, clearLongPress]);

  const handlePointerLeave = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId === primaryPointerId.current) {
      clearLongPress();
      primaryPointerId.current = null;
    }
    
    if (!isBroken && !shatterEffectActive) { 
      setShatterEffectActive(false);
      setBrokenState(false);
    }
  }, [isBroken, setBrokenState, shatterEffectActive, clearLongPress]);

  const cookieSrc = isBroken ? "/assets/puppy_cookie_broken.png" : "/assets/puppy_cookie_v2.png";

  return (
    <div className="w-full h-full flex items-center justify-center p-8 relative">
      {/* Full-screen Shatter/Impact Effect */}
      <AnimatePresence>
        {shatterEffectActive && (
          <motion.div
            initial={{ opacity: 1, backgroundColor: 'rgba(0,0,0,1)' }} 
            animate={{
              opacity: [1, 0.8, 1, 0.8, 1, 1], 
              backgroundColor: [
                'rgba(255,0,0,1)', 'rgba(0,0,0,1)', 'rgba(255,0,0,1)', 'rgba(0,0,0,1)', 
                'rgba(255,255,255,0.2)', 
                'rgba(255,255,255,1)' 
              ]
            }}
            exit={{ opacity: 0, transition: { duration: 0.5 } }} 
            transition={{
              duration: animationDuration / 1000,
              ease: "linear", 
              times: [0, 0.1, 0.2, 0.3, 0.5, 1], 
            }}
            className="fixed inset-0 z-[100] pointer-events-none"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {waves.map(wave => (
          <div
            key={wave.id}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border-2 border-primary/40 rounded-full animate-shockwave pointer-events-none"
          />
        ))}
      </AnimatePresence>

      <motion.button
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        whileTap={{ scale: 0.88, rotate: (Math.random() - 0.5) * 10 }}
        animate={longPressActive ? { 
          x: [0, -2, 2, -2, 2, 0],
          transition: { repeat: Infinity, duration: 0.1 }
        } : {}}
        whileHover={{ scale: 1.05 }}
        className="relative group transition-all duration-150 outline-none select-none z-10"
        style={{ touchAction: 'none', WebkitTapHighlightColor: 'transparent', willChange: 'transform' }}
      >
        <div className="relative w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] pointer-events-none">
          <Image
            src={cookieSrc}
            alt="Puppy Treat"
            fill
            className="object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,0.6)] group-active:drop-shadow-[0_10px_20px_rgba(0,0,0,0.4)] transition-all"
            priority
          />
        </div>
      </motion.button>
    </div>
  );
};

export default Cookie;
