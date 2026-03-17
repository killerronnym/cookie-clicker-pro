import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const {
            userId,
            firstName,
            username,
            photoUrl,
            sessionId,
            referredBy // friendCode of the inviter
        } = body;

        if (!userId) {
            return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
        }

        const now = new Date();

        // 1. Hole Settings
        let settings = await prisma.globalSettings.findUnique({
            where: { id: 'global' }
        });
        if (!settings) {
            settings = { id: 'global', maintenanceMode: false, tradingEnabled: false, welcomeMessage: null, announcement: null };
        }

        // 2. Suche User
        let user: any = await prisma.user.findUnique({
            where: { id: userId },
            include: { upgrades: true, tasks: true }
        });

        // 3. Wenn User nicht existiert, lege ihn an
        if (!user) {
            const friendCode = Math.floor(100000 + Math.random() * 900000).toString();
            let initialScore = 0;
            let referrerId = null;

            if (referredBy) {
                const referrer = await prisma.user.findFirst({
                    where: { OR: [{ id: referredBy }, { friendCode: referredBy }] }
                });

                if (referrer) {
                    initialScore = 5000;
                    referrerId = referrer.id;
                }
            }

            user = await prisma.user.create({
                data: {
                    id: userId,
                    firstName: firstName || "Player",
                    username: username || "",
                    photoUrl: photoUrl || "",
                    score: initialScore,
                    totalScore: initialScore,
                    experience: 0,
                    level: 1,
                    cps: 0,
                    maxStorage: 50000,
                    currentSessionId: sessionId,
                    lastActive: now,
                    lastLogin: now,
                    joinTimestamp: now,
                    friendCode: friendCode,
                    isHidden: userId === "guest" || userId.startsWith("guest_"),
                    lastSpinResetDay: Math.floor(Date.now() / (24 * 60 * 60 * 1000)),
                    availableSpins: 1
                },
                include: { upgrades: true, tasks: true }
            });

            if (referrerId) {
                await prisma.referral.create({
                    data: {
                        referrerId: referrerId,
                        referredUserId: userId
                    }
                });

                // Update referrer: +1 count and +24h commission
                const commissionUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
                await prisma.user.update({
                    where: { id: referrerId },
                    data: {
                        referralCount: { increment: 1 },
                        referralCommissionUntil: commissionUntil
                    }
                });
            }
        } else {
            // Update existing user (including photoUrl and daily spin reset)
            const updates: any = {};
            if (!user.friendCode) updates.friendCode = Math.floor(100000 + Math.random() * 900000).toString();
            if (photoUrl && user.photoUrl !== photoUrl) {
                // Only overwrite if current photoUrl is empty or not a custom bot-managed upload
                const isCustomAvatar = user.photoUrl && (user.photoUrl.includes('/uploads/') || user.photoUrl.includes('avatar_'));
                if (!isCustomAvatar) {
                    updates.photoUrl = photoUrl;
                }
            }

            // Monthly Legendary Recipe Reset
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();
            const lastReset = user.lastLegendaryReset ? new Date(user.lastLegendaryReset) : null;
            
            if (!lastReset || lastReset.getMonth() !== currentMonth || lastReset.getFullYear() !== currentYear) {
                updates.legendaryRecipeClaimed = false;
                updates.lastLegendaryReset = now;
            }

            if (Object.keys(updates).length > 0) {
                user = await prisma.user.update({
                    where: { id: userId },
                    data: updates,
                    include: { upgrades: true, tasks: true }
                });
            }
        }

        // --- HEALING & DATA REPAIR ---
        const updatesForRepair: any = {};
        
        // 1. Recalculate Level to fix stuck Level 1 users
        let newLevel = 1;
        let tempXP = user.experience || 0;
        while (true) {
            const xpNeeded = Math.floor(100 * Math.pow(1.5, newLevel - 1));
            if (tempXP >= xpNeeded) {
                tempXP -= xpNeeded;
                newLevel++;
            } else {
                break;
            }
        }
        if (user.level !== newLevel) {
            updatesForRepair.level = newLevel;
        }

        // 2. Fix totalTaps if missing
        if (user.totalTaps === 0 && (user.experience || 0) > 0) {
            updatesForRepair.totalTaps = user.experience;
        }

        if (Object.keys(updatesForRepair).length > 0) {
            user = await prisma.user.update({
                where: { id: userId },
                data: updatesForRepair,
                include: { upgrades: true, tasks: true }
            });
        }

        // 4. Formatiere Upgrades für Frontend
        const formattedUpgrades: Record<string, number> = {};
        if (user.upgrades) {
            user.upgrades.forEach((u: any) => {
                formattedUpgrades[u.upgradeId] = u.level;
            });
        }

        const userData = {
            ...user,
            upgrades: formattedUpgrades
        };

        return NextResponse.json({
            user: userData,
            settings: settings
        });

    } catch (error) {
        console.error('Error init user:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
