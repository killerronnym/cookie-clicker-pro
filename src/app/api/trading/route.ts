import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

async function sendTelegramMessage(chatId: string, text: string) {
    if (!TELEGRAM_BOT_TOKEN) return;
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    try {
        await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: text,
                parse_mode: 'HTML'
            })
        });
    } catch (e) {
        console.error("Failed to send telegram message:", e);
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId');
        const getHistory = searchParams.get('history') === 'true';

        if (getHistory && userId) {
            const history = await prisma.trade.findMany({
                where: {
                    OR: [
                        { makerId: userId },
                        { takerId: userId }
                    ],
                    status: { not: 'OPEN' }
                },
                orderBy: { createdAt: 'desc' },
                include: { 
                    maker: { select: { firstName: true, username: true, photoUrl: true } }
                },
                take: 50
            });
            return NextResponse.json(history);
        }

        // Fetch all OPEN trades (excluding ones by the current user if they want to browse)
        const trades = await prisma.trade.findMany({
            where: { status: 'OPEN' },
            orderBy: { createdAt: 'desc' },
            include: { maker: { select: { firstName: true, username: true, photoUrl: true } } }
        });

        return NextResponse.json(trades);
    } catch (error) {
        console.error('Error fetching trades:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const action = searchParams.get('action');
        const body = await request.json();

        if (action === 'create') {
            const { userId, makerName, offeredType, offeredAmount, wantedType, wantedAmount } = body;

            if (offeredAmount <= 0 || wantedAmount <= 0) {
                return NextResponse.json({ error: 'Amounts must be greater than 0' }, { status: 400 });
            }

            // Escrow: Deduct resources
            const user = await prisma.user.findUnique({ where: { id: userId } });
            if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

            if (offeredType === 'cookies') {
                if (user.score < offeredAmount) return NextResponse.json({ error: 'Not enough cookies' }, { status: 400 });
                await prisma.user.update({
                    where: { id: userId },
                    data: { score: { decrement: offeredAmount } }
                });
            } else if (offeredType === 'golden_cookies') {
                if ((user.goldenCookies || 0) < offeredAmount) return NextResponse.json({ error: 'Not enough golden cookies' }, { status: 400 });
                await prisma.user.update({
                    where: { id: userId },
                    data: { goldenCookies: { decrement: offeredAmount } }
                });
            }

            const trade = await prisma.trade.create({
                data: {
                    makerId: userId,
                    makerName,
                    offeredType,
                    offeredAmount,
                    wantedType,
                    wantedAmount,
                    status: 'OPEN'
                }
            });

            // Task progress: Create Trade
            await prisma.$executeRaw`UPDATE UserTask SET progress = LEAST(target, progress + 1), isCompleted = (progress + 1 >= target) WHERE userId = ${userId} AND taskId LIKE 'd_trade_%' AND isCompleted = 0`.catch(() => {});

            return NextResponse.json(trade);
        }

        if (action === 'accept') {
            const { tradeId, takerId, takerName } = body;

            // Start transaction
            const result = await prisma.$transaction(async (tx) => {
                // Atomically update trade to COMPLETED to prevent race conditions
                const updatedCount = await tx.trade.updateMany({
                    where: { id: tradeId, status: 'OPEN' },
                    data: { status: 'COMPLETED', takerId, takerName, completedAt: new Date() }
                });

                if (updatedCount.count === 0) throw new Error('Trade not available');

                const trade = await tx.trade.findUnique({
                    where: { id: tradeId },
                    include: { maker: true }
                });
                
                if (!trade) throw new Error('Trade not available');
                if (trade.makerId === takerId) throw new Error('Cannot accept own trade');

                const taker = await tx.user.findUnique({ where: { id: takerId } });
                if (!taker) throw new Error('Taker not found');

                // Check if taker has wanted items
                if (trade.wantedType === 'cookies') {
                    if (taker.score < trade.wantedAmount) throw new Error('Not enough cookies');
                } else if (trade.wantedType === 'golden_cookies') {
                    if ((taker.goldenCookies || 0) < trade.wantedAmount) throw new Error('Not enough golden cookies');
                }

                // 1. Deduct from taker
                if (trade.wantedType === 'cookies') {
                    await tx.user.update({
                        where: { id: takerId },
                        data: { score: { decrement: trade.wantedAmount } }
                    });
                } else {
                    await tx.user.update({
                        where: { id: takerId },
                        data: { goldenCookies: { decrement: trade.wantedAmount } }
                    });
                }

                // 2. Give to maker (with 5% tax for cookies)
                if (trade.wantedType === 'cookies') {
                    const tax = Math.floor(trade.wantedAmount * 0.05);
                    const netAmount = trade.wantedAmount - tax;
                    await tx.user.update({
                        where: { id: trade.makerId },
                        data: {
                            score: { increment: netAmount }
                            // totalScore is NOT incremented to prevent leaderboard exploitation
                        }
                    });
                } else {
                    await tx.user.update({
                        where: { id: trade.makerId },
                        data: { goldenCookies: { increment: trade.wantedAmount } }
                    });
                }

                // 3. Give to taker (the offered items, with 5% tax for cookies)
                if (trade.offeredType === 'cookies') {
                    const tax = Math.floor(trade.offeredAmount * 0.05);
                    const netAmount = trade.offeredAmount - tax;
                    await tx.user.update({
                        where: { id: takerId },
                        data: {
                            score: { increment: netAmount }
                            // totalScore is NOT incremented to prevent leaderboard exploitation
                        }
                    });
                } else {
                    await tx.user.update({
                        where: { id: takerId },
                        data: { goldenCookies: { increment: trade.offeredAmount } }
                    });
                }

                // 4. Update trade status
                // Status was already updated atomically at the start of the transaction
                const updatedTrade = trade;

                // 5. Task Progress: Complete Trade (for Taker)
                await tx.$executeRaw`
                    UPDATE UserTask 
                    SET progress = LEAST(target, progress + 1), 
                        isCompleted = (progress + 1 >= target) 
                    WHERE userId = ${takerId} 
                    AND (taskId LIKE 'd_trade_%' OR taskId LIKE 'w_trade_%') 
                    AND isCompleted = 0
                `.catch(() => {});

                return { updatedTrade, makerId: trade.makerId, takerName };
            });

            // Notify Maker
            const makerMsg = `🤝 <b>Handel Abgeschlossen!</b>\n\n` +
                `Dein Angebot (<b>${result.updatedTrade.offeredAmount.toLocaleString()} ${result.updatedTrade.offeredType === 'cookies' ? '🍪' : '🟡'}</b>) wurde von <b>${result.takerName}</b> angenommen!\n` +
                `Du hast <b>${result.updatedTrade.wantedAmount.toLocaleString()} ${result.updatedTrade.wantedType === 'cookies' ? '🍪' : '🟡'}</b> erhalten.`;
            
            sendTelegramMessage(result.makerId, makerMsg);

            return NextResponse.json(result.updatedTrade);
        }

        if (action === 'cancel') {
            const { tradeId, userId } = body;

            const updatedTrade = await prisma.$transaction(async (tx) => {
                const trade = await tx.trade.findUnique({ where: { id: tradeId } });
                if (!trade || trade.status !== 'OPEN') throw new Error('Trade not cancellable');
                if (trade.makerId !== userId) throw new Error('Not your trade');

                // Return resources
                if (trade.offeredType === 'cookies') {
                    await tx.user.update({
                        where: { id: userId },
                        data: { score: { increment: trade.offeredAmount } }
                    });
                } else {
                    await tx.user.update({
                        where: { id: userId },
                        data: { goldenCookies: { increment: trade.offeredAmount } }
                    });
                }

                return await tx.trade.update({
                    where: { id: tradeId },
                    data: { status: 'CANCELLED' }
                });
            });

            return NextResponse.json(updatedTrade);
        }

        if (action === 'admin_delete') {
            const { tradeId, adminId } = body;

            // Check if user is admin
            const admin = await prisma.user.findUnique({ where: { id: adminId } });
            if (!admin?.isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

            const updatedTrade = await prisma.$transaction(async (tx) => {
                const trade = await tx.trade.findUnique({ where: { id: tradeId } });
                if (!trade || trade.status !== 'OPEN') throw new Error('Trade not cancellable');

                // Return resources to the maker
                if (trade.offeredType === 'cookies') {
                    await tx.user.update({
                        where: { id: trade.makerId },
                        data: { score: { increment: trade.offeredAmount } }
                    });
                } else {
                    await tx.user.update({
                        where: { id: trade.makerId },
                        data: { goldenCookies: { increment: trade.offeredAmount } }
                    });
                }

                return await tx.trade.update({
                    where: { id: tradeId },
                    data: { status: 'CANCELLED' }
                });
            });

            return NextResponse.json(updatedTrade);
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    } catch (error: any) {
        console.error('Trading Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
