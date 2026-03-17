'use client';

import { useState, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Coins, RefreshCw, Minus, Plus, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface SlotMachineProps {
  userScore: number;
  spinsLeft: number;
  onWin: (reward: { type: 'cookies' | 'level_up' | 'golden_cookies' | 'jackpot', value: number, currentBet: number }) => void;
  onSpin: (cost: number) => void;
}

const SYMBOL_MAP: { [key: string]: string } = {
  'bone': '/images/bone.png',
  'cookies': '/images/cookie.png',
  'milk': '/images/milk.png',
  'jar': '/images/jar.png',
  'puppy': '/images/puppy.png',
  'golden_cookies': '/images/golden-cookie.png',
};

const SYMBOLS = ['bone', 'cookies', 'milk', 'jar', 'puppy', 'golden_cookies'];
const PAYOUTS: { [key: string]: { type: 'cookies' | 'golden_cookies', multiplier: number } } = {
  'bone': { type: 'cookies', multiplier: 2 },
  'cookies': { type: 'cookies', multiplier: 5 },
  'milk': { type: 'cookies', multiplier: 12 },
  'jar': { type: 'cookies', multiplier: 30 },
  'puppy': { type: 'cookies', multiplier: 75 },
  'golden_cookies': { type: 'golden_cookies', multiplier: 2 }, // MEGA JACKPOT: 2 Golden Cookies
};

const MIN_BET = 100;

export default function SlotMachine({ userScore, spinsLeft, onWin, onSpin }: SlotMachineProps) {
  const [reels, setReels] = useState(['cookies', 'cookies', 'cookies']);
  const [spinning, setSpinning] = useState(false);
  const [betAmount, setBetAmount] = useState(MIN_BET);
  const { toast } = useToast();
  const [lastWin, setLastWin] = useState<{ type: string, amount: string } | null>(null);
  const spinInterval = useRef<NodeJS.Timeout | null>(null);

  const adjustBet = (amount: number) => {
    setBetAmount(prev => Math.max(MIN_BET, prev + amount));
  };

  const spin = useCallback(() => {
    if (userScore < betAmount || spinning || spinsLeft <= 0) return;

    onSpin(betAmount);
    setSpinning(true);
    setLastWin(null);

    const spinDuration = 1500;
    const startTime = Date.now();

    // Weighted Probability Mapping (higher value = more likely)
    // Weights tuned for ~25% overall win rate (3-of-a-kind only)
    const WEIGHTS: { [key: string]: number } = {
      'bone': 55,
      'cookies': 22,
      'milk': 13,
      'jar': 6,
      'puppy': 3,
      'golden_cookies': 1,
    };

    const weightedSymbols: string[] = [];
    Object.entries(WEIGHTS).forEach(([symbol, weight]) => {
      for (let i = 0; i < weight; i++) {
        weightedSymbols.push(symbol);
      }
    });

    const getRandomSymbol = () => weightedSymbols[Math.floor(Math.random() * weightedSymbols.length)];

    spinInterval.current = setInterval(() => {
      setReels([
        getRandomSymbol(),
        getRandomSymbol(),
        getRandomSymbol(),
      ]);

      if (Date.now() - startTime > spinDuration) {
        if (spinInterval.current) clearInterval(spinInterval.current);
        
        const finalReels = [getRandomSymbol(), getRandomSymbol(), getRandomSymbol()];
        setReels(finalReels);
        setSpinning(false);

        // Win Logic – NUR 3 gleiche Symbole = Gewinn
        if (finalReels[0] === finalReels[1] && finalReels[1] === finalReels[2]) {
          const rewardInfo = PAYOUTS[finalReels[0]];
          onWin({ type: rewardInfo.type, value: rewardInfo.multiplier, currentBet: betAmount });

          let title = "GEWINN! 🎉";
          let desc = `Gewinn: ${(betAmount * rewardInfo.multiplier).toLocaleString()} Kekse!`;

          if (finalReels[0] === 'puppy') {
            title = "PUPPY POWER! ✨🐾";
          } else if (finalReels[0] === 'golden_cookies') {
            title = "GOLDENER JACKPOT! 🏆💰";
            desc = `MASSIVER GEWINN: ${rewardInfo.multiplier} GOLDENE KEKSE!`;
          } else if (finalReels[0] === 'jar') {
            title = "KEKSDOSEN-BONUS! 🍯✨";
          } else if (finalReels[0] === 'milk') {
            title = "MILCH-FRISCHE! 🥛💎";
          } else if (finalReels[0] === 'bone') {
            title = "KNABBER-GLÜCK! 🦴🦴";
          }

          toast({ title, description: desc });
          setLastWin({ type: finalReels[0], amount: `+${(betAmount * rewardInfo.multiplier).toLocaleString()} 🍪` });
        }
        // Kein Trostpreis für Paare! Nur 3 gleiche = Gewinn.
      }
    }, 80);
  }, [userScore, spinning, spinsLeft, betAmount, onWin, onSpin, toast]);

  return (
    <div className="flex flex-col h-full w-full items-center justify-between p-2 sm:p-4 gap-1">
      {/* Header - Compact */}
      <div className="text-center shrink-0">
        <h3 className="text-xl font-black uppercase italic text-primary tracking-tighter">Slot Mania</h3>
        <div className={cn(
          "inline-block px-2 py-0.5 rounded-full text-[8px] font-black uppercase border mt-1",
          spinsLeft > 0 ? "bg-primary/10 border-primary/20 text-primary" : "bg-destructive/10 border-destructive/20 text-destructive"
        )}>
          {spinsLeft} Spins Left
        </div>
      </div>

      {/* Slot Display - Larger and more prominent */}
      <div className="w-full max-w-[340px] flex-grow flex items-center justify-center p-2 relative min-h-0">
        <div className="w-full aspect-[16/9] bg-secondary/40 rounded-[2rem] border-4 border-primary/20 shadow-2xl flex items-center justify-center p-3 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/40 pointer-events-none z-10" />
          <div className="grid grid-cols-3 gap-2 w-full h-full relative z-10">
            {reels.map((symbol, i) => (
              <div key={i} className={cn("bg-card rounded-2xl flex items-center justify-center p-4 shadow-inner border border-primary/10 transition-all h-full", spinning && "animate-pulse")}>
                <img
                  src={SYMBOL_MAP[symbol]}
                  alt={symbol}
                  className={cn("w-full h-full object-contain", spinning && "animate-bounce")}
                />
              </div>
            ))}
          </div>

          {lastWin && !spinning && (
            <div 
              className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 font-black italic animate-in zoom-in-50 duration-300 cursor-pointer"
              onClick={() => setLastWin(null)}
            >
              <div className="text-primary text-3xl uppercase tracking-tighter mb-2 drop-shadow-[0_0_15px_rgba(255,215,0,0.5)] animate-pulse">GEWINN! 🎉</div>
              <div className="text-white text-2xl drop-shadow-lg text-center px-4 mb-2">{lastWin.amount}</div>
              <div className="text-zinc-500 text-[8px] uppercase tracking-widest mt-2">Tippe zum Schließen</div>
            </div>
          )}
        </div>
      </div>

      {/* Bet Control Bar - Compact horizontal layout */}
      <div className="w-full max-w-[340px] bg-black/40 p-3 rounded-2xl border border-primary/10 shrink-0">
        <div className="flex flex-col gap-2 mb-3">
          <div className="flex items-center justify-between gap-1">
            <div className="flex gap-1">
              <Button size="icon" variant="outline" className="h-8 w-8 rounded-lg border-primary/20 text-[10px] font-bold" onClick={() => adjustBet(-1000)} disabled={spinning || betAmount <= 1000}>-1k</Button>
              <Button size="icon" variant="outline" className="h-8 w-8 rounded-lg border-primary/20" onClick={() => adjustBet(-100)} disabled={spinning || betAmount <= MIN_BET}><Minus size={14} /></Button>
            </div>

            <div className="flex-grow flex flex-col items-center justify-center px-1">
              <span className="text-[8px] font-black uppercase text-muted-foreground tracking-widest leading-none mb-1">Einsatz</span>
              <div className="text-lg font-black italic tracking-tighter text-primary leading-none">
                🍪 {betAmount.toLocaleString()}
              </div>
            </div>

            <div className="flex gap-1">
              <Button size="icon" variant="outline" className="h-8 w-8 rounded-lg border-primary/20" onClick={() => adjustBet(100)} disabled={spinning}><Plus size={14} /></Button>
              <Button size="icon" variant="outline" className="h-8 w-8 rounded-lg border-primary/20 text-[10px] font-bold" onClick={() => adjustBet(1000)} disabled={spinning}>+1k</Button>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" className="h-7 flex-1 text-[8px] font-black uppercase rounded-lg border-primary/10 opacity-60 hover:opacity-100" onClick={() => setBetAmount(MIN_BET)} disabled={spinning}>Reset</Button>
            <Button variant="outline" className="h-7 flex-1 text-[8px] font-black uppercase rounded-lg border-primary/10 opacity-60 hover:opacity-100" onClick={() => adjustBet(10000)} disabled={spinning}>+10k</Button>
            <Button variant="outline" className="h-7 flex-1 text-[8px] font-black uppercase rounded-lg border-primary/10 opacity-60 hover:opacity-100" onClick={() => {
              const maxAmount = Math.floor(userScore / 100) * 100;
              if (maxAmount >= 1000000) {
                if (window.confirm(`🚨 ACHTUNG: Du bist dabei ${maxAmount.toLocaleString()} Kekse auf einmal zu setzen! Bist du sicher?`)) {
                  setBetAmount(maxAmount);
                }
              } else {
                setBetAmount(maxAmount);
              }
            }} disabled={spinning}>Max</Button>
          </div>
        </div>

        <Button
          onClick={spin}
          disabled={spinning || userScore < betAmount || spinsLeft <= 0}
          className={cn(
            "w-full h-12 font-black uppercase italic tracking-tighter text-lg shadow-xl active:scale-95 rounded-xl transition-all",
            spinning ? "bg-muted" : spinsLeft > 0 && userScore >= betAmount ? "bg-primary text-primary-foreground shadow-[0_4px_0_rgb(150,100,0)]" : "bg-muted opacity-50"
          )}
        >
          {spinning ? <RefreshCw className="animate-spin mr-2" size={18} /> : <Coins className="mr-2" size={18} />}
          {spinsLeft <= 0 ? "OUT OF SPINS" : spinning ? "ROLLING..." : "SPIN NOW"}
        </Button>
      </div>

      <div className="flex flex-wrap justify-center gap-1 w-full max-w-[340px] shrink-0 opacity-80 mt-1">
        <div className="flex items-center gap-1 bg-black/20 rounded-md py-0.5 px-1.5 border border-white/5">
          <img src={SYMBOL_MAP['bone']} className="w-3.5 h-3.5" alt="bone" /> <span className="text-[7px] font-black text-zinc-400">2x</span>
        </div>
        <div className="flex items-center gap-1 bg-black/20 rounded-md py-0.5 px-1.5 border border-white/5">
          <img src={SYMBOL_MAP['cookies']} className="w-3.5 h-3.5" alt="cookie" /> <span className="text-[7px] font-black text-primary">5x</span>
        </div>
        <div className="flex items-center gap-1 bg-black/20 rounded-md py-0.5 px-1.5 border border-white/5">
          <img src={SYMBOL_MAP['milk']} className="w-3.5 h-3.5" alt="milk" /> <span className="text-[7px] font-black text-blue-400">12x</span>
        </div>
        <div className="flex items-center gap-1 bg-black/20 rounded-md py-0.5 px-1.5 border border-white/5">
          <img src={SYMBOL_MAP['jar']} className="w-3.5 h-3.5" alt="jar" /> <span className="text-[7px] font-black text-orange-400">30x</span>
        </div>
        <div className="flex items-center gap-1 bg-black/20 rounded-md py-0.5 px-1.5 border border-white/5">
          <img src={SYMBOL_MAP['puppy']} className="w-3.5 h-3.5" alt="puppy" /> <span className="text-[7px] font-black text-amber-400">75x</span>
        </div>
        <div className="flex items-center gap-1 bg-primary/10 rounded-md py-0.5 px-2 border border-primary/30 shadow-[0_0_8px_rgba(255,215,0,0.2)]">
          <img src={SYMBOL_MAP['golden_cookies']} className="w-4 h-4" alt="jackpot" /> <span className="text-[8px] font-black text-primary">JACKPOT</span>
        </div>
      </div>
    </div>
  );
}
