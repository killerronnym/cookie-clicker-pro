import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

const ADMIN_KEY = process.env.ADMIN_KEY || "Ronny22092020@";

function isAuthorized(request: Request) {
    const key = request.headers.get('x-admin-key');
    const authorized = key?.trim() === ADMIN_KEY.trim();
    if (!authorized) {
        console.warn(`[AdminAuth] Unauthorized attempt. Received: "${key}", Expected: "${ADMIN_KEY}"`);
    }
    return authorized;
}

// GET /api/admin - Get global settings
export async function GET(request: Request) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        console.log("[AdminAPI] Fetching global settings...");
        let settings = await prisma.globalSettings.findUnique({
            where: { id: 'global' }
        });

        if (!settings) {
            settings = await prisma.globalSettings.create({
                data: { id: 'global', maintenanceMode: false }
            });
        }

        return NextResponse.json(settings);
    } catch (error) {
        console.error('Error fetching admin settings:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

// POST /api/admin - Update global settings
export async function POST(request: Request) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const body = await request.json();
        console.log("[AdminAPI] Updating settings with:", body);
        const { maintenanceMode, tradingEnabled } = body;

        const updateData: any = {};
        if (maintenanceMode !== undefined) updateData.maintenanceMode = maintenanceMode;
        if (tradingEnabled !== undefined) updateData.tradingEnabled = tradingEnabled;

        const settings = await prisma.globalSettings.upsert({
            where: { id: 'global' },
            update: updateData,
            create: { id: 'global', maintenanceMode: maintenanceMode || false, tradingEnabled: tradingEnabled || false }
        });

        // Log the change
        if (body.adminId) {
            let logAction = "";
            let details = "";
            if (maintenanceMode !== undefined) {
                logAction = maintenanceMode ? "ENABLE_MAINTENANCE" : "DISABLE_MAINTENANCE";
            } else if (tradingEnabled !== undefined) {
                logAction = tradingEnabled ? "ENABLE_TRADING" : "DISABLE_TRADING";
            }

            if (logAction) {
                await prisma.adminLog.create({
                    data: {
                        adminId: body.adminId,
                        adminName: body.adminName || "System",
                        action: logAction,
                        details: `Global settings updated`
                    }
                }).catch(e => console.error("Failed to create admin log:", e));
            }
        }

        return NextResponse.json(settings);
    } catch (error) {
        console.error('Error updating admin settings:', error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return NextResponse.json({ error: 'Internal Server Error', details: errorMessage }, { status: 500 });
    }
}
