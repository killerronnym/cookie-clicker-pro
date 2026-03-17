import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
        return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    try {
        // Hole User und Settings parallel
        const [user, settings] = await Promise.all([
            prisma.user.findUnique({
                where: { id: userId },
                include: { upgrades: true }
            }),
            prisma.globalSettings.findUnique({
                where: { id: 'global' }
            })
        ]);

        if (!user) {
            return NextResponse.json({ error: 'User not found', isNewUser: true }, { status: 404 });
        }

        // Wandle Prisma-Struktur in das vom Frontend erwartete Format um
        const formattedUpgrades: Record<string, number> = {};
        if (user.upgrades) {
            user.upgrades.forEach(u => {
                formattedUpgrades[u.upgradeId] = u.level;
            });
        }

        const userData = {
            ...user,
            upgrades: formattedUpgrades
        };

        return NextResponse.json({
            user: userData,
            settings: settings || { maintenanceMode: false },
            serverTime: new Date().toISOString()
        });

    } catch (error) {
        console.error('Error fetching user data:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
