const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function listUsers() {
  try {
    const users = await prisma.user.findMany({
      take: 10,
      orderBy: { joinTimestamp: 'desc' },
      select: { id: true, firstName: true, username: true }
    });

    console.log('Recent Users:');
    users.forEach(u => {
      console.log(`- ${u.firstName} (@${u.username || 'N/A'}): ${u.id}`);
    });
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

listUsers();
