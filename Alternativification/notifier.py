import os
import json
import asyncio
import requests
import mysql.connector
import threading
import time
from datetime import datetime, timedelta
from dotenv import load_dotenv
import sys
import pytz
import re
import random
from io import BytesIO

# Import local card generator
try:
    from card_generator import generate_pride_card
except ImportError:
    def generate_pride_card(u, p=None, b=None): return None

# Load environment variables
load_dotenv()

TELEGRAM_BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')
GAME_LINK = os.getenv('GAME_LINK', 'https://t.me/RdTestbot_bot/cooki')
WEBAPP_URL = os.getenv('WEBAPP_URL', 'https://brainless-rp.de/')
ADMIN_ID = "7570977259"

# External URL for photos (for the game to reach the bot container)
BOT_PUBLIC_URL = os.getenv('BOT_PUBLIC_URL', 'http://10.0.0.85:9011')

# Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.join(BASE_DIR, "assets")
WELCOME_GIF_PATH = os.path.join(ASSETS_DIR, "welcome.gif")

# Default GIF URL (Fallback if local file not found)
DEFAULT_WELCOME_GIF = "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExMHoyN3R6eTV3eHd4eHd4eHd4eHd4eHd4eHd4eHd4eHd4eHd4eHd4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/6uMqzcbWRhoT6/giphy.gif"

# Default GIF URL (Fallback if local file not found)
DEFAULT_WELCOME_GIF = "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExMHoyN3R6eTV3eHd4eHd4eHd4eHd4eHd4eHd4eHd4eHd4eHd4eHd4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/6uMqzcbWRhoT6/giphy.gif"

# MySQL Config
DB_CONFIG = {
    'host': os.getenv('MYSQL_HOST', '10.0.0.85'),
    'user': os.getenv('MYSQL_USER', 'root'),
    'password': os.getenv('MYSQL_PASSWORD', 'Ronny22092020@'),
    'database': os.getenv('MYSQL_DATABASE', 'cookie_game'),
    'port': int(os.getenv('MYSQL_PORT', 3306))
}

GERMAN_TZ = pytz.timezone('Europe/Berlin')

# --- LEVEL SYSTEM ---
XP_PER_LEVEL_BASE = 100
XP_MULTIPLIER = 1.5

def calculate_level_from_xp(total_xp):
    level = 1
    xp_counter = int(total_xp or 0)
    while True:
        xp_needed = int(XP_PER_LEVEL_BASE * (XP_MULTIPLIER ** (level - 1)))
        if xp_counter >= xp_needed:
            xp_counter -= xp_needed
            level += 1
        else:
            break
    return level

def log(msg):
    print(f"[{datetime.now(GERMAN_TZ).strftime('%H:%M:%S')}] {msg}")
    sys.stdout.flush()

def get_db_connection():
    try:
        return mysql.connector.connect(**DB_CONFIG)
    except Exception as e:
        log(f"[Error] Database Connection: {e}")
        return None

def send_telegram_message(chat_id, text, reply_markup=None):
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    payload = {
        'chat_id': chat_id,
        'text': text,
        'parse_mode': 'HTML',
        'disable_web_page_preview': False
    }
    if reply_markup:
        payload['reply_markup'] = json.dumps(reply_markup)
    
    try:
        response = requests.post(url, json=payload)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        log(f"[Warning] Error sending message to {chat_id}: {e}")
        return None

def answer_callback_query(callback_query_id, text=None):
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/answerCallbackQuery"
    try:
        requests.post(url, json={'callback_query_id': callback_query_id, 'text': text})
    except: pass

def delete_telegram_message(chat_id, message_id):
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/deleteMessage"
    try:
        requests.post(url, json={'chat_id': chat_id, 'message_id': message_id})
    except: pass

async def delete_after_delay(chat_id, message_id, delay):
    await asyncio.sleep(delay)
    delete_telegram_message(chat_id, message_id)

