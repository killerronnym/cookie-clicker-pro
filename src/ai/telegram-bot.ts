import TelegramBot from 'node-telegram-bot-api';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const token = process.env.TELEGRAM_BOT_TOKEN;
const webAppUrl = process.env.NEXT_PUBLIC_WEBAPP_URL || 'https://brainless-rp.de/';

if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not set in .env file');
  process.exit(1);
}

const prisma = new PrismaClient();
const bot = new TelegramBot(token, { polling: true });

// --- Avatar Upload Handler ---
bot.on('photo', async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from?.id.toString();
    
    if (!userId) return;

    if (msg.chat.type !== 'private') {
        bot.sendMessage(chatId, "⚠️ Bitte sende mir dein Profilbild in einem privaten Chat, nicht in Gruppen.");
        return;
    }

    try {
        const photo = msg.photo?.[msg.photo.length - 1]; // Höchste Auflösung
        if (!photo) return;

        const file = await bot.getFile(photo.file_id);
        const fileUrl = `https://api.telegram.org/file/bot${token}/${file.file_path}`;
        
        // Sicherstellen, dass das Verzeichnis existiert
        const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }

        const fileName = `avatar_${userId}_${Date.now()}.jpg`;
        const filePath = path.join(uploadsDir, fileName);
        const publicUrl = `/uploads/${fileName}`;

        // Download und Speichern
        const response = await fetch(fileUrl);
        if (!response.ok) throw new Error('Download failed');
        const buffer = Buffer.from(await response.arrayBuffer());
        fs.writeFileSync(filePath, buffer);

        // In DB speichern
        await prisma.user.update({
            where: { id: userId },
            data: { customPhotoUrl: publicUrl }
        });

        bot.sendMessage(chatId, "✅ Dein Profilbild wurde aktualisiert und dauerhaft gespeichert! Es wird nun im Spiel angezeigt.");
    } catch (error) {
        console.error('Error uploading avatar:', error);
        bot.sendMessage(chatId, "❌ Fehler beim Verarbeiten deines Bildes. Bitte versuche es später erneut.");
    }
});

const ADMIN_ID = "7570977259";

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

// Minecraft-style avatar using DiceBear (Pixel Art Style)
const getAvatarUrl = (seed: string) => `https://api.dicebear.com/7.x/pixel-art/jpg?seed=${seed}&size=512`;

console.log('Bot is running and listening for messages...');

