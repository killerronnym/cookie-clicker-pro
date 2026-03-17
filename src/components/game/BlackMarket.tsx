import React, { useState, useRef } from 'react';
import type { User, BlackMarketUpgrade } from '@/lib/types';
import { blackMarketUpgradesList } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { Gem, Lock } from 'lucide-react';
import GoldenCookieIcon from '@/components/ui/GoldenCookieIcon';
import { cn } from '@/lib/utils';
import { useTelegram } from '@/hooks/use-telegram';
import LoreDialog from './LoreDialog';

interface BlackMarketProps {
  user: User;
  onBuyUpgrade: (upgradeId: string) => void;
  isMarketOpen: boolean;
}

const BlackMarket: React.FC<BlackMarketProps> = ({ user, onBuyUpgrade, isMarketOpen }) => {
  const { webApp } = useTelegram();
  const userGoldenCookies = user.goldenCookies || 0;
  const [selectedLoreItem, setSelectedLoreItem] = useState<any>(null);
  const [isLoreOpen, setIsLoreOpen] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState<string | null>(null);

  return (
    <div className="h-full w-full flex flex-col p-4 overflow-y-auto relative custom-scrollbar">
      <div className="absolute inset-[-100px] pointer-events-none opacity-[0.05] overflow-hidden rotate-[-12deg] flex flex-wrap gap-8 items-center justify-center animate-scroll-bg z-0">
        {Array.from({ length: 60 }).map((_, i) => <span key={i} className="text-xl font-black italic whitespace-nowrap px-4">Schwarzmarkt</span>)}
      </div>
      <h2 className="text-3xl font-black uppercase italic tracking-tighter text-amber-500 text-center mb-6 relative z-10 drop-shadow-[0_0_20px_rgba(245,158,11,0.2)]">Schwarzmarkt</h2>

      {!isMarketOpen && !user.isAdmin ? (
        <div className="flex flex-col items-center justify-center flex-grow text-center text-muted-foreground italic z-10">
          <Lock className="w-12 h-12 mb-4" />
          <p className="text-lg font-black">Der Schwarzmarkt ist geschlossen.</p>
          <p className="text-sm">Er öffnet zwischen 03:00 und 04:00 Uhr MEZ.</p>
        </div>
      ) : (
        <div className="space-y-4 relative z-10 pb-20">
          {blackMarketUpgradesList.map((upgrade) => {
            const canAfford = userGoldenCookies >= upgrade.goldenCookieCost;
            const isOneTimeAndClaimed = upgrade.isOneTimePurchase && user.legendaryRecipeClaimed;

            return (
              <div
                key={upgrade.id}
                onClick={() => {
                  setSelectedLoreItem(upgrade);
                  setIsLoreOpen(true);
                  if (webApp?.HapticFeedback) {
                    webApp.HapticFeedback.impactOccurred('light');
                  }
                }}
                className={cn(
                  "glass-card flex items-center gap-4 p-4 rounded-xl border transition-all active:scale-[0.98] select-none cursor-pointer",
                  canAfford && !isOneTimeAndClaimed
                    ? "border-amber-400/20 bg-amber-900/10"
                    : "border-white/5 bg-black/30 opacity-60"
                )}
                style={{ touchAction: 'pan-y' }}
              >
                <div className="flex-shrink-0 w-12 h-12 flex items-center justify-center bg-black/40 rounded-lg border border-white/5">
                  <upgrade.icon className="w-7 h-7 text-amber-400" />
                </div>
                <div className="flex-grow min-w-0">
                  <h3 className="font-black italic text-md text-foreground truncate">{upgrade.name}</h3>
                  <p className="text-[10px] text-muted-foreground line-clamp-1">{upgrade.description}</p>
                </div>
                <Button
                  onClick={async (e: React.MouseEvent) => {
                    e.stopPropagation();
                    if (isPurchasing) return;
                    setIsPurchasing(upgrade.id);
                    try {
                      await onBuyUpgrade(upgrade.id);
                    } finally {
                      setIsPurchasing(null);
                    }
                  }}
                  disabled={!canAfford || isOneTimeAndClaimed || isPurchasing === upgrade.id}
                  className={cn("h-12 w-28 shrink-0 flex flex-col gap-0.5 bg-amber-400 text-black font-black uppercase italic rounded-lg text-[10px] shadow-lg transition-transform active:scale-95",
                    (isOneTimeAndClaimed || !canAfford) && "opacity-50 grayscale",
                    isPurchasing === upgrade.id && "animate-pulse"
                  )}
                >
                  {isPurchasing === upgrade.id ? (
                     "Lädt..."
                  ) : isOneTimeAndClaimed ? (
                    "Gekauft"
                  ) : (
                    <>
                      <span className="text-[8px] opacity-60">ABRECHNEN</span>
                      <div className="flex items-center gap-1">
                        {upgrade.goldenCookieCost} <GoldenCookieIcon className="w-3 h-3" />
                      </div>
                    </>
                  )}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <LoreDialog
        isOpen={isLoreOpen}
        onOpenChange={setIsLoreOpen}
        item={selectedLoreItem}
      />
    </div>
  );
};

export default BlackMarket;
