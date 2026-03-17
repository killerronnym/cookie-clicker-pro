
export const XP_PER_LEVEL_BASE = 100;
export const XP_MULTIPLIER = 1.5;

/**
 * Berechnet das Level und die verbleibenden XP im aktuellen Level basierend auf den Gesamt-XP.
 * @param totalXP Die Gesamtanzahl der Erfahrungspunkte des Users.
 */
export const calculateLevelFromXP = (totalXP: number) => {
  let level = 1;
  let xpCounter = totalXP || 0;
  
  while (true) {
    const xpNeeded = Math.floor(XP_PER_LEVEL_BASE * Math.pow(XP_MULTIPLIER, level - 1));
    if (xpCounter >= xpNeeded) {
      xpCounter -= xpNeeded;
      level++;
    } else {
      break;
    }
  }
  
  return { level, xpInCurrentLevel: xpCounter };
};

/**
 * Berechnet die Gesamtsumme der XP, die benötigt wird, um ein bestimmtes Level zu erreichen.
 * @param targetLevel Das Level, dessen Einstiegs-XP berechnet werden soll.
 */
export const calculateTotalXPForLevel = (targetLevel: number) => {
  let total = 0;
  for (let l = 1; l < targetLevel; l++) {
    total += Math.floor(XP_PER_LEVEL_BASE * Math.pow(XP_MULTIPLIER, l - 1));
  }
  return total;
};
