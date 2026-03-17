'use client';

import { useState, useMemo, useEffect, useCallback, memo } from 'react';
import type { User as DBUser } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger
} from '@/components/ui/tabs';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useTelegram } from '@/hooks/use-telegram';
import { Switch } from '@/components/ui/switch';
import { upgradesList } from '@/lib/data';
import {
    MousePointer2, Utensils, Zap, Store, Factory, Rocket, Warehouse,
    Clock, Target, Dices, Gem, Diamond, Aperture, Heart, Crown,
    CookingPot, Magnet, ShieldCheck, History as HistoryIcon, Users,
    MonitorOff, Search, RefreshCw, ChevronRight, UserMinus, UserPlus,
    ShieldPlus, Lock as LockIcon, Unlock as UnlockIcon, Sparkles, Trash2, Trophy, ShieldX, ScrollText, Circle,
    Gift
} from 'lucide-react';
import { calculateLevelFromXP } from '@/lib/level-system';

interface User {
    id: string;
    username?: string;
    firstName?: string;
    score: number;
    level: number;
    isModerator: boolean;
    isAdmin: boolean;
    isBanned: boolean;
    lastActive: string;
    photoUrl?: string;
    upgrades: any;
    blackMarketSpins?: number;
    legendaryRecipeClaimed?: boolean;
    nightShiftEndTime?: number;
    goldRushEndTime?: number;
    berserkModeEndTime?: number;
    cookieKingEndTime?: number;
    experience?: number;
    availableSpins?: number;
    bonusSpins?: number;
    goldenCookies?: number;
    clickFeverRemaining?: number;
    customPhotoUrl?: string;
}

interface AdminLog {
    id: number;
    adminId: string;
    adminName: string;
    targetId: string | null;
    targetName: string | null;
    action: string;
    details: string | null;
    timestamp: string;
}

