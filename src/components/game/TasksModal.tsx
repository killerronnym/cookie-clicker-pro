'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle, 
    DialogDescription 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { 
    CheckCircle2, 
    Clock, 
    Gift, 
    Star, 
    Trophy, 
    MousePointer2, 
    Coins, 
    Repeat, 
    Eye,
    Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import confetti from 'canvas-confetti';

interface TasksModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    userId: string;
    onLootBoxReward: (reward: any, updatedUser?: any) => void;
}

export default function TasksModal({ open, onOpenChange, userId, onLootBoxReward }: TasksModalProps) {
    const [tasks, setTasks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [claimingId, setClaimingId] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchTasks = useCallback(async () => {
        if (!userId) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/user/tasks?userId=${userId}`);
            if (res.ok) {
                const data = await res.json();
                setTasks(data);
            }
        } catch (e) {
            console.error("Failed to fetch tasks:", e);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        if (open) {
            fetchTasks();
        }
    }, [open, fetchTasks]);

    const handleClaim = async (taskId: string) => {
        setClaimingId(taskId);
        console.log(`[TasksModal] Claiming task: ${taskId}`);
        try {
            const res = await fetch('/api/user/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, taskId, action: 'claim' })
            });

            if (res.ok) {
                const result = await res.json();
                const reward = result.reward;
                console.log("[TasksModal] Reward received:", reward);
                
                if (reward) {
                    console.log("[TasksModal] Triggering LootBoxAnimation for reward:", reward);
                    
                    // Infer type for the animation if not set
                    const animationReward = { ...reward };
                    if (!animationReward.type) {
                        if (animationReward.goldenCookies) animationReward.type = 'golden_cookies';
                        else if (animationReward.cookies) animationReward.type = 'cookies';
                        else animationReward.type = 'cookies'; // Default
                    }

                    onLootBoxReward(animationReward, result.user);
                    onOpenChange(false); // Close modal to avoid overlay issues
                }
                fetchTasks();
            } else {
                const errorData = await res.json().catch(() => ({}));
                console.error("[TasksModal] Claim failed:", errorData);
                toast({
                    title: "Fehler",
                    description: errorData.error || "Belohnung konnte nicht abgeholt werden.",
                    variant: "destructive"
                });
            }
        } catch (e) {
            console.error("[TasksModal] Failed to claim task:", e);
        } finally {
            setClaimingId(null);
        }
    };

    const getTaskIcon = (taskId: string) => {
        if (taskId.includes('clicks')) return <MousePointer2 className="w-5 h-5 text-primary" />;
        if (taskId.includes('bm') || taskId.includes('spend_gc')) return <Coins className="w-5 h-5 text-yellow-500" />;
        if (taskId.includes('trade')) return <Repeat className="w-5 h-5 text-blue-400" />;
        if (taskId.includes('explore') || taskId.includes('ui')) return <Eye className="w-5 h-5 text-purple-400" />;
        if (taskId.includes('slots')) return <Trophy className="w-5 h-5 text-red-500" />;
        if (taskId.includes('level') || taskId.includes('rank')) return <Trophy className="w-5 h-5 text-primary" />;
        return <Star className="w-5 h-5 text-zinc-400" />;
    };

    const dailyTasks = tasks.filter(t => t.type === 'DAILY');
    const weeklyTasks = tasks.filter(t => t.type === 'WEEKLY');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-zinc-950 border-white/10 text-foreground w-[95vw] max-w-lg rounded-[2.5rem] p-0 overflow-hidden shadow-2xl z-[200]">
                <div className="bg-gradient-to-b from-primary/20 to-transparent p-6 pb-4">
                    <DialogHeader>
                        <DialogTitle className="text-3xl font-black uppercase italic tracking-tighter flex items-center gap-3">
                            <Gift className="text-primary animate-bounce" /> Aufgaben & Belohnungen
                        </DialogTitle>
                        <DialogDescription className="text-zinc-500 font-bold uppercase text-[10px] tracking-[0.2em] mt-2">
                            Schließe Herausforderungen ab, um Beutekisten zu erhalten
                        </DialogDescription>
                    </DialogHeader>
                </div>

                <div className="p-6 pt-0 max-h-[70vh] overflow-y-auto no-scrollbar space-y-8">
                    {/* Daily Section */}
                    <section>
                        <div className="flex items-center justify-between mb-4 px-2">
                            <h3 className="text-sm font-black uppercase italic text-primary flex items-center gap-2">
                                <Clock size={16} /> Tägliche Aufgaben
                            </h3>
                            <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Resets um Mitternacht</span>
                        </div>

                        {loading ? (
                            <div className="flex justify-center py-10">
                                <Loader2 className="animate-spin text-primary" size={32} />
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {dailyTasks.length > 0 ? dailyTasks.map(task => (
                                    <TaskItem 
                                        key={task.id} 
                                        task={task} 
                                        onClaim={handleClaim} 
                                        claiming={claimingId === task.taskId}
                                        icon={getTaskIcon(task.taskId)}
                                    />
                                )) : (
                                    <div className="text-center py-6 text-zinc-600 text-[10px] font-bold uppercase">Keine täglichen Aufgaben verfügbar.</div>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Weekly Section */}
                    <section>
                        <div className="flex items-center justify-between mb-4 px-2">
                            <h3 className="text-sm font-black uppercase italic text-accent flex items-center gap-2">
                                <Star size={16} /> Wochen-Herausforderung
                            </h3>
                            <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Resets am Sonntag</span>
                        </div>

                        <div className="space-y-3 pb-8">
                            {weeklyTasks.length > 0 ? weeklyTasks.map(task => (
                                <TaskItem 
                                    key={task.id} 
                                    task={task} 
                                    onClaim={handleClaim} 
                                    claiming={claimingId === task.taskId}
                                    icon={getTaskIcon(task.taskId)}
                                />
                            )) : (
                                <div className="text-center py-6 text-zinc-600 text-[10px] font-bold uppercase">Keine Wochen-Herausforderungen.</div>
                            )}
                        </div>
                    </section>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function TaskItem({ task, onClaim, claiming, icon }: { task: any, onClaim: (id: string) => void, claiming: boolean, icon: React.ReactNode }) {
    const { definition, progress, target, isCompleted, isClaimed } = task;
    const percent = Math.min(100, (progress / target) * 100);

    return (
        <div className={cn(
            "group relative bg-black/40 border rounded-3xl p-4 transition-all duration-300",
            isClaimed ? "border-white/5 opacity-50" : isCompleted ? "border-primary/40 bg-primary/5 shadow-lg shadow-primary/5" : "border-white/5 hover:border-white/10"
        )}>
            <div className="flex items-start gap-4">
                <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border transition-all",
                    isClaimed ? "bg-zinc-900 border-zinc-800 text-zinc-600" : isCompleted ? "bg-primary/20 border-primary/30 text-primary animate-pulse" : "bg-zinc-900 border-white/5 text-zinc-500"
                )}>
                    {isClaimed ? <CheckCircle2 size={24} /> : icon}
                </div>

                <div className="flex-grow min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                        <h4 className="font-black text-sm uppercase italic tracking-tight truncate">{definition.title}</h4>
                        {isClaimed && <span className="text-[8px] font-black text-primary/60 uppercase italic">Eingelöst</span>}
                    </div>
                    <p className="text-[10px] text-zinc-500 font-bold mb-3 leading-tight leading-relaxed">{definition.description}</p>
                    
                    {!isClaimed && (
                        <div className="space-y-2">
                            <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest">
                                <span className={cn(isCompleted ? "text-primary" : "text-zinc-500")}>
                                    {Math.floor(progress).toLocaleString()} / {target.toLocaleString()}
                                </span>
                                <span>{Math.floor(percent)}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                                <div 
                                    className={cn("h-full transition-all duration-500", isCompleted ? "bg-primary" : "bg-zinc-700")} 
                                    style={{ width: `${percent}%` }}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {!isClaimed && isCompleted && (
                    <Button 
                        size="sm"
                        onClick={() => onClaim(task.taskId)}
                        disabled={claiming}
                        className="bg-primary text-primary-foreground font-black uppercase italic rounded-xl px-4 animate-in fade-in zoom-in slide-in-from-right-2 duration-300 shadow-lg shadow-primary/20"
                    >
                        {claiming ? <Loader2 className="animate-spin" size={16} /> : "ABHOLEN"}
                    </Button>
                )}
            </div>
        </div>
    );
}