bot.onText(/\/start(?:\s+(.+))?/, async (msg, match) => {
  const chatId = msg.chat.id;
  const userId = msg.from?.id.toString();
  const firstName = msg.from?.first_name || 'Player';
  const username = msg.from?.username || '';
  const startParam = match?.[1]?.trim();

  if (!userId) return;

  const userDoc = await prisma.user.findUnique({ where: { id: userId } });
  const isNewUser = !userDoc;

  let referrerName = '';

  // ─── Neuer User ───────────────────────────────────────────────
  if (isNewUser) {
    const REFERRAL_BONUS = 5000;
    let referrerId: string | null = null;

    if (startParam && startParam !== userId) {
      // Suche Referrer: erst per friendCode, dann per userId
      const referrerDoc = await prisma.user.findFirst({
        where: {
          OR: [
            { friendCode: startParam },
            { id: startParam }
          ]
        }
      });

      if (referrerDoc) {
        referrerId = referrerDoc.id;
        referrerName = referrerDoc.firstName || 'Dein Freund';

        // +24h Commission für den Werber
        const commissionUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

        await prisma.user.update({
          where: { id: referrerId },
          data: {
            referralCount: { increment: 1 },
            referralCommissionUntil: commissionUntil
          }
        });

        // Referral-Eintrag erstellen
        try {
          // Neuen User zuerst anlegen (für Referral-Record)
          const newFriendCode = Math.floor(100000 + Math.random() * 900000).toString();
          await prisma.user.create({
            data: {
              id: userId,
              firstName,
              username,
              isAdmin: userId === ADMIN_ID,
              score: REFERRAL_BONUS,
              totalScore: REFERRAL_BONUS,
              friendCode: newFriendCode,
            }
          });

          await prisma.referral.create({
            data: { referrerId, referredUserId: userId }
          });
        } catch (e) {
          console.error('Error creating referred user:', e);
        }

        // 🔔 Benachrichtigung an den Werber
        try {
          await bot.sendMessage(
            referrerId,
            `🎉 <b>${firstName}</b> hat deinen Freundescode benutzt!\n\n` +
            `✅ +${REFERRAL_BONUS} 🍪 Startbonus für ${firstName}\n` +
            `⚡ Deine Klick-Provision ist für <b>24 Stunden aktiv!</b> (+50% auf alle Klicks)\n\n` +
            `Klicke jetzt fleißig! 🚀`,
            { parse_mode: 'HTML' }
          );
        } catch (e) { /* user might have blocked the bot */ }

      } else {
        // Kein Referrer gefunden → normaler neuer User
        const newFriendCode = Math.floor(100000 + Math.random() * 900000).toString();
        await prisma.user.create({
          data: {
            id: userId,
            firstName,
            username,
            isAdmin: userId === ADMIN_ID,
            score: 0,
            totalScore: 0,
            friendCode: newFriendCode,
          }
        });
      }
    } else {
      // Kein startParam → normaler neuer User
      const newFriendCode = Math.floor(100000 + Math.random() * 900000).toString();
      await prisma.user.create({
        data: {
          id: userId,
          firstName,
          username,
          isAdmin: userId === ADMIN_ID,
          score: 0,
          totalScore: 0,
          friendCode: newFriendCode,
        }
      });
    }

  } else {
    // ─── Bestehender User ─────────────────────────────────────────
    if (userId === ADMIN_ID && !userDoc?.isAdmin) {
      await prisma.user.update({ where: { id: userId }, data: { isAdmin: true } });
    }
  }

  const avatarUrl = getAvatarUrl(username || firstName);
  const bonusLine = isNewUser && referrerName
    ? `<i>Du startest mit 5.000 🍪 Bonus (eingeladen von ${referrerName})!</i>\n`
    : isNewUser ? '' : '';

  const welcomeMessage = `
<b>Willkommen bei Puppy Clicker, ${firstName}!</b> 🍪
${bonusLine}
Werde der größte Keks-Meister! Klicke, kaufe Upgrades und klettere die Rangliste hoch!
`;

  try {
    await bot.sendPhoto(chatId, avatarUrl, {
      caption: welcomeMessage,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [{ text: "🎮 Spiel starten!", web_app: { url: webAppUrl } }]
        ]
      }
    });
  } catch (e) {
    bot.sendMessage(chatId, welcomeMessage, {
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [{ text: "🎮 Spiel starten!", web_app: { url: webAppUrl } }]
        ]
      }
    });
  }
});

bot.onText(/\/profile/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from?.id.toString();

  if (!userId) return;

  try {
    const data = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (data) {
      const level = calculateLevel(data.experience || 0);
      const score = Math.floor(data.score || 0).toLocaleString();

      const profileMsg = `
<b>Your Profile: ${data.firstName || 'Player'}</b>
🍪 Cookies: ${score}
⭐ Level: ${level}
🚀 CPS: ${(data.cps || 0).toFixed(1)}

Keep tapping!
`;
      bot.sendMessage(chatId, profileMsg, { parse_mode: 'HTML' });
    } else {
      bot.sendMessage(chatId, "You haven't started playing yet! Type /start to begin.");
    }
  } catch (error) {
    console.error('Error fetching profile:', error);
    bot.sendMessage(chatId, "Could not fetch your profile right now.");
  }
});

// Set the Menu Button to open the Web App
bot.setChatMenuButton({
  menu_button: {
    type: 'web_app',
    text: 'Play Game',
    web_app: {
      url: webAppUrl
    }
  }
});
