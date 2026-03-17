'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
    Store, Plus, ArrowRightLeft, History, X, HelpCircle, 
    ArrowDownCircle, ArrowUpCircle, Info, CheckCircle2, AlertCircle, Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
    DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { cn, formatNumber } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Trade {
    id: string;
    makerId: string;
    makerName: string;
    offeredType: string;
    offeredAmount: number;
    wantedType: string;
    wantedAmount: number;
    status: string;
    createdAt: string;
    completedAt?: string;
    takerId?: string;
    takerName?: string;
    maker: {
        firstName: string;
        username?: string;
        photoUrl?: string;
        customPhotoUrl?: string;
    };
}

interface TradingProps {
    user: any;
    onUpdateUser: (updates: any) => void;
    forceSync?: () => Promise<void> | void;
}

export default function Trading({ user, onUpdateUser, forceSync }: TradingProps) {
    const { toast } = useToast();
    const [trades, setTrades] = useState<Trade[]>([]);
    const [historyTrades, setHistoryTrades] = useState<Trade[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [helpDialogOpen, setHelpDialogOpen] = useState(false);
    const [showOnboarding, setShowOnboarding] = useState(false);

    // Create Trade State
    const [offeredType, setOfferedType] = useState<'cookies' | 'golden_cookies'>('cookies');
    const [offeredAmount, setOfferedAmount] = useState(100000);
    const [wantedType, setWantedType] = useState<'cookies' | 'golden_cookies'>('golden_cookies');
    const [wantedAmount, setWantedAmount] = useState(5);

    const fetchTrades = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/trading?userId=${user.id}`);
            if (res.ok) {
                const data = await res.json();
                setTrades(data);
            }
        } catch (error) {
            console.error("Failed to fetch trades:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async () => {
        setLoadingHistory(true);
        try {
            const res = await fetch(`/api/trading?userId=${user.id}&history=true`);
            if (res.ok) {
                const data = await res.json();
                setHistoryTrades(data);
            }
        } catch (error) {
            console.error("Failed to fetch history:", error);
        } finally {
            setLoadingHistory(false);
        }
    };

    useEffect(() => {
        fetchTrades();
        fetchHistory();
        
        // Check if first time
        const hasSeenHelp = localStorage.getItem(`trading_help_seen_${user.id}`);
        if (!hasSeenHelp) {
            setShowOnboarding(true);
            localStorage.setItem(`trading_help_seen_${user.id}`, 'true');
        }
    }, [user.id]);

    const handleCreateTrade = async () => {
        if (offeredType === 'cookies' && offeredAmount > (user.score || 0)) {
            toast({ variant: 'destructive', title: 'Nicht genug Kekse', description: 'Du hast nicht genug Kekse für dieses Angebot.' });
            return;
        }
        if (offeredType === 'golden_cookies' && offeredAmount > (user.goldenCookies || 0)) {
            toast({ variant: 'destructive', title: 'Nicht genug Goldene Kekse', description: 'Du hast nicht genug Goldene Kekse für dieses Angebot.' });
            return;
        }

        try {
            if (forceSync) await forceSync(); // Force sync first to update server DB before validation
            
            const res = await fetch('/api/trading?action=create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user.id,
                    makerName: user.firstName,
                    offeredType,
                    offeredAmount,
                    wantedType,
                    wantedAmount
                })
            });

            if (res.ok) {
                toast({ title: 'Angebot erstellt', description: 'Dein Handel wurde auf dem Marktplatz veröffentlicht.' });
                setCreateDialogOpen(false);
                fetchTrades();
                
                // Update local user state (escrow)
                if (offeredType === 'cookies') {
                    onUpdateUser({ score: (user.score || 0) - offeredAmount });
                } else {
                    onUpdateUser({ goldenCookies: (user.goldenCookies || 0) - offeredAmount });
                }
            } else {
                const err = await res.json();
                toast({ variant: 'destructive', title: 'Fehler', description: err.error });
            }
        } catch (error) {
            console.error("Create trade error:", error);
            toast({ variant: 'destructive', title: 'Fehler', description: 'Es gab ein Problem beim Erstellen des Handels.' });
        }
    };

    const handleAcceptTrade = async (trade: Trade) => {
        if (trade.makerId === user.id) return;

        if (trade.wantedType === 'cookies' && trade.wantedAmount > (user.score || 0)) {
            toast({ variant: 'destructive', title: 'Nicht genug Kekse', description: 'Du hast nicht genug Kekse, um diesen Trade anzunehmen.' });
            return;
        }
        if (trade.wantedType === 'golden_cookies' && trade.wantedAmount > (user.goldenCookies || 0)) {
            toast({ variant: 'destructive', title: 'Nicht genug Goldene Kekse', description: 'Du hast nicht genug Goldene Kekse, um diesen Trade anzunehmen.' });
            return;
        }

        try {
            if (forceSync) await forceSync(); // Force sync before accepting
            
            const res = await fetch('/api/trading?action=accept', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tradeId: trade.id,
                    takerId: user.id,
                    takerName: user.firstName
                })
            });

            if (res.ok) {
                toast({ title: 'Handel abgeschlossen', description: 'Der Trade war erfolgreich!' });
                fetchTrades();
                fetchHistory();
                // Update local user state
                const updates: any = {};
                
                // 1. Deduct what the Maker WANTED (what Taker GIVES)
                if (trade.wantedType === 'cookies') {
                    updates.score = (user.score || 0) - trade.wantedAmount;
                } else {
                    updates.goldenCookies = (user.goldenCookies || 0) - trade.wantedAmount;
                }
                
                // 2. Add what the Maker OFFERED (what Taker GETS)
                if (trade.offeredType === 'cookies') {
                    updates.score = (updates.score ?? user.score ?? 0) + trade.offeredAmount;
                    updates.totalScore = (user.totalScore || 0) + trade.offeredAmount;
                } else {
                    updates.goldenCookies = (updates.goldenCookies ?? user.goldenCookies ?? 0) + trade.offeredAmount;
                }
                
                onUpdateUser(updates);
            } else {
                const err = await res.json();
                toast({ variant: 'destructive', title: 'Fehler', description: err.error });
            }
        } catch (error) {
            console.error("Accept trade error:", error);
        }
    };

    const handleCancelTrade = async (tradeId: string) => {
        try {
            const res = await fetch('/api/trading?action=cancel', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tradeId, userId: user.id })
            });

            if (res.ok) {
                toast({ title: 'Handel abgebrochen', description: 'Deine Ressourcen wurden zurückerstattet.' });
                fetchTrades();
                fetchHistory();
                // Local state will be updated by the next sync or we could do it here
            }
        } catch (error) {
            console.error("Cancel trade error:", error);
        }
    };

    const handleAdminDeleteTrade = async (tradeId: string) => {
        try {
            const res = await fetch('/api/trading?action=admin_delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tradeId, adminId: user.id })
            });

            if (res.ok) {
                toast({ title: 'Handel (Admin) gelöscht', description: 'Der Trade wurde zwangsweise abgebrochen.' });
                fetchTrades();
                fetchHistory();
            } else {
                const err = await res.json();
                toast({ variant: 'destructive', title: 'Fehler', description: err.error });
            }
        } catch (error) {
            console.error("Admin delete error:", error);
        }
    };

    const marketTrades = useMemo(() => trades.filter(t => t.makerId !== user.id), [trades, user.id]);
    const myTrades = useMemo(() => trades.filter(t => t.makerId === user.id), [trades, user.id]);

    return (
        <div className="flex flex-col h-full w-full bg-black/60 backdrop-blur-3xl overflow-hidden relative border-x border-white/5">
            {/* Header */}
            <div className="p-4 pb-2 shrink-0 flex items-center justify-between gap-2 border-b border-white/5">
                <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5">
                        <Store className="text-primary h-5 w-5 shrink-0" />
                        <h2 className="text-xl font-black uppercase italic tracking-tighter text-white truncate">Marktplatz</h2>
                    </div>
                </div>
                
                <div className="flex items-center gap-1.5 shrink-0">
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-9 w-9 rounded-xl bg-white/5 border border-white/10 text-zinc-400"
                        onClick={() => setHelpDialogOpen(true)}
                    >
                        <HelpCircle size={18} />
                    </Button>
                    <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="h-9 rounded-xl bg-primary hover:bg-primary/80 text-black font-black uppercase italic flex items-center gap-1 px-3 text-[10px]">
                                <Plus size={16} /> <span className="hidden xs:inline">Trade</span> Erstellen
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-zinc-950 border-white/10 text-white rounded-[32px] max-w-[360px] p-6">
                            <DialogHeader>
                                <DialogTitle className="text-2xl font-black uppercase italic italic tracking-tighter text-primary">Handel Erstellen</DialogTitle>
                                <DialogDescription className="text-zinc-500 text-xs">Lege fest, was du gibst und was du im Austausch möchtest.</DialogDescription>
                            </DialogHeader>

                            <div className="space-y-6 my-4">
                                <div className="space-y-3">
                                    <label className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Ich biete</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <Button 
                                            variant={offeredType === 'cookies' ? 'default' : 'outline'} 
                                            className={cn("h-10 rounded-xl font-bold border-white/10", offeredType === 'cookies' && "bg-primary text-black")}
                                            onClick={() => setOfferedType('cookies')}
                                        >
                                            Kekse 🍪
                                        </Button>
                                        <Button 
                                            variant={offeredType === 'golden_cookies' ? 'default' : 'outline'} 
                                            className={cn("h-10 rounded-xl font-bold border-white/10", offeredType === 'golden_cookies' && "bg-primary text-black")}
                                            onClick={() => setOfferedType('golden_cookies')}
                                        >
                                            Golden 🟡
                                        </Button>
                                    </div>
                                    <Input 
                                        type="number" 
                                        value={offeredAmount}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOfferedAmount(parseInt(e.target.value) || 0)}
                                        className="bg-white/5 border-white/10 h-12 rounded-xl text-lg font-black italic text-primary"
                                    />
                                </div>

                                <div className="flex justify-center -my-2 opacity-20">
                                    <ArrowRightLeft className="text-primary h-6 w-6" />
                                </div>

                                <div className="space-y-3">
                                    <label className="text-[9px] font-black uppercase text-zinc-500 tracking-wider">Ich möchte dafür</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <Button 
                                            variant={wantedType === 'cookies' ? 'default' : 'outline'} 
                                            className={cn("h-10 rounded-xl font-bold border-white/10", wantedType === 'cookies' && "bg-primary text-black")}
                                            onClick={() => setWantedType('cookies')}
                                        >
                                            Kekse 🍪
                                        </Button>
                                        <Button 
                                            variant={wantedType === 'golden_cookies' ? 'default' : 'outline'} 
                                            className={cn("h-10 rounded-xl font-bold border-white/10", wantedType === 'golden_cookies' && "bg-primary text-black")}
                                            onClick={() => setWantedType('golden_cookies')}
                                        >
                                            Golden 🟡
                                        </Button>
                                    </div>
                                    <Input 
                                        type="number" 
                                        value={wantedAmount}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setWantedAmount(parseInt(e.target.value) || 0)}
                                        className="bg-white/5 border-white/10 h-12 rounded-xl text-lg font-black italic text-primary"
                                    />
                                </div>

                                <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl flex items-start gap-3">
                                    <Info className="text-primary h-4 w-4 shrink-0 mt-0.5" />
                                    <p className="text-[10px] text-zinc-400 leading-normal">
                                        <b>Escrow:</b> Deine Ressourcen werden beim Erstellen sofort reserviert und bei Abschluss sicher übertragen.
                                    </p>
                                </div>
                            </div>

                            <DialogFooter>
                                <Button onClick={handleCreateTrade} className="w-full h-12 rounded-2xl bg-primary text-black font-black uppercase italic tracking-tight shadow-xl shadow-primary/20">
                                    Angebot Veröffentlichen
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Main Content */}
            <Tabs defaultValue="browse" className="flex-grow flex flex-col min-h-0">
                <div className="px-4 mb-2 mt-2">
                    <TabsList className="bg-white/5 border border-white/10 p-1 rounded-xl w-full h-10 gap-1">
                        <TabsTrigger value="browse" className="flex-1 h-full rounded-lg data-[state=active]:bg-primary data-[state=active]:text-black font-black uppercase text-[10px] italic tracking-tight">Markt</TabsTrigger>
                        <TabsTrigger value="my-trades" className="flex-1 h-full rounded-lg data-[state=active]:bg-primary data-[state=active]:text-black font-black uppercase text-[10px] italic tracking-tight">Aktiv</TabsTrigger>
                        <TabsTrigger value="history" className="flex-1 h-full rounded-lg data-[state=active]:bg-primary data-[state=active]:text-black font-black uppercase text-[10px] italic tracking-tight">Verlauf</TabsTrigger>
                    </TabsList>
                </div>

                <ScrollArea className="flex-grow px-4">
                    <TabsContent value="browse" className="m-0 py-4 space-y-3">
                        {loading && trades.length === 0 ? (
                            <div className="flex items-center justify-center p-20">
                                <div className="h-8 w-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                            </div>
                        ) : marketTrades.length === 0 ? (
                            <div className="flex flex-col items-center justify-center p-12 text-center gap-4">
                                <div className="h-20 w-20 bg-white/5 rounded-full flex items-center justify-center border border-white/5">
                                    <Store size={40} className="text-zinc-700" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm font-black text-zinc-300 uppercase italic">Derzeit keine Angebote</p>
                                    <p className="text-[10px] text-zinc-500 max-w-[200px]">Sei der Erste und erstelle ein neues Handelsangebot!</p>
                                </div>
                            </div>
                        ) : (
                            marketTrades.map(trade => (
                                <div key={trade.id} className="group bg-gradient-to-br from-white/10 to-transparent border border-white/5 rounded-2xl p-4 flex flex-col gap-3 hover:border-primary/30 transition-all duration-500 relative overflow-hidden">
                                    <div className="flex items-center justify-between z-10 mb-1">
                                        <div className="flex items-center gap-2">
                                            <div className="h-8 w-8 rounded-xl bg-card border border-white/10 overflow-hidden shrink-0">
                                                <img 
                                                    src={trade.maker.customPhotoUrl || trade.maker.photoUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${trade.maker.firstName}`} 
                                                    alt="" 
                                                    className="w-full h-full object-cover" 
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${trade.maker.firstName}`;
                                                    }}
                                                />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-black text-white italic truncate max-w-[100px] leading-tight">{trade.maker.firstName}</span>
                                                <span className="text-[8px] font-black uppercase text-zinc-500 tracking-wider leading-tight">Händler</span>
                                            </div>
                                        </div>
                                        <Badge variant="outline" className="rounded-lg border-white/5 text-[7px] font-black uppercase text-zinc-500 h-5 px-1.5 bg-black/20">Vor {Math.floor((Date.now() - new Date(trade.createdAt).getTime()) / 60000)} Min</Badge>
                                    </div>

                                    <div className="flex items-center justify-between bg-black/40 rounded-2xl p-4 border border-white/5 relative z-10 gap-2">
                                        <div className="flex-1 flex flex-col min-w-0">
                                            <span className="text-[8px] font-black uppercase text-zinc-500 mb-1">Gibt dir</span>
                                            <span className="text-sm font-black italic tracking-tighter text-primary truncate leading-none">
                                                {formatNumber(trade.offeredAmount)} {trade.offeredType === 'cookies' ? '🍪' : '🟡'}
                                            </span>
                                        </div>
                                        <div className="flex shrink-0 justify-center opacity-20 group-hover:opacity-100 transition-opacity px-1">
                                            <ArrowRightLeft className="text-white h-4 w-4" />
                                        </div>
                                        <div className="flex-1 flex flex-col items-end min-w-0">
                                            <span className="text-[8px] font-black uppercase text-zinc-500 mb-1 text-right">Möchte dafür</span>
                                            <span className="text-sm font-black italic tracking-tighter text-white truncate leading-none text-right">
                                                {formatNumber(trade.wantedAmount)} {trade.wantedType === 'cookies' ? '🍪' : '🟡'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <Button 
                                            onClick={() => handleAcceptTrade(trade)}
                                            className="h-10 flex-1 rounded-xl bg-white text-black font-black uppercase italic tracking-tight hover:bg-primary hover:text-black transition-all shadow-xl shadow-black/20 relative z-10 text-xs"
                                        >
                                            Handel Bestätigen
                                        </Button>
                                        
                                        {user.isAdmin && (
                                            <Button 
                                                variant="destructive"
                                                size="icon"
                                                onClick={() => handleAdminDeleteTrade(trade.id)}
                                                className="h-10 w-10 shrink-0 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-all z-10"
                                            >
                                                <Trash2 size={16} />
                                            </Button>
                                        )}
                                    </div>

                                    {/* Deco Background */}
                                    <div className="absolute -top-10 -right-10 h-32 w-32 bg-primary/5 blur-3xl rounded-full" />
                                </div>
                            ))
                        )}
                    </TabsContent>

                    <TabsContent value="my-trades" className="m-0 py-4 space-y-3">
                         {myTrades.length === 0 ? (
                            <div className="flex flex-col items-center justify-center p-12 text-center gap-4">
                                <div className="h-20 w-20 bg-white/5 rounded-full flex items-center justify-center border border-white/5">
                                    <Store size={40} className="text-zinc-700" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm font-black text-zinc-300 uppercase italic">Keine eigenen Angebote</p>
                                    <p className="text-[10px] text-zinc-500 max-w-[200px]">Deine aktiven Trades werden hier angezeigt.</p>
                                </div>
                            </div>
                        ) : (
                            myTrades.map(trade => (
                                <div key={trade.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-3 relative overflow-hidden">
                                    <div className="flex items-center justify-between">
                                        <Badge className="bg-primary/20 text-primary border-primary/20 text-[8px] font-black uppercase h-5 tracking-tighter italic">Laufend (Escrow)</Badge>
                                        <span className="text-[8px] font-mono text-zinc-500 uppercase">{new Date(trade.createdAt).toLocaleTimeString()}</span>
                                    </div>

                                    <div className="flex items-center justify-between bg-black/40 rounded-2xl p-4 border border-white/5 relative z-10 gap-2">
                                        <div className="flex-1 flex flex-col min-w-0">
                                            <span className="text-[8px] font-black uppercase text-zinc-500 mb-1">Du bietest</span>
                                            <span className="text-sm font-black italic tracking-tighter text-primary truncate leading-none">
                                                {formatNumber(trade.offeredAmount)} {trade.offeredType === 'cookies' ? '🍪' : '🟡'}
                                            </span>
                                        </div>
                                        <div className="flex shrink-0 justify-center opacity-10 px-1">
                                            <ArrowRightLeft className="text-white h-4 w-4" />
                                        </div>
                                        <div className="flex-1 flex flex-col items-end min-w-0">
                                            <span className="text-[8px] font-black uppercase text-zinc-500 mb-1 text-right">Du verlangst</span>
                                            <span className="text-sm font-black italic tracking-tighter text-white truncate leading-none text-right">
                                                {formatNumber(trade.wantedAmount)} {trade.wantedType === 'cookies' ? '🍪' : '🟡'}
                                            </span>
                                        </div>
                                    </div>

                                    <Button 
                                        variant="outline"
                                        onClick={() => handleCancelTrade(trade.id)}
                                        className="h-10 w-full rounded-2xl border-white/10 text-red-400 font-bold uppercase text-[10px] hover:bg-red-500/10 hover:text-red-300 transition-all font-black italic"
                                    >
                                        <X size={14} className="mr-2" /> Handel Abbrechen
                                    </Button>
                                </div>
                            ))
                        )}
                    </TabsContent>

                    <TabsContent value="history" className="m-0 py-4 space-y-3">
                         {loadingHistory && historyTrades.length === 0 ? (
                            <div className="flex items-center justify-center p-20">
                                <div className="h-8 w-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                            </div>
                        ) : historyTrades.length === 0 ? (
                            <div className="flex flex-col items-center justify-center p-12 text-center gap-4">
                                <div className="h-20 w-20 bg-white/5 rounded-full flex items-center justify-center border border-white/5">
                                    <History size={40} className="text-zinc-700" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm font-black text-zinc-300 uppercase italic">Verlauf leer</p>
                                    <p className="text-[10px] text-zinc-500 max-w-[200px]">Deine abgeschlossenen Trades erscheinen hier.</p>
                                </div>
                            </div>
                        ) : (
                            historyTrades.map(trade => (
                                <div key={trade.id} className="bg-white/[0.03] border border-white/5 rounded-2xl p-4 flex flex-col gap-3 relative overflow-hidden grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all">
                                    <div className="flex items-center justify-between">
                                        <Badge className={cn(
                                            "text-[8px] font-black uppercase h-5 tracking-tighter italic",
                                            trade.status === 'COMPLETED' ? "bg-green-500/20 text-green-400 border-green-500/20" : "bg-zinc-500/20 text-zinc-400 border-zinc-500/20"
                                        )}>
                                            {trade.status === 'COMPLETED' ? 'Abgeschlossen' : 'Abgebrochen'}
                                        </Badge>
                                        <span className="text-[8px] font-mono text-zinc-600 uppercase">
                                            {new Date(trade.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between bg-black/40 rounded-2xl p-4 border border-white/5 relative z-10 gap-2">
                                        <div className="flex-1 flex flex-col min-w-0">
                                            <span className="text-[8px] font-black uppercase text-zinc-500 mb-1">
                                                {trade.makerId === user.id ? 'Du gabst' : 'Du bekammst'}
                                            </span>
                                            <span className={cn(
                                                "text-sm font-black italic tracking-tighter truncate leading-none",
                                                trade.status === 'COMPLETED' ? "text-primary" : "text-zinc-500"
                                            )}>
                                                {formatNumber(trade.offeredAmount)} {trade.offeredType === 'cookies' ? '🍪' : '🟡'}
                                            </span>
                                        </div>
                                        <div className="flex shrink-0 justify-center opacity-10 px-1">
                                            <ArrowRightLeft className="text-white h-4 w-4" />
                                        </div>
                                        <div className="flex-1 flex flex-col items-end min-w-0">
                                            <span className="text-[8px] font-black uppercase text-zinc-500 mb-1 text-right">
                                                {trade.makerId === user.id ? 'Du bekammst' : 'Du gabst'}
                                            </span>
                                            <span className={cn(
                                                "text-sm font-black italic tracking-tighter truncate leading-none text-right",
                                                trade.status === 'COMPLETED' ? "text-white" : "text-zinc-500"
                                            )}>
                                                {formatNumber(trade.wantedAmount)} {trade.wantedType === 'cookies' ? '🍪' : '🟡'}
                                            </span>
                                        </div>
                                    </div>
                                    
                                    {trade.status === 'COMPLETED' && (
                                        <div className="flex items-center gap-2 px-1">
                                            <div className="h-4 w-4 rounded-md bg-white/5 border border-white/10 overflow-hidden shrink-0">
                                                <img 
                                                    src={trade.makerId === user.id ? (trade.takerId ? `https://api.dicebear.com/7.x/pixel-art/svg?seed=${trade.takerName}` : `https://api.dicebear.com/7.x/pixel-art/svg?seed=${trade.takerName}`) : (trade.maker?.photoUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${trade.maker?.firstName}`)} 
                                                    alt="" 
                                                    className="w-full h-full object-cover opacity-50"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${trade.makerId === user.id ? trade.takerName : trade.makerName}`;
                                                    }}
                                                />
                                            </div>
                                            <span className="text-[7px] font-black uppercase text-zinc-500 italic block truncate max-w-[120px]">
                                                Partner: {trade.makerId === user.id ? trade.takerName : trade.makerName}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </TabsContent>
                </ScrollArea>
            </Tabs>

            {/* Help Dialog */}
            <Dialog open={helpDialogOpen} onOpenChange={setHelpDialogOpen}>
                <DialogContent className="bg-zinc-950 border-white/10 text-white rounded-[40px] max-w-[360px] p-8 overflow-hidden">
                    <div className="absolute -top-20 -left-20 h-60 w-60 bg-primary/10 blur-3xl rounded-full" />
                    
                    <DialogHeader className="relative z-10">
                        <div className="h-14 w-14 bg-primary rounded-3xl flex items-center justify-center rotate-6 shadow-2xl shadow-primary/20 mb-4 mx-auto">
                            <Store size={32} className="text-black" />
                        </div>
                        <DialogTitle className="text-center text-3xl font-black uppercase italic tracking-tighter text-white">Handelsregeln</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-6 my-6 relative z-10">
                        <div className="flex gap-4">
                            <div className="h-8 w-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0 font-black text-primary italic">1</div>
                            <div className="space-y-1">
                                <h4 className="text-sm font-black uppercase italic tracking-tight">Escrow-System</h4>
                                <p className="text-[10px] text-zinc-400 leading-relaxed">Deine angebotenen Items werden sofort reserviert und erst nach Abschluss an den Käufer übertragen oder bei Abbruch erstattet.</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="h-8 w-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0 font-black text-primary italic">2</div>
                            <div className="space-y-1">
                                <h4 className="text-sm font-black uppercase italic tracking-tight">Fairness & Handel</h4>
                                <p className="text-[10px] text-zinc-400 leading-relaxed">Alle Abschlüsse erfolgen direkt und ohne zusätzliche Gebühren von unserer Seite.</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="h-8 w-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0 font-black text-primary italic">3</div>
                            <div className="space-y-1">
                                <h4 className="text-sm font-black uppercase italic tracking-tight">Sicherheit</h4>
                                <p className="text-[10px] text-zinc-400 leading-relaxed">Das System verifiziert automatisch alle Guthaben. Betrug ist technisch nicht möglich.</p>
                            </div>
                        </div>
                    </div>

                    <Button onClick={() => setHelpDialogOpen(false)} className="w-full h-14 rounded-3xl bg-primary text-black font-black uppercase italic tracking-tight shadow-2xl shadow-primary/20 relative z-10">
                        Verstanden!
                    </Button>
                </DialogContent>
            </Dialog>

            {/* Onboarding Dialog */}
            <Dialog open={showOnboarding} onOpenChange={setShowOnboarding}>
                <DialogContent className="bg-zinc-950 border-white/10 text-white rounded-[40px] max-w-[360px] p-0 overflow-hidden text-center">
                    <div className="h-48 bg-gradient-to-br from-primary to-orange-500 relative flex items-center justify-center">
                        <ArrowRightLeft className="text-white h-24 w-24 opacity-20 absolute rotate-12 -right-4" />
                        <Store size={80} className="text-white drop-shadow-2xl" />
                        <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-zinc-950 to-transparent" />
                    </div>

                    <div className="p-8 space-y-6">
                        <div className="space-y-2">
                            <h2 className="text-3xl font-black uppercase italic tracking-tighter text-white">Willkommen am Marktplatz!</h2>
                            <p className="text-xs text-zinc-400">Hier kannst du deine Kekse gegen Goldene Kekse traden – sicher und direkt mit anderen Spielern.</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white/5 p-4 rounded-3xl border border-white/5">
                                <ArrowUpCircle className="text-primary h-6 w-6 mx-auto mb-2" />
                                <span className="text-[9px] font-black uppercase text-zinc-500">Erstelle</span>
                                <p className="text-[10px] font-bold">Angebote</p>
                            </div>
                            <div className="bg-white/5 p-4 rounded-3xl border border-white/5">
                                <ArrowDownCircle className="text-green-500 h-6 w-6 mx-auto mb-2" />
                                <span className="text-[9px] font-black uppercase text-zinc-500">Nimm an</span>
                                <p className="text-[10px] font-bold">Trades</p>
                            </div>
                        </div>

                        <Button onClick={() => setShowOnboarding(false)} className="w-full h-14 rounded-3xl bg-primary text-black font-black uppercase italic tracking-tight shadow-2xl shadow-primary/20">
                            Los geht's! 🚀
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
