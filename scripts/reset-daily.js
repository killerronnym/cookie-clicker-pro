const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function resetDaily(userId) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      console.log(`User ${userId} not found.`);
      return;
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        lastClaimedDay: 0
      }
    });

    console.log(`Successfully reset daily reward for user: ${user.firstName} (${userId})`);
  } catch (error) {
    console.error('Error resetting daily reward:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Get userId from command line argument
const userId = process.argv[2];
if (!userId) {
  console.log('Please provide a userId.');
  process.exit(1);
}

resetDaily(userId);