def send_telegram_photo(chat_id, photo, caption, reply_markup=None):
    """
    Sends a photo or animation. 
    `photo` can be a file_id (string), a URL (string), or a BytesIO/Local path.
    """
    is_gif = False
    if isinstance(photo, str) and ".gif" in photo.lower():
        is_gif = True
    elif isinstance(photo, BytesIO):
        is_gif = True 
    
    method = "sendAnimation" if is_gif else "sendPhoto"
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/{method}"
    
    key = "animation" if method == "sendAnimation" else "photo"
    payload = {
        'chat_id': chat_id,
        'caption': caption,
        'parse_mode': 'HTML'
    }
    if reply_markup:
        payload['reply_markup'] = json.dumps(reply_markup)
    
    files = {}
    
    # Handle BytesIO
    if isinstance(photo, BytesIO):
        ext = 'gif' if is_gif else 'png'
        files = {key: (f'photo.{ext}', photo.read())}
        try:
            response = requests.post(url, data=payload, files=files)
            response.raise_for_status()
            return response.json()
        except: return None

    # Check if photo is a local file path
    if isinstance(photo, str) and not photo.startswith('http') and len(photo) < 255 and os.path.exists(photo):
        try:
            with open(photo, 'rb') as f:
                files = {key: (os.path.basename(photo), f.read())}
            response = requests.post(url, data=payload, files=files)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            log(f"[Warning] Local file send failed: {e}")
            photo = DEFAULT_WELCOME_GIF

    # If URL or FileID
    payload[key] = photo
    try:
        response = requests.post(url, json=payload)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        log(f"[Warning] Error sending {key} to {chat_id}: {e}")
        return send_telegram_message(chat_id, caption, reply_markup)

def get_telegram_profile_photo_id(user_id):
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/getUserProfilePhotos"
    try:
        res = requests.get(url, params={'user_id': user_id, 'limit': 1})
        data = res.json()
        if data.get('ok') and data['result']['total_count'] > 0:
            return data['result']['photos'][0][-1]['file_id']
    except Exception as e:
        log(f"[Warning] Failed to fetch profile photo: {e}")
    return None

def download_telegram_file(file_id, target_path):
    """Downloads a file from Telegram to a local path."""
    url_info = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/getFile?file_id={file_id}"
    try:
        res = requests.get(url_info).json()
        if res.get('ok'):
            file_path = res['result']['file_path']
            download_url = f"https://api.telegram.org/file/bot{TELEGRAM_BOT_TOKEN}/{file_path}"
            r = requests.get(download_url)
            with open(target_path, 'wb') as f:
                f.write(r.content)
            return True
    except Exception as e:
        log(f"[Error] download_telegram_file: {e}")
    return False

def ensure_local_photo(user_id, photo_ref):
    """
    Downloads the photo if it's a file_id or external URL.
    Returns the local proxy URL: /bot-uploads/avatar_{user_id}.jpg
    """
    if not photo_ref: return None
    
    u_id_str = str(user_id)
    filename = f"avatar_{u_id_str}.jpg"
    local_path = os.path.join(BASE_DIR, "uploads", filename)
    os.makedirs(os.path.dirname(local_path), exist_ok=True)
    
    # If it's already a local proxy URL, just return it
    if photo_ref.startswith('/bot-uploads'):
        return photo_ref
        
    log(f"[Avatar Sync] Processing avatar for {user_id}...")
    
    success = False
    if photo_ref.startswith('http'):
        # External URL
        try:
            r = requests.get(photo_ref, timeout=5)
            if r.status_code == 200:
                with open(local_path, 'wb') as f:
                    f.write(r.content)
                success = True
        except: pass
    else:
        # Assume it's a file_id
        success = download_telegram_file(photo_ref, local_path)
        
    if success:
        public_url = f"{os.getenv('BOT_PUBLIC_URL', '/bot-uploads')}/{filename}?v={int(time.time())}"
        return public_url
    
    return photo_ref # Fallback to original if download failed

