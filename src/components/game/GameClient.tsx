'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useTelegram } from '@/hooks/use-telegram';
import { useToast } from '@/hooks/use-toast';
import { upgradesList, dailyRewards, blackMarketUpgradesList } from '@/lib/data';
import type { User, FloatingNumber as FloatingNumberType, BlackMarketUpgrade } from '@/lib/types';
import ScoreDisplay from './ScoreDisplay';
import Cookie from './Cookie';
import UpgradeShop from './UpgradeShop';
import Leaderboard from './Leaderboard';
import FloatingNumber from './FloatingNumber';
import DailyRewards from './DailyRewards';
import SlotMachine from './SlotMachine';
import AdminDashboard from './AdminDashboard';
import BlackMarket from './BlackMarket';
import Trading from './Trading';
import { LegalModals } from './LegalModals';
import { AGBModal } from './AGBModal';
import { PrivacyModal } from './PrivacyModal';
import TasksModal from './TasksModal';
import Backpack from './Backpack';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trophy, Gift, Dices, Shield, Store, Cookie as CookieIcon, Share2, Users, Wallet, Lock, Ban, AlertTriangle, MonitorOff, Settings, Copy, CheckCircle2, RefreshCw, UserPlus, Zap, Clock, Crown, Target, CookingPot, Info, Star, Timer, Zap as ZapIcon, ShoppingBag } from 'lucide-react';
import GoldenCookieIcon from "@/components/ui/GoldenCookieIcon";
import MaintenanceScreen from './MaintenanceScreen';
import LootBoxAnimation from './LootBoxAnimation';

// Removed Firebase imports
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import confetti from 'canvas-confetti';
import type { Upgrade } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { WheelReward } from './DailyRewards';

const ADMIN_ID = "7570977259";
const UPGRADE_COST_MULTIPLIER = 1.15;
const BOT_USERNAME = "RdTestbot_bot";
const INITIAL_MAX_STORAGE = 50000;
const TAPS_FOR_GOLDEN_COOKIE_BASE = 7500;
const MONTH_IN_MS = 30 * 24 * 60 * 60 * 1000;
const EASTER_EGG_ANIMATION_DURATION = 2500;

import { calculateLevelFromXP, calculateTotalXPForLevel } from '@/lib/level-system';

// Removed date versioning to ensure "confirm once" logic
const AGB_REQUIRED = true;
const PRIVACY_REQUIRED = true;

