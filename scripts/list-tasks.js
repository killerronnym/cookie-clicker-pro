require('dotenv').config({ path: '../.env' });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function listTasks(userId) {
    console.log(`Listing tasks for user: ${userId}`);
    try {
        const tasks = await prisma.userTask.findMany({
            where: { userId: userId }
        });
        console.log(JSON.stringify(tasks, null, 2));
    } catch (error) {
        console.error('Error listing tasks:', error);
    } finally {
        await prisma.$disconnect();
    }
}

const userId = process.argv[2] || '1032410054';
listTasks(userId);