def sync_all_avatars():
    log("[Sync] Starting global avatar sync...")
    conn = get_db_connection()
    if not conn: return
    try:
        cursor = conn.cursor(dictionary=True)
        # Find users whose photoUrl is NOT a local proxy URL and is NOT NULL/empty
        cursor.execute("SELECT id, photoUrl FROM User WHERE photoUrl IS NOT NULL AND photoUrl != '' AND photoUrl NOT LIKE '/bot-uploads%'")
        users = cursor.fetchall()
        
        updated_count = 0
        for u in users:
            try:
                new_url = ensure_local_photo(u['id'], u['photoUrl'])
                if new_url and new_url != u['photoUrl']:
                    cursor.execute("UPDATE User SET photoUrl = %s WHERE id = %s", (new_url, u['id']))
                    updated_count += 1
            except: continue
        
        conn.commit()
        log(f"[Sync] Completed. Updated {updated_count} avatars.")
    except Exception as e:
        log(f"[Error] Sync failed: {e}")
    finally: conn.close()

# --- STATE MANAGEMENT ---
last_ranks = {}
silo_full_cooldowns = {}
user_states = {} # Tracks who is currently changing their avatar

def is_quiet_hours():
    now = datetime.now(GERMAN_TZ)
    # No messages between 0:00 and 9:00 inclusive (0-8)
    return 0 <= now.hour < 9

# --- RANK & SILO MONITORING ---
def check_user_alerts_mysql():
    global last_ranks
    if is_quiet_hours(): return # Safety check
    
    conn = get_db_connection()
    if not conn: return
    try:
        cursor = conn.cursor(dictionary=True)
        query = "SELECT id, firstName, score, maxStorage FROM User WHERE isHidden = 0 AND id NOT LIKE 'guest_%' ORDER BY level DESC, totalScore DESC"
        cursor.execute(query)
        users = cursor.fetchall()
        now = datetime.now(GERMAN_TZ)
        for user in users:
            u_id = user['id']
            # Only alert if really full
            if user['score'] >= user['maxStorage']:
                last_silo_notify = silo_full_cooldowns.get(u_id)
                # 4 hour cooldown
                if last_silo_notify is None or (now - last_silo_notify).total_seconds() > 14400:
                    log(f"[Silo Alert] {u_id}")
                    # More charming message
                    msg = (
                        f'📦 <b>DEIN SILO PLATZT AUS ALLEN NÄHTEN!</b> 🍪\n\n'
                        f'Chef, deine Lagerhalle ist randvoll (<b>{int(user["maxStorage"]):,}</b> Kekse)! \n'
                        f'Deine Bäcker wissen schon gar nicht mehr, wohin mit dem Zeug. 😱\n\n'
                        f'Komm schnell vorbei und mach Platz für neue Ladungen!'
                    )
                    send_telegram_message(u_id, msg, reply_markup={'inline_keyboard': [[{'text': "🍪 SILO LEEREN!", 'web_app': {'url': WEBAPP_URL}}]]})
                    silo_full_cooldowns[u_id] = now
    except Exception as e: log(f"[Error] check_user_alerts: {e}")
    finally: conn.close()

