require('dotenv').config({ path: '../.env' });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function listAllTasks() {
    console.log(`Listing all tasks in DB...`);
    try {
        const tasks = await prisma.userTask.findMany({
            take: 20
        });
        console.log(JSON.stringify(tasks, null, 2));
    } catch (error) {
        console.error('Error listing tasks:', error);
    } finally {
        await prisma.$disconnect();
    }
}

listAllTasks();
