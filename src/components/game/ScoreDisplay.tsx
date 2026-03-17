'use client';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sparkles, Zap, Trophy, Warehouse, Gem, Clock, Crown, Target, CookingPot } from "lucide-react";
import { motion } from "framer-motion";
import { formatNumber, cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { XP_PER_LEVEL_BASE, XP_MULTIPLIER, calculateLevelFromXP } from "@/lib/level-system";
import GoldenCookieIcon from "@/components/ui/GoldenCookieIcon";

interface ScoreDisplayProps {
  username: string;
  photoUrl?: string;
  customPhotoUrl?: string;
  score: number;
  totalScore: number;
  experience: number;
  level: number;
  cps: number;
  clickPower: number;
  maxStorage: number;
  goldenCookies: number;
  // Booster state
  nightShiftEndTime?: number | null;
  goldRushEndTime?: number | null;
  berserkModeEndTime?: number | null;
  cookieKingEndTime?: number | null;
  clickFeverRemaining?: number | null;
  cookieBombActiveUntil?: number | null;
}

const ScoreDisplay = ({
  username,
  photoUrl,
  customPhotoUrl,
  score,
  experience,
  level,
  cps,
  clickPower,
  maxStorage,
  goldenCookies,
  nightShiftEndTime,
  goldRushEndTime,
  berserkModeEndTime,
  cookieKingEndTime,
  clickFeverRemaining,
  cookieBombActiveUntil
}: ScoreDisplayProps) => {
  const now = Date.now();
  const { level: calculatedLevel, xpInCurrentLevel } = calculateLevelFromXP(experience);
  const xpForCurrentLevel = Math.floor(XP_PER_LEVEL_BASE * Math.pow(XP_MULTIPLIER, calculatedLevel - 1));
  const progress = Math.min(100, (xpInCurrentLevel / xpForCurrentLevel) * 100);

  const storagePercent = maxStorage > 0 ? Math.min(100, (score / maxStorage) * 100) : 0;

  const formatRemainingTime = (endTime?: number) => {
    if (!endTime) return null;
    const remaining = Math.max(0, endTime - now);
    if (remaining === 0) return null;

    const seconds = Math.floor((remaining / 1000) % 60);
    const minutes = Math.floor((remaining / (1000 * 60)) % 60);
    const hours = Math.floor(remaining / (1000 * 60 * 60));

    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    return `${seconds}s`;
  };

  return (
    <div className="flex flex-col gap-1 w-full px-4 pt-2">
      {/* Top Header: User Profile & Level */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border-2 border-primary/30 ring-2 ring-black/20 shadow-xl">
            <AvatarImage 
              src={customPhotoUrl || photoUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${username}`} 
              onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => {
                (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${username}`;
              }}
            />
            <AvatarFallback className="bg-primary/20 text-primary font-black uppercase text-xs">
              {username?.slice(0, 2) || 'PP'}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="text-sm font-black text-foreground/90 tracking-tight uppercase italic">{username}</span>
            <div className="flex items-center gap-1">
              <Trophy className="w-3 h-3 text-accent fill-accent/20" />
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Puppy Rank</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {/* Active Boosters Icons - Compact Version */}
          {nightShiftEndTime && nightShiftEndTime > now && (
            <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20">
              <Clock className="w-2.5 h-2.5 text-blue-400" />
              <span className="text-[7px] font-bold text-blue-400 font-mono">{formatRemainingTime(nightShiftEndTime)}</span>
            </motion.div>
          )}
          {goldRushEndTime && goldRushEndTime > now && (
            <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-yellow-500/10 border border-yellow-500/20">
              <Gem className="w-2.5 h-2.5 text-yellow-500" />
              <span className="text-[7px] font-bold text-yellow-500 font-mono">{formatRemainingTime(goldRushEndTime)}</span>
            </motion.div>
          )}
          {berserkModeEndTime && berserkModeEndTime > now && (
            <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-red-500/10 border border-red-500/20">
              <Zap className="w-2.5 h-2.5 text-red-500" />
              <span className="text-[7px] font-bold text-red-500 font-mono">{formatRemainingTime(berserkModeEndTime)}</span>
            </motion.div>
          )}
          {cookieKingEndTime && cookieKingEndTime > now && (
            <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
              <Crown className="w-2.5 h-2.5 text-amber-400" />
              <span className="text-[7px] font-bold text-amber-400 font-mono">{formatRemainingTime(cookieKingEndTime)}</span>
            </motion.div>
          )}
          {clickFeverRemaining && clickFeverRemaining > 0 && (
            <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20">
              <Target className="w-2.5 h-2.5 text-orange-500" />
              <span className="text-[7px] font-bold text-orange-500 font-mono">{clickFeverRemaining}</span>
            </motion.div>
          )}
          {cookieBombActiveUntil && cookieBombActiveUntil > now && (
            <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20">
              <CookingPot className="w-2.5 h-2.5 text-purple-400" />
              <span className="text-[7px] font-bold text-purple-400 font-mono">{formatRemainingTime(cookieBombActiveUntil)}</span>
            </motion.div>
          )}

          <Badge variant="outline" className="bg-primary/5 border-primary/10 text-primary font-black tracking-tighter uppercase italic px-1.5 py-0.5 text-[7px] shrink-0">
            <Zap className="w-2 h-2 mr-0.5 fill-primary" /> LVL {calculatedLevel}
          </Badge>
        </div>
      </div>

      {/* Main Score Area & Compact Storage Display */}
      <div className="flex justify-between items-end mt-1">
        <div className="flex flex-col flex-grow">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-[900] tracking-tighter text-foreground drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]">
              {formatNumber(score)}
            </span>
            <span className="text-primary font-black text-[10px] uppercase italic tracking-widest opacity-80">Biscuits</span>
          </div>

          {maxStorage > 0 && (
            <div className="mt-1 w-full max-w-[180px]">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1 text-[8px] font-black text-muted-foreground uppercase tracking-widest">
                  <Warehouse className="w-2 h-2 text-foreground/70" /> Silo {formatNumber(score)} / {formatNumber(maxStorage)}
                </div>
                <span className="text-[8px] font-black text-primary/80">{Math.floor(storagePercent)}%</span>
              </div>
              <div className="h-1 w-full bg-black/40 rounded-full border border-white/5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${storagePercent}%` }}
                  className={cn(
                    "h-full transition-colors duration-500",
                    storagePercent > 90 ? "bg-red-500" : storagePercent > 70 ? "bg-orange-400" : "bg-primary"
                  )}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col items-end shrink-0">
          <div className="glass-card px-2 py-1 rounded-lg border-primary/20 bg-primary/5 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-primary animate-pulse" />
            <span className="text-sm font-black italic text-primary">+{formatNumber(cps)}/s</span>
          </div>
        </div>
      </div>

      {/* Golden Cookies Display */}
      <div className="flex justify-end pr-1 -mt-1 h-4 items-center">
        <div className="flex items-center gap-1 text-[10px] font-bold text-amber-400 uppercase tracking-widest">
          <GoldenCookieIcon className="w-3 h-3" /> Goldene Kekse: {goldenCookies || 0}
        </div>
      </div>

      {/* Improved XP Bar */}
      <div className="relative mt-2">
        <div className="absolute -top-3 right-0 text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1">
          {formatNumber(calculateLevelFromXP(experience).xpInCurrentLevel)} <span className="text-[8px] opacity-40">/</span> {formatNumber(xpForCurrentLevel)} <span className="text-[8px] opacity-40">XP</span>
        </div>
        <div className="h-2 w-full bg-secondary/50 rounded-full border border-white/5 overflow-hidden shadow-inner">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ type: "spring", stiffness: 50, damping: 20 }}
            className="h-full bg-gradient-to-r from-primary via-accent to-primary relative"
          />
        </div>
      </div>
    </div>
  );
};

export default ScoreDisplay;
