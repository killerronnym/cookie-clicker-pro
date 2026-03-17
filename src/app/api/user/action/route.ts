import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

const recalculateLevel = (totalXP: number) => {
    let level = 1;
    let tempXP = totalXP || 0;
    while (true) {
        const xpNeeded = Math.floor(100 * Math.pow(1.5, level - 1));
        if (tempXP >= xpNeeded) {
            tempXP -= xpNeeded;
            level++;
        } else {
            break;
        }
    }
    return level;
};

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { userId, action, payload } = body;

        if (!userId || !action) {
            return NextResponse.json({ error: 'Missing userId or action' }, { status: 400 });
        }

        // Hole den aktuellen User
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { upgrades: true }
        });

        if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

        switch (action) {
            case 'buyUpgrade': {
                const { upgradeId, cost, newCps, newMaxStorage, level } = payload;

                // Server-side validation (optional but good)
                if (user.score < cost) {
                    return NextResponse.json({ error: 'Inadequate balance' }, { status: 400 });
                }

                // Führe Transaktion durch: DECREMENT Score & Upsert Upgrade
                await prisma.$transaction([
                    prisma.user.update({
                        where: { id: userId },
                        data: {
                            score: { decrement: cost },
                            cps: newCps,
                            maxStorage: newMaxStorage !== undefined ? newMaxStorage : user.maxStorage
                        }
                    }),
                    prisma.userUpgrade.upsert({
                        where: {
                            userId_upgradeId: {
                                userId,
                                upgradeId
                            }
                        },
                        update: { level },
                        create: {
                            userId,
                            upgradeId,
                            level
                        }
                    })
                ]);

                return NextResponse.json({ success: true });
            }

            case 'dailyReward': {
                const { streakChange, rewardValue, experienceChange, goldenCookiesChange, spinsChange, lastClaimedDay } = payload;
                
                // Server-side check: Did they already claim/spin today?
                // Double check to prevent API-level exploits
                const currentUser = await prisma.user.findUnique({ where: { id: userId } });
                if (currentUser && currentUser.lastClaimedDay >= lastClaimedDay && !payload.force) {
                    return NextResponse.json({ error: 'Reward already claimed today' }, { status: 400 });
                }

                const updateData: any = {};
                if (rewardValue && rewardValue > 0) {
                    updateData.score = { increment: rewardValue };
                    updateData.totalScore = { increment: rewardValue };
                }
                if (streakChange) updateData.dailyStreak = { increment: streakChange };
                if (lastClaimedDay) updateData.lastClaimedDay = lastClaimedDay;
                if (experienceChange && experienceChange > 0) {
                    updateData.experience = { increment: experienceChange };
                    updateData.level = recalculateLevel((user.experience || 0) + experienceChange);
                }
                
                if (goldenCookiesChange && goldenCookiesChange > 0) updateData.goldenCookies = { increment: goldenCookiesChange };
                if (spinsChange) updateData.availableSpins = { increment: spinsChange };

                const updated = await prisma.user.update({
                    where: { id: userId },
                    data: updateData,
                    include: { upgrades: true }
                });

                const formattedUpgrades: Record<string, number> = {};
                if (updated.upgrades) {
                    updated.upgrades.forEach((u: any) => { formattedUpgrades[u.upgradeId] = u.level; });
                }

                return NextResponse.json({ success: true, user: { ...updated, upgrades: formattedUpgrades } });
            }

            case 'lockDailySpin': {
                const { lastClaimedDay } = payload;
                
                // Mark that the user has started their daily activity (spin)
                // This prevents refreshing the page to get a new spin result
                const user = await prisma.user.findUnique({ where: { id: userId } });
                if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
                
                if (user.lastClaimedDay >= lastClaimedDay) {
                    return NextResponse.json({ error: 'Already spun today' }, { status: 400 });
                }

                const updated = await prisma.user.update({
                    where: { id: userId },
                    data: { lastClaimedDay: lastClaimedDay }
                });

                return NextResponse.json({ success: true });
            }

            case 'slotMachine': {
                const { scoreChange, experienceChange, goldenCookiesChange, spinsChange, bonusSpinsChange, lastSpinResetDay } = payload;

                // Server-side validation
                if (spinsChange && spinsChange < 0) {
                    const currentSpins = (user.availableSpins || 0) + (user.bonusSpins || 0);
                    if (currentSpins < Math.abs(spinsChange)) {
                        return NextResponse.json({ error: 'Inadequate spins' }, { status: 400 });
                    }
                }
                if (scoreChange && scoreChange < 0) {
                    if (user.score < Math.abs(scoreChange)) {
                        return NextResponse.json({ error: 'Inadequate balance' }, { status: 400 });
                    }
                }

                const updateData: any = {};
                if (spinsChange) updateData.availableSpins = { increment: spinsChange };
                if (bonusSpinsChange) updateData.bonusSpins = { increment: bonusSpinsChange };

                if (scoreChange) {
                    updateData.score = { increment: scoreChange };
                    if (scoreChange > 0) updateData.totalScore = { increment: scoreChange };
                }

                if (experienceChange && experienceChange > 0) {
                    updateData.experience = { increment: experienceChange };
                    updateData.level = recalculateLevel((user.experience || 0) + experienceChange);
                }
                
                if (goldenCookiesChange && goldenCookiesChange > 0) updateData.goldenCookies = { increment: goldenCookiesChange };
                if (lastSpinResetDay !== undefined) updateData.lastSpinResetDay = lastSpinResetDay;

                const updated = await prisma.user.update({
                    where: { id: userId },
                    data: updateData,
                    include: { upgrades: true }
                });

                // Format upgrades for client
                const formattedUpgrades: Record<string, number> = {};
                if (updated.upgrades) {
                    updated.upgrades.forEach((u: any) => { formattedUpgrades[u.upgradeId] = u.level; });
                }

                // Task Progress: Slot Spins
                if ((spinsChange !== undefined && spinsChange < 0) || (bonusSpinsChange !== undefined && bonusSpinsChange < 0)) {
                    // Use updateMany for cross-platform compatibility instead of raw SQL
                    const tasksToUpdate = await prisma.userTask.findMany({
                        where: {
                            userId,
                            isCompleted: false,
                            taskId: {
                                contains: '_slots_'
                            }
                        }
                    });

                    for (const task of tasksToUpdate) {
                        const newProgress = Math.min(task.target, task.progress + 1);
                        await prisma.userTask.update({
                            where: { id: task.id },
                            data: {
                                progress: newProgress,
                                isCompleted: newProgress >= task.target,
                                lastUpdated: new Date()
                            }
                        });
                    }
                }

                return NextResponse.json({ success: true, user: { ...updated, upgrades: formattedUpgrades } });
            }

            case 'openLootbox': {
                // User opening a lootbox from their backpack
                const { getLootBoxReward } = require('@/lib/tasks');
                const rewardResult = getLootBoxReward();
                
                // Read current backpack
                const currentBackpackStr = user.backpack as string | null;
                const currentBackpack: string[] = currentBackpackStr ? JSON.parse(currentBackpackStr) : [];

                // Check if item is in backpack
                const itemIndex = currentBackpack.indexOf('lootbox');
                if (itemIndex === -1) {
                    return NextResponse.json({ error: 'Keine Lootbox im Rucksack vorhanden' }, { status: 400 });
                }

                // Remove one occurrence of the lootbox from backpack
                currentBackpack.splice(itemIndex, 1);

                const updateData: any = { backpack: JSON.stringify(currentBackpack) };
                if (rewardResult.rewards.cookies) {
                    updateData.score = { increment: rewardResult.rewards.cookies };
                    updateData.totalScore = { increment: rewardResult.rewards.cookies };
                }
                if (rewardResult.rewards.goldenCookies) {
                    updateData.goldenCookies = { increment: rewardResult.rewards.goldenCookies };
                }
                if (rewardResult.rewards.blackMarketUnlock) {
                    const unlockUntil = Date.now() + (rewardResult.rewards.blackMarketUnlock * 60 * 60 * 1000);
                    updateData.blackMarketFullDayUntil = unlockUntil;
                }
                // Handle backpack item reward
                if (rewardResult.rewards.backpackItem) {
                    currentBackpack.push(rewardResult.rewards.backpackItem);
                    updateData.backpack = JSON.stringify(currentBackpack);
                }

                const updated = await prisma.user.update({
                    where: { id: userId },
                    data: updateData,
                    include: { upgrades: true }
                });

                const formattedUpgrades: Record<string, number> = {};
                if (updated.upgrades) {
                    updated.upgrades.forEach((u: any) => { formattedUpgrades[u.upgradeId] = u.level; });
                }

                return NextResponse.json({ 
                    success: true, 
                    reward: {
                        ...rewardResult,
                        lootBox: true
                    },
                    user: { ...updated, upgrades: formattedUpgrades, backpack: currentBackpack } 
                });
            }

            case 'lootbox': {
                // Admin gifting lootbox result
                const { getLootBoxReward } = require('@/lib/tasks');
                const rewardResult = getLootBoxReward();
                
                const updateData: any = {};
                if (rewardResult.rewards.cookies) {
                    updateData.score = { increment: rewardResult.rewards.cookies };
                    updateData.totalScore = { increment: rewardResult.rewards.cookies };
                }
                if (rewardResult.rewards.goldenCookies) {
                    updateData.goldenCookies = { increment: rewardResult.rewards.goldenCookies };
                }
                if (rewardResult.rewards.blackMarketUnlock) {
                    const unlockUntil = Date.now() + (rewardResult.rewards.blackMarketUnlock * 60 * 60 * 1000);
                    updateData.blackMarketFullDayUntil = unlockUntil;
                }
                // Handle backpack item reward
                if (rewardResult.rewards.backpackItem) {
                    const currentUser = await prisma.user.findUnique({ where: { id: userId } });
                    const currentBackpack: string[] = currentUser?.backpack 
                        ? JSON.parse(currentUser.backpack as string)
                        : [];
                    currentBackpack.push(rewardResult.rewards.backpackItem);
                    updateData.backpack = JSON.stringify(currentBackpack);
                }

                const updated = await prisma.user.update({
                    where: { id: userId },
                    data: updateData,
                    include: { upgrades: true }
                });

                const formattedUpgrades: Record<string, number> = {};
                if (updated.upgrades) {
                    updated.upgrades.forEach((u: any) => { formattedUpgrades[u.upgradeId] = u.level; });
                }

                // Parse backpack for response
                const backpackArray: string[] = updated.backpack 
                    ? JSON.parse(updated.backpack as string) 
                    : [];

                return NextResponse.json({ 
                    success: true, 
                    reward: {
                        ...rewardResult,
                        lootBox: true,
                        title: rewardResult.title,
                        description: rewardResult.description
                    },
                    user: { ...updated, upgrades: formattedUpgrades, backpack: backpackArray } 
                });
            }

            case 'activateBackpackItem': {
                const { itemId } = payload;
                if (!itemId) return NextResponse.json({ error: 'Missing itemId' }, { status: 400 });

                // Read current backpack
                const currentBackpackStr = user.backpack as string | null;
                const currentBackpack: string[] = currentBackpackStr ? JSON.parse(currentBackpackStr) : [];

                // Check if item is in backpack
                const itemIndex = currentBackpack.indexOf(itemId);
                if (itemIndex === -1) {
                    return NextResponse.json({ error: 'Item nicht im Rucksack vorhanden' }, { status: 400 });
                }

                // Remove one occurrence of the item from backpack
                currentBackpack.splice(itemIndex, 1);

                // Determine update for the activated effect (same logic as buyBlackMarketUpgrade)
                const effectUpdates: any = { backpack: JSON.stringify(currentBackpack) };
                const now = Date.now();

                switch (itemId) {
                    case 'night_shift':
                        effectUpdates.nightShiftEndTime = now + (120 * 60 * 1000); // 2h
                        break;
                    case 'click_fever':
                        effectUpdates.clickFeverRemaining = (user.clickFeverRemaining || 0) + 500;
                        break;
                    case 'free_spin':
                        effectUpdates.availableSpins = { increment: 3 };
                        break;
                    case 'gold_rush':
                        effectUpdates.goldRushEndTime = now + (30 * 60 * 1000); // 30 min
                        break;
                    case 'berserk_mode':
                        effectUpdates.berserkModeEndTime = now + (10 * 60 * 1000); // 10 min
                        break;
                    case 'wild_card': {
                        const multiplier = Math.floor(Math.random() * 19) + 2; // 2-20x
                        const bonus = Math.floor(user.score * multiplier);
                        effectUpdates.score = { increment: bonus };
                        effectUpdates.totalScore = { increment: bonus };
                        break;
                    }
                    case 'black_market_unlock':
                        effectUpdates.blackMarketFullDayUntil = now + (24 * 60 * 60 * 1000); // 24h
                        break;
                    case 'jackpot_package':
                        effectUpdates.score = { increment: 500000 };
                        effectUpdates.totalScore = { increment: 500000 };
                        effectUpdates.goldenCookies = { increment: 10 };
                        break;
                    case 'cookies_medium':
                        effectUpdates.score = { increment: 25000 };
                        effectUpdates.totalScore = { increment: 25000 };
                        break;
                    case 'golden_cookies_1':
                        effectUpdates.goldenCookies = { increment: 1 };
                        break;
                    case 'golden_cookies_3':
                        effectUpdates.goldenCookies = { increment: 3 };
                        break;
                    default:
                        break;
                }

                const updatedAfterActivate = await prisma.user.update({
                    where: { id: userId },
                    data: effectUpdates,
                    include: { upgrades: true }
                });

                const formattedUpgradesActivate: Record<string, number> = {};
                if (updatedAfterActivate.upgrades) {
                    updatedAfterActivate.upgrades.forEach((u: any) => { formattedUpgradesActivate[u.upgradeId] = u.level; });
                }

                const backpackArrayActivate: string[] = updatedAfterActivate.backpack 
                    ? JSON.parse(updatedAfterActivate.backpack as string)
                    : [];

                return NextResponse.json({ 
                    success: true,
                    user: { ...updatedAfterActivate, upgrades: formattedUpgradesActivate, backpack: backpackArrayActivate }
                });
            }


            case 'buyBlackMarketUpgrade': {
                const { scoreCost, scoreChange, goldenCookieCost, boosterUpdates } = payload;

                // Server-side validation
                if (scoreCost && user.score < scoreCost) {
                    return NextResponse.json({ error: 'Inadequate balance' }, { status: 400 });
                }
                if (goldenCookieCost && user.goldenCookies < goldenCookieCost) {
                    return NextResponse.json({ error: 'Inadequate golden cookies' }, { status: 400 });
                }

                const updateData: any = {};
                if (scoreCost) updateData.score = { decrement: scoreCost };
                if (scoreChange) {
                    updateData.score = { increment: scoreChange };
                    if (scoreChange > 0) updateData.totalScore = { increment: scoreChange };
                }
                if (goldenCookieCost) updateData.goldenCookies = { decrement: goldenCookieCost };

                if (boosterUpdates) {
                    Object.assign(updateData, boosterUpdates);
                }

                const updated = await prisma.user.update({
                    where: { id: userId },
                    data: updateData,
                    include: { upgrades: true }
                });

                // Format upgrades for client
                const formattedUpgrades: Record<string, number> = {};
                if (updated.upgrades) {
                    updated.upgrades.forEach((u: any) => { formattedUpgrades[u.upgradeId] = u.level; });
                }

                // Task Progress: Spend Golden Cookies (Generic for all d_bm_ and w_bm_ tasks that track spend)
                if (goldenCookieCost && goldenCookieCost > 0) {
                    await prisma.$executeRaw`
                        UPDATE UserTask 
                        SET progress = LEAST(target, progress + ${goldenCookieCost}), 
                            isCompleted = (progress + ${goldenCookieCost} >= target),
                            lastUpdated = NOW()
                        WHERE userId = ${userId} 
                        AND (taskId LIKE 'd_bm_%' OR taskId LIKE 'w_bm_%')
                        AND isCompleted = 0
                    `.catch(e => console.error("BM Spend Progress Error:", e));
                }
                return NextResponse.json({ success: true, user: { ...updated, upgrades: formattedUpgrades } });
            }


            case 'activateBlackMarket': {
                const { blackMarketFullDayUntil, lastPhotoEasterEgg } = payload;

                const updated = await prisma.user.update({
                    where: { id: userId },
                    data: {
                        blackMarketFullDayUntil: typeof blackMarketFullDayUntil === 'number' ? blackMarketFullDayUntil : new Date(blackMarketFullDayUntil).getTime(),
                        lastPhotoEasterEgg: new Date(lastPhotoEasterEgg)
                    },
                    include: { upgrades: true }
                });

                return NextResponse.json({ success: true, user: updated });
            }

            case 'recordProgress': {
                const { taskId, category, increment = 1 } = payload;
                
                // Helper to map category to taskId prefix
                const categoryPrefixMap: Record<string, string[]> = {
                    'exploration': ['explore', 'ui'],
                    'trading': ['trade'],
                    'casino': ['slots'],
                    'blackmarket': ['bm'],
                    'clicking': ['clicks'],
                    'economy': ['economy', 'spec']
                };

                const prefixes = categoryPrefixMap[category] || [category];

                await prisma.userTask.updateMany({
                   where: {
                       userId,
                       isCompleted: false,
                       OR: [
                           { taskId: taskId || 'NO_TASK' },
                           ...prefixes.map(p => ({ taskId: { contains: `_${p}_` } }))
                       ],
                       expiresAt: { gt: new Date() }
                   },
                   data: {
                       progress: { increment: increment },
                       lastUpdated: new Date()
                   }
                });
                
                // Mark completed
                await prisma.$executeRaw`UPDATE UserTask SET isCompleted = 1 WHERE userId = ${userId} AND progress >= target AND isCompleted = 0`;

                return NextResponse.json({ success: true });
            }

            default:
                return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
        }

    } catch (error) {
        console.error('Error in user action:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
