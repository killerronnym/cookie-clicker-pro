export interface TaskDefinition {
    id: string;
    title: string;
    description: string;
    target: number;
    type: 'DAILY' | 'WEEKLY';
    reward: TaskReward;
    category?: string; // e.g., 'clicking', 'trading', 'casino', 'exploration'
}

export interface TaskReward {
    title?: string;
    description?: string;
    cookies?: number;
    goldenCookies?: number;
    lootBox?: boolean;
    blackMarketUnlock?: number; // hours
}

// EIN RIESIGER POOL AN AUFGABEN-IDEEN (ÜBER 50 VORLAGEN, DIE ROTIEREN KÖNNEN)
export const TASK_POOL: TaskDefinition[] = [
    // --- KLICKEN (DAILY) ---
    { id: 'd_clicks_1', title: 'Frühsport', description: 'Klicke 250 Mal auf den Keks.', target: 250, type: 'DAILY', reward: { lootBox: true, cookies: 5000 }, category: 'clicking' },
    { id: 'd_clicks_2', title: 'Finger-Workout', description: 'Klicke 2.000 Mal auf den Keks.', target: 2000, type: 'DAILY', reward: { lootBox: true }, category: 'clicking' },
    { id: 'd_clicks_3', title: 'Klick-Gewitter', description: 'Klicke 5.000 Mal auf den Keks.', target: 5000, type: 'DAILY', reward: { lootBox: true, goldenCookies: 2 }, category: 'clicking' },
    { id: 'd_clicks_4', title: 'Keks-Fanatiker', description: 'Klicke 10.000 Mal auf den Keks.', target: 10000, type: 'DAILY', reward: { lootBox: true, goldenCookies: 3 }, category: 'clicking' },
    
    // --- TRADING (DAILY) ---
    { id: 'd_trade_1', title: 'Marktschreier', description: 'Erstelle 1 Handelsangebot.', target: 1, type: 'DAILY', reward: { lootBox: true, cookies: 10000 }, category: 'trading' },
    { id: 'd_trade_2', title: 'Diplomat', description: 'Schließe 1 Handel mit einem anderen Spieler ab.', target: 1, type: 'DAILY', reward: { lootBox: true }, category: 'trading' },
    { id: 'd_trade_3', title: 'Großhändler', description: 'Erstelle 3 Handelsangebote.', target: 3, type: 'DAILY', reward: { lootBox: true, goldenCookies: 2 }, category: 'trading' },
    
    // --- CASINO / SLOTS (DAILY) ---
    { id: 'd_slots_1', title: 'Einarmiger Bandit', description: 'Drehe 15 Mal an der Slotmaschine.', target: 15, type: 'DAILY', reward: { lootBox: true, cookies: 5000 }, category: 'casino' },
    { id: 'd_slots_2', title: 'Glücksritter', description: 'Drehe 50 Mal an der Slotmaschine.', target: 50, type: 'DAILY', reward: { lootBox: true, goldenCookies: 5 }, category: 'casino' },
    { id: 'd_slots_3', title: 'Double or Nothing', description: 'Drehe 5 Mal an der Slotmaschine.', target: 5, type: 'DAILY', reward: { cookies: 25000, lootBox: true }, category: 'casino' },
    
    // --- SCHWARZMARKT (DAILY) ---
    { id: 'd_bm_1', title: 'Untergrund-Kontakt', description: 'Gib 5 Goldene Kekse im Schwarzmarkt aus.', target: 5, type: 'DAILY', reward: { lootBox: true, goldenCookies: 5 }, category: 'blackmarket' },
    { id: 'd_bm_2', title: 'Schattenkäufer', description: 'Kaufe 1 beliebiges Schwarzmarkt-Upgrade.', target: 1, type: 'DAILY', reward: { lootBox: true, goldenCookies: 3 }, category: 'blackmarket' },
    { id: 'd_bm_3', title: 'Nachtschwärmer', description: 'Besuche den Schwarzmarkt.', target: 1, type: 'DAILY', reward: { blackMarketUnlock: 24, lootBox: true }, category: 'blackmarket' },
    
    // --- ERKUNDUNG / UI (DAILY) ---
    { id: 'daily_explore_ui', title: 'Rechtsexperte', description: 'Besuche das Impressum oder die AGB.', target: 1, type: 'DAILY', reward: { lootBox: true, cookies: 10000 }, category: 'exploration' },
    { id: 'd_explore_2', title: 'Neugierig', description: 'Öffne das Aufgaben-Menü 3 Mal.', target: 3, type: 'DAILY', reward: { cookies: 5000, lootBox: true }, category: 'exploration' },
    { id: 'd_explore_3', title: 'Socialize', description: 'Klicke auf den Freunde-Einladen Button.', target: 1, type: 'DAILY', reward: { cookies: 5000, lootBox: true }, category: 'exploration' },
    { id: 'd_explore_4', title: 'Weltenbummler', description: 'Besuche 4 verschiedene Menü-Tabs.', target: 4, type: 'DAILY', reward: { cookies: 10000, lootBox: true }, category: 'exploration' },
    
    // --- SPEZIAL (DAILY) ---
    { id: 'd_spec_1', title: 'Großverdiener', description: 'Verdiene 1.000.000 Kekse.', target: 1000000, type: 'DAILY', reward: { lootBox: true, goldenCookies: 5 }, category: 'economy' },
    { id: 'd_spec_2', title: 'Silo-Check', description: 'Sammle 1 Mal deine volle Lagerkapazität ein.', target: 1, type: 'DAILY', reward: { cookies: 50000, lootBox: true }, category: 'economy' },
    { id: 'd_spec_3', title: 'Ehrgeizig', description: 'Verdiene 5.000.000 Kekse.', target: 5000000, type: 'DAILY', reward: { goldenCookies: 10, lootBox: true }, category: 'economy' },

    // --- WÖCHENTLICH (WEEKLY) ---
    { id: 'w_clicks_1', title: 'Klick-Marathon', description: 'Klicke 50.000 Mal in einer Woche.', target: 50000, type: 'WEEKLY', reward: { lootBox: true, goldenCookies: 5 }, category: 'clicking' },
    { id: 'w_clicks_2', title: 'Keks-Gott', description: 'Klicke 150.000 Mal in einer Woche.', target: 150000, type: 'WEEKLY', reward: { lootBox: true, goldenCookies: 15 }, category: 'clicking' },
    { id: 'w_level_1', title: 'Level-Aufstieg', description: 'Erreiche 5 Level-Aufstiege.', target: 5, type: 'WEEKLY', reward: { lootBox: true, goldenCookies: 5 }, category: 'progression' },
    { id: 'w_level_2', title: 'Legende', description: 'Erreiche 15 Level-Aufstiege.', target: 15, type: 'WEEKLY', reward: { lootBox: true, goldenCookies: 20 }, category: 'progression' },
    { id: 'w_trade_1', title: 'Handels-Meister', description: 'Schließe 10 erfolgreiche Deals ab.', target: 10, type: 'WEEKLY', reward: { lootBox: true, goldenCookies: 5, cookies: 100000 }, category: 'trading' },
    { id: 'w_slots_1', title: 'High Roller', description: 'Drehe 200 Mal an der Slotmaschine.', target: 200, type: 'WEEKLY', reward: { lootBox: true, goldenCookies: 10 }, category: 'casino' },
    { id: 'w_social_1', title: 'Netzwerker', description: 'Lade 1 neuen Freund ein.', target: 1, type: 'WEEKLY', reward: { goldenCookies: 10 }, category: 'social' },
    { id: 'w_bm_1', title: 'Schwarzmarkt-König', description: 'Gib 100 Goldene Kekse im Schwarzmarkt aus.', target: 100, type: 'WEEKLY', reward: { lootBox: true, goldenCookies: 25 }, category: 'blackmarket' },
    { id: 'w_economy_1', title: 'Keks-Millionär', description: 'Verdiene 50.000.000 Kekse insgesamt.', target: 50000000, type: 'WEEKLY', reward: { lootBox: true, goldenCookies: 15 }, category: 'economy' },
    { id: 'w_economy_2', title: 'Keks-Tycoon', description: 'Verdiene 250.000.000 Kekse insgesamt.', target: 250000000, type: 'WEEKLY', reward: { lootBox: true, goldenCookies: 40, cookies: 1000000 }, category: 'economy' },
];

