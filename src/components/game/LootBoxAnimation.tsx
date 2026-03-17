"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogPortal } from '@/components/ui/dialog';
import { Star, Gift, Sparkles, Coins, Zap, ShoppingBag, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LootBoxAnimationProps {
    isOpen: boolean;
    onClose: () => void;
    reward: {
        type?: 'jackpot' | 'black_market_unlock' | 'golden_cookies' | 'cookies' | 'backpack_item';
        title?: string;
        description?: string;
        lootBox?: boolean;
        rewards?: {
            cookies?: number;
            goldenCookies?: number;
            blackMarketUnlock?: number;
        };
    } | null;
}

/**
 * LootBoxAnimation V5.1 - Enhanced Robustness
 * 
 * Fixed issues:
 * 1. Missing /images/lootbox_custom.png fallback
 * 2. Video playback logic improved
 * 3. Visibility ensured with high z-index and fixed layout
 */
export default function LootBoxAnimation({ isOpen, onClose, reward }: LootBoxAnimationProps) {
    const [phase, setPhase] = useState<'closed' | 'opening' | 'reveal'>('closed');
    const [hasStarted, setHasStarted] = useState(false);
    const [imageFailed, setImageFailed] = useState(false);
    const videoRef = React.useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (isOpen) {
            console.log("!!! [LootBox V5.1] OPENED !!!", reward);
            setPhase('closed');
            setHasStarted(false);
        }
    }, [isOpen, reward]);

    const getRarityConfig = () => {
        if (!reward) return { color: '#A855F7', label: 'EPISCH' };
        const type = reward.type || 'cookies'; 
        switch (type) {
            case 'jackpot': return { color: '#FAC608', label: 'LEGENDÄR' };
            case 'black_market_unlock': return { color: '#A855F7', label: 'EPISCH' };
            case 'backpack_item': return { color: '#EC4899', label: 'ITEM' };
            case 'golden_cookies': return { color: '#F59E0B', label: 'SELTEN' };
            default: return { color: '#3B82F6', label: 'GEWÖHNLICH' };
        }
    };

    const rarity = getRarityConfig();

    const handleStartOpening = async (e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        if (hasStarted) return;
        
        console.log("[LootBox] STARTING OPENING SEQUENCE...");
        setHasStarted(true);
        setPhase('opening');

        if (videoRef.current) {
            videoRef.current.currentTime = 0;
            videoRef.current.muted = false;
            
            console.log("[LootBox] Attempting video play with delay...");
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.play().catch(err => {
                        console.warn("[LootBox] Video play failed, trying muted:", err);
                        if (videoRef.current) {
                            videoRef.current.muted = true;
                            videoRef.current.play();
                        }
                    });
                }
            }, 400);
            
            // Safety timeout if video fails to report duration or end
            const videoDuration = videoRef.current.duration || 3.5;
            const timer = setTimeout(() => {
                console.log("[LootBox] Safety timeout triggered reveal");
                triggerReveal();
            }, (videoDuration + 1) * 1000);
            
            videoRef.current.onended = () => {
                console.log("[LootBox] Video ended normally");
                clearTimeout(timer);
                triggerReveal();
            };
        } else {
            console.log("[LootBox] No video found, using fallback timer");
            setTimeout(() => {
                triggerReveal();
            }, 3000);
        }
    };

    const triggerReveal = () => {
        if (phase === 'reveal') return;
        console.log("[LootBox] REVEALING REWARD...");
        setPhase('reveal');
        confetti({
            particleCount: 200,
            spread: 120,
            origin: { y: 0.6 },
            colors: [rarity.color, '#FFD700', '#FFFFFF']
        });
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogPortal>
                <DialogContent 
                    className="fixed inset-0 p-0 m-0 border-none bg-black/95 z-[9999999] w-full h-[100dvh] max-w-none flex items-center justify-center outline-none pointer-events-auto overflow-hidden shadow-none rounded-none translate-x-0 translate-y-0"
                    onPointerDownOutside={(e) => e.preventDefault()}
                    onEscapeKeyDown={(e) => e.preventDefault()}
                >
                    <div className="relative w-full max-w-lg h-full flex flex-col items-center justify-center overflow-hidden px-4">
                        {/* Dynamic Background Layout */}
                        <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 0 }}>
                            {/* Base Glow */}
                            <motion.div 
                                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200%] h-[200%] opacity-40"
                                animate={{ 
                                    scale: [1, 1.1, 1],
                                    opacity: [0.3, 0.5, 0.3]
                                }}
                                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                                style={{ 
                                    background: `radial-gradient(circle at center, ${phase === 'opening' ? '#F59E0B' : rarity.color}aa 0%, transparent 65%)`,
                                    filter: 'blur(40px)'
                                }}
                            />

                            {/* Rotating Rays */}
                            <div 
                                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400%] h-[400%] opacity-20"
                                style={{ 
                                    background: `conic-gradient(from 0deg at 50% 50%, transparent, ${phase === 'opening' ? '#F59E0B' : rarity.color}44, transparent 40deg)`,
                                    animation: 'spin-slow 60s linear infinite'
                                }}
                            />

                            {/* Floating Particles */}
                            <div className="absolute inset-0">
                                {[...Array(25)].map((_, i) => (
                                    <motion.div
                                        key={i}
                                        className="absolute w-1 h-1 rounded-full"
                                        style={{ 
                                            backgroundColor: phase === 'opening' ? '#FBBF24' : rarity.color,
                                            left: `${Math.random() * 100}%`,
                                            top: `${Math.random() * 100}%`
                                        }}
                                        animate={{ 
                                            y: [0, -100, -200],
                                            x: [0, Math.sin(i) * 50, 0],
                                            opacity: [0, 0.8, 0],
                                            scale: [0, 1.5, 0]
                                        } as any}
                                        transition={{ 
                                            duration: Math.random() * 5 + 3,
                                            repeat: Infinity,
                                            delay: Math.random() * 5,
                                            ease: "easeOut"
                                        }}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Video overlay for opening phase */}
                        <video 
                            ref={videoRef}
                            src="/lootbox.mp4" 
                            className={cn(
                                "absolute inset-0 w-full h-full object-contain transition-opacity duration-500 pointer-events-none",
                                phase === 'opening' ? "opacity-100" : "opacity-0"
                            )}
                            style={{ zIndex: 100 }}
                            playsInline
                            preload="auto"
                        />

                        {/* Kill Switch */}
                        <button 
                            onClick={(e) => { e.stopPropagation(); onClose(); }}
                            className="absolute top-6 right-6 bg-black/60 text-white/50 hover:text-white p-3 rounded-full z-[1000] border border-white/10"
                        >
                            <X size={24} />
                        </button>

                        {/* Instruction Header */}
                        <AnimatePresence>
                            {phase === 'closed' && (
                                <motion.div 
                                    initial={{ opacity: 0, y: -50 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.5 }}
                                    className="absolute top-[12%] text-center z-[200] flex flex-col items-center gap-6 w-full"
                                >
                                    <h1 className="text-white font-black italic text-5xl sm:text-6xl uppercase tracking-tighter mb-4 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)]">
                                        <span className="text-red-600">BLUT</span>KISTE
                                    </h1>
                                    <motion.div 
                                        onClick={handleStartOpening}
                                        className="bg-red-600 px-10 py-5 rounded-3xl shadow-[0_0_40px_rgba(255,0,0,0.4)] cursor-pointer hover:scale-105 active:scale-95 transition-all pointer-events-auto"
                                        animate={{ scale: [1, 1.05, 1], boxShadow: ['0 0 20px rgba(255,0,0,0.4)', '0 0 60px rgba(255,0,0,0.6)', '0 0 20px rgba(255,0,0,0.4)'] }}
                                        transition={{ repeat: Infinity, duration: 2 }}
                                    >
                                        <span className="text-white font-black uppercase tracking-widest text-lg flex items-center gap-3">
                                            <Gift className="w-6 h-6" /> JETZT ÖFFNEN
                                        </span>
                                    </motion.div>
                                    <p className="text-zinc-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-2 animate-pulse">
                                        Tippe auf den Button oder die Kiste
                                    </p>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Main Interaction Component */}
                        <div 
                            className="relative w-full max-w-[320px] sm:max-w-[380px] aspect-square flex items-center justify-center cursor-pointer focus:outline-none z-[150]"
                            onClick={handleStartOpening}
                        >
                            {/* TAP AREA - THE BOX */}
                            <AnimatePresence>
                                {phase === 'closed' && (
                                    <motion.div
                                        key="puppy-box"
                                        initial={{ scale: 1, rotate: 0, opacity: 1 }}
                                        exit={{ 
                                            scale: 0, 
                                            rotate: [0, -20, 20, 0],
                                            opacity: 0,
                                            transition: { duration: 0.4, ease: "backIn" }
                                        }}
                                        animate={{ 
                                            scale: [1, 1.05, 1], 
                                            rotate: [0, 2, -2, 0] 
                                        }}
                                        transition={{ repeat: Infinity, duration: 3 }}
                                        className="relative w-full h-full flex items-center justify-center p-6"
                                    >
                                        <div className="absolute inset-0 bg-primary/30 rounded-full blur-[100px] animate-pulse opacity-60" />
                                        
                                        <div className="relative w-3/4 h-3/4">
                                            {!imageFailed ? (
                                                <img 
                                                    src="/images/lootbox.png" 
                                                    alt="Lootbox" 
                                                    className="w-full h-full object-contain filter drop-shadow-[0_20px_50px_rgba(255,255,255,0.2)]" 
                                                    onError={() => {
                                                        console.error("[LootBox] Puppy image failed, using fallback");
                                                        setImageFailed(true);
                                                    }} 
                                                />
                                            ) : (
                                                <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-[0_40px_60px_rgba(0,0,0,0.8)]">
                                                    <rect x="20" y="80" width="160" height="100" rx="15" fill="#6d28d9" stroke="#fbbf24" strokeWidth="6" />
                                                    <path d="M20,80 C20,30 50,10 100,10 C150,10 180,30 180,80 Z" fill="#7c3aed" stroke="#fbbf24" strokeWidth="6" />
                                                    <rect x="85" y="70" width="30" height="40" rx="5" fill="#fbbf24" />
                                                    <path d="M100,75 L103,81 L110,82 L105,87 L106,94 L100,91 L100,75" fill="#000" className="opacity-30" />
                                                </svg>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* THE REVEAL ICON */}
                            <AnimatePresence>
                                {phase === 'reveal' && (
                                    <motion.div 
                                        initial={{ scale: 0, opacity: 0, y: 100 }}
                                        animate={{ scale: 3.5, opacity: 1, y: -40 }}
                                        transition={{ type: "spring", stiffness: 120 }}
                                        className="absolute z-[250] pointer-events-none"
                                    >
                                        <RewardIcon type={reward?.type || 'cookies'} rarityColor={rarity.color} />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* RESULT CARD AT BOTTOM */}
                        <AnimatePresence>
                            {phase === 'reveal' && (
                                <motion.div 
                                    initial={{ opacity: 0, y: 150 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="absolute bottom-16 left-6 right-6 z-[300]"
                                >
                                    <div 
                                        className="bg-zinc-950/95 border-b-[12px] p-8 sm:p-10 rounded-[2.5rem] sm:rounded-[3rem] flex flex-col items-center text-center shadow-[0_0_100px_rgba(0,0,0,0.8)]"
                                        style={{ borderBottomColor: rarity.color }}
                                    >
                                        <div className="bg-white/10 text-white/50 text-[10px] px-4 py-1 rounded-full font-black tracking-widest mb-4">
                                            {rarity.label}
                                        </div>
                                        <h2 className="text-4xl font-black text-white italic uppercase mb-2">
                                            {reward?.title || "Belohnung"}
                                        </h2>
                                        <p className="text-zinc-500 font-bold mb-8 px-4">
                                            {reward?.description || "Besonderer Gegenstand entdeckt"}
                                        </p>
                                        <Button 
                                            onClick={(e: React.MouseEvent) => { 
                                                console.log("[LootBox] Einsammeln clicked");
                                                e.stopPropagation(); 
                                                onClose(); 
                                            }}
                                            className="w-full h-16 text-black font-black uppercase italic text-2xl rounded-2xl active:scale-95 transition-transform"
                                            style={{ backgroundColor: rarity.color }}
                                        >
                                            EINSAMMELN
                                        </Button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <style>{`
                        @keyframes spin-slow {
                            from { transform: translate(-50%, -50%) rotate(0deg); }
                            to { transform: translate(-50%, -50%) rotate(360deg); }
                        }
                    `}</style>
                </DialogContent>
            </DialogPortal>
        </Dialog>
    );
}

function RewardIcon({ type, rarityColor }: { type: string, rarityColor: string }) {
    const iconBase = "w-16 h-16 drop-shadow-[0_0_15px_" + rarityColor + "]";
    switch (type) {
        case 'jackpot': return <Sparkles className={iconBase + " text-yellow-400"} />;
        case 'golden_cookies': return <Coins className={iconBase + " text-amber-400"} />;
        case 'black_market_unlock': return <Zap className={iconBase + " text-purple-400"} />;
        case 'backpack_item': return <ShoppingBag className={iconBase + " text-pink-400"} />;
        default: return <Coins className={iconBase + " text-blue-400"} />;
    }
}