# --- INACTIVITY & DAILY SCHEDULED ---
async def scheduled_tasks_loop():
    log("[Task] Deep Scheduler active.")
    last_daily_run = ""
    last_inactivity_check = datetime.now(GERMAN_TZ) - timedelta(hours=12) # Start checking soon
    
    # Phrases for random daily pings
    daily_reminders = [
        "☕ Zeit für eine Kaffeepause... und ein paar frische Kekse? ✨",
        "🔥 Die Öfen laufen auf Hochtouren! Schau mal wieder rein!",
        "🍪 Na, hast du heute schon geklickt? Dein Imperium braucht dich!",
        "🚀 Ein kurzer Klick zwischendurch? Deine Kekse warten auf dich!",
        "🥨 Kleiner Snack gefällig? Ab in die Keksfabrik!"
    ]

    while True:
        if is_quiet_hours():
            await asyncio.sleep(600) # Sleep longer during quiet hours
            continue

        now = datetime.now(GERMAN_TZ)
        today_str = now.strftime("%Y-%m-%d")

        # 1. Random Daily Ping (between 10:00 and 15:00) for users NOT active today
        if 10 <= now.hour <= 15 and today_str != last_daily_run:
            # Randomly decide WHEN to run within this window if not already run
            # For simplicity, we just run once at a random-ish looking hour
            if random.random() < 0.05: # Simple probability check every loop
                log("Running Daily Reminders for inactive users today...")
                conn = get_db_connection()
                if conn:
                    try:
                        cursor = conn.cursor(dictionary=True)
                        # Find users whose lastActive was NOT today
                        start_of_today = now.replace(hour=0, minute=0, second=0, microsecond=0)
                        cursor.execute("SELECT id, firstName FROM User WHERE lastActive < %s AND isHidden = 0", (start_of_today,))
                        inactive_today = cursor.fetchall()
                        for u in inactive_today:
                            txt = random.choice(daily_reminders)
                            msg = f"<b>{u['firstName']}!</b> {txt} 🍪"
                            send_telegram_message(u['id'], msg, reply_markup={'inline_keyboard': [[{'text': "🎮 Jetzt spielen!", 'web_app': {'url': WEBAPP_URL}}]]})
                            await asyncio.sleep(0.1) # Throttle
                        last_daily_run = today_str
                    except Exception as e: log(f"[Error] daily_run: {e}")
                    finally: conn.close()

        # 2. 24h+ Inactivity Check (once every few hours)
        if (now - last_inactivity_check).total_seconds() > 21600: # Every 6 hours check
            log("Running 24h Inactivity Reminders...")
            conn = get_db_connection()
            if conn:
                try:
                    cursor = conn.cursor(dictionary=True)
                    twenty_four_hours_ago = now - timedelta(hours=24)
                    # We also use a 'lastReminded' flag or just skip if they were recently pinged
                    cursor.execute("SELECT id, firstName FROM User WHERE lastActive < %s AND isHidden = 0", (twenty_four_hours_ago,))
                    ghosts = cursor.fetchall()
                    for u in ghosts:
                        msg = (
                            f"👋 <b>Huhu {u['firstName']}!</b> 🥺\n\n"
                            "Deine Bäcker vermissen dich schon ganz schrecklich... "
                            "Wann lässt du dich mal wieder online blicken? ✨\n\n"
                            "Deine Keksproduktion läuft zwar weiter, aber ohne dich macht's nur halb so viel Spaß! 🍪🥨"
                        )
                        send_telegram_message(u['id'], msg, reply_markup={'inline_keyboard': [[{'text': "🎮 Spiel besuchen 🚀", 'web_app': {'url': WEBAPP_URL}}]]})
                        await asyncio.sleep(0.1)
                    last_inactivity_check = now
                except Exception as e: log(f"[Error] inactivity_check: {e}")
                finally: conn.close()

        await asyncio.sleep(60)

