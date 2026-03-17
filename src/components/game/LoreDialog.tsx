'use client';

import React from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { formatNumber } from '@/lib/utils';
import { Sparkles, History, Zap, TrendingUp } from 'lucide-react';

interface LoreDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    item: {
        name: string;
        description: string;
        story?: string;
        cost?: number;
        goldenCookieCost?: number;
        cps?: number;
        clickPower?: number;
        icon: React.ComponentType<{ className?: string }>;
    } | null;
}

export default function LoreDialog({ isOpen, onOpenChange, item }: LoreDialogProps) {
    if (!item) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-[90vw] w-[400px] bg-black/95 border-primary/20 backdrop-blur-3xl rounded-[2.5rem] p-0 overflow-hidden shadow-[0_0_50px_rgba(var(--primary),0.15)]">
                <div className="relative p-6 pb-2">
                    {/* Decorative background icon */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.03] pointer-events-none">
                        <item.icon className="w-64 h-64 text-primary" />
                    </div>

                    <DialogHeader className="relative z-10 flex flex-col items-center text-center">
                        <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mb-4 border border-primary/20 shadow-[0_0_20px_rgba(var(--primary),0.1)]">
                            <item.icon className="w-10 h-10 text-primary animate-pulse" />
                        </div>
                        <DialogTitle className="text-2xl font-black italic uppercase tracking-tighter text-white mb-1">
                            {item.name}
                        </DialogTitle>
                        <DialogDescription className="text-primary font-bold text-[10px] uppercase tracking-widest opacity-80 mb-4">
                            {item.description}
                        </DialogDescription>
                    </DialogHeader>

                    <ScrollArea className="h-[250px] relative z-10 pr-4 mt-2">
                        <div className="space-y-6">
                            {/* Lore Section */}
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-zinc-500 font-black text-[10px] uppercase tracking-widest italic border-b border-white/5 pb-1">
                                    <History className="w-3 h-3" />
                                    Die Geschichte
                                </div>
                                <p className="text-zinc-300 text-sm leading-relaxed font-medium italic">
                                    "{item.story || 'Einst in den vergessenen Archiven der Keks-Meister... Diese Geschichte muss noch geschrieben werden.'}"
                                </p>
                            </div>

                            {/* Stats Section */}
                            <div className="grid grid-cols-2 gap-3">
                                {item.cps !== undefined && item.cps > 0 && (
                                    <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
                                        <div className="flex items-center gap-2 text-zinc-500 font-black text-[9px] uppercase mb-1">
                                            <TrendingUp className="w-3 h-3" />
                                            Produktion
                                        </div>
                                        <div className="text-primary font-black italic text-lg whitespace-nowrap">
                                            +{formatNumber(item.cps)} <span className="text-[10px]">/s</span>
                                        </div>
                                    </div>
                                )}
                                {item.clickPower !== undefined && item.clickPower > 0 && (
                                    <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
                                        <div className="flex items-center gap-2 text-zinc-500 font-black text-[9px] uppercase mb-1">
                                            <Zap className="w-3 h-3" />
                                            Klick-Kraft
                                        </div>
                                        <div className="text-teal-400 font-black italic text-lg whitespace-nowrap">
                                            +{formatNumber(item.clickPower)} <span className="text-[10px]">/click</span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Price Info */}
                            <div className="bg-zinc-900/50 rounded-2xl p-4 flex items-center justify-between border border-white/5">
                                <div className="flex items-center gap-2 text-zinc-500 font-black text-[9px] uppercase">
                                    <Sparkles className="w-3 h-3" />
                                    Aktueller Wert
                                </div>
                                <div className="text-white font-black italic">
                                    {item.cost ? `🍪 ${formatNumber(item.cost)}` : item.goldenCookieCost ? `🌟 ${item.goldenCookieCost} GK` : 'KOSTENLOS'}
                                </div>
                            </div>
                        </div>
                    </ScrollArea>
                </div>

                <div className="p-4 bg-zinc-950 border-t border-white/5 flex justify-center">
                    <button
                        onClick={() => onOpenChange(false)}
                        className="px-8 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 text-[10px] font-black uppercase italic tracking-widest transition-colors"
                    >
                        Schließen
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