// Unified User Detail Dialog Component
const UserDetailDialog = ({
    user: u,
    open,
    onOpenChange,
    onAction,
    now
}: {
    user: User | null,
    open: boolean,
    onOpenChange: (open: boolean) => void,
    onAction: (userId: string, name: string, action: string, data?: any) => Promise<void>,
    now: number
}) => {
    const [localCookiesAmount, setLocalCookiesAmount] = useState(1000);
    const [localGCAmount, setLocalGCAmount] = useState(10);
    const [localSpinsAmount, setLocalSpinsAmount] = useState(10);

    // Sync local state when user changes
    useEffect(() => {
        if (u) {
            setLocalCookiesAmount(1000);
            setLocalGCAmount(10);
            setLocalSpinsAmount(10);
        }
    }, [u?.id]);

    if (!u) return null;
    
    const userLevel = calculateLevelFromXP(u.experience || 0).level;
    const lastActiveTime = u.lastActive ? new Date(u.lastActive).getTime() : 0;
    const isOnline = now - lastActiveTime < 15000;

    const activeBuffs = [];
    if (u.nightShiftEndTime && u.nightShiftEndTime > now) activeBuffs.push({ icon: Clock, label: 'Nachtschicht', color: 'text-blue-400' });
    if (u.goldRushEndTime && u.goldRushEndTime > now) activeBuffs.push({ icon: Gem, label: 'Goldrausch', color: 'text-yellow-400' });
    if (u.berserkModeEndTime && u.berserkModeEndTime > now) activeBuffs.push({ icon: Zap, label: 'Berserk-Modus', color: 'text-red-500' });
    if (u.clickFeverRemaining && u.clickFeverRemaining > 0) activeBuffs.push({ icon: Target, label: 'Klick-Fieber', color: 'text-orange-500' });
    if (u.cookieKingEndTime && u.cookieKingEndTime > now) activeBuffs.push({ icon: Crown, label: 'Cookie-König', color: 'text-yellow-300' });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-zinc-950 border-primary/30 text-foreground w-[95vw] max-w-sm rounded-[2.5rem] p-6 z-[110] shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden">
                <DialogHeader className="flex flex-col items-center gap-3">
                    <div className="relative">
                        <Avatar className="h-20 w-20 border-4 border-primary/20 bg-black/40">
                            <AvatarImage 
                                src={u.customPhotoUrl || u.photoUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${u.firstName}`} 
                                onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => {
                                    (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${u.firstName}`;
                                }}
                            />
                            <AvatarFallback className="text-2xl font-black">{(u.firstName || "U").slice(0, 1)}</AvatarFallback>
                        </Avatar>
                        <div className={cn("absolute bottom-1 right-1 w-5 h-5 rounded-full border-4 border-zinc-950", isOnline ? "bg-green-500" : "bg-zinc-600")} />
                    </div>
                    <DialogTitle className="uppercase italic font-black text-center text-2xl text-primary tracking-tighter w-full">{u.firstName}</DialogTitle>
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-black italic">LEVEL {userLevel}</Badge>
                </DialogHeader>

                {activeBuffs.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4 p-3 bg-black/40 rounded-2xl border border-white/5">
                        <span className="text-[8px] font-black uppercase text-muted-foreground w-full mb-1">Aktive Buffs</span>
                        {activeBuffs.map((b, i) => (
                            <Badge key={i} variant="outline" className={cn("text-[8px] font-black border-none bg-white/5 gap-1", b.color)}>
                                <b.icon size={10} /> {b.label}
                            </Badge>
                        ))}
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onAction(u.id, u.firstName || 'User', 'clear_buffs')}
                            className="h-6 text-[8px] font-black uppercase text-red-400 hover:text-red-500 hover:bg-red-500/10 ml-auto"
                        >
                            Alle löschen
                        </Button>
                    </div>
                )}

                <Tabs defaultValue="status" className="w-full">
                    <TabsList className="grid w-full grid-cols-4 bg-black/40 rounded-xl mb-4 h-10">
                        <TabsTrigger value="status" className="text-[9px] font-black uppercase italic data-[state=active]:text-primary">Status</TabsTrigger>
                        <TabsTrigger value="upgrades" className="text-[9px] font-black uppercase italic data-[state=active]:text-primary">Shop</TabsTrigger>
                        <TabsTrigger value="blackmarket" className="text-[9px] font-black uppercase italic data-[state=active]:text-primary">Markt</TabsTrigger>
                        <TabsTrigger value="management" className="text-[9px] font-black uppercase italic data-[state=active]:text-red-500">Admin</TabsTrigger>
                    </TabsList>

                    <TabsContent value="status" className="space-y-4 focus-visible:outline-none">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                                <p className="text-[8px] font-black uppercase text-muted-foreground mb-1">Total Cookies</p>
                                <p className="text-sm font-black font-mono text-primary">{Math.floor(u.score || 0).toLocaleString()}</p>
                            </div>
                            <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                                <p className="text-[8px] font-black uppercase text-muted-foreground mb-1">Goldene Kekse</p>
                                <p className="text-sm font-black font-mono text-yellow-500">{u.goldenCookies || 0}</p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <Input
                                        type="number"
                                        value={localCookiesAmount}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLocalCookiesAmount(parseInt(e.target.value))}
                                        className="h-10 bg-black/40 border-primary/20 font-mono text-xs pl-8 rounded-xl"
                                    />
                                    <Trophy className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary/40" />
                                </div>
                                <div className="flex gap-1">
                                    <Button onClick={() => onAction(u.id, u.firstName || 'User', 'gift', { amount: localCookiesAmount })} className="h-10 bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 rounded-xl font-black uppercase text-[10px] px-4 flex-1">
                                        + Geben
                                    </Button>
                                    <Button onClick={() => onAction(u.id, u.firstName || 'User', 'gift', { amount: -localCookiesAmount })} className="h-10 bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 rounded-xl font-black uppercase text-[10px] px-4">
                                        -
                                    </Button>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <Input
                                        type="number"
                                        value={localGCAmount}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLocalGCAmount(parseInt(e.target.value))}
                                        className="h-10 bg-black/40 border-yellow-500/20 font-mono text-xs pl-8 rounded-xl"
                                    />
                                    <Gem className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-yellow-500/40" />
                                </div>
                                <div className="flex gap-1">
                                    <Button onClick={() => onAction(u.id, u.firstName || 'User', 'gift_golden_cookies', { amount: localGCAmount })} className="h-10 bg-yellow-500/20 text-yellow-500 border border-yellow-500/30 hover:bg-yellow-500/30 rounded-xl font-black uppercase text-[10px] px-4 flex-1">
                                        + Geben
                                    </Button>
                                    <Button onClick={() => onAction(u.id, u.firstName || 'User', 'gift_golden_cookies', { amount: -localGCAmount })} className="h-10 bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 rounded-xl font-black uppercase text-[10px] px-4">
                                        -
                                    </Button>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <Input
                                        type="number"
                                        value={localSpinsAmount}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLocalSpinsAmount(parseInt(e.target.value))}
                                        className="h-10 bg-black/40 border-teal-500/20 font-mono text-xs pl-8 rounded-xl"
                                    />
                                    <Dices className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-teal-500/40" />
                                </div>
                                <div className="flex gap-1">
                                    <Button onClick={() => onAction(u.id, u.firstName || 'User', 'spins', { amount: localSpinsAmount })} className="h-10 bg-teal-500/20 text-teal-500 border border-teal-500/30 hover:bg-teal-500/30 rounded-xl font-black uppercase text-[10px] px-4 flex-1">
                                        + Spins
                                    </Button>
                                    <Button onClick={() => onAction(u.id, u.firstName || 'User', 'spins', { amount: -localSpinsAmount })} className="h-10 bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 rounded-xl font-black uppercase text-[10px] px-4">
                                        -
                                    </Button>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <Button onClick={() => onAction(u.id, u.firstName || 'User', 'level_up', { amount: 1 })} variant="outline" className="flex-1 h-11 border-primary/20 bg-primary/5 rounded-xl font-black uppercase text-[10px] hover:bg-primary/10">
                                    <Trophy size={14} className="mr-2 text-primary" /> + LVL
                                </Button>
                                <Button onClick={() => onAction(u.id, u.firstName || 'User', 'lootbox')} variant="outline" className="flex-1 h-11 border-purple-500/20 bg-purple-500/5 rounded-xl font-black uppercase text-[10px] hover:bg-purple-500/10">
                                    <Gift size={14} className="mr-2 text-purple-400" /> Lootbox Senden
                                </Button>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="upgrades" className="space-y-2 focus-visible:outline-none">
                        <div className="bg-black/40 rounded-2xl p-4 border border-white/5">
                            <h4 className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-2 mb-3">
                                <MonitorOff size={12} /> Shop System Upgrades
                            </h4>
                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                                {upgradesList.map((upgrade: any) => {
                                    const level = (u.upgrades as any)?.[upgrade.id] || 0;
                                    const Icon = upgrade.icon;
                                    return (
                                        <div key={upgrade.id} className="flex items-center justify-between p-2 bg-white/5 rounded-xl border border-white/5">
                                            <div className="flex items-center gap-3">
                                                <div className="p-1.5 bg-primary/10 rounded-lg text-primary">
                                                    <Icon size={14} />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-[9px] font-black uppercase text-zinc-300">{upgrade.name}</span>
                                                    <span className="text-[10px] font-mono text-primary">LVL {level}</span>
                                                </div>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button size="icon" variant="ghost" className="h-7 w-7 rounded-lg text-red-400 hover:bg-red-400/10" onClick={() => onAction(u.id, u.firstName || 'User', 'update_upgrade', { upgradeId: upgrade.id, newLevel: Math.max(0, level - 1) })}>
                                                    <UserMinus size={14} />
                                                </Button>
                                                <Button size="icon" variant="ghost" className="h-7 w-7 rounded-lg text-green-400 hover:bg-green-400/10" onClick={() => onAction(u.id, u.firstName || 'User', 'update_upgrade', { upgradeId: upgrade.id, newLevel: level + 1 })}>
                                                    <UserPlus size={14} />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="blackmarket" className="space-y-2 focus-visible:outline-none">
                        <div className="bg-black/40 rounded-2xl p-4 border border-white/5">
                            <h4 className="text-[10px] font-black uppercase text-zinc-400 flex items-center gap-2 mb-3">
                                <Sparkles size={12} /> Schwarzmarkt & Booster
                            </h4>
                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { id: 'nightShiftEndTime', dbId: 'night_shift', name: 'Nachtschicht', icon: Clock },
                                        { id: 'goldRushEndTime', dbId: 'gold_rush', name: 'Goldrausch', icon: Gem },
                                        { id: 'berserkModeEndTime', dbId: 'berserk', name: 'Berserk', icon: Zap },
                                        { id: 'cookieKingEndTime', dbId: 'cookie_king', name: 'König', icon: Crown }
                                    ].map(b => {
                                        const nowTime = Date.now();
                                        const isActive = (u as any)[b.id] && (u as any)[b.id] > nowTime;
                                        return (
                                            <Button
                                                key={b.id}
                                                size="sm"
                                                variant="outline"
                                                onClick={() => onAction(u.id, u.firstName || 'User', 'update_booster', { boosterId: b.dbId, active: !isActive })}
                                                className={cn("h-10 text-[8px] font-black uppercase gap-2 rounded-xl", isActive ? "bg-primary/20 text-primary border-primary/30" : "opacity-50")}
                                            >
                                                <b.icon size={12} /> {b.name}
                                            </Button>
                                        );
                                    })}
                                </div>

                                <div className="space-y-2 pt-2 border-t border-white/5">
                                    <div className="flex items-center justify-between">
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-black uppercase text-zinc-400 italic">Extra Spins (Bonus)</span>
                                            <span className="text-[7px] text-muted-foreground uppercase">Gesamt: {((u.availableSpins || 0) + (u.bonusSpins || 0)).toFixed(0)}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => onAction(u.id, u.firstName || 'User', 'spins', { amount: -1 })}>
                                                <UserMinus size={12} />
                                            </Button>
                                            <span className="text-xs font-mono font-black">{u.bonusSpins || 0}</span>
                                            <Button size="icon" variant="ghost" className="h-6 w-6 text-primary" onClick={() => onAction(u.id, u.firstName || 'User', 'spins', { amount: 1 })}>
                                                <UserPlus size={12} />
                                            </Button>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-black uppercase text-zinc-400 italic">Legendäres Rezept</span>
                                            <span className={cn("text-[7px] font-bold uppercase", u.legendaryRecipeClaimed ? "text-red-400" : "text-green-400")}>
                                                {u.legendaryRecipeClaimed ? "Genutzt (Deaktiviert)" : "Aktiv"}
                                            </span>
                                        </div>
                                        <Switch checked={!u.legendaryRecipeClaimed} onCheckedChange={() => onAction(u.id, u.firstName || 'User', 'update_upgrade', { upgradeId: 'legendary_recipe', newLevel: u.legendaryRecipeClaimed ? 0 : 1 })} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="management" className="space-y-3 focus-visible:outline-none">
                        <div className="grid grid-cols-2 gap-2">
                            <Button onClick={() => onAction(u.id, u.firstName || 'User', 'toggle_moderator', { isModerator: !u.isModerator })} variant="outline" className={cn("h-14 flex flex-col gap-1 border-white/10 rounded-2xl font-black uppercase text-[9px]", u.isModerator ? "text-teal-400 border-teal-500/20 bg-teal-500/5" : "text-muted-foreground opacity-50")}>
                                <ShieldPlus size={16} /> {u.isModerator ? 'Moderator entziehen' : 'Moderator machen'}
                            </Button>
                            <Button onClick={() => onAction(u.id, u.firstName || 'User', 'toggle_admin', { isAdmin: !u.isAdmin })} variant="outline" className={cn("h-14 flex flex-col gap-1 border-white/10 rounded-2xl font-black uppercase text-[9px]", u.isAdmin ? "text-primary border-primary/20 bg-primary/5" : "text-muted-foreground opacity-50")}>
                                <Crown size={16} /> {u.isAdmin ? 'Admin entziehen' : 'Admin machen'}
                            </Button>
                        </div>

                        <div className="flex gap-2">
                            <Button onClick={() => onAction(u.id, u.firstName || 'User', 'reset_tasks')} variant="outline" className="flex-1 h-12 flex items-center justify-center gap-2 border-primary/20 bg-primary/5 rounded-2xl font-black uppercase text-[10px] text-primary hover:bg-primary/10">
                                <RefreshCw size={14} /> Aufgaben Reset
                            </Button>
                            <Button onClick={() => onAction(u.id, u.firstName || 'User', 'ban', { status: !u.isBanned })} variant="outline" className={cn("flex-1 h-12 flex items-center justify-center gap-2 border-white/10 rounded-2xl font-black uppercase text-[10px] transition-all", u.isBanned ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-red-500/10 text-red-500 border-red-500/20")}>
                                {u.isBanned ? <UnlockIcon size={14} /> : <LockIcon size={14} />}
                                {u.isBanned ? "Entsperren" : "Bannen"}
                            </Button>
                        </div>

                        <div className="flex gap-2">
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" className="flex-1 h-10 rounded-xl text-muted-foreground hover:text-white font-black uppercase text-[8px] hover:bg-red-500/10">Progress Reset</Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="bg-zinc-950 border-red-500/50 z-[120] rounded-[2rem]">
                                    <AlertDialogHeader>
                                        <AlertDialogTitle className="text-red-500 font-black uppercase text-xl italic tracking-tighter">Bist du sicher?</AlertDialogTitle>
                                        <AlertDialogDescription className="text-zinc-400 text-sm">Reset für <strong>{u.firstName}</strong>.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="gap-2">
                                        <AlertDialogCancel className="bg-transparent border-white/10 rounded-xl">Abbrechen</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => onAction(u.id, u.firstName || 'User', 'reset_all')} className="bg-red-600 text-white font-black uppercase rounded-xl border-none">Fortschritt löschen</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>

                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" className="flex-1 h-10 rounded-xl font-black uppercase text-[8px]">Account löschen</Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="bg-red-950 border-red-500 z-[120] rounded-[2rem]">
                                    <AlertDialogHeader>
                                        <AlertDialogTitle className="text-white font-black uppercase text-2xl italic tracking-tighter">Account killen?</AlertDialogTitle>
                                        <AlertDialogDescription className="text-red-100/60 text-sm">Lösche <strong>{u.firstName}</strong> komplett.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="gap-2 mt-4">
                                        <AlertDialogCancel className="bg-black/20 border-white/10 text-white rounded-xl">Nein</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => onAction(u.id, u.firstName || 'User', 'delete')} className="bg-white text-red-600 font-black uppercase rounded-xl border-none hover:bg-zinc-200">Ja, löschen</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
};

