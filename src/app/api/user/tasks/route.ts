import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { TASK_POOL, getRotatedTasks, getLootBoxReward } from '@/lib/tasks';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
        return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    try {
        const now = new Date();
        
        // ACTION: RESET (Special for testing)
        const isReset = searchParams.get('action') === 'reset';
        if (isReset) {
            await prisma.userTask.deleteMany({ where: { userId } });
        }

        const existingTasks = await prisma.userTask.findMany({
            where: { userId }
        });
        
        const activeDaily = getRotatedTasks(userId, 'DAILY');
        const activeWeekly = getRotatedTasks(userId, 'WEEKLY');
        const activeTotal = [...activeDaily, ...activeWeekly];

        const tasksToCreate = [];
        const tasksToUpdate = [];

        for (const def of activeTotal as any[]) {
            const existing = existingTasks.find((t: any) => t.taskId === def.id);

            if (!existing || new Date(existing.expiresAt) < now) {
                const expiresAt = new Date();
                if (def.type === 'DAILY') {
                    expiresAt.setHours(23, 59, 59, 999);
                } else {
                    const day = expiresAt.getDay();
                    const diff = expiresAt.getDate() + (7 - day) + (day === 0 ? 0 : 0);
                    expiresAt.setDate(diff);
                    expiresAt.setHours(23, 59, 59, 999);
                }

                if (existing) {
                    tasksToUpdate.push(prisma.userTask.update({
                        where: { id: existing.id },
                        data: {
                            progress: 0,
                            target: def.target,
                            isCompleted: false,
                            isClaimed: false,
                            expiresAt,
                            lastUpdated: now
                        }
                    }));
                } else {
                    tasksToCreate.push({
                        userId,
                        taskId: def.id,
                        type: def.type,
                        target: def.target,
                        progress: 0,
                        expiresAt
                    });
                }
            }
        }

        if (tasksToCreate.length > 0) {
            await prisma.userTask.createMany({ data: tasksToCreate });
        }
        if (tasksToUpdate.length > 0) {
            await Promise.all(tasksToUpdate);
        }

        const finalTasks = await prisma.userTask.findMany({
            where: { userId }
        });

        const activeTasks = finalTasks.filter((t: any) => activeTotal.some((def: any) => def.id === t.taskId));

        const mergedTasks = activeTasks.map((t: any) => ({
            ...t,
            definition: TASK_POOL.find((d: any) => d.id === t.taskId)
        }));

        return NextResponse.json(mergedTasks);
    } catch (error) {
        console.error('Error fetching tasks:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request: Request) {
  try {
    const { userId, taskId, action } = await request.json();

    if (!userId || !taskId) {
      return NextResponse.json({ error: 'Missing userId or taskId' }, { status: 400 });
    }

    if (action === 'claim') {
      const userTask = await prisma.userTask.findUnique({
        where: { userId_taskId: { userId, taskId } }
      });

      if (!userTask || !userTask.isCompleted || userTask.isClaimed) {
        return NextResponse.json({ error: 'Reward already claimed or not completed' }, { status: 400 });
      }

      const definition = TASK_POOL.find((d: any) => d.id === taskId);
      if (!definition) return NextResponse.json({ error: 'Invalid task' }, { status: 400 });

      // Apply Rewards
      const updateData: any = {};
      let rewardResult: any = null;

      // 1. Check if the user exists
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
          return NextResponse.json({ error: 'User does not exist. Please restart the app.' }, { status: 404 });
      }

      // 2. Base Rewards from definition
      if (definition.reward.cookies) {
        updateData.score = { increment: definition.reward.cookies };
        updateData.totalScore = { increment: definition.reward.cookies };
      }

      if (definition.reward.goldenCookies) {
        updateData.goldenCookies = { increment: (updateData.goldenCookies?.increment || 0) + definition.reward.goldenCookies };
      }

      if (definition.reward.blackMarketUnlock) {
          const unlockUntil = Date.now() + (definition.reward.blackMarketUnlock * 60 * 60 * 1000);
          updateData.blackMarketFullDayUntil = unlockUntil;
      }

      // 3. Loot Box Generation
      if (definition.reward.lootBox) {
          rewardResult = getLootBoxReward();
          
          if (rewardResult.rewards.cookies) {
            updateData.score = { increment: (updateData.score?.increment || 0) + rewardResult.rewards.cookies };
            updateData.totalScore = { increment: (updateData.totalScore?.increment || 0) + rewardResult.rewards.cookies };
          }
          if (rewardResult.rewards.goldenCookies) {
            updateData.goldenCookies = { increment: (updateData.goldenCookies?.increment || 0) + rewardResult.rewards.goldenCookies };
          }
          if (rewardResult.rewards.blackMarketUnlock) {
            const unlockUntil = Date.now() + (rewardResult.rewards.blackMarketUnlock * 60 * 60 * 1000);
            updateData.blackMarketFullDayUntil = unlockUntil;
          }
          // Handle backpack item: add to user's backpack JSON array
          if (rewardResult.rewards.backpackItem) {
            const currentBackpackStr = user.backpack as string | null;
            const currentBackpack: string[] = currentBackpackStr ? JSON.parse(currentBackpackStr) : [];
            currentBackpack.push(rewardResult.rewards.backpackItem);
            updateData.backpack = JSON.stringify(currentBackpack);
          }
      } else {
         // Create a better rewardResult for normal tasks so the animation shows the quantity
         const rewards: any = {};
         let title = "Belohnung";
         let desc = "Aufgabe abgeschlossen!";
         
         if (definition.reward.cookies) {
             rewards.cookies = definition.reward.cookies;
             title = `+${definition.reward.cookies.toLocaleString()} Cookies`;
             desc = `Du hast ${definition.reward.cookies.toLocaleString()} Cookies erhalten!`;
         }
         if (definition.reward.goldenCookies) {
             rewards.goldenCookies = definition.reward.goldenCookies;
             title = `+${definition.reward.goldenCookies} Gold-Kekse`;
             desc = `Du hast ${definition.reward.goldenCookies} Goldene Kekse erhalten!`;
         }
         
         rewardResult = {
             type: definition.reward.goldenCookies ? 'golden_cookies' : 'cookies',
             title,
             description: desc,
             rewards
         };
      }

      // 4. Update Database
      const [updatedUser, _] = await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: updateData,
          include: { upgrades: true }
        }),
        prisma.userTask.update({
          where: { id: userTask.id },
          data: { isClaimed: true }
        })
      ]);

      // Parse backpack for frontend
      const backpackArray: string[] = updatedUser.backpack 
          ? (typeof updatedUser.backpack === 'string' ? JSON.parse(updatedUser.backpack) : updatedUser.backpack)
          : [];

      // Format upgrades for frontend
      const formattedUpgrades: Record<string, number> = {};
      if (updatedUser.upgrades) {
          updatedUser.upgrades.forEach((u: any) => { formattedUpgrades[u.upgradeId] = u.level; });
      }

      console.log(`[Tasks] Claim successful for user ${userId}. Reward:`, rewardResult || definition.reward);

      return NextResponse.json({ 
        success: true, 
        user: { ...updatedUser, upgrades: formattedUpgrades, backpack: backpackArray },
        reward: { 
            ...(rewardResult || {}), 
            lootBox: !!(definition.reward.lootBox),
            title: rewardResult?.title || definition.reward.title || definition.title,
            description: rewardResult?.description || definition.reward.description || definition.description
        } 
      });
    }
    
    if (action === 'progress') {
       const userTask = await prisma.userTask.findUnique({
        where: { userId_taskId: { userId, taskId } }
      });

      if (!userTask || userTask.isCompleted) {
         return NextResponse.json({ success: true, message: 'Already completed' });
      }

      const newProgress = Math.min(userTask.target, userTask.progress + 1);
      const isCompleted = newProgress >= userTask.target;

      await prisma.userTask.update({
        where: { id: userTask.id },
        data: {
          progress: newProgress,
          isCompleted,
          lastUpdated: new Date()
        }
      });

      return NextResponse.json({ success: true, isCompleted });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error in tasks action:', error);
    return NextResponse.json({ 
        error: 'Internal Server Error',
        details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}
