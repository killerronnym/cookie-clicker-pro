'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    ShoppingBag, Clock, Zap, Gem, Target, Crown, Timer, Flame, 
    Sparkles, Lock, CheckCircle2, ChevronRight, Package, Gift, Star
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { blackMarketUpgradesList } from '@/lib/data';
import type { User, BlackMarketUpgrade } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

interface BackpackProps {
    isOpen: boolean;
    onClose: () => void;
    user: User;
    onActivateItem: (itemId: string, reward?: any, updatedUser?: User) => void;
}

const ITEM_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
    night_shift: Clock,
    click_fever: Target,
    free_spin: Gem,
    gold_rush: Gem,
    time_warp: Timer,
    invisible: Sparkles,
    berserk_mode: Flame,
    cookie_bomb: Flame,
    wild_card: Zap,
    cookie_king: Crown,
    legendary_recipe: Crown,
    lootbox: Gift,
    black_market_unlock: Lock,
    jackpot_package: Star,
    cookies_medium: Package,
    golden_cookies_1: Zap,
    golden_cookies_3: Sparkles,
};

const ITEM_COLORS: Record<string, string> = {
    night_shift: 'from-blue-600 to-indigo-700',
    click_fever: 'from-orange-500 to-red-600',
    free_spin: 'from-teal-500 to-cyan-600',
    gold_rush: 'from-yellow-500 to-amber-600',
    time_warp: 'from-purple-500 to-violet-700',
    invisible: 'from-slate-500 to-zinc-700',
    berserk_mode: 'from-red-600 to-rose-800',
    cookie_bomb: 'from-pink-500 to-rose-600',
    wild_card: 'from-green-500 to-emerald-600',
    cookie_king: 'from-yellow-400 to-amber-500',
    legendary_recipe: 'from-primary to-amber-600',
    lootbox: 'from-purple-600 to-blue-600',
    black_market_unlock: 'from-violet-600 to-fuchsia-700',
    jackpot_package: 'from-yellow-300 via-amber-500 to-yellow-600',
    cookies_medium: 'from-blue-400 to-indigo-500',
    golden_cookies_1: 'from-yellow-400 to-orange-500',
    golden_cookies_3: 'from-amber-400 to-yellow-500',
};