export const TASK_DEFINITIONS = TASK_POOL;

// Hilfsfunktion: Gibt eine zufällige Auswahl an Aufgaben basierend auf dem heutigen Tag zurück
export function getRotatedTasks(userId: string, type: 'DAILY' | 'WEEKLY'): TaskDefinition[] {
    const now = new Date();
    // Seed basierend auf Tag (für Daily) oder Woche (für Weekly) + userId für individuelle Rotation
    const timeSeed = type === 'DAILY' 
        ? Math.floor(now.getTime() / (1000 * 60 * 60 * 24)) 
        : Math.floor(now.getTime() / (1000 * 60 * 60 * 24 * 7));
    
    // Einfacher deterministischer Zufall basierend auf Seed
    const seed = (parseInt(userId.substring(0, 5), 16) || 0) + timeSeed;
    const random = (s: number) => {
        const x = Math.sin(s) * 10000;
        return x - Math.floor(x);
    };

    const available = TASK_POOL.filter(t => t.type === type);
    const count = type === 'DAILY' ? 3 : 1; // 3 tägliche, 1 wöchentliche
    
    const selected: TaskDefinition[] = [];
    const poolCopy = [...available];

    for (let i = 0; i < count; i++) {
        if (poolCopy.length === 0) break;
        const index = Math.floor(random(seed + i) * poolCopy.length);
        selected.push(poolCopy.splice(index, 1)[0]);
    }

    return selected;
}

