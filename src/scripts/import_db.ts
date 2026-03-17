import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function importData() {
    console.log('Starte Migration von Firestore nach MariaDB...');

    // Pfad zur Backup Datei finden
    const backupDir = path.join(__dirname, '..', '..', 'backups');
    const files = fs.readdirSync(backupDir);
    const backupFile = files.find(f => f.startsWith('firestore_backup_'));

    if (!backupFile) {
        console.error('Keine Backup-Datei im Ordner /backups gefunden!');
        process.exit(1);
    }

    const filePath = path.join(backupDir, backupFile);
    console.log(`Lese Daten aus: ${filePath}`);

    const dbData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

    // 1. Settings importieren
    if (dbData.settings && dbData.settings.global) {
        console.log('Importiere Global Settings...');
        const globalData = dbData.settings.global;
        await prisma.globalSettings.upsert({
            where: { id: 'global' },
            update: {
                maintenanceMode: globalData.maintenanceMode || false,
                welcomeMessage: globalData.welcomeMessage || null,
                announcement: globalData.announcement || null,
            },
            create: {
                id: 'global',
                maintenanceMode: globalData.maintenanceMode || false,
                welcomeMessage: globalData.welcomeMessage || null,
                announcement: globalData.announcement || null,
            }
        });
    }

    // 2. User importieren
    if (dbData.users) {
        const userIds = Object.keys(dbData.users);
        console.log(`Gefundene User zum Importieren: ${userIds.length}`);

        for (const userId of userIds) {
            const userData = dbData.users[userId];
            console.log(`Importiere User: ${userData.firstName || userId} (${userId})`);

            try {
                // Parse timestamp objects to native JS Dates if they exist
                const parseDate = (val: any) => {
                    if (!val) return new Date();
                    // Firebase timestamp object: { _seconds: 167..., _nanoseconds: 0 }
                    if (val._seconds) return new Date(val._seconds * 1000);
                    // String timestamp
                    return new Date(val);
                };

                // Create or Update User
                await prisma.user.upsert({
                    where: { id: userId },
                    update: {
                        username: userData.username || null,
                        firstName: userData.firstName || null,
                        lastName: userData.lastName || null,
                        languageCode: userData.languageCode || null,
                        isPremium: userData.isPremium || false,
                        score: Number(userData.score) || 0,
                        totalScore: Number(userData.totalScore) || 0,
                        experience: Number(userData.experience) || 0,
                        level: Number(userData.level) || 1,
                        cps: Number(userData.cps) || 0,
                        goldenCookies: Number(userData.goldenCookies) || 0,
                        tapsSinceLastGoldenCookie: Number(userData.tapsSinceLastGoldenCookie) || 0,
                        lastLogin: parseDate(userData.lastLogin),
                        dailyStreak: Number(userData.dailyStreak) || 1,
                        lastClaimedDay: Number(userData.lastClaimedDay) || 0,
                        availableSpins: Number(userData.availableSpins) || 10,
                        bonusSpins: Number(userData.bonusSpins) || 0,
                        lastSpinRegen: parseDate(userData.lastSpinRegen),
                        referralCount: Number(userData.referralCount) || 0,
                        referredBy: userData.referredBy || null,
                        joinTimestamp: parseDate(userData.joinTimestamp),
                        isAdmin: userData.isAdmin || false,
                        isModerator: userData.isModerator || false,
                        isBanned: userData.isBanned || false,
                        isHidden: userData.isHidden || false,
                        maxStorage: Number(userData.maxStorage) || 1000,
                        lastCollected: parseDate(userData.lastCollected),
                        lastPhotoEasterEgg: parseDate(userData.lastPhotoEasterEgg)
                    },
                    create: {
                        id: userId,
                        username: userData.username || null,
                        firstName: userData.firstName || null,
                        lastName: userData.lastName || null,
                        languageCode: userData.languageCode || null,
                        isPremium: userData.isPremium || false,
                        score: Number(userData.score) || 0,
                        totalScore: Number(userData.totalScore) || 0,
                        experience: Number(userData.experience) || 0,
                        level: Number(userData.level) || 1,
                        cps: Number(userData.cps) || 0,
                        goldenCookies: Number(userData.goldenCookies) || 0,
                        tapsSinceLastGoldenCookie: Number(userData.tapsSinceLastGoldenCookie) || 0,
                        lastLogin: parseDate(userData.lastLogin),
                        dailyStreak: Number(userData.dailyStreak) || 1,
                        lastClaimedDay: Number(userData.lastClaimedDay) || 0,
                        availableSpins: Number(userData.availableSpins) || 10,
                        bonusSpins: Number(userData.bonusSpins) || 0,
                        lastSpinRegen: parseDate(userData.lastSpinRegen),
                        referralCount: Number(userData.referralCount) || 0,
                        referredBy: userData.referredBy || null,
                        joinTimestamp: parseDate(userData.joinTimestamp),
                        isAdmin: userData.isAdmin || false,
                        isModerator: userData.isModerator || false,
                        isBanned: userData.isBanned || false,
                        isHidden: userData.isHidden || false,
                        maxStorage: Number(userData.maxStorage) || 1000,
                        lastCollected: parseDate(userData.lastCollected),
                        lastPhotoEasterEgg: parseDate(userData.lastPhotoEasterEgg)
                    }
                });

                // Convert Upgrades (Firestore Map -> Prisma Table)
                if (userData.upgrades && typeof userData.upgrades === 'object') {
                    const upgradeKeys = Object.keys(userData.upgrades);
                    for (const uKey of upgradeKeys) {
                        const level = Number(userData.upgrades[uKey]);
                        if (level > 0) {
                            // Find existing
                            const existing = await prisma.userUpgrade.findUnique({
                                where: {
                                    userId_upgradeId: {
                                        userId: userId,
                                        upgradeId: uKey
                                    }
                                }
                            });

                            if (existing) {
                                await prisma.userUpgrade.update({
                                    where: { id: existing.id },
                                    data: { level: level }
                                });
                            } else {
                                await prisma.userUpgrade.create({
                                    data: {
                                        userId: userId,
                                        upgradeId: uKey,
                                        level: level
                                    }
                                });
                            }
                        }
                    }
                }
            } catch (err) {
                console.error(`Fehler beim Import von User ${userId}:`, err);
            }
        }
    }

    console.log('\n✅ Migration komplett abgeschlossen!');
    process.exit(0);
}

importData();
