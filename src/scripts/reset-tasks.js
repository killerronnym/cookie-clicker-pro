const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function reset() {
    console.log("Resetting tasks for user: guest");
    await prisma.userTask.deleteMany({
        where: { userId: 'guest' }
    });
    console.log("Done.");
}

reset().then(() => process.exit(0)).catch(err => {
    console.error(err);
    process.exit(1);
});
