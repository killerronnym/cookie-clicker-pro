import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const XP_PER_LEVEL_BASE = 100;
const XP_MULTIPLIER = 1.5;

const getXPForLevel = (level: number) => {
    return Math.floor(XP_PER_LEVEL_BASE * Math.pow(XP_MULTIPLIER, level - 1));
}

const calculateLevel = (totalExperience: number) => {
    let level = 1;
    let xpRemaining = totalExperience || 0;
    while (xpRemaining >= getXPForLevel(level)) {
        xpRemaining -= getXPForLevel(level);
        level++;
    }
    return level;
}

async function main() {
    const users = await prisma.user.findMany();
    let fixedCount = 0;

    for (const user of users) {
        const expectedLevel = calculateLevel(user.experience);
        if (user.level !== expectedLevel) {
            console.log(`Fixing ${user.firstName || user.username} (ID: ${user.id}). Level ${user.level} -> ${expectedLevel} (XP: ${user.experience})`);
            await prisma.user.update({
                where: { id: user.id },
                data: { level: expectedLevel }
            });
            fixedCount++;
        }
    }

    console.log(`\nFertig! ${fixedCount} Level wurden korrigiert.`);
}

main().finally(() => prisma.$disconnect());
