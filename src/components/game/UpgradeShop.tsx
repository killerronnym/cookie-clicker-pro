import React from 'react';
import type { Upgrade } from '@/lib/types';
import UpgradeItem from './UpgradeItem';

interface UpgradeShopProps {
  upgrades: Upgrade[];
  userLevel: number;
  userScore: number;
  onBuy: (upgradeId: string) => void;
}

export default function UpgradeShop({ upgrades, userLevel, userScore, onBuy }: UpgradeShopProps) {
  // Sort all upgrades by required level
  const sortedUpgrades = [...upgrades].sort((a, b) => a.requiredLevel - b.requiredLevel);

  return (
    <div className="flex flex-col h-full w-full overflow-hidden">
      <div 
        className="flex-grow overflow-y-auto p-2 space-y-1.5 pb-20 custom-scrollbar"
        style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
      >
        {sortedUpgrades.map((upgrade) => (
          <UpgradeItem
            key={upgrade.id}
            upgrade={upgrade}
            userLevel={userLevel}
            onBuy={onBuy}
            canAfford={userScore >= upgrade.cost}
          />
        ))}

        {upgrades.length === 0 && (
          <div className="text-center py-10 opacity-20">
            <p className="font-black italic uppercase text-xs">Bald verfügbar...</p>
          </div>
        )}
      </div>
    </div>
  );
}

UpgradeShop.Item = UpgradeItem;
