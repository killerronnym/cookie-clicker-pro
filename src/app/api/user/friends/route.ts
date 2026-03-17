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
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                friends: true,
                referrals: {
                    include: {
                        referredUser: true
                    }
                }
            }
        });

        if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

        return NextResponse.json({
            friends: user.friends || [],
            referrals: user.referrals.map((r: any) => ({
                id: r.referredUser.id,
                firstName: r.referredUser.firstName,
                username: r.referredUser.username,
                createdAt: r.createdAt
            }))
        });
    } catch (error) {
        console.error('Error fetching friends:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { userId, action, payload } = body;

        if (!userId || !action) {
            return NextResponse.json({ error: 'Missing userId or action' }, { status: 400 });
        }

        switch (action) {
            case 'addFriend': {
                const { friendCode } = payload;
                if (!friendCode) return NextResponse.json({ error: 'Missing friendCode' }, { status: 400 });

                const friend = await prisma.user.findUnique({
                    where: { friendCode: friendCode.toUpperCase() }
                });

                if (!friend) return NextResponse.json({ error: 'Invalid friend code' }, { status: 404 });
                if (friend.id === userId) return NextResponse.json({ error: 'Cannot add yourself' }, { status: 400 });

                const user = await prisma.user.findUnique({
                    where: { id: userId },
                    include: { referrer: true }
                });

                if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

                // Add as friend
                await prisma.user.update({
                    where: { id: userId },
                    data: {
                        friends: {
                            connect: { id: friend.id }
                        }
                    }
                });

                let wasReferred = false;
                // If the user has no referrer yet, executing "add friend" works as a referral using the friend code
                if (!user.referrer) {
                    wasReferred = true;
                    const REFERRAL_BONUS = 5000;

                    await prisma.referral.create({
                        data: {
                            referrerId: friend.id,
                            referredUserId: userId
                        }
                    });

                    // Bonus for referrer (+1 Count, +24h Provision)
                    const commissionUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
                    await prisma.user.update({
                        where: { id: friend.id },
                        data: {
                            referralCount: { increment: 1 },
                            referralCommissionUntil: commissionUntil
                        }
                    });

                    // Startbonus for the newly referred user
                    await prisma.user.update({
                        where: { id: userId },
                        data: {
                            score: { increment: REFERRAL_BONUS },
                            totalScore: { increment: REFERRAL_BONUS }
                        }
                    });
                }

                return NextResponse.json({ success: true, friendName: friend.firstName, wasReferred });
            }

            default:
                return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
        }
    } catch (error) {
        console.error('Error in friends action:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
