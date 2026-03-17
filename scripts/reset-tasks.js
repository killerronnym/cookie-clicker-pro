require('dotenv').config({ path: '../.env' });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function resetTasks(userId) {
    console.log(`Resetting tasks for user: ${userId}`);
    try {
        const result = await prisma.userTask.deleteMany({
            where: { userId: userId }
        });
        console.log(`Success! Deleted ${result.count} tasks.`);
    } catch (error) {
        console.error('Error resetting tasks:', error);
    } finally {
        await prisma.$disconnect();
    }
}

const userId = process.argv[2] || '1032410054';
resetTasks(userId);
