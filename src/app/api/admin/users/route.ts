import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { calculateTotalXPForLevel } from '@/lib/level-system';

const ADMIN_KEY = process.env.ADMIN_KEY || "Ronny22092020@";

function isAuthorized(request: Request) {
    const key = request.headers.get('x-admin-key');
    const authorized = key?.trim() === ADMIN_KEY.trim();
    if (!authorized) {
        console.warn(`[AdminUsersAuth] Unauthorized attempt. Received: "${key}", Expected: "${ADMIN_KEY}"`);
    }
    return authorized;
}

// GET /api/admin/users - List users
export async function GET(request: Request) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        console.log("[AdminUsersAPI] Fetching users...");
        const [users, totalCount] = await prisma.$transaction([
            prisma.user.findMany({
                orderBy: { score: 'desc' },
                take: 100,
                include: { upgrades: true }
            }),
            prisma.user.count()
        ]);

        const formattedUsers = users.map(user => {
            const formattedUpgrades: Record<string, number> = {};
            user.upgrades.forEach(u => {
                formattedUpgrades[u.upgradeId] = u.level;
            });
            const backpackArray: string[] = user.backpack
                ? JSON.parse(user.backpack as string)
                : [];
            return {
                ...user,
                upgrades: formattedUpgrades,
                backpack: backpackArray
            };
        });

        return NextResponse.json({ users: formattedUsers, totalCount });
    } catch (error) {
        console.error('Error fetching admin users:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export const dynamic = 'force-dynamic';

// POST /api/admin/users - User actions
export async function POST(request: Request) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const body = await request.json();
        const { userId, action, data, adminId, adminName } = body;
        console.log(`[AdminUsersAPI] Action: ${action} for User: ${userId} by Admin: ${adminName}`);

        if (!userId || !action) {
            return NextResponse.json({ error: 'Missing userId or action' }, { status: 400 });
        }

        // Get target user for logs
        const targetUser = await prisma.user.findUnique({ where: { id: userId } });
        const targetName = targetUser?.firstName || userId;

        let logAction = action;
        let logDetails = JSON.stringify(data);

        switch (action) {
            case 'toggle_admin':
                await prisma.user.update({
                    where: { id: userId },
                    data: { isAdmin: data.isAdmin }
                });
                logDetails = data.isAdmin ? 'Promoted to Admin' : 'Removed Admin rights';
                break;
            case 'toggle_moderator':
                await prisma.user.update({
                    where: { id: userId },
                    data: { isModerator: data.isModerator }
                });
                logDetails = data.isModerator ? 'Promoted to Moderator' : 'Removed Moderator rights';
                break;
            case 'update_field':
                const { field, value } = data;
                await prisma.user.update({
                    where: { id: userId },
                    data: { [field]: value }
                });
                logDetails = `Updated field ${field} to ${value}`;
                break;
            case 'gift':
                await prisma.user.update({
                    where: { id: userId },
                    data: {
                        score: { increment: Number(data.amount) },
                        totalScore: { increment: Number(data.amount) }
                    }
                });
                logDetails = `Gifted ${data.amount} cookies`;
                break;
            case 'gift_golden_cookies':
                await prisma.user.update({
                    where: { id: userId },
                    data: { goldenCookies: { increment: Number(data.amount) } }
                });
                logDetails = `Gifted ${data.amount} golden cookies`;
                break;
            case 'spins':
                await prisma.user.update({
                    where: { id: userId },
                    data: { bonusSpins: { increment: Number(data.amount) } }
                });
                logDetails = `Gifted ${data.amount} spins`;
                break;
            case 'ban':
                await prisma.user.update({
                    where: { id: userId },
                    data: { isBanned: data.status }
                });
                logAction = data.status ? 'ban' : 'unban';
                break;
            case 'clear_buffs':
                await prisma.user.update({
                    where: { id: userId },
                    data: {
                        nightShiftEndTime: null,
                        goldRushEndTime: null,
                        berserkModeEndTime: null,
                        clickFeverRemaining: null,
                        cookieBombActiveUntil: null,
                        cookieKingEndTime: null,
                        cpsMultiplier: null,
                        clickMultiplier: null
                    }
                });
                break;
            case 'delete':
                await prisma.user.delete({
                    where: { id: userId }
                });
                break;
            case 'level_up': {
                const currentLevel = targetUser?.level || 1;
                const delta = data.amount || 1;
                const nextLevel = Math.max(1, currentLevel + delta);
                
                const newTotalXP = calculateTotalXPForLevel(nextLevel);

                await prisma.user.update({
                    where: { id: userId },
                    data: {
                        level: nextLevel,
                        experience: newTotalXP
                    }
                });
                logDetails = `${delta > 0 ? 'Leveled up' : 'Leveled down'} to ${nextLevel} (XP set to ${newTotalXP})`;
                break;
            }
            case 'update_upgrade':
                const { upgradeId, newLevel } = data;

                // Special case for legendary recipe (stored on User model)
                if (upgradeId === 'legendary_recipe') {
                    await prisma.user.update({
                        where: { id: userId },
                        data: { legendaryRecipeClaimed: newLevel > 0 }
                    });
                } else {
                    await prisma.userUpgrade.upsert({
                        where: {
                            userId_upgradeId: {
                                userId: userId,
                                upgradeId: upgradeId
                            }
                        },
                        update: { level: newLevel },
                        create: {
                            userId: userId,
                            upgradeId: upgradeId,
                            level: newLevel
                        }
                    });
                }
                logDetails = `Updated upgrade ${upgradeId} to level ${newLevel}`;
                break;
            case 'update_booster':
                const { boosterId, active } = data;
                const boosterFields: Record<string, string> = {
                    'night_shift': 'nightShiftEndTime',
                    'gold_rush': 'goldRushEndTime',
                    'berserk': 'berserkModeEndTime',
                    'cookie_king': 'cookieKingEndTime'
                };

                const fieldName = boosterFields[boosterId];
                if (fieldName) {
                    await prisma.user.update({
                        where: { id: userId },
                        data: { [fieldName]: active ? Date.now() + (24 * 60 * 60 * 1000) : null }
                    });
                    logDetails = `${active ? 'Activated' : 'Deactivated'} booster ${boosterId}`;
                }
                break;
            case 'reset_tasks':
                await prisma.userTask.deleteMany({
                    where: { userId }
                });
                logDetails = 'Reset all user tasks (Daily & Weekly)';
                break;
            case 'reset_all':
                await prisma.userUpgrade.deleteMany({
                    where: { userId }
                });
                await prisma.user.update({
                    where: { id: userId },
                    data: {
                        score: 0,
                        totalScore: 0,
                        experience: 0,
                        cps: 0,
                        level: 1,
                        bonusSpins: 0,
                        availableSpins: 10,
                        goldenCookies: 0,
                        tapsSinceLastGoldenCookie: 0,
                        legendaryRecipeClaimed: false
                    }
                });
                break;
            case 'lootbox': {
                // Admin gifting a lootbox ITEM to the backpack
                const currentUser = await prisma.user.findUnique({ where: { id: userId } });
                const currentBackpackStr = currentUser?.backpack as string | null;
                const currentBackpack: string[] = currentBackpackStr ? JSON.parse(currentBackpackStr) : [];
                currentBackpack.push('lootbox');
                
                await prisma.user.update({
                    where: { id: userId },
                    data: { backpack: JSON.stringify(currentBackpack) }
                });

                logDetails = `Gifted 1 Lootbox to backpack`;
                break;
            }
            default:
                return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
        }


        // Create Admin Log
        await prisma.adminLog.create({
            data: {
                adminId: String(adminId || 'unknown'),
                adminName: adminName || 'Admin',
                targetId: String(userId),
                targetName,
                action: logAction,
                details: logDetails
            }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error in admin user action:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