# --- COMMAND HANDLERS ---
async def handle_start(chat_id, user_id, first_name, username, start_param):
    log(f"[Command] /start from {user_id}")
    conn = get_db_connection()
    if not conn: return
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM User WHERE id = %s", (str(user_id),))
        user_doc = cursor.fetchone()
        is_new_user = user_doc is None
        photo_id = get_telegram_profile_photo_id(user_id)
        # Ensure we have a local reachable URL instead of a file_id
        photo_url = ensure_local_photo(user_id, photo_id) if photo_id else None
        
        if is_new_user:
            referrer_id = None
            if start_param and str(start_param) != str(user_id):
                cursor.execute("SELECT id, firstName FROM User WHERE id = %s OR friendCode = %s", (str(start_param), str(start_param)))
                ref = cursor.fetchone()
                if ref: 
                    referrer_id = ref['id']
                    # Notify Referrer
                    ref_msg = (
                        f'🎉 <b>DEIN FREUND IST DA!</b> 🤝\n\n'
                        f'Dein Freund <b>{first_name}</b> ist deinem Ruf gefolgt und spielt jetzt auch!\n'
                        f'Als Dankeschön hast du jetzt <b>24 Stunden lang einen 50% Bonus</b> auf alle Klicks! 🚀🍪'
                    )
                    send_telegram_message(referrer_id, ref_msg)
            
            f_code = str(random.randint(100000, 999999))
            cursor.execute("INSERT INTO User (id, firstName, username, score, totalScore, friendCode, referredBy, photoUrl, lastLogin, joinTimestamp, lastActive) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW(), NOW())", (str(user_id), first_name, username or "", 5000 if referrer_id else 0, 5000 if referrer_id else 0, f_code, referrer_id, photo_url))
            conn.commit()
            
            # Additional welcome text for new users
            bonus_text = "\n\n🎁 <b>Du hast einen 5.000 Keks-Bonus erhalten!</b> ✨" if referrer_id else ""
            avatar_hint = "\n\n🖼️ <b>Tipp:</b> Nutze /avatar um dein Profilbild für die Rangliste zu personalisieren!"
            
            img = photo_id if photo_id else (WELCOME_GIF_PATH if os.path.exists(WELCOME_GIF_PATH) else DEFAULT_WELCOME_GIF)
            send_telegram_photo(chat_id, img, f"<b>Willkommen bei Puppy Clicker, {first_name}!</b> 🍪{bonus_text}{avatar_hint}", {'inline_keyboard': [[{'text': "🎮 Spiel starten! 🚀", 'web_app': {'url': WEBAPP_URL}}]]})
            return
            
        elif photo_id and not user_doc.get('photoUrl'):
            cursor.execute("UPDATE User SET photoUrl = %s WHERE id = %s", (photo_url, str(user_id)))
            conn.commit()
            
        img = user_doc.get('photoUrl') if user_doc and user_doc.get('photoUrl') else photo_id
        if not img: img = (WELCOME_GIF_PATH if os.path.exists(WELCOME_GIF_PATH) else DEFAULT_WELCOME_GIF)
        
        send_telegram_photo(chat_id, img, f"<b>Willkommen zurück, {first_name}!</b> 🍪", {'inline_keyboard': [[{'text': "🎮 Weiter backen! 🚀", 'web_app': {'url': WEBAPP_URL}}]]})
    finally: conn.close()

async def ensure_player_exists(chat_id, user_id, first_name):
    """Checks if user exists. If not, sends a join invite (auto-deleted) and returns False."""
    conn = get_db_connection()
    if not conn: return False
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id FROM User WHERE id = %s", (str(user_id),))
        if cursor.fetchone(): return True
        
        # User doesn't exist - send invite
        msg = (
            f"👋 <b>Huhu {first_name}!</b>\n\n"
            f"Du spielst ja noch gar nicht mit! 🍪😱\n"
            f"Klick auf den Button unten, um dein eigenes Keks-Imperium zu gründen und bei den Ranglisten dabei zu sein! 🚀✨"
        )
        markup = {'inline_keyboard': [[{'text': "🎮 JETZT MITREISEN! 🚀", 'url': "https://t.me/RdTestbot_bot"}]]}
        res = send_telegram_message(chat_id, msg, markup)
        if res and res.get('ok'):
            asyncio.create_task(delete_after_delay(chat_id, res['result']['message_id'], 60))
        return False
    finally: conn.close()

async def handle_stats(chat_id, user_id, first_name):
    if not await ensure_player_exists(chat_id, user_id, first_name): return
    conn = get_db_connection()
    if not conn: return
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM User WHERE id = %s", (str(user_id),))
        user = cursor.fetchone()
        if user:
            # Recalculate level for consistency
            lvl = calculate_level_from_xp(user.get("experience", 0))
            msg = f'📊 <b>DEINE KEKS-STATISTIKEN</b> 📊\n\n🍪 <b>Current:</b> {int(user["score"]):,}\n👆 <b>Taps:</b> {int(user.get("totalTaps") or 0):,}\n⭐ <b>Lv:</b> {lvl}'
            send_telegram_message(chat_id, msg, {'inline_keyboard': [[{'text': "🎮 WEITER BACKEN! 🚀", 'web_app': {'url': WEBAPP_URL}}]]})
    finally: conn.close()