export default function Backpack({ isOpen, onClose, user, onActivateItem }: BackpackProps) {
    const { toast } = useToast();
    const [activating, setActivating] = useState<string | null>(null);

    // Get the backpack items (already unlocked/stored items)
    const backpackItems: string[] = Array.isArray(user.backpack) 
        ? user.backpack 
        : (typeof user.backpack === 'string' ? JSON.parse(user.backpack) : []);

    // List of "virtual" upgrades that can be in backpack but aren't in blackMarketUpgradesList
    const virtualItems: BlackMarketUpgrade[] = [
        { id: 'lootbox', name: 'Überraschungsbox', description: 'Enthält zufällige Belohnungen, Items oder Jackpots!', goldenCookieCost: 0, icon: Gift },
        { id: 'black_market_unlock', name: 'Hinterhof-Pass', description: 'Schaltet den Schwarzmarkt für 24 Stunden frei!', goldenCookieCost: 0, icon: Lock },
        { id: 'jackpot_package', name: 'Jackpot-Paket', description: 'Enthält 500.000 Kekse und 10 Goldene Kekse!', goldenCookieCost: 0, icon: Star },
        { id: 'cookies_medium', name: 'Mittlere Keks-Ladung', description: 'Enthält 25.000 Knabber-Kekse!', goldenCookieCost: 0, icon: Package },
        { id: 'golden_cookies_1', name: 'Gold-Paket (S)', description: 'Enthält 1 Goldenen Keks!', goldenCookieCost: 0, icon: Zap },
        { id: 'golden_cookies_3', name: 'Gold-Paket (M)', description: 'Enthält 3 Goldene Kekse!', goldenCookieCost: 0, icon: Sparkles },
    ];

    // Filter the full black market list to only those in the backpack
    const ownedItems = [...blackMarketUpgradesList, ...virtualItems].filter(item => 
        backpackItems.includes(item.id)
    );

    // Count how many of each item is in the backpack
    const itemCounts: Record<string, number> = {};
    backpackItems.forEach(id => {
        itemCounts[id] = (itemCounts[id] || 0) + 1;
    });

    const handleActivate = async (item: BlackMarketUpgrade) => {
        if (activating) return;
        setActivating(item.id);

        try {
            const res = await fetch('/api/user/action', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user.id,
                    action: item.id === 'lootbox' ? 'openLootbox' : 'activateBackpackItem',
                    payload: { itemId: item.id }
                })
            });

            if (res.ok) {
                const data = await res.json();
                if (item.id === 'lootbox') {
                    onActivateItem(item.id, data.reward, data.user);
                    onClose();
                } else {
                    toast({
                        title: `${item.name} aktiviert! ✅`,
                        description: item.description,
                    });
                    onActivateItem(item.id, undefined, data.user);
                }
            } else {
                const err = await res.json();
                toast({ title: 'Fehler', description: err.error, variant: 'destructive' });
            }
        } catch (e) {
            toast({ title: 'Verbindungsfehler', variant: 'destructive' });
        } finally {
            setActivating(null);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open: boolean) => !open && onClose()}>
            <DialogContent className="bg-zinc-950 border-white/10 text-foreground w-[95vw] max-w-md rounded-[2.5rem] p-0 overflow-hidden shadow-2xl z-[300]">
                {/* Header */}
                <div className="bg-gradient-to-b from-primary/20 to-transparent p-6 pb-4">
                    <DialogHeader>
                        <DialogTitle className="text-3xl font-black uppercase italic tracking-tighter flex items-center gap-3">
                            <ShoppingBag className="text-primary animate-bounce" size={28} />
                            Mein Rucksack
                        </DialogTitle>
                        <p className="text-zinc-500 font-bold uppercase text-[10px] tracking-[0.2em] mt-1">
                            {backpackItems.length === 0 
                                ? 'Noch keine Items freigeschaltet' 
                                : `${backpackItems.length} Item${backpackItems.length !== 1 ? 's' : ''} verfügbar`
                            }
                        </p>
                    </DialogHeader>
                </div>

                {/* Content */}
                <div className="p-4 pt-0 max-h-[65vh] overflow-y-auto no-scrollbar space-y-3 pb-6">
                    {backpackItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                            <Package size={60} className="text-zinc-700 mb-4" />
                            <h3 className="text-xl font-black uppercase italic text-zinc-600 tracking-tighter mb-2">
                                Rucksack leer!
                            </h3>
                            <p className="text-xs text-zinc-700 font-bold uppercase max-w-[200px] leading-relaxed">
                                Schließe Aufgaben ab und erhalte Lootboxen, um Items zu erhalten.
                            </p>
                        </div>
                    ) : (
                        <AnimatePresence>
                            {ownedItems.map((item, index) => {
                                const IconComponent = ITEM_ICONS[item.id] || Sparkles;
                                const colorClass = ITEM_COLORS[item.id] || 'from-primary to-amber-600';
                                const count = itemCounts[item.id] || 1;
                                const isActivating = activating === item.id;

                                return (
                                    <motion.div
                                        key={`${item.id}-${index}`}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                        className="relative bg-black/40 border border-white/10 rounded-3xl p-4 flex items-center gap-4 overflow-hidden group hover:border-primary/30 transition-all"
                                    >
                                        {/* Glow effect */}
                                        <div className={cn("absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity bg-gradient-to-br", colorClass)} />

                                        {/* Icon */}
                                        <div className={cn("w-14 h-14 rounded-2xl bg-gradient-to-br flex items-center justify-center shrink-0 shadow-lg relative", colorClass)}>
                                            <IconComponent size={24} className="text-white drop-shadow-md" />
                                            {count > 1 && (
                                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center text-[10px] font-black text-black">
                                                    {count}
                                                </div>
                                            )}
                                        </div>

                                        {/* Info */}
                                        <div className="flex-grow min-w-0 z-10">
                                            <h4 className="font-black uppercase italic text-sm text-white tracking-tight truncate">
                                                {item.name}
                                            </h4>
                                            <p className="text-[10px] text-zinc-500 font-bold leading-tight line-clamp-2">
                                                {item.description}
                                            </p>
                                            {item.effectDurationMinutes && (
                                                <Badge variant="outline" className="mt-1 text-[8px] font-black border-white/10 text-zinc-400 bg-white/5 h-4">
                                                    <Clock size={8} className="mr-1" />
                                                    {item.effectDurationMinutes >= 60 
                                                        ? `${item.effectDurationMinutes / 60}h`
                                                        : `${item.effectDurationMinutes} Min.`
                                                    }
                                                </Badge>
                                            )}
                                        </div>

                                        {/* Action */}
                                        <Button
                                            size="sm"
                                            onClick={() => handleActivate(item)}
                                            disabled={isActivating}
                                            className={cn(
                                                "shrink-0 h-10 font-black uppercase italic rounded-xl text-[10px] shadow-lg transition-transform active:scale-95 z-10",
                                                isActivating ? "opacity-50" : "bg-primary text-black hover:scale-105"
                                            )}
                                        >
                                            {isActivating ? (
                                                <div className="w-4 h-4 border-2 border-black/40 border-t-black rounded-full animate-spin" />
                                            ) : (
                                                <>
                                                    {item.id === 'lootbox' ? <Gift size={12} className="mr-1" /> : <Zap size={12} className="mr-1" />}
                                                    {item.id === 'lootbox' ? 'Öffnen' : 'Nutzen'}
                                                </>
                                            )}
                                        </Button>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    )}

                    {/* Info Section */}
                    <div className="mt-4 p-4 bg-primary/5 border border-primary/10 rounded-2xl">
                        <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest text-center leading-relaxed">
                            💡 Items im Rucksack werden durch Lootboxen aus Aufgaben oder spezielle Belohnungen erhalten.
                            Sie können jederzeit aktiviert werden, ohne den Schwarzmarkt zu besuchen.
                        </p>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
