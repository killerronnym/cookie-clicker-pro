'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { User } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { cn, formatNumber } from '@/lib/utils';
import { useState, useEffect, useMemo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trash2, Ban, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

import { calculateLevelFromXP } from '@/lib/level-system';

interface LeaderboardProps {
  currentUser: User;
}

export default function Leaderboard({ currentUser }: LeaderboardProps) {
  const { toast } = useToast();
  const [players, setPlayers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const isAdmin = currentUser.id === "7570977259" || currentUser.isAdmin === true;

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/leaderboard');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setPlayers(data);
    } catch (err) {
      console.error("Leaderboard fetch error:", err);
      toast({ variant: "destructive", title: "Failed to load leaderboard" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const handleResetUser = async (userId: string) => {
    if (!isAdmin) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset', userId })
      });
      if (!res.ok) throw new Error('Action failed');
      toast({ title: "User Progress Reset" });
      fetchLeaderboard();
    } catch (e) {
      toast({ variant: "destructive", title: "Action Failed" });
    }
  };

  const handleBanUser = async (userId: string, isBanned: boolean) => {
    if (!isAdmin) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: isBanned ? 'unban' : 'ban', userId })
      });
      if (!res.ok) throw new Error('Action failed');
      toast({ title: isBanned ? "User Unbanned" : "User Banned" });
      fetchLeaderboard();
    } catch (e) {
      toast({ variant: "destructive", title: "Action Failed" });
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!isAdmin) return;
    if (!confirm("Are you sure?")) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', userId })
      });
      if (!res.ok) throw new Error('Action failed');
      toast({ title: "User Deleted" });
      fetchLeaderboard();
    } catch (e) {
      toast({ variant: "destructive", title: "Action Failed" });
    }
  };

  return (
    <div className="flex flex-col h-full w-full glass">
      <div className="flex items-center justify-between px-6 py-4 flex-shrink-0 border-b border-white/5">
        <div className="flex flex-col">
          <h3 className="text-2xl font-[900] tracking-tighter uppercase italic text-primary leading-none">Puppy Parade</h3>
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.3em] mt-1 ml-0.5">Pack Ranking</span>
        </div>
        {isAdmin && <Badge variant="destructive" className="animate-pulse text-[9px] px-3 py-0.5 font-black tracking-widest uppercase">OVERLORD</Badge>}
      </div>

      <div className="flex-1 min-h-0">
        <ScrollArea className="h-full w-full custom-scrollbar">
          <Table>
            <TableHeader className="bg-black/40 backdrop-blur-md sticky top-0 z-20 border-b border-white/5">
              <TableRow className="hover:bg-transparent border-none">
                <TableHead className="w-[50px] px-4 text-[9px] uppercase font-black tracking-widest text-muted-foreground">#</TableHead>
                <TableHead className="text-[9px] uppercase font-black tracking-widest px-4 text-muted-foreground">Player</TableHead>
                <TableHead className="text-right text-[9px] uppercase font-black tracking-widest px-4 text-muted-foreground">Biscuits</TableHead>
                {isAdmin && <TableHead className="w-[120px] px-4"></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 12 }).map((_, i) => (
                  <TableRow key={i} className="border-white/5">
                    <TableCell colSpan={isAdmin ? 4 : 3} className="py-5 px-4">
                      <Skeleton className="h-5 w-full opacity-5" />
                    </TableCell>
                  </TableRow>
                ))
              ) : players.length === 0 ? (
                <TableRow className="border-none">
                  <TableCell colSpan={4} className="text-center py-20 text-muted-foreground font-black uppercase tracking-widest opacity-20 italic">No players found</TableCell>
                </TableRow>
              ) : (
                players.map((player, index) => {
                  const level = calculateLevelFromXP(player.experience || 0).level;
                  const isMe = player.id === currentUser.id;
                  const isTop3 = index < 3;

                  return (
                    <TableRow
                      key={player.id}
                      className={cn(
                        "border-white/5 transition-all duration-300",
                        isMe ? "bg-primary/10 hover:bg-primary/20" : "hover:bg-white/5",
                        player.isBanned && "opacity-40 grayscale"
                      )}
                    >
                      <TableCell className="px-4">
                        <span className={cn(
                          "text-sm font-black italic",
                          isTop3 ? "text-primary text-lg" : "text-muted-foreground/50"
                        )}>
                          {index + 1}
                        </span>
                      </TableCell>
                      <TableCell className="py-4 px-4">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <Avatar className={cn(
                               "h-10 w-10 border-2 transition-transform",
                               isTop3 ? "border-primary" : "border-white/10",
                               isMe && "scale-110"
                             )}>
                               <AvatarImage 
                                 src={player.customPhotoUrl || player.photoUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${player.firstName}`} 
                                 onError={(e: any) => {
                                   (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${player.firstName}`;
                                 }}
                               />
                               <AvatarFallback className="text-xs bg-primary/10">{(player.firstName || "U").slice(0, 2)}</AvatarFallback>
                             </Avatar>
                            {isMe && <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full border-2 border-background animate-pulse" />}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className={cn(
                              "text-sm font-black truncate max-w-[120px] leading-tight uppercase italic",
                              isMe ? "text-primary" : "text-foreground"
                            )}>
                              {player.firstName}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-primary/60" />
                              <span className="text-[10px] text-muted-foreground font-black tracking-widest uppercase opacity-70">
                                Lvl {level}
                              </span>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right px-4">
                        <div className="flex flex-col items-end">
                          <span className={cn(
                            "text-sm font-[900] italic leading-none",
                            isTop3 ? "text-primary" : "text-foreground"
                          )}>
                            {formatNumber(player.score)}
                          </span>
                          <span className="text-[8px] font-black opacity-40 uppercase tracking-tighter mt-1">Cookies</span>
                        </div>
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="px-2 pr-4">
                          <div className="flex gap-1.5 justify-end">
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-destructive/20 rounded-lg group" onClick={() => handleBanUser(player.id, !!player.isBanned)}>
                              <Ban className={cn("h-4 w-4 transition-transform group-hover:scale-110", player.isBanned ? "text-primary" : "text-destructive")} />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-primary/20 rounded-lg group" onClick={() => handleResetUser(player.id)}>
                              <RotateCcw className="h-4 w-4 text-primary transition-transform group-hover:rotate-180 duration-500" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:bg-destructive/20 rounded-lg group" onClick={() => handleDeleteUser(player.id)}>
                              <Trash2 className="h-4 w-4 transition-transform group-hover:scale-110" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </div>
    </div>
  );
}