async def handle_me(chat_id, user_id, first_name):
    if not await ensure_player_exists(chat_id, user_id, first_name): return
    log(f"[Command] /me in {chat_id}")
    conn = get_db_connection()
    if not conn: return
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM User WHERE id = %s", (str(user_id),))
        user = cursor.fetchone()
        if not user: return
        
        # Recalculate level for the card
        user['level'] = calculate_level_from_xp(user.get("experience", 0))
        
        # Priority: Telegram ID if valid, else the stored URL
        photo_ref = user.get('photoUrl')
        # If the stored value looks like an ID (long number/string without http), verify with Telegram
        # But for Pride Cards, our generator now handles both.
        
        card_bio = generate_pride_card(user, photo_ref, TELEGRAM_BOT_TOKEN)
        send_telegram_photo(chat_id, card_bio, f"🍪 <b>{first_name}'s Profil</b>", {'inline_keyboard': [[{'text': "🎮 Auch spielen!", 'url': "https://t.me/RdTestbot_bot"}]]})
    finally: conn.close()

async def handle_avatar(chat_id, user_id, first_name, chat_type):
    if chat_type != 'private':
        send_telegram_message(chat_id, f"❌ <b>Hey {first_name}!</b>\n\nDas Profilbild kannst du nur im <b>Privat-Chat</b> mit mir ändern. Klicke auf meinen Namen und sende mir dort /avatar! ✨")
        return

    if not await ensure_player_exists(chat_id, user_id, first_name): return
    user_states[user_id] = {'state': 'awaiting_photo', 'timestamp': time.time()}
    msg = (
        "📸 <b>DEIN PROFILBILD</b> 📸\n\n"
        "Möchtest du ein eigenes Bild in der Rangliste und auf deiner Profilkarte haben?\n\n"
        "👉 <b>Sende mir jetzt einfach EIN Foto!</b>\n\n"
        "<i>Hinweis: Ich warte 5 Minuten auf dein Bild.</i> ✨"
    )
    send_telegram_message(chat_id, msg)

async def handle_top(chat_id):
    log(f"[Command] /top in {chat_id}")
    conn = get_db_connection()
    if not conn: return
    try:
        cursor = conn.cursor(dictionary=True)
        # Fetch Top 10 by level then totalScore
        query = "SELECT firstName, experience, score, photoUrl FROM User WHERE isHidden = 0 AND id NOT LIKE 'guest_%' ORDER BY level DESC, totalScore DESC LIMIT 10"
        cursor.execute(query)
        top_users = cursor.fetchall()
        
        if not top_users:
            send_telegram_message(chat_id, "Momentan sind noch keine Spieler in der Rangliste. 🍪")
            return

        # Inject level using our logic just in case
        for u in top_users:
            u['level'] = calculate_level_from_xp(u.get('experience', 0))

        # Show a "processing" message
        wait_msg = send_telegram_message(chat_id, "📋 <b>Erstelle die Top 10 Rangliste...</b> ⏳")
        
        try:
            from card_generator import generate_leaderboard_card
            card_bio = generate_leaderboard_card(top_users)
            if wait_msg: delete_telegram_message(chat_id, wait_msg['result']['message_id'])
            send_telegram_photo(chat_id, card_bio, "🏆 <b>DIE TOP 10 KEKS-MEISTER</b> 🏆")
        except Exception as e:
            log(f"[Error] Leaderboard generation: {e}")
            send_telegram_message(chat_id, "❌ Fehler bei der Erstellung der Rangliste. Bitte versuche es später nochmal.")
    finally: conn.close()

async def handle_infocookie(chat_id, msg_id):
    msg = (
        "📜 <b>COOKIE BOT HILFE</b> 📜\n\n"
        "• /start - Spiel starten & Belohnung abholen\n"
        "• /stats - Deine aktuellen Keks-Statistiken\n"
        "• /top   - Die Top 10 Rangliste (animiert!)\n"
        "• /me    - Deine animierte Profilkarte\n"
        "• /avatar - Profilbild ändern (nur im Privat-Chat)\n"
        "• /infocookie - Diese Hilfe anzeigen\n\n"
        "<i>Diese Nachricht löscht sich in 60 Sekunden automatisch.</i>"
    )
    res = send_telegram_message(chat_id, msg)
    if res and res.get('ok'):
        asyncio.create_task(delete_after_delay(chat_id, res['result']['message_id'], 60))
    # Optional: Delete the command itself
    delete_telegram_message(chat_id, msg_id)