// Memoized User Row Component
const UserRow = memo(({
    u,
    now,
    onSelect
}: {
    u: User,
    now: number,
    onSelect: (id: string) => void
}) => {
    const userLevel = calculateLevelFromXP(u.experience || 0).level;
    const lastActiveTime = u.lastActive ? new Date(u.lastActive).getTime() : 0;
    const isOnline = now - lastActiveTime < 15000;

    const activeBuffs = [];
    if (u.nightShiftEndTime && u.nightShiftEndTime > now) activeBuffs.push({ icon: Clock, color: 'text-blue-400' });
    if (u.goldRushEndTime && u.goldRushEndTime > now) activeBuffs.push({ icon: Gem, color: 'text-yellow-400' });
    if (u.berserkModeEndTime && u.berserkModeEndTime > now) activeBuffs.push({ icon: Zap, color: 'text-red-500' });
    if (u.clickFeverRemaining && u.clickFeverRemaining > 0) activeBuffs.push({ icon: Target, color: 'text-orange-500' });
    if (u.cookieKingEndTime && u.cookieKingEndTime > now) activeBuffs.push({ icon: Crown, color: 'text-yellow-300' });

    return (
        <div
            onClick={() => onSelect(u.id)}
            className="flex items-center justify-between p-4 bg-white/5 border border-white/5 rounded-[2rem] hover:bg-white/10 transition-all cursor-pointer group relative overflow-hidden"
        >
            <div className="flex items-center gap-4 z-10 w-full">
                <div className="relative shrink-0">
                    <Avatar className="h-12 w-12 border-2 border-primary/20 bg-black/40">
                        <AvatarImage 
                            src={u.customPhotoUrl || u.photoUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${u.firstName}`} 
                            onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => {
                                (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${u.firstName}`;
                            }}
                        />
                        <AvatarFallback className="font-black">{(u.firstName || 'U').slice(0, 1)}</AvatarFallback>
                    </Avatar>
                    <div className={cn("absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-4 border-zinc-950", isOnline ? "bg-green-500" : "bg-zinc-600")} />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <p className="font-black text-sm uppercase italic tracking-tighter truncate max-w-[120px]">
                            {u.firstName}
                        </p>
                        <Badge className="bg-primary/10 text-primary border-primary/20 text-[8px] h-4 font-black italic">LVL {userLevel}</Badge>
                        {u.isModerator && <Badge variant="secondary" className="bg-teal-500/20 text-teal-400 border-none text-[8px] h-4">MOD</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <p className="text-[10px] text-muted-foreground font-mono uppercase font-bold">{Math.floor(u.score || 0).toLocaleString()} 🍪</p>
                        {activeBuffs.length > 0 && (
                            <div className="flex gap-1">
                                {activeBuffs.map((b, i) => <b.icon key={i} size={10} className={cn(b.color, "animate-pulse")} />)}
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex flex-col items-end gap-1 z-10">
                <span className={cn("text-[7px] font-black uppercase tracking-widest", isOnline ? "text-green-500" : "text-zinc-500")}>
                    {isOnline ? "Backt gerade" : "Zuletzt online"}
                </span>
                {!isOnline && u.lastActive && (
                    <span className="text-[7px] text-zinc-500 font-bold uppercase tabular-nums">
                        {new Date(u.lastActive).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </span>
                )}
                <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg shrink-0 hover:bg-primary/10 group">
                    <ChevronRight size={18} className="text-primary/40 group-hover:text-primary transition-colors" />
                </Button>
            </div>
        </div>
    );
});

export default function AdminDashboard({ adminKey: propKey, onActionSuccess }: { adminKey?: string; onActionSuccess?: (targetId: string, action: string) => void }) {
    const { toast } = useToast();
    const { user: currentUser } = useTelegram();
    
    // Auth logic: Prop > LocalStorage > Env > Hardcoded Fallback
    const getFinalKey = useCallback(() => {
        const hardcodedFallback = "Ronny22092020@";
        return propKey || (typeof window !== 'undefined' ? localStorage.getItem('adminKey') : '') || process.env.NEXT_PUBLIC_ADMIN_KEY || hardcodedFallback;
    }, [propKey]);

    const [manualKey, setManualKey] = useState("");
    const finalKey = manualKey || getFinalKey();
    const [isAuthorizedState, setIsAuthorizedState] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [showLogs, setShowLogs] = useState(false);
    const [onlineOnly, setOnlineOnly] = useState(false);
    const [now, setNow] = useState(Date.now());
    const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
    const [isTradingEnabled, setIsTradingEnabled] = useState(false);
    const [users, setUsers] = useState<User[]>([]);
    const [totalUsersCount, setTotalUsersCount] = useState(0);
    const [logs, setLogs] = useState<AdminLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [browsingId, setBrowsingId] = useState<string | null>(null);

    const fetchSettings = useCallback(async () => {
        try {
            const res = await fetch('/api/admin', {
                headers: { 'x-admin-key': finalKey }
            });
            if (res.status === 401) {
                setIsAuthorizedState(false);
            } else if (res.ok) {
                setIsAuthorizedState(true);
                const data = await res.json();
                setIsMaintenanceMode(data.maintenanceMode);
                setIsTradingEnabled(data.tradingEnabled || false);
            }
        } catch (e) {
            console.error("Failed to fetch settings:", e);
        }
    }, [finalKey]);

    const fetchUsers = useCallback(async (isInitial = false) => {
        if (isInitial) setLoading(true);
        try {
            const res = await fetch('/api/admin/users', {
                headers: { 'x-admin-key': finalKey }
            });
            if (res.status === 401) {
                setIsAuthorizedState(false);
            } else if (res.ok) {
                setIsAuthorizedState(true);
                const data = await res.json();
                if (data.users) {
                    setUsers(data.users);
                    setTotalUsersCount(data.totalCount || data.users.length);
                } else {
                    setUsers(data);
                    setTotalUsersCount(data.length);
                }
            }
        } catch (e) {
            console.error("Failed to fetch users:", e);
        } finally {
            if (isInitial) setLoading(false);
        }
    }, [finalKey]);

    const fetchLogs = useCallback(async () => {
        try {
            const res = await fetch('/api/admin/logs', {
                headers: { 'x-admin-key': finalKey }
            });
            if (res.ok) {
                const data = await res.json();
                setLogs(data);
            }
        } catch (e) {
            console.error("Failed to fetch logs:", e);
        }
    }, [finalKey]);

    useEffect(() => {
        fetchSettings();
        fetchUsers(true);
        fetchLogs();
        
        if (finalKey && finalKey !== '') {
            localStorage.setItem('adminKey', finalKey);
        }
    }, [fetchSettings, fetchUsers, fetchLogs, finalKey]);

    const handleMaintenanceToggle = async (checked: boolean) => {
        try {
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'x-admin-key': finalKey 
                },
                body: JSON.stringify({
                    maintenanceMode: checked,
                    adminId: currentUser?.id,
                    adminName: currentUser?.first_name
                })
            });

            if (res.ok) {
                setIsMaintenanceMode(checked);
                toast({
                    title: checked ? "Wartungsmodus Aktiviert" : "Wartungsmodus Deaktiviert",
                    variant: checked ? "destructive" : "default"
                });
                fetchLogs();
            } else {
                throw new Error("Failed to update");
            }
        } catch (e) {
            console.error("Failed to update maintenance mode", e);
            toast({ variant: "destructive", title: "Fehler beim Speichern" });
        }
    };

    const handleTradingToggle = async (checked: boolean) => {
        try {
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'x-admin-key': finalKey 
                },
                body: JSON.stringify({
                    tradingEnabled: checked,
                    adminId: currentUser?.id,
                    adminName: currentUser?.first_name
                })
            });

            if (res.ok) {
                setIsTradingEnabled(checked);
                toast({
                    title: checked ? "Marktplatz Aktiviert" : "Marktplatz Deaktiviert",
                });
                fetchLogs();
            } else {
                throw new Error("Failed to update");
            }
        } catch (e) {
            console.error("Failed to update trading mode", e);
            toast({ variant: "destructive", title: "Fehler beim Speichern" });
        }
    };

    useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), 5000);
        return () => clearInterval(interval);
    }, []);

    const handleAction = async (userId: string, name: string, action: string, data?: any) => {
        try {
            let payload: any = data || {};

            const res = await fetch('/api/admin/users', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'x-admin-key': finalKey
                },
                body: JSON.stringify({
                    userId,
                    action,
                    data: payload,
                    adminId: currentUser?.id,
                    adminName: currentUser?.first_name
                })
            });

            if (res.ok) {
                toast({ title: "Aktion erfolgreich" });
                fetchUsers(false);
                fetchLogs();
                if (onActionSuccess) {
                    onActionSuccess(userId, action);
                }
            } else {
                const err = await res.json();
                throw new Error(err.error || "Aktion fehlgeschlagen");
            }
        } catch (e: any) {
            console.error("Admin Action Error:", e);
            toast({ variant: "destructive", title: "Fehler", description: e.message });
        }
    };

    const filteredUsers = useMemo(() => {
        return users.filter(u => {
            const matchesSearch = (u.firstName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                (u.username || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                u.id.includes(searchTerm);

            if (!matchesSearch) return false;

            if (onlineOnly) {
                const lastActiveTime = u.lastActive ? new Date(u.lastActive).getTime() : 0;
                const isOnline = now - lastActiveTime < 15000;
                return isOnline || u.id === browsingId;
            }

            return true;
        });
    }, [users, searchTerm, onlineOnly, now, browsingId]);

    const handleSetManualKey = () => {
        if (manualKey) {
            localStorage.setItem('adminKey', manualKey);
            setIsAuthorizedState(true);
            toast({ title: "Key gesetzt! Bitte aktualisieren." });
        }
    };

    if (!isAuthorizedState) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center gap-6 bg-black/80 backdrop-blur-3xl">
                <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20 shadow-[0_0_30px_rgba(239,68,68,0.1)]">
                    <LockIcon size={40} className="text-red-500" />
                </div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-black uppercase italic tracking-tighter text-white">Zugriff Verweigert</h2>
                    <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Admin-Key ist ungültig oder abgelaufen</p>
                </div>
                <div className="w-full max-w-xs space-y-3">
                    <Input 
                        type="password" 
                        placeholder="ADMIN-KEY EINGEBEN" 
                        value={manualKey} 
                        onChange={(e) => setManualKey(e.target.value)}
                        className="bg-white/5 border-white/10 rounded-2xl h-14 text-center font-black tracking-widest placeholder:text-zinc-700 focus:border-primary/50 transition-all"
                    />
                    <Button 
                        onClick={handleSetManualKey}
                        className="w-full h-14 bg-primary text-black font-black uppercase italic rounded-2xl shadow-[0_0_20px_rgba(255,215,0,0.1)] hover:scale-[1.02] active:scale-95 transition-all"
                    >
                        Verifizieren
                    </Button>
                </div>
                <div className="pt-4 space-y-1">
                     <p className="text-[8px] text-zinc-600 uppercase font-black tracking-widest">Wende dich an den Systemadministrator für den Zugriff.</p>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex flex-col h-full w-full items-center justify-center p-8 gap-4 bg-black/60 backdrop-blur-xl">
                 <RefreshCw className="h-10 w-10 text-primary animate-spin opacity-40" />
                 <p className="text-[10px] font-black uppercase italic tracking-widest text-primary/40 animate-pulse">Lade Panel...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full w-full bg-black/60 backdrop-blur-xl p-4 gap-4 overflow-hidden relative">
            <div className="flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                    <ShieldCheck className="text-primary h-6 w-6" />
                    <h2 className="text-xl font-black uppercase italic tracking-tighter text-primary">Overlord Panel</h2>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setOnlineOnly(!onlineOnly)}
                        className={cn("rounded-xl", onlineOnly ? "bg-green-500/20 text-green-500" : "text-zinc-500")}
                    >
                        <Users size={20} />
                    </Button>
                    <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setShowLogs(!showLogs)}
                        className={cn("rounded-xl", showLogs ? "bg-primary text-black" : "text-zinc-500")}
                    >
                        <HistoryIcon size={20} />
                    </Button>
                    <Badge variant="outline" className="font-mono text-[10px] bg-primary/10 border-primary/20 text-primary">
                        {totalUsersCount} PLAYERS
                    </Badge>
                </div>
            </div>

            {showLogs ? (
                <div className="flex-grow min-h-0 flex flex-col gap-3">
                    <div className="flex items-center justify-between px-2 mb-2">
                        <h3 className="text-xs font-black uppercase text-zinc-400 italic flex items-center gap-2">
                            <HistoryIcon size={14} /> Administrative Logs
                        </h3>
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => {
                                fetchLogs();
                                fetchUsers();
                                fetchSettings();
                                toast({ title: "Daten aktualisiert" });
                            }} 
                            className="h-8 px-3 text-[10px] font-black uppercase text-primary border border-primary/20 rounded-xl hover:bg-primary/10"
                        >
                            <RefreshCw className="mr-2 h-3 w-3" /> Aktualisieren
                        </Button>
                    </div>
                    <ScrollArea className="flex-grow border rounded-3xl bg-black/30 border-white/5 p-4">
                        <div className="space-y-4">
                            {logs.length === 0 ? (
                                <div className="p-10 text-center uppercase font-black text-muted-foreground/20 text-xs tracking-widest">Keine Logs vorhanden</div>
                            ) : (
                                logs.map(log => (
                                    <div key={log.id} className="flex flex-col gap-1 p-3 bg-white/5 rounded-2xl border border-white/5 relative overflow-hidden">
                                        <div className="flex items-center justify-between z-10">
                                            <span className="text-[10px] font-black text-primary uppercase italic tracking-tight">{log.action}</span>
                                            <span className="text-[8px] font-mono text-zinc-500 uppercase">{new Date(log.timestamp).toLocaleString()}</span>
                                        </div>
                                        <div className="text-[11px] font-bold text-zinc-300 z-10">
                                            <span className="text-white">{log.adminName}</span> → <span className="text-primary">{log.targetName || 'Global'}</span>
                                        </div>
                                        {log.details && <div className="text-[9px] text-zinc-500 font-mono mt-1 z-10 truncate opacity-60">{log.details}</div>}
                                        <div className="absolute top-0 right-0 p-2 opacity-5"><HistoryIcon size={40} /></div>
                                    </div>
                                ))
                            )}
                        </div>
                    </ScrollArea>
                    <Button onClick={() => setShowLogs(false)} variant="outline" className="h-12 rounded-2xl font-black uppercase text-xs border-white/10 shrink-0">
                        Zurück zur Liste
                    </Button>
                </div>
            ) : (
                <>
                    <div className="flex flex-col gap-2 mb-2">
                        <div className="flex items-center justify-between p-3 bg-black/40 border border-white/5 rounded-2xl shrink-0">
                            <div className="flex items-center gap-2">
                                <MonitorOff className={cn("h-4 w-4", isMaintenanceMode ? "text-orange-500" : "text-muted-foreground")} />
                                <span className="text-xs font-black uppercase text-zinc-300">Serverwartung</span>
                            </div>
                            <Switch
                                checked={isMaintenanceMode}
                                onCheckedChange={handleMaintenanceToggle}
                                className="data-[state=checked]:bg-orange-500"
                            />
                        </div>

                        <div className="flex items-center justify-between p-3 bg-black/40 border border-white/5 rounded-2xl shrink-0">
                            <div className="flex items-center gap-2">
                                <Store className={cn("h-4 w-4", isTradingEnabled ? "text-primary" : "text-muted-foreground")} />
                                <span className="text-xs font-black uppercase text-zinc-300">Marktplatz (Trading)</span>
                            </div>
                            <Switch
                                checked={isTradingEnabled}
                                onCheckedChange={handleTradingToggle}
                            />
                        </div>
                    </div>


                    <div className="relative shrink-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Spieler suchen (Name, ID...)"
                            className="pl-10 h-11 bg-black/40 border-primary/20 text-sm placeholder:opacity-30"
                            value={searchTerm}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="flex-grow min-h-0 relative">
                        <ScrollArea className="h-full border rounded-3xl bg-black/30 border-white/5 p-2">
                             {filteredUsers.length === 0 ? (
                                <div className="p-10 text-center uppercase font-black text-muted-foreground/20 text-xs tracking-widest">Keine Spieler gefunden</div>
                            ) : (
                                <div className="space-y-2 pb-2">
                                    {filteredUsers.map(u => (
                                        <UserRow
                                            key={u.id}
                                            u={u}
                                            now={now}
                                            onSelect={setBrowsingId}
                                        />
                                    ))}
                                </div>
                            )}
                        </ScrollArea>
                    </div>

                    {/* Unified User Detail Dialog */}
                    <UserDetailDialog
                        user={users.find(u => u.id === browsingId) || null}
                        open={!!browsingId}
                        onOpenChange={(open) => !open && setBrowsingId(null)}
                        onAction={handleAction}
                        now={now}
                    />
                </>
            )}
        </div>
    );
}