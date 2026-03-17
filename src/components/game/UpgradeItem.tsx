import React, { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatNumber, cn } from '@/lib/utils';
import type { Upgrade } from '@/lib/types';
import { Lock } from 'lucide-react';
import { useTelegram } from '@/hooks/use-telegram';
import LoreDialog from './LoreDialog';

interface UpgradeItemProps {
  upgrade: Upgrade;
  userLevel: number;
  onBuy: (id: string) => void;
  canAfford: boolean;
}

const UpgradeItem: React.FC<UpgradeItemProps> = ({ upgrade, userLevel, onBuy, canAfford }) => {
  const { webApp } = useTelegram();
  const isLocked = userLevel < upgrade.requiredLevel;
  const [isLoreOpen, setIsLoreOpen] = useState(false);

  if (isLocked) {
    return (
      <Card className="relative overflow-hidden border-white/5 bg-black/40 opacity-60">
        <CardContent className="p-3 flex items-center gap-4">
          <div className="p-2 rounded-xl bg-zinc-900 text-zinc-600 border border-white/5">
            <Lock className="w-5 h-5" />
          </div>

          <div className="flex-grow min-w-0">
            <h4 className="font-black italic uppercase text-xs tracking-tight text-zinc-500">GESPERRT</h4>
            <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Benötigt Lvl. {upgrade.requiredLevel}</p>
          </div>

          <div className="shrink-0">
            <div className="h-9 w-16 rounded-xl bg-zinc-900 border border-white/5 flex items-center justify-center">
              <Lock className="w-4 h-4 text-zinc-700" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card
        className="relative overflow-hidden transition-all duration-300 border-white/5 bg-black/40 group hover:border-primary/30 active:scale-[0.98] select-none"
        style={{ touchAction: 'pan-y' }}
      >
        <CardContent className="p-3 flex items-center gap-4">
          <div 
            className="relative cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              setIsLoreOpen(true);
              if (webApp?.HapticFeedback) {
                webApp.HapticFeedback.impactOccurred('light');
              }
            }}
          >
            <div className={cn("p-2 rounded-xl transition-colors", canAfford ? 'bg-primary/20 text-primary' : 'bg-zinc-800 text-zinc-500')}>
              <upgrade.icon className="w-5 h-5" />
            </div>
            {upgrade.owned > 0 && (
              <div className="absolute -top-2 -right-2 bg-orange-500 text-black text-[9px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-black">
                {upgrade.owned}
              </div>
            )}
          </div>

          <div className="flex-grow min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <h4 className="font-black italic uppercase text-xs tracking-tight truncate">{upgrade.name}</h4>
            </div>
            <p className="text-[9px] text-muted-foreground leading-tight line-clamp-1 mb-1">{upgrade.description}</p>
            <div className="flex items-center gap-3">
              {upgrade.cps > 0 && (
                <span className="text-[10px] font-black text-primary uppercase italic tracking-tight">
                  +{formatNumber(upgrade.cps)} / s
                </span>
              )}
              {upgrade.clickPower && (
                <span className="text-[10px] font-black text-teal-400 uppercase italic tracking-tight">
                  +{formatNumber(upgrade.clickPower)} / Klick
                </span>
              )}
            </div>
          </div>

          <div className="shrink-0">
            <Button
              size="sm"
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                onBuy(upgrade.id);
              }}
              disabled={!canAfford}
              className={cn(
                "h-8 w-20 rounded-lg font-[900] uppercase italic text-[9px] flex flex-col gap-0 transition-all",
                canAfford
                  ? "bg-gradient-to-br from-orange-400 to-orange-600 text-white shadow-[0_4px_15px_rgba(249,115,22,0.3)] hover:scale-105 active:scale-95"
                  : "bg-zinc-800 text-zinc-500"
              )}
            >
              <span className="text-[8px] opacity-80 leading-none mb-0.5">KAUFEN</span>
              <span className="flex items-center gap-1 leading-none">
                🍪 {formatNumber(upgrade.cost)}
              </span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <LoreDialog
        isOpen={isLoreOpen}
        onOpenChange={setIsLoreOpen}
        item={upgrade}
      />
    </>
  );
};

export default UpgradeItem;