# --- POLLING ---
async def check_for_updates(last_id):
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/getUpdates"
    try:
        res = requests.get(url, params={'offset': last_id + 1, 'timeout': 20}).json()
        updates = res.get('result', [])
        for update in updates:
            last_id = update['update_id']
            if 'message' in update:
                msg = update['message']
                u_id, c_id = msg['from']['id'], msg['chat']['id']
                chat_type = msg['chat'].get('type', 'private')
                
                if 'text' in msg:
                    t = msg['text'].strip().lower()
                    # Unified split for group commands like /stats@bot
                    cmd = t.split(' ')[0].split('@')[0]

                    if cmd == '/start': await handle_start(c_id, u_id, msg['from'].get('first_name','Player'), msg['from'].get('username',''), t.split(' ')[1] if ' ' in t else None)
                    elif cmd == '/stats': await handle_stats(c_id, u_id, msg['from'].get('first_name','Player'))
                    elif cmd == '/me': await handle_me(c_id, u_id, msg['from'].get('first_name','Player'))
                    elif cmd == '/avatar': await handle_avatar(c_id, u_id, msg['from'].get('first_name','Player'), chat_type)
                    elif cmd == '/infocookie': await handle_infocookie(c_id, msg['message_id'])
                    elif cmd == '/top' or cmd == '/ranking': await handle_top(c_id)
                elif 'photo' in msg:
                    # ONLY private chat
                    if chat_type != 'private': continue

                    # ONLY process if user is in 'awaiting_photo' state
                    state_info = user_states.get(u_id)
                    if not state_info or state_info['state'] != 'awaiting_photo':
                        # Ignore photo
                        continue
                        
                    # Check if state is expired (5 mins)
                    if time.time() - state_info['timestamp'] > 300:
                        user_states.pop(u_id, None)
                        continue

                    photo_id = msg['photo'][-1]['file_id']
                    u_id_str = str(u_id)
                    filename = f"avatar_{u_id_str}.jpg"
                    local_path = os.path.join(ASSETS_DIR, "..", "uploads", filename)
                    local_path = os.path.normpath(local_path)
                    
                    # Immediate feedback
                    send_telegram_message(c_id, "📸 <b>Einen Moment...</b> Ich verarbeite dein neues Profilbild! ⏳")
                    
                    log(f"[Photo] Downloading photo for {u_id}...")
                    if download_telegram_file(photo_id, local_path):
                        # Construct public URL (relative for proxying)
                        public_url = f"{BOT_PUBLIC_URL}/{filename}?v={int(time.time())}"
                        
                        conn = get_db_connection()
                        if conn:
                            try:
                                cursor = conn.cursor()
                                cursor.execute("UPDATE User SET photoUrl = %s WHERE id = %s", (public_url, u_id_str))
                                conn.commit()
                                log(f"[Photo] Success! Saved to {public_url}")
                                send_telegram_message(c_id, "✅ <b>Perfekt!</b> Dein Foto wurde gespeichert und wird nun im Spiel und in der Rangliste angezeigt! 📸✨")
                                # Clear state
                                user_states.pop(u_id, None)
                            except Exception as e:
                                log(f"[Error] DB Update failed: {e}")
                            finally: conn.close()
                    else:
                        send_telegram_message(c_id, "❌ Fehler beim Speichern des Bildes. Bitte versuche es nochmal.")
            elif 'callback_query' in update:
                # No longer needed but kept for robustness
                pass
        return last_id
    except Exception as e:
        log(f"[Error] check_for_updates: {e}")
        return last_id

async def main():
    log("--- COOKIE NOTIFIER v2.6 (Live Avatars) ---")
    sync_all_avatars()
    asyncio.create_task(scheduled_tasks_loop())
    last_id = 0
    poll_c = 0
    while True:
        last_id = await check_for_updates(last_id)
        poll_c += 1
        if poll_c >= 10:
            check_user_alerts_mysql()
            poll_c = 0
        await asyncio.sleep(0.5)

if __name__ == '__main__':
    try: asyncio.run(main())
    except KeyboardInterrupt: pass
