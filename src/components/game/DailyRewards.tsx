'use client';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/utils';
import { Sparkles, Timer, Rocket } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useEffect, useRef } from 'react';

interface DailyRewardsProps {
  streak: number;
  canClaim: boolean;
  onClaim: (reward: WheelReward) => void;
  onSpinStart?: () => void;
  isClaiming?: boolean;
  userLevel: number;
}

export interface WheelReward {
  type: 'cookies' | 'level' | 'golden_cookies' | 'jackpot';
  amount: number;
  label: string;
  color: string;
  textColor: string;
  emoji: string;
}

// Optimized Prize List: Level Up, Golden Cookies, Jackpot, and scaled Cookies
const wheelPrizes: WheelReward[] = [
  { type: 'cookies', amount: 100, label: 'Knabberknochen', color: '#7c3aed', textColor: '#fff', emoji: '/images/bone.png' },
  { type: 'cookies', amount: 500, label: 'Frischer Keks', color: '#8b5cf6', textColor: '#fff', emoji: '/images/cookie.png' },
  { type: 'cookies', amount: 1500, label: 'Kühle Milch', color: '#60a5fa', textColor: '#1a1a1a', emoji: '/images/milk.png' },
  { type: 'cookies', amount: 200, label: 'Knabberknochen', color: '#6d28d9', textColor: '#fff', emoji: '/images/bone.png' },
  { type: 'cookies', amount: 5000, label: 'Volle Keksdose', color: '#f59e0b', textColor: '#1a1a1a', emoji: '/images/jar.png' },
  { type: 'cookies', amount: 750, label: 'Frischer Keks', color: '#4c1d95', textColor: '#fff', emoji: '/images/cookie.png' },
  { type: 'cookies', amount: 15000, label: 'PUPPY POWER!', color: '#fb923c', textColor: '#1a1a1a', emoji: '/images/puppy.png' },
  { type: 'cookies', amount: 2000, label: 'Kühle Milch', color: '#3b82f6', textColor: '#fff', emoji: '/images/milk.png' },
  { type: 'golden_cookies', amount: 2, label: 'GOLDENER JACKPOT!', color: '#FFD700', textColor: '#1a1a1a', emoji: '/images/golden-cookie.png' },
];

const NUM_SEGMENTS = wheelPrizes.length;
const SEGMENT_ANGLE = 360 / NUM_SEGMENTS;
const SPIN_DURATION = 4000; // ms

// SVG helpers
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function buildSegmentPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
}

