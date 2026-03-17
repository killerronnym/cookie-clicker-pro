import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

const ADMIN_KEY = process.env.ADMIN_KEY || "Ronny22092020@";

function isAuthorized(request: Request) {
    const key = request.headers.get('x-admin-key');
    if (!key) return false;
    return key === ADMIN_KEY;
}

export async function GET(request: Request) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const logs = await prisma.adminLog.findMany({
            orderBy: { timestamp: 'desc' },
            take: 50
        });
        return NextResponse.json(logs);
    } catch (error) {
        console.error('Error fetching admin logs:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
