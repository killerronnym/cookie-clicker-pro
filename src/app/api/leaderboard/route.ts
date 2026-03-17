import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
    try {
        const users = await prisma.user.findMany({
            orderBy: [
                { experience: 'desc' },
                { score: 'desc' }
            ],
            take: 100,
            where: {
                isHidden: false,
                isBanned: false
            }
        });

        return NextResponse.json(users);
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
