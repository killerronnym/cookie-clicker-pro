import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
    console.log(`[SYNC-API] Received sync request at ${new Date().toISOString()}`);
    try {
        const body = await request.json();
        const { userId, updates } = body;
        console.log(`[SYNC-API] UserID: ${userId}, Updates: ${JSON.stringify(updates).substring(0, 100)}...`);

        if (!userId || !updates) {
            return NextResponse.json({ error: 'Missing userId or updates' }, { status: 400 });
        }

        // Only allow specific fields to be updated directly via this sync endpoint
        // NOTE: score, experience, and goldenCookies MUST be updated via deltas for security
        const allowedFields = [
            'cps', 'tapsSinceLastGoldenCookie', 'clickFeverRemaining',
            'nightShiftEndTime', 'goldRushEndTime', 'invisibleEndTime', 'berserkModeEndTime', 'cookieBombActiveUntil', 'cookieKingEndTime', 'blackMarketFullDayUntil',
            'lastActive', 'currentSessionId', 'dailyStreak', 'lastClaimedDay',
            'availableSpins', 'bonusSpins', 'lastSpinRegen', 'maxStorage', 'lastCollected', 'lastPhotoEasterEgg', 'photoUrl', 'customPhotoUrl', 'agbAcceptedAt', 'privacyAcceptedAt',
            'level'
        ];

        const safeUpdates: any = {};
        for (const key of allowedFields) {
            if (updates[key] !== undefined) {
                // Allow null to clear fields in DB
                if (updates[key] === null) {
                    safeUpdates[key] = null;
                    continue;
                }

                if (key === 'lastPhotoEasterEgg' && updates[key] === 0) continue;

                if (['lastActive', 'lastSpinRegen', 'lastCollected', 'lastPhotoEasterEgg', 'agbAcceptedAt', 'privacyAcceptedAt'].includes(key)) {
                    safeUpdates[key] = new Date(updates[key]);
                } else {
                    safeUpdates[key] = updates[key];
                }
            }
        }

        // Get user for anti-cheat validation and referral logic
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { referrer: true }
        });

        if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

        // --- ANTI-CHEAT: Client-Delta Validation ---
        // Calculate max theoretically possible delta to prevent massive cookie injection exploits
        // Max limit = maxStorage + (CPS * 24h) + generous buffer (50,000,000)
        const maxAllowedScoreDelta = Math.max((user.maxStorage || 50000) * 2, (user.cps || 0) * 86400, 50000000);
        let validatedScoreDelta = 0;
        let validatedTapsDelta = 0;

        // FORCE ATOMIC INCREMENTS for everything score/experience related
        if (updates.scoreDelta && updates.scoreDelta > 0) {
            validatedScoreDelta = Math.min(updates.scoreDelta, maxAllowedScoreDelta);
            if (updates.scoreDelta > maxAllowedScoreDelta) {
                console.warn(`[ANTI-CHEAT] User ${userId} tried to sync ${updates.scoreDelta} cookies. Capped at ${maxAllowedScoreDelta}.`);
            }
            safeUpdates.score = { increment: validatedScoreDelta };
            safeUpdates.totalScore = { increment: validatedScoreDelta };
        }

        if (updates.totalTapsDelta && updates.totalTapsDelta > 0) {
            validatedTapsDelta = Math.min(updates.totalTapsDelta, 100000); // Max 100k clicks per sync attempt
            safeUpdates.totalTaps = { increment: validatedTapsDelta };
        }

        if (updates.experienceDelta && updates.experienceDelta > 0) {
            console.log(`[SYNC] User ${userId} sending XP Delta: ${updates.experienceDelta}`);
            const maxExpDelta = Math.max(validatedScoreDelta, 100000);
            const actualExpDelta = Math.min(updates.experienceDelta, maxExpDelta);
            safeUpdates.experience = { increment: actualExpDelta };
        }

        // --- DATA REPAIR & LEVEL CALCULATION ---
        // Always ensure the level field matches the experience points
        const currentXP = (user.experience || 0) + (safeUpdates.experience?.increment || 0);
        let newLevel = 1;
        let tempXP = currentXP;
        while (true) {
            const xpNeeded = Math.floor(100 * Math.pow(1.5, newLevel - 1));
            if (tempXP >= xpNeeded) {
                tempXP -= xpNeeded;
                newLevel++;
            } else {
                break;
            }
        }
        safeUpdates.level = newLevel;

        // Healing: If totalTaps is 0 but experience is > 0, sync them up
        if (user.totalTaps === 0 && currentXP > 0) {
            safeUpdates.totalTaps = currentXP;
        }
        
        if (updates.goldenCookiesDelta && updates.goldenCookiesDelta !== 0) {
            const validGoldenDelta = Math.max(-10000, Math.min(updates.goldenCookiesDelta, 10000));
            safeUpdates.goldenCookies = { increment: validGoldenDelta };
        }

        // Referral Commission Logic
        let referralCommission = 0;
        let referrerId = null;

        if (user.referrer && validatedScoreDelta > 0) {
            const now = new Date();
            const referralAgeMs = now.getTime() - new Date(user.referrer.createdAt).getTime();
            if (referralAgeMs < 24 * 60 * 60 * 1000) {
                referralCommission = Math.floor(validatedScoreDelta * 0.5);
                referrerId = user.referrer.referrerId;
            }
        }

        const dbOperations: any[] = [
            prisma.user.update({
                where: { id: userId },
                data: safeUpdates,
                include: { upgrades: true, tasks: true }
            })
        ];

        if (referrerId && referralCommission > 0) {
            dbOperations.push(
                prisma.user.update({
                    where: { id: referrerId },
                    data: {
                        score: { increment: referralCommission },
                        totalScore: { increment: referralCommission },
                        totalReferralEarnings: { increment: referralCommission }
                    }
                })
            );
        }

        // --- Task Progress Updates ---
        // 1. Clicks (Daily & Weekly)
        if (updates.totalTapsDelta && updates.totalTapsDelta > 0) {
            dbOperations.push(
                prisma.userTask.updateMany({
                    where: { 
                        userId, 
                        isCompleted: false, 
                        taskId: { contains: '_clicks_' },
                        expiresAt: { gt: new Date() }
                    },
                    data: { progress: { increment: updates.totalTapsDelta } }
                })
            );
        }

        // 2. Economy / Earning (Daily & Weekly)
        if (updates.scoreDelta && updates.scoreDelta > 0) {
            dbOperations.push(
                prisma.userTask.updateMany({
                    where: { 
                        userId, 
                        isCompleted: false, 
                        taskId: { contains: '_economy_' },
                        expiresAt: { gt: new Date() }
                    },
                    data: { progress: { increment: updates.scoreDelta } }
                })
            );
            // Also spec_1 and spec_3 (hardcoded for now as they are economy related but named differently)
            dbOperations.push(
                prisma.userTask.updateMany({
                    where: { 
                        userId, 
                        isCompleted: false, 
                        taskId: { in: ['d_spec_1', 'd_spec_3'] },
                        expiresAt: { gt: new Date() }
                    },
                    data: { progress: { increment: updates.scoreDelta } }
                })
            );
        }

        // 3. Set completion based on target (generic cleanup)
        // We'll run a check to mark any newly completed tasks as completed.
        // This is done below after the transaction results are known or as a separate update.
        // 2. Weekly Rank Up (Check if level will increase)
        // We'll check this AFTER the transaction or during it if we know the new level.
        // Since experience increment is handled in safeUpdates, we can't easily know the new level without calculating it.
        // For simplicity, I'll add a helper or just check if experience passed a threshold.
        
        // 3. Mark tasks as completed if they reached target
        dbOperations.push(
            prisma.$executeRaw`UPDATE UserTask SET isCompleted = 1, lastUpdated = NOW() WHERE userId = ${userId} AND progress >= target AND isCompleted = 0`
        );

        console.log(`[SYNC] Executing ${dbOperations.length} ops for user ${userId}`);
        const results = await prisma.$transaction(dbOperations);
        const updatedUser = results[0];
        console.log(`[SYNC] Transaction success. New XP in Result: ${updatedUser.experience}`);

        // Level up task check (specific weekly tasks)
        if (updatedUser.level > user.level) {
            await prisma.userTask.updateMany({
                where: { userId, isCompleted: false, taskId: { contains: '_level_' } },
                data: { progress: { increment: updatedUser.level - user.level } }
            });
            // Cleanup level tasks too
            await prisma.$executeRaw`UPDATE UserTask SET isCompleted = 1, lastUpdated = NOW() WHERE userId = ${userId} AND progress >= target AND isCompleted = 0 AND taskId LIKE '%_level_%' AND expiresAt > NOW()`;
        }

        const settings = await prisma.globalSettings.findUnique({ where: { id: 'global' } });
        const formattedUpgrades: Record<string, number> = {};
        if (updatedUser.upgrades) {
            updatedUser.upgrades.forEach((u: any) => { formattedUpgrades[u.upgradeId] = u.level; });
        }

        const backpackArray: string[] = updatedUser.backpack 
            ? JSON.parse(updatedUser.backpack as string) 
            : [];

        return NextResponse.json({
            success: true,
            user: { ...updatedUser, upgrades: formattedUpgrades, backpack: backpackArray },
            settings: settings || { maintenanceMode: false }
        });

    } catch (error) {
        console.error('Error syncing user data:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