const getStartOfDay = (date: Date) => {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

const getHourInCET = () => {
  const now = new Date();
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const cetOffset = 1 * 3600000;
  const cestOffset = 2 * 3600000;

  const year = now.getFullYear();
  const lastSundayMarch = new Date(year, 2, 31);
  lastSundayMarch.setDate(31 - (lastSundayMarch.getDay() + 7 - 0) % 7);

  const lastSundayOct = new Date(year, 9, 31);
  lastSundayOct.setDate(31 - (lastSundayOct.getDay() + 7 - 0) % 7);

  let currentOffset = cetOffset;
  if (now.getTime() >= lastSundayMarch.getTime() && now.getTime() < lastSundayOct.getTime()) {
    currentOffset = cestOffset;
  }

  const cetDate = new Date(utc + currentOffset);
  return cetDate.getHours();
};

export const calculateCPSFromUpgrades = (upgrades: Record<string, number> | undefined) => {
  if (!upgrades) return 0;
  return upgradesList.reduce((acc: number, upgrade: Upgrade) => {
    const owned = upgrades[upgrade.id] || 0;
    return acc + (upgrade.cps * owned);
  }, 0);
};

export default function GameClient() {
  const { user: telegramUser, webApp, isReady, startParam } = useTelegram();
  // Removed db
  const { toast } = useToast();

  // Performance & Session Refs
  const sessionId = useMemo(() => Math.random().toString(36).substring(2, 15), []);

  const [user, setUser] = useState<User | null>(null);
  const [displayScore, setDisplayScore] = useState(0);
  const [displayXP, setDisplayXP] = useState(0);
  const [loading, setLoading] = useState(true);
  const [floatingNumbers, setFloatingNumbers] = useState<FloatingNumberType[]>([]);
  const [adminPass, setAdminPass] = useState("");
  const [isManualAdmin, setIsManualAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState("shop");
  const [canClaimDaily, setCanClaimDaily] = useState(false);
  const [offlineBonus, setOfflineBonus] = useState<{ amount: number, time: number } | null>(null);
  const [isCookieBroken, setIsCookieBroken] = useState(false);
  const [blackMarketTabBlink, setBlackMarketTabBlink] = useState(false);
  const [isSessionValid, setIsSessionValid] = useState(true);
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const [tradingEnabled, setTradingEnabled] = useState(false);
  const [isAdminDialogOpen, setIsAdminDialogOpen] = useState(false);
  const [isTasksModalOpen, setIsTasksModalOpen] = useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [showAGBModal, setShowAGBModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [isTradingOpen, setIsTradingOpen] = useState(false);
  const [showLootBox, setShowLootBox] = useState(false);
  const [lootBoxReward, setLootBoxReward] = useState<any>(null);
  const [showBackpack, setShowBackpack] = useState(false);
  const [isLegalSyncing, setIsLegalSyncing] = useState(false);

  const scoreRef = useRef(0);
  const userRef = useRef<User | null>(null);
  const lastLevelRef = useRef<number>(1);

  const pendingScoreDeltaRef = useRef(0);
  const pendingXpDeltaRef = useRef(0);
  const xpRef = useRef(0); // High-frequency Experience Ref
  const pendingTotalTapsDeltaRef = useRef(0);
  const pendingGoldenCookiesDeltaRef = useRef(0);
  const isSyncingRef = useRef(false);
  const lastNotifiedExpirationsRef = useRef<Record<string, number>>({});
  const lastSetUserTimeRef = useRef<number>(0);
  const lastSyncedUserRef = useRef<User | null>(null);

  const userId = useMemo(() => telegramUser?.id?.toString() || "guest", [telegramUser]);
  const isGuest = useMemo(() => process.env.NEXT_PUBLIC_USE_MOCK_DB === 'true', []);
  const [isClaiming, setIsClaiming] = useState(false);
  const [friends, setFriends] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [friendCodeInput, setFriendCodeInput] = useState("");
  const [isAddingFriend, setIsAddingFriend] = useState(false);
  const [isFetchingFriends, setIsFetchingFriends] = useState(false);
  const [shareMessage, setShareMessage] = useState("");

  // Removed userDocRef

  const isBlackMarketOpen = useMemo(() => {
    if (!user) return false;
    const currentHour = getHourInCET();
    const isOpenByTime = (currentHour >= 3 && currentHour < 4);
    const isOpenByEasterEgg = user.blackMarketFullDayUntil && Date.now() < user.blackMarketFullDayUntil;
    return user.isAdmin || isManualAdmin || isOpenByTime || isOpenByEasterEgg;
  }, [user, isManualAdmin]);

  const isLegalAccepted = useMemo(() => {
    if (!user) return false;
    const agbOk = !AGB_REQUIRED || !!user.agbAcceptedAt;
    const privacyOk = !PRIVACY_REQUIRED || !!user.privacyAcceptedAt;
    return !!(agbOk && privacyOk);
  }, [user]);

  const tapsForGoldenCookie = useMemo(() => {
    const magnetLevel = user?.upgrades?.['magnet'] || 0;
    return Math.max(500, Math.floor(TAPS_FOR_GOLDEN_COOKIE_BASE * Math.pow(0.85, magnetLevel)));
  }, [user?.upgrades?.['magnet']]);

  // --- Derived State (Must be above hooks that use them) ---
  const { level, xpInCurrentLevel } = useMemo(() => {
    return calculateLevelFromXP(displayXP);
  }, [displayXP]);

  const currentCPS = useMemo(() => {
    if (!user?.upgrades || user?.isBanned) return 0;
    let cps = calculateCPSFromUpgrades(user.upgrades);

    if (user?.nightShiftEndTime && Date.now() < user.nightShiftEndTime) {
      cps *= 5; // Hardcoded Night Shift multiplier
    }
    if (user?.cookieBombActiveUntil && Date.now() < user.cookieBombActiveUntil) {
      cps *= 100; // Hardcoded Cookie Bomb multiplier
    }
    return cps;
  }, [user?.upgrades, user?.isBanned, user?.nightShiftEndTime, user?.cookieBombActiveUntil]);

  const currentClickPower = useMemo(() => {
    if (!user?.upgrades || user?.isBanned) return 1;
    let clickPower = 1;

    upgradesList.forEach((upgrade: Upgrade) => {
      if (upgrade.clickPower && upgrade.clickPower > 0) {
        const owned = user.upgrades[upgrade.id] || 0;
        clickPower += (owned * upgrade.clickPower);
      }
    });

    if (user?.clickFeverRemaining && user.clickFeverRemaining > 0) {
      clickPower *= 10; // Hardcoded Click Fever multiplier
    }
    if (user?.goldRushEndTime && Date.now() < user.goldRushEndTime) {
      clickPower *= 2; // Hardcoded Gold Rush multiplier
    }
    if (user?.berserkModeEndTime && Date.now() < user.berserkModeEndTime) {
      clickPower *= 25; // Hardcoded Berserk Mode multiplier
    }
    if (user?.referralCommissionUntil && Date.now() < new Date(user.referralCommissionUntil).getTime()) {
      clickPower *= 1.5;
    }

    return clickPower;
  }, [user?.upgrades, user?.isBanned, user?.clickFeverRemaining, user?.goldRushEndTime, user?.berserkModeEndTime, user?.referralCommissionUntil]);

  // globalSettings is now updated via /api/user/init and /api/user/sync

  useEffect(() => {
    if (!isReady) return;

    // Unified initialization for all users (including guests)

    const init = async () => {
      try {
        const res = await fetch('/api/user/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            firstName: telegramUser?.first_name,
            username: telegramUser?.username,
            photoUrl: telegramUser?.photo_url,
            sessionId,
            referredBy: startParam
          })
        });

        if (!res.ok) {
          console.error('Failed to init user:', await res.text());
          setLoading(false);
          return;
        }

        const data = await res.json();
        const userData = data.user;
        const settings = data.settings;
        const serverTime = data.serverTime ? new Date(data.serverTime).getTime() : Date.now();

        if (settings?.maintenanceMode) {
          setIsMaintenanceMode(true);
        }
        if (settings?.tradingEnabled) {
          setTradingEnabled(true);
        }

        const now = serverTime;
        const REGEN_INTERVAL = 30 * 60 * 1000;
        const MAX_SPINS = 10;

        let startSpins = userData.availableSpins || 0;
        let lastRegen = userData.lastSpinRegen ? new Date(userData.lastSpinRegen).getTime() : now;

        // Offline regeneration
        if (startSpins < MAX_SPINS) {
          const timePassed = now - lastRegen;
          const spinsToAdd = Math.floor(timePassed / REGEN_INTERVAL);
          
          if (spinsToAdd > 0) {
            startSpins = Math.min(MAX_SPINS, startSpins + spinsToAdd);
            // Update lastRegen to the point where the last spin was added
            lastRegen = lastRegen + (spinsToAdd * REGEN_INTERVAL);
            if (startSpins >= MAX_SPINS) lastRegen = now;
          }
        } else {
          lastRegen = now;
        }

        let bonusSpins = userData.bonusSpins || 0;

        // Determine when the user was last seen to calculate offline production
        const originalLastCollected = userData.lastCollected;

        const mergedData: User = {
          ...userData,
          level,
          maxStorage: userData.maxStorage || INITIAL_MAX_STORAGE,
          goldenCookies: userData.goldenCookies || 0,
          tapsSinceLastGoldenCookie: userData.tapsSinceLastGoldenCookie || 0,
          availableSpins: startSpins,
          bonusSpins: bonusSpins,
          lastSpinRegen: lastRegen,
          lastSpinResetDay: userData.lastSpinResetDay || 0,
          lastCollected: now, // Update state to current time for next sync
          lastPhotoEasterEgg: userData.lastPhotoEasterEgg || 0,
          blackMarketFullDayUntil: userData.blackMarketFullDayUntil || 0,
          currentSessionId: sessionId,
          lastActive: now,
          isAdmin: userData.isAdmin || userId === ADMIN_ID || isManualAdmin
        };

        const currentDay = getStartOfDay(new Date()) / (24 * 60 * 60 * 1000);
        setCanClaimDaily(currentDay > (userData.lastClaimedDay || 0));
        
        // Check for legal acceptance (One-time only)
        const needsAGB = AGB_REQUIRED && !userData.agbAcceptedAt;
        const needsPrivacy = PRIVACY_REQUIRED && !userData.privacyAcceptedAt;

        if (needsAGB) {
          setShowAGBModal(true);
        } else if (needsPrivacy) {
          setShowPrivacyModal(true);
        }

        setUser(mergedData);
        userRef.current = mergedData;
        lastSyncedUserRef.current = { ...mergedData };
        lastLevelRef.current = level;
        scoreRef.current = userData.score || 0;
        xpRef.current = userData.experience || 0;
        setDisplayScore(userData.score || 0);
        setDisplayXP(userData.experience || 0);

        const calculatedCps = calculateCPSFromUpgrades(userData.upgrades);
        if (originalLastCollected && calculatedCps > 0 && !mergedData.isBanned) {
          const lastCollectedMs = new Date(originalLastCollected).getTime();
          const timeElapsedSeconds = Math.floor((now - lastCollectedMs) / 1000);

          if (timeElapsedSeconds > 5) { // Only show bonus if away for more than 5 seconds
            const potentialOfflineCookies = calculatedCps * timeElapsedSeconds;
            const actualOfflineCookies = Math.min(potentialOfflineCookies, mergedData.maxStorage);

            if (actualOfflineCookies > 50) {
              setOfflineBonus({ amount: Math.floor(actualOfflineCookies), time: Math.floor(timeElapsedSeconds / 60) });
            }
          }
        }

        setLoading(false);
      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    }
    init();
  }, [isReady, isGuest, userId]); // CRITICAL: Removed level, sessionId, and other changing deps to prevent reset loops

  // Main Sync Mechanism (ROBUST DELTA BUFFERING)
  const syncGameState = useCallback(async (isFinal = false, isForce = false) => {
    // console.log("[SYNC] syncGameState triggered");
    if (isGuest || !isSessionValid || !userId || isSyncingRef.current || !isLegalAccepted) {
        // if (isSyncingRef.current) console.log("[SYNC] Already syncing, skipping...");
        return;
    }

    const scoreDelta = pendingScoreDeltaRef.current;
    const xpDelta = pendingXpDeltaRef.current;
    const totalTapsDelta = pendingTotalTapsDeltaRef.current;
    
    if (!userId || userId === 'guest') {
        // console.log("[SYNC] Skipping: No userId");
        return;
    }

    if (!isLegalAccepted) {
        // console.log("[SYNC] Skipping: Legal not accepted");
        return;
    }

    // Always sync if it's the final sync or if there's significant delta
    // OR if important time-sensitive values (boosters) have changed.
    const lastUser = userRef.current;
    const hasBoosterChanged = lastUser && (
      lastUser.nightShiftEndTime !== lastSyncedUserRef.current?.nightShiftEndTime ||
      lastUser.goldRushEndTime !== lastSyncedUserRef.current?.goldRushEndTime ||
      lastUser.clickFeverRemaining !== lastSyncedUserRef.current?.clickFeverRemaining ||
      lastUser.cookieBombActiveUntil !== lastSyncedUserRef.current?.cookieBombActiveUntil ||
      lastUser.cookieKingEndTime !== lastSyncedUserRef.current?.cookieKingEndTime
    );

    if (!isFinal && !isForce && scoreDelta <= 0 && xpDelta <= 0 && totalTapsDelta <= 0 && !hasBoosterChanged && (Date.now() - (lastUser?.lastActive || 0) < 10000)) {
      return;
    }

    console.log(`[SYNC] Sending to server: scoreDelta=${scoreDelta}, xpDelta=${xpDelta}`);

    isSyncingRef.current = true;

    const updates: any = {
      lastActive: new Date().toISOString(),
      lastCollected: new Date().toISOString(),
      scoreDelta: Math.floor(scoreDelta),
      totalScoreDelta: Math.floor(scoreDelta),
      experienceDelta: Math.floor(xpDelta),
      totalTapsDelta: Math.floor(totalTapsDelta),
      goldenCookiesDelta: pendingGoldenCookiesDeltaRef.current,
      currentSessionId: sessionId,
      maxStorage: userRef.current?.maxStorage || INITIAL_MAX_STORAGE,
      tapsSinceLastGoldenCookie: userRef.current?.tapsSinceLastGoldenCookie,
      clickFeverRemaining: userRef.current?.clickFeverRemaining,
      nightShiftEndTime: userRef.current?.nightShiftEndTime,
      goldRushEndTime: userRef.current?.goldRushEndTime,
      invisibleEndTime: userRef.current?.invisibleEndTime,
      berserkModeEndTime: userRef.current?.berserkModeEndTime,
      cookieBombActiveUntil: userRef.current?.cookieBombActiveUntil,
      cookieKingEndTime: userRef.current?.cookieKingEndTime,
      blackMarketFullDayUntil: userRef.current?.blackMarketFullDayUntil,
      availableSpins: userRef.current?.availableSpins,
      lastSpinRegen: userRef.current?.lastSpinRegen,
    };

    try {
      // Use sendBeacon for final sync if possible, or a synchronous-looking fetch
      if (isFinal && typeof navigator !== 'undefined' && navigator.sendBeacon) {
        const blob = new Blob([JSON.stringify({ userId, updates })], { type: 'application/json' });
        navigator.sendBeacon('/api/user/sync', blob);
        // We can't await sendBeacon, but it's okay for exit
      } else {
        const res = await fetch('/api/user/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, updates })
        });

        if (res.ok) {
          const data = await res.json();
          pendingScoreDeltaRef.current = Math.max(0, pendingScoreDeltaRef.current - scoreDelta);
          pendingXpDeltaRef.current = Math.max(0, pendingXpDeltaRef.current - xpDelta);
          pendingTotalTapsDeltaRef.current = Math.max(0, pendingTotalTapsDeltaRef.current - totalTapsDelta);

          if (data.user) {
            const serverUser = data.user;
            
            // ROBUST MERGE: Trust server for things the server owns, 
            // but trust local for high-frequency/volatile game state.
            // We use the High Water Mark principle here.
            xpRef.current = Math.max(xpRef.current, serverUser.experience || 0);
            scoreRef.current = Math.max(scoreRef.current, serverUser.score || 0);

            const updatedUser = { 
              ...userRef.current!, 
              ...serverUser,
              score: scoreRef.current,
              experience: xpRef.current,
              totalTaps: Math.max(userRef.current?.totalTaps || 0, serverUser.totalTaps || 0),
              goldenCookies: Math.max(userRef.current?.goldenCookies || 0, serverUser.goldenCookies || 0),
              availableSpins: Math.max(userRef.current?.availableSpins || 0, serverUser.availableSpins || 0),
            };
            
            setUser(updatedUser);
            userRef.current = updatedUser;
            
            // Re-calculate level from possibly updated XP to ensure UI is in sync
            const { level: calculatedLevel } = calculateLevelFromXP(xpRef.current);
            if (calculatedLevel !== updatedUser.level) {
                setUser(prev => prev ? ({ ...prev, level: calculatedLevel }) : null);
                if (calculatedLevel > lastLevelRef.current) {
                    confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } });
                    lastLevelRef.current = calculatedLevel;
                }
            }

            setDisplayXP(xpRef.current);
            lastSyncedUserRef.current = { ...updatedUser };
          }
          
          if (data.settings) {
            setIsMaintenanceMode(data.settings.maintenanceMode);
            setTradingEnabled(data.settings.tradingEnabled);
          }
        }
      }
    } catch (e) {
      console.error("Sync failed:", e);
    } finally {
      isSyncingRef.current = false;
    }
  }, [userId, sessionId, isGuest, isSessionValid, isLegalAccepted, user]);
  
  const handleUpdateUser = useCallback((updates: any) => {
    setUser((prev: User | null) => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      
      // CRITICAL: Synchronize high-frequency refs if resources were modified
      if ('score' in updates) {
        scoreRef.current = updates.score;
        setDisplayScore(Math.floor(updates.score));
      }
      if ('experience' in updates) {
        xpRef.current = updates.experience;
        setDisplayXP(updates.experience);
      }
      
      userRef.current = updated;
      return updated;
    });
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => {
      syncGameState(true);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        syncGameState(true);
      }
    };
    const handleFocus = () => {
      syncGameState(false, true);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [syncGameState]);

  useEffect(() => {
    if (isGuest || !isSessionValid || !userId) return;
    const interval = setInterval(() => syncGameState(), 5000);
    return () => clearInterval(interval);
  }, [syncGameState, isGuest, isSessionValid, userId]);

  // Real-time Spin Regeneration Effect
  useEffect(() => {
    if (isGuest || !userId || !userRef.current) return;
    
    const REGEN_INTERVAL = 30 * 60 * 1000;
    const MAX_SPINS = 10;
    
    const spinRegenInterval = setInterval(() => {
      const now = Date.now();
      const lastRegen = userRef.current?.lastSpinRegen ? new Date(userRef.current.lastSpinRegen).getTime() : now;
      const currentSpins = userRef.current?.availableSpins || 0;
      
      if (currentSpins < MAX_SPINS) {
        const timePassed = now - lastRegen;
        if (timePassed >= REGEN_INTERVAL) {
          const spinsToAdd = Math.floor(timePassed / REGEN_INTERVAL);
          if (spinsToAdd > 0) {
            handleUpdateUser({
              availableSpins: Math.min(MAX_SPINS, currentSpins + spinsToAdd),
              lastSpinRegen: lastRegen + (spinsToAdd * REGEN_INTERVAL)
            });
          }
        }
      }
    }, 10000); // Check every 10 seconds
    
    return () => clearInterval(spinRegenInterval);
  }, [userId, isGuest, handleUpdateUser]);

  // Main CPS Production Loop
  useEffect(() => {
    if (user?.isBanned || !isSessionValid) return;

    const cpsInterval = setInterval(() => {
      const cps = currentCPS;
      if (cps <= 0) return;

      const increment = cps / 10; // 100ms interval
      const maxStorage = userRef.current?.maxStorage || INITIAL_MAX_STORAGE;

      if (scoreRef.current < maxStorage) {
        const actualIncrement = Math.min(maxStorage - scoreRef.current, increment);
        scoreRef.current += actualIncrement;
        pendingScoreDeltaRef.current += actualIncrement;
        setDisplayScore(Math.floor(scoreRef.current));
      }
    }, 100);

    return () => clearInterval(cpsInterval);
  }, [currentCPS, isSessionValid, user?.isBanned]);

  useEffect(() => {
    if (!user) return;
    const today = getStartOfDay(new Date());
    const lastClaimed = user.lastClaimedDay || 0;
    setCanClaimDaily(today > lastClaimed);
  }, [user]);

  useEffect(() => {
    if (isGuest || !userRef.current) return;

    const cleanupInterval = setInterval(async () => {
      const now = Date.now();
      let shouldUpdateFirestore = false;
      const updatedUser: User = { ...userRef.current! };
      const notified = lastNotifiedExpirationsRef.current;

      const checkBooster = (key: keyof User, toastTitle: string) => {
        const endTime = updatedUser[key] as number | undefined;
        if (endTime && now >= endTime) {
          if (notified[key as string] !== endTime) {
            toast({ title: toastTitle, variant: 'default' });
            notified[key as string] = endTime;
          }
          (updatedUser[key] as any) = null; // Use null to clear in DB
          shouldUpdateFirestore = true;
        }
      };

      // Check click fever specifically
      if (updatedUser.clickFeverRemaining !== undefined && updatedUser.clickFeverRemaining !== null && updatedUser.clickFeverRemaining <= 0) {
        updatedUser.clickFeverRemaining = null;
        shouldUpdateFirestore = true;
      }

      checkBooster('nightShiftEndTime', 'Nachtschicht abgelaufen!');
      checkBooster('goldRushEndTime', 'Goldrausch abgelaufen!');
      checkBooster('invisibleEndTime', 'Unsichtbarkeit abgelaufen!');
      checkBooster('berserkModeEndTime', 'Berserk-Modus abgelaufen!');
      checkBooster('cookieBombActiveUntil', 'Cookie-Bombe abgelaufen!');
      checkBooster('cookieKingEndTime', 'Cookie-Königtum abgelaufen!');
      checkBooster('blackMarketFullDayUntil', 'Schwarzmarkt 24h Zugriff abgelaufen!');

      // Spin Regeneration (Live)
      const REGEN_INTERVAL = 30 * 60 * 1000;
      const MAX_SPINS = 10;
      if (updatedUser.availableSpins < MAX_SPINS) {
        const lastRegen = updatedUser.lastSpinRegen || now;
        if (now - lastRegen >= REGEN_INTERVAL) {
          updatedUser.availableSpins += 1;
          updatedUser.lastSpinRegen = lastRegen + REGEN_INTERVAL;
          shouldUpdateFirestore = true;
          if (updatedUser.availableSpins >= MAX_SPINS) {
            updatedUser.lastSpinRegen = now;
          }
        }
      } else {
        updatedUser.lastSpinRegen = now;
      }

      if (shouldUpdateFirestore) {
        setUser({ ...updatedUser });
        userRef.current = { ...updatedUser };
        syncGameState(false, true); // Force sync on booster change
      }

    }, 1000);

    return () => clearInterval(cleanupInterval);
  }, [isGuest, toast, syncGameState]);

  useEffect(() => {
    if (activeTab !== "shop" && isCookieBroken) {
      setIsCookieBroken(false);
      toast({ title: "Keks repariert!", description: "Dein Keks ist wieder heil, nachdem du den Shop verlassen hast.", variant: "default" });
      if (webApp?.HapticFeedback) {
        webApp.HapticFeedback.notificationOccurred('success');
      }
    }
  }, [activeTab, isCookieBroken, webApp, toast]);

  const handleCookieClick = useCallback(async (e: React.PointerEvent<HTMLButtonElement>) => {
    if (user?.isBanned || !isSessionValid) return;

    const now = Date.now();

    const val = currentClickPower;
    scoreRef.current += val;
    xpRef.current += 1;
    pendingScoreDeltaRef.current += val;
    pendingXpDeltaRef.current += 1;
    pendingTotalTapsDeltaRef.current += 1;
    setDisplayScore(scoreRef.current);
    setDisplayXP(xpRef.current);

    let newTapsSinceLastGoldenCookie = (userRef.current?.tapsSinceLastGoldenCookie || 0) + 1;
    let newGoldenCookies = userRef.current?.goldenCookies || 0;

    if (newTapsSinceLastGoldenCookie >= tapsForGoldenCookie) {
      pendingGoldenCookiesDeltaRef.current += 1;
      newTapsSinceLastGoldenCookie = 0;
      toast({ title: 'Goldener Keks gefunden!', description: 'Du hast einen Goldenen Keks erhalten!', variant: 'default' });
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FFD700', '#DAA520', '#FFA500']
      });
    }

    let newClickFeverRemaining = userRef.current?.clickFeverRemaining;
    if (newClickFeverRemaining && newClickFeverRemaining > 0) {
      newClickFeverRemaining -= 1;
      if (newClickFeverRemaining <= 0) {
        toast({ title: 'Klick-Fieber abgelaufen!', variant: 'default' });
      }
    }

    const clickFever = (newClickFeverRemaining !== undefined && newClickFeverRemaining !== null && newClickFeverRemaining <= 0) ? null : newClickFeverRemaining;

    // Local Tasks Progress Update (Reactive)
    let updatedTasks = userRef.current?.tasks ? [...userRef.current.tasks] : [];
    if (updatedTasks.length > 0) {
        updatedTasks = updatedTasks.map(t => {
            if (!t.isCompleted && t.taskId.includes('_clicks_')) {
                const newProgress = t.progress + 1;
                return { ...t, progress: newProgress, isCompleted: newProgress >= t.target };
            }
            return t;
        });
    }

    const { level: currentCalculatedLevel } = calculateLevelFromXP(xpRef.current);

    const updated = {
      ...userRef.current!,
      score: scoreRef.current,
      experience: xpRef.current,
      level: currentCalculatedLevel,
      tasks: updatedTasks,
      goldenCookies: (userRef.current?.goldenCookies || 0) + pendingGoldenCookiesDeltaRef.current,
      tapsSinceLastGoldenCookie: newTapsSinceLastGoldenCookie,
      clickFeverRemaining: clickFever,
      totalTaps: (userRef.current?.totalTaps || 0) + 1,
      lastActive: now
    };

    if (currentCalculatedLevel > lastLevelRef.current) {
      confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } });
      lastLevelRef.current = currentCalculatedLevel;
    }

    // Use a ref to track the last time we updated the state to prevent React overload
    const nowSetState = Date.now();
    const isBoosterEnding = (userRef.current?.clickFeverRemaining && userRef.current.clickFeverRemaining > 0 && !clickFever);
    const isLevelUp = currentCalculatedLevel > (user?.level || 1);
    const shouldUpdateState = !lastSetUserTimeRef.current || (nowSetState - lastSetUserTimeRef.current > 150) || isBoosterEnding || isLevelUp;

    if (shouldUpdateState) {
      setUser(updated);
      lastSetUserTimeRef.current = nowSetState;
    }
    userRef.current = updated;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setFloatingNumbers(p => {
      const next = [...p, { id: Date.now() + Math.random(), value: `+${Math.floor(val)}`, x, y }];
      return next.slice(-15);
    });

    if (webApp?.HapticFeedback) {
      webApp.HapticFeedback.impactOccurred('medium');
    }
  }, [isGuest, currentClickPower, webApp, user?.isBanned, isSessionValid, toast, tapsForGoldenCookie]);

  const handleLongPressEasterEgg = useCallback(async () => {
    if (!user || user?.isBanned) return;

    const now = Date.now();
    const oneMonthAgo = now - MONTH_IN_MS;

    if (user.lastPhotoEasterEgg && user.lastPhotoEasterEgg > oneMonthAgo) {
      return;
    }

    setIsCookieBroken(true);
    setBlackMarketTabBlink(true);

    setTimeout(async () => {
      const updatedUser: User = {
        ...user,
        lastPhotoEasterEgg: now,
        blackMarketFullDayUntil: now + (24 * 60 * 60 * 1000)
      };

      setUser(updatedUser);
      userRef.current = updatedUser;

      toast({ title: "Easter Egg aktiviert!", description: "Der Schwarzmarkt ist für 24 Stunden rund um die Uhr geöffnet!", variant: "default" });
      confetti({
        particleCount: 200,
        spread: 90,
        origin: { y: 0.5 },
        colors: ['#FFD700', '#DAA520', '#FFA500', '#000000']
      });

      // PERSIST EASTER EGG TO DB
      try {
        await fetch('/api/user/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            action: 'activateBlackMarket',
            payload: {
              blackMarketFullDayUntil: now + (24 * 60 * 60 * 1000),
              lastPhotoEasterEgg: now
            }
          })
        });
      } catch (err) {
        console.error("Failed to persist easter egg:", err);
      }

    }, EASTER_EGG_ANIMATION_DURATION);

    setTimeout(() => {
      setBlackMarketTabBlink(false);
    }, 7000);

  }, [user, isGuest, toast, userId]);

  const handleAcceptAGB = async () => {
    if (!user || user?.isBanned || isLegalSyncing) return;
    setIsLegalSyncing(true);
    const nowTs = new Date().getTime();
    
    try {
      const res = await fetch('/api/user/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          updates: { agbAcceptedAt: nowTs }
        })
      });

      if (!res.ok) throw new Error("Server Fehler beim Speichern");

      const updatedUser: User = {
        ...user,
        agbAcceptedAt: nowTs
      };
      setUser(updatedUser);
      userRef.current = updatedUser;
      setShowAGBModal(false);
      
      const needsPrivacy = PRIVACY_REQUIRED && !updatedUser.privacyAcceptedAt;
      if (needsPrivacy) {
        setShowPrivacyModal(true);
      } else {
        toast({ title: "AGB akzeptiert", description: "Viel Spaß beim Spielen!" });
      }
    } catch (err) {
      console.error("Failed to sync AGB acceptance:", err);
      toast({ 
        title: "Fehler", 
        description: "Zustimmung konnte nicht gespeichert werden. Bitte versuche es erneut.",
        variant: "destructive"
      });
    } finally {
      setIsLegalSyncing(false);
    }
  };

  const handleAcceptPrivacy = async () => {
    if (!user || user?.isBanned || isLegalSyncing) return;
    setIsLegalSyncing(true);
    const nowTs = new Date().getTime();

    try {
      const res = await fetch('/api/user/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          updates: { privacyAcceptedAt: nowTs }
        })
      });

      if (!res.ok) throw new Error("Server Fehler beim Speichern");

      const updatedUser: User = {
        ...user,
        privacyAcceptedAt: nowTs
      };
      setUser(updatedUser);
      userRef.current = updatedUser;
      setShowPrivacyModal(false);
      toast({ title: "Datenschutz akzeptiert", description: "Viel Spaß beim Spielen!" });
    } catch (err) {
      console.error("Failed to sync Privacy acceptance:", err);
      toast({ 
        title: "Fehler", 
        description: "Zustimmung konnte nicht gespeichert werden. Bitte versuche es erneut.",
        variant: "destructive"
      });
    } finally {
      setIsLegalSyncing(false);
    }
  };

  const handleBuyUpgrade = async (id: string) => {
    if (user?.isBanned) return;
    const u = userRef.current as User;
    if (!u) return;
    const item = upgradesList.find((x: Upgrade) => x.id === id);
    if (!item) return;
    const ownedCount = u.upgrades?.[id] || 0;
    const cost = Math.floor(item.cost * Math.pow(UPGRADE_COST_MULTIPLIER, ownedCount));

    if (scoreRef.current < cost) {
      toast({ title: "Zu wenig Kekse!", variant: "destructive" });
      return;
    }

    scoreRef.current -= cost;
    setDisplayScore(scoreRef.current);

    const newUpgrades = { ...u.upgrades, [id]: ownedCount + 1 };
    let newMaxStorage = u.maxStorage;

    if (id === 'storage') {
      const baseStorageIncrease = 50000;
      const multiplier = 2;
      newMaxStorage = INITIAL_MAX_STORAGE + baseStorageIncrease * (Math.pow(multiplier, ownedCount + 1) - 1);
      toast({ title: `Keks-Silo auf ${newMaxStorage.toLocaleString()} erweitert!`, variant: 'default' });
    }

    const updatedUser = { ...u, upgrades: newUpgrades, score: scoreRef.current, maxStorage: newMaxStorage };
    setUser(updatedUser);
    userRef.current = updatedUser;

    if (webApp?.HapticFeedback) {
      webApp.HapticFeedback.notificationOccurred('success');
    }

    toast({
      title: `${item.name} gekauft!`,
      description: item.cps > 0 ? `+${item.cps} CPS hinzugefügt.` : `Upgrade erfolgreich angewendet.`,
      variant: "default"
    });

    // IMMEDIATE PERSISTENCE
    try {
      syncGameState(false, true).finally(() => {
        fetch('/api/user/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            action: 'buyUpgrade',
            payload: {
              upgradeId: id,
              cost: cost,
              newCps: calculateCPSFromUpgrades(newUpgrades),
              newMaxStorage: newMaxStorage,
              level: ownedCount + 1
            }
          })
        }).catch(err => console.error("Failed to persist upgrade:", err));
      });
    } catch (err) {
      console.error("Sync trigger failed:", err);
    }
  };

  const handleBuyBlackMarketUpgrade = async (id: string) => {
    if (!user || user?.isBanned || !userRef.current) return;
    const u = userRef.current as User;
    const item = blackMarketUpgradesList.find((x: BlackMarketUpgrade) => x.id === id);
    if (!item) return;

    if (!isBlackMarketOpen) {
      toast({ title: 'Schwarzmarkt ist geschlossen', description: 'Du kannst nur zwischen 03:00 und 04:00 Uhr MEZ einkaufen.', variant: 'destructive' });
      return;
    }

    if (u.goldenCookies < item.goldenCookieCost) {
      toast({ title: 'Zu wenige Goldene Kekse!', variant: 'destructive' });
      return;
    }

    let updatedUser: User = { ...u, goldenCookies: u.goldenCookies - item.goldenCookieCost };

    switch (item.id) {
      case 'night_shift':
        updatedUser.nightShiftEndTime = Date.now() + (item.effectDurationMinutes || 0) * 60 * 1000;
        updatedUser.cpsMultiplier = item.cpsMultiplier || 5;
        toast({ title: 'Nachtschicht aktiviert!', description: `CPS x${item.cpsMultiplier || 5} für ${item.effectDurationMinutes || 0} Minuten.`, variant: 'default' });
        break;
      case 'click_fever':
        updatedUser.clickFeverRemaining = (updatedUser.clickFeverRemaining || 0) + (item.clickFeverRemaining || 0);
        updatedUser.clickMultiplier = item.clickMultiplier || 10;
        toast({ title: 'Klick-Fieber aktiviert!', description: `Nächste ${item.clickFeverRemaining || 0} Klicks zählen x${item.clickMultiplier || 10}.`, variant: 'default' });
        break;
      case 'free_spin':
        updatedUser.availableSpins = (updatedUser.availableSpins || 0) + (item.slotSpins || 0);
        toast({ title: 'Freispiel erhalten!', description: `${item.slotSpins || 0} Gratis-Runden Slotmaschine.`, variant: 'default' });
        break;
      case 'gold_rush':
        updatedUser.goldRushEndTime = Date.now() + (item.effectDurationMinutes || 0) * 60 * 1000;
        updatedUser.clickMultiplier = item.clickMultiplier || 2;
        toast({ title: 'Goldrausch aktiviert!', description: `Jeder Klick x${item.clickMultiplier || 2} für ${item.effectDurationMinutes || 0} Minuten.`, variant: 'default' });
        break;
      case 'time_warp':
        if (item.offlineProductionHours) {
          const offlineCookies = (userRef.current?.cps || 0) * (item.offlineProductionHours * 3600);
          updatedUser.score += Math.floor(offlineCookies);
          updatedUser.totalScore += Math.floor(offlineCookies);
          scoreRef.current += Math.floor(offlineCookies);
          setDisplayScore(scoreRef.current);
          toast({ title: 'Zeitsprung!', description: `Du hast ${Math.floor(offlineCookies).toLocaleString()} Kekse erhalten!`, variant: 'default' });
        }
        break;
      case 'invisible':
        updatedUser.invisibleEndTime = Date.now() + (item.effectDurationMinutes || 0) * 60 * 1000;
        toast({ title: 'Unsichtbar!', description: `24 Stunden Schutz vor Cookie-Raiding.`, variant: 'default' });
        break;
      case 'berserk_mode':
        updatedUser.berserkModeEndTime = Date.now() + (item.effectDurationMinutes || 0) * 60 * 1000;
        updatedUser.clickMultiplier = item.clickMultiplier || 20;
        toast({ title: 'Berserk-Modus!', description: `Klick-Multiplikator x${item.clickMultiplier || 20} für ${item.effectDurationMinutes || 0} Minuten.`, variant: 'default' });
        break;
      case 'cookie_bomb':
        updatedUser.cookieBombActiveUntil = Date.now() + (item.effectDurationMinutes || 0) * 60 * 1000;
        updatedUser.cpsMultiplier = item.cpsMultiplier || 100;
        toast({ title: 'Cookie-Bombe gezündet!', description: `CPS x${item.cpsMultiplier || 100} für 60 Sekunden!`, variant: 'default' });
        break;
      case 'wild_card':
        const randomMultiplier = Math.floor(Math.random() * 49) + 2;
        const wildCardCookies = (userRef.current?.score || 0) * randomMultiplier;
        updatedUser.score += Math.floor(wildCardCookies);
        updatedUser.totalScore += Math.floor(wildCardCookies);
        scoreRef.current += Math.floor(wildCardCookies);
        setDisplayScore(scoreRef.current);
        toast({ title: 'Wilde Karte!', description: `Du hast deine Kekse x${randomMultiplier} multipliziert!`, variant: 'default' });
        break;
      case 'cookie_king':
        updatedUser.cookieKingEndTime = Date.now() + (item.effectDurationMinutes || 0) * 60 * 1000;
        toast({ title: 'Cookie-König!', description: `Du bist für ${item.effectDurationMinutes || 0} Minuten der Cookie-König!`, variant: 'default' });
        break;
      case 'legendary_recipe':
        if (!u.legendaryRecipeClaimed) {
          updatedUser.legendaryRecipeClaimed = true;
          if (item.oneTimeRewardCookies) {
            updatedUser.score += Math.floor(item.oneTimeRewardCookies);
            updatedUser.totalScore += Math.floor(item.oneTimeRewardCookies);
            scoreRef.current += Math.floor(item.oneTimeRewardCookies);
            setDisplayScore(scoreRef.current);
            toast({ title: 'Legendäres Rezept!', description: `Du hast ${Math.floor(item.oneTimeRewardCookies).toLocaleString()} Kekse erhalten!`, variant: 'default' });
          }
        } else {
          toast({ title: 'Bereits gekauft!', description: 'Das Legendäre Rezept kann nur einmal gekauft werden.', variant: 'destructive' });
          return;
        }
        break;
    }

    setUser(updatedUser);
    userRef.current = updatedUser;

    toast({ title: 'Schwarzmarkt-Upgrade gekauft!', variant: 'default' });

    // IMMEDIATE PERSISTENCE
    try {
      const boosterUpdates: any = {};
      if (item.id === 'night_shift') {
        boosterUpdates.nightShiftEndTime = updatedUser.nightShiftEndTime;
      } else if (item.id === 'gold_rush') {
        boosterUpdates.goldRushEndTime = updatedUser.goldRushEndTime;
      } else if (item.id === 'invisible') {
        boosterUpdates.invisibleEndTime = updatedUser.invisibleEndTime;
      } else if (item.id === 'berserk_mode') {
        boosterUpdates.berserkModeEndTime = updatedUser.berserkModeEndTime;
      } else if (item.id === 'cookie_bomb') {
        boosterUpdates.cookieBombActiveUntil = updatedUser.cookieBombActiveUntil;
      } else if (item.id === 'cookie_king') {
        boosterUpdates.cookieKingEndTime = updatedUser.cookieKingEndTime;
      } else if (item.id === 'click_fever') {
        boosterUpdates.clickFeverRemaining = updatedUser.clickFeverRemaining;
      } else if (item.id === 'free_spin') {
        boosterUpdates.availableSpins = updatedUser.availableSpins;
      } else if (item.id === 'legendary_recipe') {
        boosterUpdates.legendaryRecipeClaimed = updatedUser.legendaryRecipeClaimed;
      }

      // Calculate score cost for special items like time warp or wild card? 
      // No, cost is just golden cookies for most. 
      // EXCEPT those that add cookies should use scoreChange.
      let scoreChange = 0;
      if (item.id === 'time_warp' || item.id === 'wild_card' || item.id === 'legendary_recipe') {
        scoreChange = updatedUser.score - u.score;
      }

      await fetch('/api/user/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          action: 'buyBlackMarketUpgrade',
          payload: {
            upgradeId: id,
            scoreCost: 0, // Costs are golden cookies usually
            scoreChange: scoreChange > 0 ? scoreChange : undefined,
            goldenCookieCost: item.goldenCookieCost,
            boosterUpdates: Object.keys(boosterUpdates).length > 0 ? boosterUpdates : undefined
          }
        })
      });
      syncGameState(false, true); // Force sync after purchase
    } catch (err) {
      console.error("Failed to persist black market upgrade:", err);
    }
  };

  const handleDailySpinStart = useCallback(async () => {
    if (!user || !canClaimDaily || isGuest || user?.isBanned) return;
    
    // Optimistic lock
    setCanClaimDaily(false);

    try {
      const today = getStartOfDay(new Date());
      await fetch('/api/user/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          action: 'lockDailySpin',
          payload: { lastClaimedDay: today }
        })
      });
    } catch (err) {
      console.error("Failed to lock daily spin:", err);
    }
  }, [user, canClaimDaily, isGuest, userId]);

  const handleClaimDailyReward = useCallback(async (reward: WheelReward) => {
    if (!user || isGuest || user?.isBanned || isClaiming) return;
    // Note: canClaimDaily check removed because it might already be false due to lockDailySpin

    setIsClaiming(true);
    try {
      const today = getStartOfDay(new Date());
      let updatedUser = { ...user };
      let toastMessage = "";
      let spinsChange = 0;

      switch (reward.type) {
        case 'cookies':
          // FIX: Use current level for scaling
          const scaledCookies = Math.floor(reward.amount * level * 100 / 250);
          scoreRef.current += scaledCookies;
          updatedUser.score = scoreRef.current;
          updatedUser.totalScore = (updatedUser.totalScore || 0) + scaledCookies;
          pendingScoreDeltaRef.current += scaledCookies;
          toastMessage = `Du hast ${scaledCookies.toLocaleString()} Kekse erhalten!`;
          break;
        case 'level': {
          // FIX: Correct level up calculation
          const nextLevelXP = calculateTotalXPForLevel(level + 1);
          updatedUser.experience = nextLevelXP + 1;
          toastMessage = `Du hast ein Level Up gewonnen!`;
          confetti({
            particleCount: 150,
            spread: 100,
            origin: { y: 0.6 },
            colors: ['#FFD700', '#FFA500', '#FFFFFF']
          });
          break;
        }
        case 'golden_cookies':
          updatedUser.goldenCookies = (updatedUser.goldenCookies || 0) + reward.amount;
          toastMessage = `Du hast ${reward.amount} Goldene Kekse erhalten!`;
          break;
        case 'jackpot':
          updatedUser.bonusSpins = (updatedUser.bonusSpins || 0) + 10;
          spinsChange = 10;
          toastMessage = `JACKPOT! Du hast 10 Freispiele gewonnen! 🎰`;
          break;
        default:
          console.warn("Unbekannter Belohnungstyp:", reward.type);
          toastMessage = "Unbekannte Belohnung erhalten!";
          break;
      }

      setDisplayScore(scoreRef.current);
      
      const lastClaimed = user.lastClaimedDay || 0;
      const dayDiff = Math.floor((today - lastClaimed) / (24 * 60 * 60 * 1000));
      let newStreak = (updatedUser.dailyStreak || 0) + 1;
      let streakChange = 1;

      if (dayDiff > 1) {
        // Missed at least one full day, reset streak to 1
        newStreak = 1;
        streakChange = 1 - (user.dailyStreak || 0);
      }

      updatedUser.dailyStreak = newStreak;
      updatedUser.lastClaimedDay = today;
      setUser(updatedUser);
      userRef.current = updatedUser;

      // IMMEDIATE PERSISTENCE
      syncGameState(false, true).finally(() => {
        fetch('/api/user/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            action: 'dailyReward',
            payload: {
              rewardValue: reward.type === 'cookies' ? Math.floor(reward.amount * level * 100 / 250) : 0,
              experienceChange: reward.type === 'level' ? (calculateTotalXPForLevel(level + 1) + 1 - (user.experience || 0)) : 0,
              goldenCookiesChange: reward.type === 'golden_cookies' ? reward.amount : 0,
              spinsChange: spinsChange,
              streakChange: streakChange,
              lastClaimedDay: today,
              force: true // Force because we already "locked" it in lockDailySpin
            }
          })
        }).then(res => {
          if (!res.ok) console.error("Server failed to persist daily reward:", res.statusText);
        }).catch(err => console.error("Failed to persist daily reward:", err));
      });

      setCanClaimDaily(false);
      
      setCanClaimDaily(false);
      
      // Removed lootbox animation trigger here to simplify daily rewards according to user request
      
      toast({ title: toastMessage, variant: "default" });
    } finally {
      setIsClaiming(false);
    }
  }, [user, canClaimDaily, isGuest, toast, isClaiming, userId, level]);

  const fetchFriends = useCallback(async () => {
    if (isGuest || !userId || userId === "guest") return;
    setIsFetchingFriends(true);
    try {
      const res = await fetch(`/api/user/friends?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setFriends(data.friends || []);
        setReferrals(data.referrals || []);
      }
    } catch (e) {
      console.error("Failed to fetch friends:", e);
    } finally {
      setIsFetchingFriends(false);
    }
  }, [isGuest, userId]);

  useEffect(() => {
    if (userId && userId !== "guest") {
      fetchFriends();
    }
  }, [userId, fetchFriends]);

  const handleAddFriend = async () => {
    if (!friendCodeInput || isAddingFriend || !userId) return;
    setIsAddingFriend(true);
    try {
      const res = await fetch('/api/user/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          action: 'addFriend',
          payload: { friendCode: friendCodeInput }
        })
      });

      const data = await res.json();
      if (res.ok) {
        if (data.wasReferred) {
          toast({ title: "Freund hinzugefügt & Bonus erhalten!", description: `${data.friendName} hat dich geworben. Dir wurden 5.000 Cookies gutgeschrieben!` });
          // Fetch own game state to see the updated score
          syncGameState(false, true);
        } else {
          toast({ title: "Freund hinzugefügt!", description: `${data.friendName} ist jetzt dein Freund.` });
        }
        setFriendCodeInput("");
        fetchFriends();
      } else {
        toast({ title: "Fehler", description: data.error || "Code ungültig.", variant: "destructive" });
      }
    } catch (e) {
      toast({ title: "Fehler", description: "Verbindung fehlgeschlagen.", variant: "destructive" });
    } finally {
      setIsAddingFriend(false);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-black text-primary font-black animate-pulse text-2xl italic">PUPPY CLICKER LÄDT...</div>;

  // Maintenance mode check: show screen if active AND NOT (admin or guest)
  if (isMaintenanceMode && !user?.isAdmin && !isGuest) {
    return <MaintenanceScreen />;
  }

  if (!isSessionValid) {

    return (
      <div className="fixed inset-0 z-[10000] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-8 text-center">
        <div className="bg-zinc-900/50 p-10 rounded-[3rem] border border-white/10 shadow-2xl max-w-sm w-full animate-in zoom-in-95 duration-500">
          <MonitorOff className="w-20 h-20 text-orange-500 mx-auto mb-6 animate-pulse" />
          <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter mb-4">Session aktiv</h2>
          <p className="text-zinc-400 font-bold text-sm uppercase leading-relaxed mb-8">
            Du spielst bereits auf einem anderen Gerät. <br /> Diese Session wurde gesperrt.
          </p>
          <Button onClick={() => window.location.reload()} className="w-full h-14 bg-orange-500 hover:bg-orange-600 text-white font-black uppercase italic rounded-2xl">
            Hier fortsetzen
          </Button>
        </div>
      </div>
    );
  }

  if (user?.isBanned) {
    return (
      <div className="fixed inset-0 z-[9999] h-full w-full bg-black flex flex-col items-center justify-center p-10 text-center select-none overflow-hidden touch-none">
        <div className="bg-red-500/5 p-12 rounded-[4rem] border border-red-500/20 shadow-[0_0_120px_rgba(239,68,68,0.3)] backdrop-blur-3xl animate-in zoom-in-95 duration-700">
          <Ban className="w-28 h-28 text-red-500 mx-auto mb-10 animate-pulse" />
          <h1 className="text-5xl font-[900] text-red-500 uppercase italic tracking-tighter mb-6 drop-shadow-[0_0_20px_rgba(239,68,68,0.5)]">GESPERRT</h1>
          <div className="w-16 h-1.5 bg-red-500/40 mx-auto rounded-full mb-8" />
          <p className="text-zinc-400 font-black mb-10 uppercase tracking-[0.2em] text-xs leading-relaxed max-w-[240px] mx-auto opacity-80">
            DEIN ACCOUNT WURDE PERMANENT BLOCKIERT.
            <br /><br />
            <span className="text-[10px] text-zinc-500">GRUND: VERSTOSS GEGEN DIE RICHTLINIEN</span>
          </p>
          <div className="pt-6 border-t border-red-500/10">
            <div className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest mb-1 opacity-40">
              SESSION_TOKEN: {userId.slice(0, 12)}...
            </div>
          </div>
        </div>
        <div className="absolute bottom-10 text-[8px] font-black uppercase tracking-widest text-zinc-800 italic">Puppy Clicker - Security System v4.2</div>
      </div>
    );
  }

  const isAdminVisible = user?.isAdmin || isManualAdmin || user?.isModerator;
  const totalSpins = (user?.availableSpins || 0) + (user?.bonusSpins || 0);

  return (
    <div className="flex h-[100dvh] w-full max-w-lg flex-col bg-transparent mx-auto overflow-hidden relative select-none">
      <div className="hidden"></div>

      {isMaintenanceMode && !isAdminVisible && (
        <div className="absolute inset-0 z-[200] bg-zinc-950 flex flex-col items-center justify-center p-6 text-center">
          <div className="relative mb-8 flex justify-center items-center">
            <Settings className="w-24 h-24 text-orange-500 absolute" strokeWidth={1.5} />
            <AlertTriangle className="w-8 h-8 text-white relative z-10 -mt-1" strokeWidth={2.5} />
          </div>

          <h1 className="text-4xl font-black italic uppercase text-white mb-8 tracking-tighter" style={{ textShadow: "0 0 10px rgba(255,255,255,0.4)" }}>
            SERVERWARTUNG
          </h1>

          <div className="space-y-4 mb-20 relative">
            <div className="w-8 flex justify-center mx-auto mb-6 border-t-[3px] border-orange-700/50"></div>
            <p className="text-white font-black text-sm tracking-wide leading-relaxed">
              WIR SIND AKTUELL IN EINER<br />SERVERWARTUNG.
            </p>
            <p className="text-zinc-500 text-[10px] italic font-black uppercase mt-6 leading-relaxed">
              MEHR INFORMATIONEN KOMMEN BALD.<br />
              EUER SPIELSTAND WIRD WEITERHIN DA<br />BLEIBEN.
            </p>
          </div>

          <Button disabled className="bg-orange-950/30 text-orange-500 border border-orange-500/20 font-black text-[10px] tracking-widest uppercase h-12 px-8 rounded-2xl w-full max-w-[280px] shadow-[0_0_15px_rgba(249,115,22,0.1)]">
            Bitte hab ein wenig Geduld...
          </Button>
        </div>
      )}

      <Dialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
        <DialogContent className="bg-zinc-900 border-white/10 rounded-[2.5rem] sm:max-w-md text-foreground z-[200] p-6 shadow-2xl">
          <div className="flex flex-col gap-6">
            <DialogHeader className="flex flex-row items-center gap-4">
              <div className="w-12 h-12 bg-primary/20 rounded-2xl flex items-center justify-center">
                <Share2 className="text-primary" size={24} />
              </div>
              <div>
                <DialogTitle className="text-xl font-black italic uppercase text-white tracking-tight text-left">Einladung teilen</DialogTitle>
                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest text-left">Passe deine Nachricht an</p>
              </div>
            </DialogHeader>

            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <label className="text-[10px] uppercase font-black text-zinc-500 tracking-widest">Deine Nachricht</label>
                <CheckCircle2 size={12} className="text-primary/40" />
              </div>
              <textarea
                value={shareMessage}
                onChange={(e) => setShareMessage(e.target.value)}
                className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs font-bold text-zinc-300 min-h-[120px] focus:outline-none focus:border-primary/30 transition-colors resize-none leading-relaxed"
                placeholder="Schreibe etwas Nettes..."
              />
            </div>

            <div className="bg-black/40 rounded-2xl p-4 border border-primary/20 space-y-2">
              <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">Vorschau der Nachricht</p>
              <p className="text-xs text-zinc-300 leading-relaxed">
                🍪 Backe mit mir im Puppy Clicker!
              </p>
              <div className="bg-primary/10 border border-primary/30 rounded-xl p-3 flex items-center justify-between">
                <div>
                  <p className="text-[9px] text-zinc-500 uppercase font-bold">Dein Code (tippfreundlich)</p>
                  <p className="text-2xl font-black text-primary tracking-widest">{user?.friendCode}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-primary hover:text-primary/80"
                  onClick={() => {
                    if (user?.friendCode) {
                      navigator.clipboard.writeText(user.friendCode);
                      toast({ title: "Code kopiert!" });
                    }
                  }}
                >
                  <Copy size={18} />
                </Button>
              </div>
              <p className="text-[9px] text-zinc-600 leading-relaxed">
                Der Eingeladene tippt den Code manuell unter "Freund hinzufügen" ein → erhält sofort 5000 🍪
              </p>
            </div>

            <Button
              onClick={() => {
                const code = user?.friendCode || '';
                const link = `https://t.me/${BOT_USERNAME}?start=${code}`;
                // Format the message so the code is very prominent and copyable
                const fullText = `🍪 Backe mit mir im Puppy Clicker!\n\n👉 Gib meinen Code ein, um 5000 Start-Cookies zu bekommen:\n\n🔑 ${code}\n\n(Den Code im Spiel unter "Bäcker-Netzwerk" → "Freund hinzufügen" eingeben)\n\n${shareMessage}`;

                if (webApp?.openTelegramLink) {
                  webApp.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(fullText)}`);
                } else {
                  navigator.clipboard.writeText(`${fullText}\n\n${link}`);
                  toast({ title: "Einladungslink kopiert!" });
                }
                setIsShareDialogOpen(false);
              }}
              className="w-full h-14 bg-primary text-black font-black uppercase italic rounded-2xl text-lg shadow-[0_4px_20px_rgba(255,215,0,0.15)]"
            >
              Jetzt Senden
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!offlineBonus} onOpenChange={() => setOfflineBonus(null)}>
        <DialogContent className="bg-secondary border-primary/20 rounded-3xl sm:max-w-xs text-center p-8 text-foreground z-[100]">
          <div className="flex flex-col items-center gap-4">
            <Wallet className="text-primary w-12 h-12" />
            <DialogHeader><DialogTitle className="text-2xl font-black italic uppercase text-foreground">Willkommen zurück!</DialogTitle></DialogHeader>
            <div className="text-4xl font-black text-primary italic">🍪 {offlineBonus?.amount.toLocaleString()}</div>
            <Button onClick={async () => {
              scoreRef.current += offlineBonus!.amount;
              pendingScoreDeltaRef.current += offlineBonus!.amount; // SYNC FIX: Ensure offline cookies are sent to server
              setDisplayScore(scoreRef.current);

              if (userRef.current) {
                userRef.current.score = scoreRef.current;
                userRef.current.totalScore = (userRef.current.totalScore || 0) + offlineBonus!.amount;
              }
              setOfflineBonus(null);
            }} className="w-full h-14 bg-primary text-black font-black uppercase italic rounded-2xl">Einsammeln</Button>
          </div>
        </DialogContent>
      </Dialog>

      {user && activeTab !== 'admin' && (
        <ScoreDisplay
          username={user.firstName}
          photoUrl={user.photoUrl}
          customPhotoUrl={user.customPhotoUrl}
          score={displayScore}
          totalScore={user.totalScore}
          experience={displayXP}
          level={level}
          cps={currentCPS}
          clickPower={currentClickPower}
          maxStorage={user.maxStorage}
          goldenCookies={user.goldenCookies}
          nightShiftEndTime={user.nightShiftEndTime}
          goldRushEndTime={user.goldRushEndTime}
          berserkModeEndTime={user.berserkModeEndTime}
          cookieKingEndTime={user.cookieKingEndTime}
          clickFeverRemaining={user.clickFeverRemaining}
          cookieBombActiveUntil={user.cookieBombActiveUntil}
        />
      )}

      {/* Main Game Content - Blurred if legal not accepted */}
      <div className={cn(
          "flex-grow flex flex-col min-h-0 relative transition-all duration-700",
          !isLegalAccepted && "blur-xl grayscale opacity-30 pointer-events-none scale-110",
          activeTab !== 'admin' && "mt-2",
          "z-10"
      )}>
        <Tabs value={activeTab} onValueChange={(val: string) => {
          setActiveTab(val);
          if (userId && userId !== 'guest') {
            // Track exploration progress - will update all exploration/ui tasks
            fetch('/api/user/action', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId, action: 'recordProgress', payload: { category: 'exploration' } })
            }).catch(err => console.error("[GameClient] Error tracking exploration progress:", err));
          }
        }} className="flex flex-col h-full w-full">
          <div className="flex-grow relative min-h-0 glass-card mx-2 mb-2 rounded-[1.5rem] border border-white/5 bg-black/10">
            {/* Tabs content follows */}

            <TabsContent value="shop" className="absolute inset-0 m-0 h-full w-full flex flex-col overflow-hidden data-[state=inactive]:hidden">
              {/* Main Game Area (Cookie) */}
              <div className="flex-grow relative flex flex-col items-center justify-center py-4 overflow-hidden pointer-events-auto">
                <div className="absolute inset-[-100px] pointer-events-none opacity-[0.05] overflow-hidden rotate-[-12deg] flex flex-wrap gap-8 items-center justify-center animate-scroll-bg z-0">
                  {Array.from({ length: 60 }).map((_, i) => <span key={i} className="text-xl font-black italic whitespace-nowrap px-4">Pup_Rinno.CGN</span>)}
                </div>

                <div className="relative z-10 pointer-events-auto">
                  <Cookie
                    onTap={handleCookieClick}
                    onLongPress={handleLongPressEasterEgg}
                    isBroken={isCookieBroken}
                    setBrokenState={setIsCookieBroken}
                    animationDuration={EASTER_EGG_ANIMATION_DURATION}
                  />
                </div>
                <div className="absolute inset-0 z-50 pointer-events-none">
                  {floatingNumbers.map(n => <FloatingNumber key={n.id} {...n} onAnimationEnd={() => setFloatingNumbers(p => p.filter(x => x.id !== n.id))} />)}
                </div>
              </div>

              {/* Shop Area (Bottom half) */}
              <div className="h-[45%] min-h-[200px] border-t border-white/5 overflow-hidden pointer-events-auto z-20 bg-black/40 backdrop-blur-sm">
                <UpgradeShop
                  upgrades={upgradesList.map(u => {
                    const owned = user?.upgrades?.[u.id] || 0;
                    const cost = Math.floor(u.cost * Math.pow(UPGRADE_COST_MULTIPLIER, owned));
                    return { ...u, owned, cost };
                  })}
                  userLevel={level}
                  userScore={displayScore}
                  onBuy={handleBuyUpgrade}
                />
              </div>
            </TabsContent>

            <TabsContent value="slots" className="absolute inset-0 m-0 h-full w-full flex flex-col overflow-hidden data-[state=inactive]:hidden">
              <SlotMachine
                userScore={displayScore}
                spinsLeft={totalSpins}
                onWin={(reward: { type: 'cookies' | 'level_up' | 'golden_cookies' | 'jackpot', value: number, currentBet: number }) => {
                  if (!userRef.current) return;
                  const updatedUser = { ...userRef.current };
                  let spinsChange = 0;
                  let toastTitle = "GEWINN! 🎉";
                  let toastDesc = "";

                  switch (reward.type) {
                    case 'cookies':
                      const cookieWin = Math.floor(reward.value * reward.currentBet);
                      scoreRef.current += cookieWin;
                      updatedUser.score = scoreRef.current;
                      updatedUser.totalScore = (updatedUser.totalScore || 0) + cookieWin;
                      toastDesc = `+${cookieWin.toLocaleString()} Kekse!`;
                      break;

                    case 'level_up':
                      const nextLevelXP = calculateTotalXPForLevel(level + 1);
                      updatedUser.experience = nextLevelXP + 1;
                      toastDesc = `Level Up auf ${level + 1}!`;
                      confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } });
                      break;

                    case 'golden_cookies':
                      updatedUser.goldenCookies = (updatedUser.goldenCookies || 0) + reward.value;
                      toastDesc = `+${reward.value} Goldene Kekse!`;
                      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
                      break;

                    case 'jackpot':
                      updatedUser.bonusSpins = (updatedUser.bonusSpins || 0) + 10;
                      spinsChange = 10;
                      toastDesc = `+10 FREISPIELE!`;
                      confetti({ particleCount: 200, spread: 120, origin: { y: 0.6 } });
                      break;
                  }

                  setDisplayScore(scoreRef.current);
                  setUser(updatedUser);
                  userRef.current = updatedUser;

                  // IMMEDIATE PERSISTENCE
                  const experienceChange = reward.type === 'level_up' 
                    ? (calculateTotalXPForLevel(level + 1) + 1 - (userRef.current?.experience || 0)) 
                    : 0;

                  fetch('/api/user/action', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      userId,
                      action: 'slotMachine',
                      payload: {
                        scoreChange: reward.type === 'cookies' ? Math.floor(reward.value * reward.currentBet) : 0,
                        experienceChange: experienceChange,
                        goldenCookiesChange: reward.type === 'golden_cookies' ? reward.value : 0,
                        bonusSpinsChange: spinsChange
                      }
                    })
                  })
                  .then(res => res.json())
                  .then(data => {
                     if (data.user) {
                         const updated = { ...userRef.current!, ...data.user };
                         setUser(updated);
                         userRef.current = updated;
                         // Update lastSyncedUser so next delta sync is correct
                         if (lastSyncedUserRef.current) {
                           lastSyncedUserRef.current = { ...updated };
                         }
                     }
                  })
                  .catch(err => console.error("Failed to persist slot win:", err));

                  toast({ title: toastTitle, description: toastDesc });
                }}
                onSpin={(c: number) => {
                  scoreRef.current -= c;
                  setDisplayScore(scoreRef.current);

                  let availableSpinsChange = 0;
                  let bonusSpinsChange = 0;

                  if (userRef.current) {
                    if (userRef.current.bonusSpins && userRef.current.bonusSpins > 0) {
                      userRef.current.bonusSpins -= 1;
                      bonusSpinsChange = -1;
                    } else if (userRef.current.availableSpins && userRef.current.availableSpins > 0) {
                      userRef.current.availableSpins -= 1;
                      availableSpinsChange = -1;
                    }
                    userRef.current.score = scoreRef.current;
                  }

                  // IMMEDIATE PERSISTENCE
                  const updatedUser = { ...userRef.current! };
                  setUser(updatedUser);

                  fetch('/api/user/action', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      userId,
                      action: 'slotMachine',
                      payload: {
                        scoreChange: -c,
                        spinsChange: availableSpinsChange !== 0 ? availableSpinsChange : undefined,
                        bonusSpinsChange: bonusSpinsChange !== 0 ? bonusSpinsChange : undefined
                      }
                    })
                  })
                  .then(res => res.json())
                  .then(data => {
                     if (data.user) {
                         const updated = { ...userRef.current!, ...data.user };
                         setUser(updated);
                         userRef.current = updated;
                         if (lastSyncedUserRef.current) {
                           lastSyncedUserRef.current = { ...updated };
                         }
                     }
                  })
                  .catch(err => console.error("Failed to persist slot spin:", err));
                }}
              />
            </TabsContent>

            {user && isBlackMarketOpen && (
              <TabsContent value="blackmarket" className="absolute inset-0 m-0 h-full w-full flex flex-col overflow-hidden data-[state=inactive]:hidden">
                <BlackMarket user={user} onBuyUpgrade={handleBuyBlackMarketUpgrade} isMarketOpen={isBlackMarketOpen} />
              </TabsContent>
            )}

            <TabsContent value="leaderboard" className="absolute inset-0 m-0 h-full w-full flex flex-col overflow-hidden data-[state=inactive]:hidden">{user && <Leaderboard currentUser={user} />}</TabsContent>
            <TabsContent value="rewards" className="absolute inset-0 m-0 h-full w-full flex flex-col overflow-hidden data-[state=inactive]:hidden">
              {user && (
                <DailyRewards 
                  streak={user.dailyStreak || 0} 
                  canClaim={canClaimDaily} 
                  onClaim={(reward: WheelReward) => handleClaimDailyReward(reward)} 
                  onSpinStart={handleDailySpinStart}
                  isClaiming={isClaiming} 
                  userLevel={level} 
                />
              )}
            </TabsContent>

            <TabsContent value="referral" className="absolute inset-0 m-0 h-full w-full flex flex-col overflow-hidden data-[state=inactive]:hidden pointer-events-auto">
              <div className="flex-grow overflow-y-auto p-4 space-y-4 pb-20">
                {/* Header Section */}
                <div className="flex flex-col items-center text-center space-y-2 mb-4 pt-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-2">
                    <Users size={32} className="text-primary" />
                  </div>
                  <h2 className="text-2xl font-black uppercase italic tracking-tighter">Bäcker-Netzwerk</h2>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest leading-relaxed">
                    Lade Freunde ein & kassiere ab!<br />
                    <span className="text-primary">5000 🍪 Bonus für Neue | 50% Click-Provision (24h)</span>
                  </p>
                </div>

                {/* Friend Code Section */}
                <div className="glass-card bg-white/5 border border-white/10 rounded-3xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[9px] uppercase font-black text-zinc-500 mb-1">Dein Freundescode (tippe zum Kopieren)</p>
                      <div
                        className="text-3xl font-black text-primary tracking-[0.3em] cursor-pointer hover:opacity-80 transition-opacity flex items-center gap-2"
                        onClick={() => {
                          if (user?.friendCode) {
                            navigator.clipboard.writeText(user.friendCode);
                            toast({ title: "Code kopiert!", description: `${user.friendCode} – sende ihn per Chat!` });
                          }
                        }}
                      >
                        {user?.friendCode || "------"}
                        <Copy size={14} className="opacity-40" />
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-xl border-white/10 bg-white/5 hover:bg-white/10"
                      onClick={() => {
                        if (user?.friendCode) {
                          navigator.clipboard.writeText(user.friendCode);
                          toast({ title: "Code kopiert!", description: "Sende ihn an deine Freunde!" });
                        }
                      }}
                    >
                      <Copy size={18} />
                    </Button>
                  </div>

                  <div className="h-[1px] bg-white/5 w-full"></div>

                  <div className="space-y-3">
                    <p className="text-[10px] uppercase font-black text-zinc-500">Freund hinzufügen</p>
                    <div className="flex gap-2">
                      <Input
                        placeholder="CODE EINGEBEN"
                        value={friendCodeInput}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFriendCodeInput(e.target.value.toUpperCase())}
                        className="bg-black/40 border-white/10 rounded-xl h-12 font-black tracking-widest placeholder:text-zinc-700"
                      />
                      <Button
                        onClick={handleAddFriend}
                        disabled={isAddingFriend || !friendCodeInput}
                        className="h-12 w-12 rounded-xl bg-primary text-black"
                      >
                        {isAddingFriend ? <RefreshCw className="animate-spin" size={20} /> : <UserPlus size={20} />}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Action Button */}
                <Button
                  onClick={() => {
                    const defaultMsg = `🍪 Hey! Backe mit mir im Puppy Clicker! Es macht süchtig!`;
                    setShareMessage(defaultMsg);
                    setIsShareDialogOpen(true);
                  }}
                  className="w-full h-16 bg-primary text-black font-black uppercase italic rounded-2xl text-lg shadow-[0_0_20px_rgba(255,215,0,0.2)] hover:scale-[1.02] transition-transform"
                >
                  <Share2 className="mr-2" size={20} />
                  Freund Einladen
                </Button>

                {/* Stats Section */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="glass-card bg-primary/5 border border-primary/10 rounded-2xl p-4 flex flex-col items-center text-center">
                    <Users size={20} className="text-primary/60 mb-2" />
                    <div className="text-xl font-black text-white italic">{user?.referralCount || 0}</div>
                    <p className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">Einladungen</p>
                  </div>
                  <div className={cn(
                    "glass-card border rounded-2xl p-4 flex flex-col items-center text-center transition-all",
                    user?.referralCommissionUntil && Date.now() < new Date(user.referralCommissionUntil).getTime()
                      ? "bg-primary/20 border-primary shadow-[0_0_15px_rgba(255,191,0,0.2)]"
                      : "bg-amber-500/5 border-amber-500/10"
                  )}>
                    <GoldenCookieIcon className={cn("mb-2", user?.referralCommissionUntil && Date.now() < new Date(user.referralCommissionUntil).getTime() ? "animate-pulse" : "opacity-60")} />
                    <div className="text-xl font-black text-white italic">
                      {user?.referralCommissionUntil && Date.now() < new Date(user.referralCommissionUntil).getTime() ? (
                        <div className="flex flex-col items-center">
                          <span className="text-primary font-black">+50% CLICKS</span>
                          <span className="text-[8px] text-zinc-500 mt-1">AKTIV</span>
                        </div>
                      ) : (
                        (user?.totalReferralEarnings || 0).toLocaleString()
                      )}
                    </div>
                    <p className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                      {user?.referralCommissionUntil && Date.now() < new Date(user.referralCommissionUntil).getTime() ? "BONUS STATUS" : "Bonus verdient"}
                    </p>
                  </div>
                </div>

                {/* Friends & Referrals List */}
                <div className="space-y-6 pt-4">
                  {/* Referrals */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between px-2">
                      <h3 className="text-xs font-black uppercase text-zinc-400 italic">Geworbene Bäcker ({referrals.length})</h3>
                      <RefreshCw size={12} className={cn("text-zinc-600 cursor-pointer", isFetchingFriends && "animate-spin")} onClick={fetchFriends} />
                    </div>
                    <div className="space-y-2">
                      {referrals.length === 0 ? (
                        <div className="text-[10px] text-zinc-600 font-bold uppercase italic p-8 text-center bg-white/[0.02] rounded-3xl border border-dashed border-white/5">
                          Noch keine Freunde geworben...
                        </div>
                      ) : (
                        referrals.map((ref) => {
                          const hoursSince = (Date.now() - new Date(ref.createdAt).getTime()) / (1000 * 60 * 60);
                          const remaining = Math.max(0, 24 - hoursSince);
                          return (
                            <div key={ref.id} className="glass-card bg-white/[0.03] border border-white/5 rounded-2xl p-3 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-black/40 flex items-center justify-center font-black text-primary italic border border-white/5">
                                  {ref.firstName?.[0]?.toUpperCase() || "?"}
                                </div>
                                <div>
                                  <div className="text-sm font-black text-white italic truncate max-w-[120px]">{ref.firstName}</div>
                                  <div className="text-[8px] text-zinc-500 font-bold uppercase">@{ref.username || "n/a"}</div>
                                </div>
                              </div>
                              <div className="text-right">
                                {remaining > 0 ? (
                                  <div className="flex flex-col items-end">
                                    <div className="text-[10px] text-primary font-black italic">50% PROVISION</div>
                                    <div className="text-[8px] text-zinc-500 font-bold uppercase">{Math.ceil(remaining)}H ÜBRIG</div>
                                  </div>
                                ) : (
                                  <div className="text-[8px] text-zinc-600 font-bold uppercase">ZEIT ABGELAUFEN</div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Friends */}
                  {friends.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-xs font-black uppercase text-zinc-400 italic px-2">Deine Freunde ({friends.length})</h3>
                      <div className="grid grid-cols-2 gap-2">
                        {friends.map((friend) => (
                          <div key={friend.id} className="glass-card bg-white/[0.03] border border-white/5 rounded-2xl p-2 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-black/40 flex items-center justify-center font-black text-primary italic text-xs border border-white/5">
                              {friend.firstName?.[0]?.toUpperCase() || "?"}
                            </div>
                            <div className="text-[10px] font-black text-white italic truncate">{friend.firstName}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {isAdminVisible && (
              <TabsContent value="admin" className="absolute inset-0 m-0 h-full w-full flex flex-col overflow-hidden data-[state=inactive]:hidden">
                <AdminDashboard 
                  adminKey={adminPass} 
                  onActionSuccess={(targetId, action) => {
                    if (targetId === userId) {
                      syncGameState(false, true); // Refresh self
                    }
                  }}
                />
              </TabsContent>
            )}

            <TabsContent value="trading" className="absolute inset-0 m-0 h-full w-full flex flex-col overflow-hidden data-[state=inactive]:hidden">
              {user && <Trading user={user} onUpdateUser={handleUpdateUser} forceSync={() => syncGameState(false, true)} />}
            </TabsContent>

            {/* UI Buttons Container - Moved to end of parent div to ensure it's on top of all TabsContent siblings */}
            {activeTab === 'shop' && (
              <div className="absolute inset-x-0 top-0 p-4 flex justify-between pointer-events-none z-[100]">
                {/* Backpack Button - Top Left */}
                <div className="pointer-events-auto">
                  {user && (
                    <button
                      onClick={() => {
                        console.log("[GameClient] Opening Backpack from global button");
                        setShowBackpack(true);
                      }}
                      className="relative w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20 shadow-[0_0_20px_rgba(16,185,129,0.4)] active:scale-90 transition-transform hover:scale-110"
                    >
                      <ShoppingBag className="text-white drop-shadow-md" size={28} />
                      {user.backpack && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-400 rounded-full flex items-center justify-center text-[10px] font-black text-black">
                          {(() => {
                            try {
                              const bp = Array.isArray(user.backpack) ? user.backpack : JSON.parse(user.backpack as any || '[]');
                              return bp.length;
                            } catch (e) { return 0; }
                          })()}
                        </div>
                      )}
                    </button>
                  )}
                </div>

                {/* Tasks Button - Top Right */}
                <div className="pointer-events-auto">
                  {user && (
                    <button
                      onClick={() => {
                        console.log("[GameClient] Opening Tasks Modal from global button");
                        setIsTasksModalOpen(true);
                        if (userId && userId !== 'guest') {
                          fetch('/api/user/action', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ userId, action: 'recordProgress', payload: { taskId: 'd_explore_2' } })
                          }).catch(err => console.error("[GameClient] Error tracking task progress:", err));
                        }
                      }}
                      className="relative w-14 h-14 bg-gradient-to-br from-orange-500 to-amber-600 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20 shadow-[0_0_20px_rgba(245,158,11,0.4)] active:scale-90 transition-transform hover:scale-110"
                    >
                      <Gift className="text-white drop-shadow-md" size={28} />
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-[10px] font-black text-white">
                        {user.tasks?.filter(t => t.isCompleted && !t.isClaimed).length || 0}
                      </div>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Dynamic Grid calculation for TabsList */}
          {(() => {
            let cols = 5;
            if (user && isBlackMarketOpen) cols++;
            if (isAdminVisible) cols++;
            if (user && (tradingEnabled || user.isAdmin)) cols++;

            const gridClass = cols === 8 ? 'grid-cols-8' : cols === 7 ? 'grid-cols-7' : cols === 6 ? 'grid-cols-6' : 'grid-cols-5';

            return (
              <TabsList className={cn("grid h-16 bg-black/60 backdrop-blur-xl border-t border-white/5 p-2 pb-safe gap-1 pointer-events-auto", gridClass)}>
                <TabsTrigger value="shop"><CookieIcon className="w-5 h-5" /></TabsTrigger>
                <TabsTrigger value="slots"><Dices className="w-5 h-5" /></TabsTrigger>
                <TabsTrigger value="rewards"><Gift className="w-5 h-5" /></TabsTrigger>
                <TabsTrigger value="leaderboard"><Trophy className="w-5 h-5" /></TabsTrigger>
                <TabsTrigger value="referral" className="rounded-xl"><Users className="w-5 h-5" /></TabsTrigger>
                {user && (tradingEnabled || user.isAdmin) && <TabsTrigger value="trading" className="rounded-xl"><Store className="w-5 h-5" /></TabsTrigger>}
                {user && isBlackMarketOpen &&
                  <TabsTrigger
                    value="blackmarket"
                    className={cn(blackMarketTabBlink && "animate-pulse-slowest")}
                    onClick={() => {
                      setActiveTab("blackmarket");
                      setBlackMarketTabBlink(false);
                    }}
                  >
                    <GoldenCookieIcon className="w-5 h-5" />
                  </TabsTrigger>
                }
                {isAdminVisible && <TabsTrigger value="admin"><Shield className="w-5 h-5" /></TabsTrigger>}
              </TabsList>
            );
          })()}
        </Tabs>
      </div>

      <div className="bg-black/80 text-[7px] text-primary/40 flex justify-between px-2 h-6 items-center flex-shrink-0 font-mono tracking-widest border-t border-white/5 z-20 pointer-events-auto">
        <div className="flex-1 text-left truncate opacity-50">ID: {userId}</div>
        
        <div className="flex-[2] flex justify-center px-2">
          <LegalModals onClick={() => {
            if (userId) {
              fetch('/api/user/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, taskId: 'daily_explore_ui', action: 'progress' })
              });
            }
          }} />
        </div>

        <div className="flex-1 text-right">
          <Dialog open={isAdminDialogOpen} onOpenChange={setIsAdminDialogOpen}>
            <DialogTrigger asChild><button className="uppercase font-black hover:text-primary transition-colors pointer-events-auto">{isAdminVisible ? "👑 ADMIN" : "🔒 KEY"}</button></DialogTrigger>
            <DialogContent className="bg-secondary border-primary/20 rounded-3xl sm:max-w-xs text-foreground z-[100]">
              <DialogHeader>
                <DialogTitle className="text-xl font-black uppercase italic tracking-tighter text-center">Admin Access</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-4 text-foreground">
                <Input type="password" placeholder="Key" value={adminPass} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAdminPass(e.target.value)} className="bg-background rounded-xl h-12" />
                <Button onClick={() => {
                  const hardcodedFallback = "Ronny22092020@";
                  const masterKey = process.env.NEXT_PUBLIC_ADMIN_KEY || hardcodedFallback;
                  if (adminPass === masterKey) {
                    setIsManualAdmin(true);
                    setIsAdminDialogOpen(false);
                    // Persist for AdminDashboard
                    localStorage.setItem('adminKey', adminPass);
                    toast({ title: "Admin-Zugriff gewährt!" });
                  } else {
                    toast({ title: "Falscher Key!", variant: "destructive" });
                  }
                }} className="w-full h-12 bg-primary text-black font-black uppercase italic rounded-2xl">Unlock</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <TasksModal 
        open={isTasksModalOpen} 
        onOpenChange={setIsTasksModalOpen} 
        userId={userId || "guest"} 
        onLootBoxReward={(reward, updatedUser) => {
          if (updatedUser) {
              handleUpdateUser(updatedUser);
              
              // Formatting upgrades if necessary
              if (updatedUser.upgrades && Array.isArray(updatedUser.upgrades)) {
                 const formattedUpgrades: Record<string, number> = {};
                 updatedUser.upgrades.forEach((u: any) => { formattedUpgrades[u.upgradeId] = u.level; });
                 handleUpdateUser({ upgrades: formattedUpgrades });
              }
          }
          if (reward) {
              setLootBoxReward(reward);
              setShowLootBox(true);
          }
        }}
      />


      {/* Backpack Modal */}
      {user && (
        <Backpack
          isOpen={showBackpack}
          onClose={() => setShowBackpack(false)}
          user={user}
          onActivateItem={(itemId, reward, updatedUser) => {
            if (updatedUser) {
              handleUpdateUser(updatedUser);
              
              // Formatting upgrades if necessary
              if (updatedUser.upgrades && Array.isArray(updatedUser.upgrades)) {
                 const formattedUpgrades: Record<string, number> = {};
                 updatedUser.upgrades.forEach((u: any) => { formattedUpgrades[u.upgradeId] = u.level; });
                 handleUpdateUser({ upgrades: formattedUpgrades });
              }
            }

            if (itemId === 'lootbox' && reward) {
              setLootBoxReward(reward);
              setShowLootBox(true);
            }
            
            // Safety sync
            syncGameState(false, true);
          }}
        />
      )}

      <AGBModal 
        isOpen={showAGBModal} 
        onAccept={handleAcceptAGB} 
      />

      <PrivacyModal
        isOpen={showPrivacyModal}
        onAccept={handleAcceptPrivacy}
      />

      <LootBoxAnimation 
        isOpen={showLootBox}
        onClose={() => {
          setShowLootBox(false);
          setLootBoxReward(null);
          // Force sync after closing the box to reflect all rewards (cookies, items, etc)
          syncGameState(false, true);
        }}
        reward={lootBoxReward}
      />

      {/* Mandatory Legal Overlay */}
      {!isLegalAccepted && !loading && (
        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-8 animate-in fade-in duration-500">
           <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mb-6 animate-pulse border border-primary/20">
              <Shield className="text-primary w-10 h-10" />
           </div>
           <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter mb-2 text-center">Willkommen!</h2>
           <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-10 text-center max-w-[250px]">
              Bitte bestätige die Bedingungen, um loslegen zu können.
           </p>
           <div className="flex gap-4">
              <Button 
                variant="outline" 
                className="border-white/10 text-white/40 uppercase font-black text-[10px]"
                onClick={() => setShowAGBModal(true)}
              >
                AGB
              </Button>
              <Button 
                variant="outline" 
                className="border-white/10 text-white/40 uppercase font-black text-[10px]"
                onClick={() => setShowPrivacyModal(true)}
              >
                Datenschutz
              </Button>
           </div>
        </div>
      )}
    </div>
  );
}
