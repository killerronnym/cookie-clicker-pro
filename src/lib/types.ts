export interface Upgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  cps: number; // cookies per second
  clickPower?: number; // bonus cookies per manual click
  requiredLevel: number; // level needed to unlock this item
  owned: number;
  category: 'upgrades' | 'jobs' | 'utility';
  story?: string; // Detailed lore or technical description
  icon: React.ComponentType<{ className?: string }>;
}

export interface BlackMarketUpgrade {
  id: string;
  name: string;
  description: string;
  goldenCookieCost: number; // Kosten in Goldenen Keksen
  effectDurationMinutes?: number; // Dauer in Minuten für zeitliche Effekte
  clickMultiplier?: number; // Klick-Multiplikator für Klick-Fieber, Berserk
  cpsMultiplier?: number; // CPS-Multiplikator für Nachtschicht, Cookie-Bombe
  slotSpins?: number; // Anzahl der Freispiele
  offlineProductionHours?: number; // Stunden für Zeitsprung
  oneTimeRewardCookies?: number; // Einmalige Keks-Belohnung
  isOneTimePurchase?: boolean; // Für Legendäres Rezept
  story?: string; // Detailed lore
  icon: React.ComponentType<{ className?: string }>;
  clickFeverRemaining?: number; // Added to fix lint errors
}

export interface User {
  id: string;
  firstName: string;
  username?: string;
  photoUrl?: string;
  customPhotoUrl?: string;
  agbAcceptedAt?: number;
  privacyAcceptedAt?: number;
  friendCode?: string;
  totalReferralEarnings?: number;

  // Security & Session
  currentSessionId?: string; // Neu: ID der aktuellen aktiven Session
  isBotFrozenUntil?: number; // Neu: Timestamp bis wann der User wegen Bot-Verdacht gesperrt ist
  lastActive?: number; // Neu: Timestamp der letzten Aktivität (Heartbeat)

  // Social Features
  friends: string[]; // Array of user IDs that are friends
  incomingFriendRequests: { userId: string; timestamp: number }[]; // Requests received
  outgoingFriendRequests: { userId: string; timestamp: number }[]; // Requests sent

  // Game Stats
  score: number;       // Current cookies (spendable)
  totalScore: number;  // Lifetime cookies (for leaderboard)
  experience: number;  // XP for leveling (from manual clicks)
  level: number;       // Current Level
  cps: number;         // Cookies Per Second (from upgrades)
  maxStorage: number;  // Maximale Kapazität des Kekslagers
  goldenCookies: number; // Goldene Kekse
  tapsSinceLastGoldenCookie: number; // Taps für Golden Cookie

  // Inventory
  upgrades: { [key: string]: number }; // key: upgrade.id, value: owned count

  // Time & Streaks
  lastLogin: number;
  dailyStreak: number;
  lastClaimedDay: number;
  lastCollected: number; // Zeitpunkt der letzten Keks-Abholung
  joinTimestamp?: number;

  // Slots System
  dailySpins: number;
  availableSpins: number;
  bonusSpins: number;
  lastSpinRegen: number;
  lastSpinResetDay: number;

  // Black Market Effekte
  nightShiftEndTime?: number | null;
  clickFeverRemaining?: number | null;
  goldRushEndTime?: number | null;
  invisibleEndTime?: number | null;
  berserkModeEndTime?: number | null;
  cookieBombActiveUntil?: number | null;
  blackMarketSpins?: number | null;
  legendaryRecipeClaimed?: boolean | null;
  cookieKingEndTime?: number | null;

  // Easter Egg / Photo Mode
  lastPhotoEasterEgg?: number; // Timestamp des letzten Mal Auslösens
  blackMarketFullDayUntil?: number | null; // Timestamp bis wann Schwarzmarkt 24h offen ist

  // Backpack (unlocked Black Market items)
  backpack?: string[]; // Array of unlocked black market item IDs

  // Admin / Status
  isAdmin?: boolean;
  isModerator?: boolean;
  isBanned?: boolean;
  isHidden?: boolean;

  // Stats for current buffs
  clickMultiplier?: number;
  cpsMultiplier?: number;
  referralCount?: number;
  referredBy?: string;
  referralCommissionUntil?: number;
  tasks?: UserTask[];
  totalTaps: number;
}

export interface UserTask {
  id: number;
  userId: string;
  taskId: string;
  type: 'DAILY' | 'WEEKLY';
  progress: number;
  target: number;
  isCompleted: boolean;
  isClaimed: boolean;
  lastUpdated: number | Date;
  expiresAt: number | Date;
}

export interface FloatingNumber {
  id: number;
  value: string;
  x: number;
  y: number;
}