export default function DailyRewards({ streak, canClaim, onClaim, onSpinStart, userLevel, isClaiming }: DailyRewardsProps) {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState<WheelReward | null>(null);
  const [rotation, setRotation] = useState(0);
  const currentRotationRef = useRef(0); // track actual accumulated rotation

  // Countdown timer
  useEffect(() => {
    if (canClaim && !result) return;
    const tick = () => {
      const now = new Date();
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const diff = tomorrow.getTime() - now.getTime();
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h}h ${m}m ${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [canClaim, result]);

  const handleSpin = () => {
    if (!canClaim || isSpinning || result) return;
    if (onSpinStart) onSpinStart();
    setIsSpinning(true);
    setResult(null);

    const winIndex = Math.floor(Math.random() * NUM_SEGMENTS);
    const prize = { ...wheelPrizes[winIndex] };

    // No scaling here anymore to avoid double-scaling in GameClient

    const fullSpins = 360 * 7;
    // Current accumulated rotation modulo 360
    const currentModuloRotation = currentRotationRef.current % 360;

    // The angle we need to reach for the winIndex (at the TOP, which is 0 degrees in SVG before rotation)
    // Formula: (360 - currentModuloRotation) + (360 - targetSegmentCenter)
    const targetSegmentCenter = (winIndex * SEGMENT_ANGLE + SEGMENT_ANGLE / 2) % 360;
    const targetRotation = fullSpins + (360 - currentModuloRotation) + (360 - targetSegmentCenter);
    const newRotation = currentRotationRef.current + targetRotation;

    setRotation(newRotation);
    currentRotationRef.current = newRotation;

    setTimeout(() => {
      setIsSpinning(false);
      setResult(prize);
    }, SPIN_DURATION + 200);
  };

  const handleClaimReward = () => {
    if (result) {
      onClaim(result);
      setResult(null);
    }
  };

  const cx = 150, cy = 150, r = 140;

  return (
    <div className="flex flex-col h-full w-full max-w-md mx-auto p-4 select-none">
      {/* Header */}
      <div className="flex-shrink-0 text-center mb-2 pt-2">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 mb-2 border border-primary/30">
          <Sparkles className="text-primary w-5 h-5 animate-pulse" />
        </div>
        <h3 className="text-2xl font-black tracking-tighter uppercase italic text-foreground leading-none">
          Spin the <span className="text-primary">Wheel!</span>
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          Drehe täglich das Rad für Kekse, Jackpots und Puppy Power!
        </p>
        {!canClaim && !result && (
          <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 bg-primary/10 rounded-full border border-primary/20">
            <Timer size={10} className="text-primary animate-pulse" />
            <span className="text-[9px] font-black uppercase text-primary tracking-wider">
              Nächster Spin: {timeLeft}
            </span>
          </div>
        )}
      </div>

      {/* Wheel Area */}
      <div className="flex items-center justify-center relative flex-grow overflow-hidden">
        {/* Pointer at the TOP */}
        <div
          className="absolute z-20 top-2 left-1/2 -translate-x-1/2"
          style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.6))' }}
        >
          <svg width="24" height="28" viewBox="0 0 28 32">
            <polygon points="14,32 0,0 28,0" fill="#ef4444" />
          </svg>
        </div>

        {/* SVG Wheel Graphic */}
        <div
          className="w-[260px] h-[260px] sm:w-[280px] sm:h-[280px]"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: isSpinning ? `transform ${SPIN_DURATION}ms cubic-bezier(0.17, 0.67, 0.12, 1)` : 'none',
            willChange: 'transform',
          }}
        >
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 300 300"
            className="shadow-2xl rounded-full"
            style={{ display: 'block', background: '#1a0a2e' }}
          >
            <defs>
              <filter id="gold-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
            <circle cx={cx} cy={cy} r={r + 4} fill="none" stroke="rgba(139,92,246,0.3)" strokeWidth="4" />

            {wheelPrizes.map((prize, i) => {
              const startAngle = i * SEGMENT_ANGLE;
              const midAngle = startAngle + SEGMENT_ANGLE / 2;

              const emojiR = r * 0.74;
              const valueR = r * 0.42;
              const emojiPos = polarToCartesian(cx, cy, emojiR, midAngle);
              const valuePos = polarToCartesian(cx, cy, valueR, midAngle);

              let displayValue = "";
              if (prize.type === 'cookies') {
                const rawAmount = Math.floor(prize.amount * (userLevel || 1) * 100 / 250);
                displayValue = formatNumber(rawAmount);
              } else if (prize.type === 'golden_cookies') {
                displayValue = prize.amount.toString();
              }

              return (
                <g key={`segment-${i}`}>
                  <path
                    d={buildSegmentPath(cx, cy, r, startAngle, startAngle + SEGMENT_ANGLE)}
                    fill={prize.color}
                    stroke="rgba(0,0,0,0.15)"
                    strokeWidth="1.5"
                  />

                  {/* Image/Icon (Always Horizontal) */}
                  {prize.emoji.startsWith('/') ? (
                    <image
                      href={prize.emoji}
                      x={emojiPos.x - (prize.type === 'cookies' ? 24 : 18)}
                      y={emojiPos.y - (prize.type === 'cookies' ? 24 : 18)}
                      width={prize.type === 'cookies' ? "48" : "36"}
                      height={prize.type === 'cookies' ? "48" : "36"}
                      style={{
                        pointerEvents: 'none',
                        userSelect: 'none',
                        filter: prize.type === 'golden_cookies' ? 'drop-shadow(0 0 8px gold)' : 'drop-shadow(0 4px 6px rgba(0,0,0,0.5))'
                      }}
                    />
                  ) : (
                    <text
                      x={emojiPos.x}
                      y={emojiPos.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="24"
                      style={{
                        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.8))',
                        pointerEvents: 'none',
                        userSelect: 'none'
                      }}
                    >
                      {prize.emoji}
                    </text>
                  )}

                  {/* Value (Rotated Radially) */}
                  <text
                    x={valuePos.x}
                    y={valuePos.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#ffffff"
                    fontSize={prize.type === 'level' ? "8" : "11"}
                    fontWeight="900"
                    transform={`rotate(${midAngle + 90}, ${valuePos.x}, ${valuePos.y})`}
                    style={{
                      textShadow: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0 4px 6px rgba(0,0,0,1)',
                      fontFamily: '"Arial Black", sans-serif',
                      pointerEvents: 'none',
                      userSelect: 'none'
                    }}
                  >
                    {prize.type === 'level' ? 'LEVEL UP' : displayValue}
                  </text>
                </g>
              );
            })}
            {/* Center Cap */}
            <circle cx={cx} cy={cy} r={20} fill="#1a0a2e" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
            <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize="16">🍪</text>
          </svg>
        </div>
      </div>

      {/* Result Banner */}
      {result && !isSpinning && (
        <div className="flex-shrink-0 flex items-center justify-center p-3 bg-primary/20 rounded-2xl border border-white/10 animate-in fade-in slide-in-from-bottom-2 duration-300 mb-2">
          <span className="text-sm font-black text-white italic tracking-tight flex items-center gap-2">
            {result.emoji.startsWith('/') ? (
              <img src={result.emoji} alt="icon" className="w-6 h-6 object-contain shadow-lg" />
            ) : (
              <span className="text-xl">{result.emoji}</span>
            )}
            DU HAST GEWONNEN:{' '}
            <span className="text-primary">
              {result.type === 'cookies'
                ? `${formatNumber(Math.floor(result.amount * (userLevel || 1) * 100 / 250))} KEKSE`
                : result.type === 'golden_cookies'
                  ? `${result.amount} GOLDENE KEKSE`
                  : result.label}
            </span>
          </span>
        </div>
      )}

      {/* Main Action Button */}
      <div className="flex-shrink-0 pt-2 pb-2 px-2">
        <Button
          onClick={isSpinning || isClaiming ? undefined : result ? handleClaimReward : handleSpin}
          disabled={isSpinning || isClaiming || (!canClaim && !result)}
          className={cn(
            'w-full h-14 font-black uppercase italic tracking-tight text-lg shadow-2xl transition-all active:scale-95 rounded-2xl',
            (canClaim && !isSpinning && !result) || (result && !isSpinning)
              ? 'bg-primary hover:bg-primary/90 text-primary-foreground'
              : 'bg-muted/50 text-muted-foreground border border-white/5'
          )}
        >
          {isSpinning ? (
            <span className="flex items-center gap-2">
              <Rocket size={20} className="animate-bounce" /> DREHE...
            </span>
          ) : result ? (
            <span className="flex items-center gap-2">
              {isClaiming ? <Rocket size={20} className="animate-spin" /> : <Sparkles size={20} />}
              {isClaiming ? 'SPEICHERE...' : 'GESCHENK ABHOLEN!'}
            </span>
          ) : canClaim ? (
            <span className="flex items-center gap-2">
              <Sparkles size={20} /> DREHE DAS RAD!
            </span>
          ) : (
            <span className="flex flex-col items-center leading-none">
              <span className="text-[9px] opacity-60 mb-0.5">KOMM WIEDER IN</span>
              <span className="text-base font-mono tracking-widest">{timeLeft}</span>
            </span>
          )}
        </Button>
      </div>
    </div>
  );
}