// Schwarzmarkt-Items die per Lootbox in den Rucksack kommen können
const BACKPACK_ELIGIBLE_ITEMS = [
    { id: 'night_shift', name: 'Nachtschicht' },
    { id: 'click_fever', name: 'Klick-Fieber' },
    { id: 'free_spin', name: 'Freispiel (3x)' },
    { id: 'gold_rush', name: 'Goldrausch' },
    { id: 'berserk_mode', name: 'Berserk-Modus' },
    { id: 'wild_card', name: 'Wilde Karte' },
    { id: 'black_market_unlock', name: 'Hinterhof-Pass' },
];

export function getLootBoxReward() {
    const rand = Math.random();
    
    if (rand < 0.05) { // 5% MEGA JACKPOT (Erhöht von 2%)
        return {
            type: 'jackpot',
            title: 'JACKPOT! 🎰',
            description: 'Wahnsinn! Du hast 25 Goldene Kekse und 2.500.000 Kekse erhalten!',
            rewards: { goldenCookies: 25, cookies: 2500000 }
        };
    } else if (rand < 0.25) { // 20% Black Market Unlock (Erhöht von 12%)
        return {
            type: 'black_market_unlock',
            title: 'Hinterhof-Pass 🎫',
            description: 'Der Schwarzmarkt-Zugang wurde in deinem Rucksack hinterlegt!',
            rewards: { backpackItem: 'black_market_unlock' }
        };
    } else if (rand < 0.55) { // 30% Backpack Item (Erhöht von 20%)
        const item = BACKPACK_ELIGIBLE_ITEMS[Math.floor(Math.random() * BACKPACK_ELIGIBLE_ITEMS.length)];
        return {
            type: 'backpack_item',
            title: `Item: ${item.name}! 🎒`,
            description: `Du hast "${item.name}" im Rucksack gefunden! Aktiviere es wann du willst.`,
            rewards: { backpackItem: item.id }
        };
    } else if (rand < 0.80) { // 25% Golden Cookies (Erhöht von 18%)
        const amount = Math.floor(Math.random() * 5) + 3; // 3-7 GC (Erhöht von 1-3)
        return {
            type: 'golden_cookies',
            title: 'Gold-Paket 💰',
            description: `Du hast ${amount} Goldene Kekse erhalten!`,
            rewards: { goldenCookies: amount }
        };
    } else { // NUR NOCH 20% Cookies (Reduziert von 50%)
        const amount = 150000; // Erhöhter Betrag für mehr "Wumms"
        return {
            type: 'cookies',
            title: 'Keks-Ladung 🍪',
            description: `Du hast ${amount.toLocaleString()} Kekse erhalten!`,
            rewards: { cookies: amount }
        };
    }
}
