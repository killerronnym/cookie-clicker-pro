import os
import json
import requests
import mysql.connector
from flask import Flask, render_template, request, jsonify, send_from_directory
from dotenv import load_dotenv
import threading
import time
from datetime import datetime
import uuid
import pytz
from io import BytesIO

# Load environment variables
load_dotenv()

TELEGRAM_BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')

# MySQL Config
DB_CONFIG = {
    'host': os.getenv('MYSQL_HOST', '10.0.0.85'),
    'user': os.getenv('MYSQL_USER', 'root'),
    'password': os.getenv('MYSQL_PASSWORD', 'Ronny22092020@'),
    'database': os.getenv('MYSQL_DATABASE', 'cookie_game'),
    'port': int(os.getenv('MYSQL_PORT', 3306))
}

app = Flask(__name__)

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), 'uploads')
SCHEDULE_FILE = os.path.join(os.path.dirname(__file__), 'scheduled_jobs.json')
os.makedirs(UPLOAD_DIR, exist_ok=True)

if not os.path.exists(SCHEDULE_FILE):
    with open(SCHEDULE_FILE, 'w', encoding='utf-8') as f:
        json.dump([], f)

def get_db_connection():
    try:
        return mysql.connector.connect(**DB_CONFIG)
    except Exception as e:
        print(f"[Error] Database Connection: {e}", flush=True)
        return None

def send_telegram_broadcast(chat_id, text, image_tuple=None, reply_markup=None):
    """Sends a message or photo to a specific chat_id."""
    if image_tuple:
        # Telegram limits image captions to 1024 characters
        if len(text) > 1024:
            # Send photo first without caption
            photo_url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendPhoto"
            photo_payload = {'chat_id': chat_id}
            files = {'photo': image_tuple}
            try:
                res1 = requests.post(photo_url, data=photo_payload, files=files)
                if not res1.ok:
                    print(f"[Warning] Failed to send photo separately to {chat_id}: {res1.text}", flush=True)
            except Exception as e:
                print(f"[Warning] Failed to send photo separately to {chat_id}: {e}", flush=True)
                
            # Then send the text as a normal message with the button
            text_url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
            text_payload = {
                'chat_id': chat_id,
                'text': text,
                'parse_mode': 'HTML',
                'disable_web_page_preview': False
            }
            if reply_markup:
                text_payload['reply_markup'] = reply_markup
            try:
                res2 = requests.post(text_url, json=text_payload)
                if not res2.ok:
                    print(f"[Warning] Failed to send long text separately to {chat_id}: {res2.text}", flush=True)
                res2.raise_for_status()
                return True
            except Exception as e:
                print(f"[Warning] Failed to send long text separately to {chat_id}: {e}", flush=True)
                return False
                
        else:
            url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendPhoto"
            
            # image_tuple is (filename, file_obj)
            files = {'photo': image_tuple}
            payload = {
                'chat_id': chat_id,
                'caption': text,
                'parse_mode': 'HTML'
            }
            if reply_markup:
                payload['reply_markup'] = json.dumps(reply_markup)
                
            try:
                response = requests.post(url, data=payload, files=files)
                if not response.ok:
                    print(f"[Warning] Telegram API error: {response.text}", flush=True)
                response.raise_for_status()
                return True
            except Exception as e:
                print(f"[Warning] Failed to send photo to {chat_id}: {e}", flush=True)
                return False
    else:
        url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
        payload = {
            'chat_id': chat_id,
            'text': text,
            'parse_mode': 'HTML',
            'disable_web_page_preview': False
        }
        if reply_markup:
            payload['reply_markup'] = reply_markup
            
        try:
            response = requests.post(url, json=payload)
            if not response.ok:
                print(f"[Warning] Telegram API error: {response.text}", flush=True)
            response.raise_for_status()
            return True
        except Exception as e:
            print(f"[Warning] Failed to send text to {chat_id}: {e}", flush=True)
            return False

@app.route('/')
def index():
    from flask import make_response
    resp = make_response(render_template('broadcast.html'))
    resp.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp

@app.route('/uploads/<path:filename>')
def serve_upload(filename):
    return send_from_directory(UPLOAD_DIR, filename)

def execute_broadcast(message, image_path, content_type, is_test, use_button=False, button_text="", button_url=""):
    conn = get_db_connection()
    if not conn: return 0
    
    try:
        cursor = conn.cursor(dictionary=True)
        # Fetch target users from MySQL
        query = "SELECT id FROM User WHERE isHidden = 0 AND id NOT LIKE 'guest_%'"
        cursor.execute(query)
        docs = cursor.fetchall()
        
        image_data = None
        filename = None
        if image_path and os.path.exists(image_path):
            with open(image_path, 'rb') as f:
                image_data = f.read()
            filename = os.path.basename(image_path)
            
        count = 0
        test_chat_id = "1032410054" # Ronny's ID
        
        reply_markup = None
        if use_button and button_text and button_url:
            reply_markup = {
                "inline_keyboard": [[{
                    "text": button_text,
                    "url": button_url
                }]]
            }
        
        for doc in docs:
            user_id = doc['id']
                
            if is_test and user_id != test_chat_id:
                continue
            
            current_file_tuple = None
            if image_data and filename and content_type:
                current_file_tuple = (filename, BytesIO(image_data), content_type)
            
            success = send_telegram_broadcast(user_id, message, current_file_tuple, reply_markup)
            if success:
                count += 1
                print(f"[Success] Sent to {user_id}", flush=True)
            else:
                print(f"[Failed] Could not send to {user_id}", flush=True)
        return count
    except Exception as e:
        print(f"[Error] Execute broadcast failed: {e}", flush=True)
        return 0
    finally:
        conn.close()

def scheduler_loop():
    german_tz = pytz.timezone('Europe/Berlin')
    while True:
        try:
            if os.path.exists(SCHEDULE_FILE):
                with open(SCHEDULE_FILE, 'r', encoding='utf-8') as f:
                    jobs = json.load(f)
                
                now = datetime.now(german_tz)
                pending_jobs = []
                for job in jobs:
                    # send_time format: "YYYY-MM-DDTHH:MM"
                    job_time = datetime.strptime(job['send_time'], '%Y-%m-%dT%H:%M')
                    send_time = german_tz.localize(job_time)
                    if now >= send_time:
                        print(f"[Scheduler] Executing job {job['id']}", flush=True)
                        execute_broadcast(
                            job['message'], 
                            job.get('image_path'), 
                            job.get('content_type'), 
                            job['is_test'],
                            job.get('use_button', False),
                            job.get('button_text', ''),
                            job.get('button_url', '')
                        )
                        if job.get('image_path') and os.path.exists(job['image_path']):
                            try:
                                os.remove(job['image_path'])
                            except:
                                pass
                    else:
                        pending_jobs.append(job)
                
                if len(jobs) != len(pending_jobs):
                    with open(SCHEDULE_FILE, 'w', encoding='utf-8') as f:
                        json.dump(pending_jobs, f, indent=4)
        except Exception as e:
            print(f"[Scheduler Error] {e}", flush=True)
        time.sleep(30)

# Start background thread
threading.Thread(target=scheduler_loop, daemon=True).start()

@app.route('/broadcast', methods=['POST'])
def broadcast():
    message = request.form.get('message')
    image_file = request.files.get('image_file')
    send_time = request.form.get('send_time')

    if not message:
        return jsonify({'error': 'Nachricht darf nicht leer sein'}), 400

    try:
        is_test = request.form.get('is_test') == 'on'
        use_button = request.form.get('use_button') == 'on'
        button_text = request.form.get('button_text', '🎮 Jetzt Spielen')
        button_url = request.form.get('button_url', '').strip()
        
        if not button_url:
            button_url = os.getenv('GAME_LINK', 'https://t.me/RdTestbot_bot/cooki')
        
        image_path = None
        content_type = None
        
        if image_file and image_file.filename != '':
            ext = os.path.splitext(image_file.filename)[1]
            filename = f"{uuid.uuid4()}{ext}"
            image_path = os.path.join(UPLOAD_DIR, filename)
            image_file.save(image_path)
            content_type = image_file.content_type
            
        if send_time:
            job = {
                'id': str(uuid.uuid4()),
                'message': message,
                'image_path': image_path,
                'content_type': content_type,
                'is_test': is_test,
                'send_time': send_time,
                'use_button': use_button,
                'button_text': button_text,
                'button_url': button_url
            }
            with open(SCHEDULE_FILE, 'r', encoding='utf-8') as f:
                jobs = json.load(f)
            jobs.append(job)
            with open(SCHEDULE_FILE, 'w', encoding='utf-8') as f:
                json.dump(jobs, f, indent=4)
                
            formatted_time = datetime.strptime(send_time, '%Y-%m-%dT%H:%M').strftime('%d.%m.%Y %H:%M')
            return jsonify({'status': 'success', 'scheduled': True, 'time': formatted_time})
        else:
            count = execute_broadcast(message, image_path, content_type, is_test, use_button, button_text, button_url)
            if image_path and os.path.exists(image_path):
                try:
                    os.remove(image_path)
                except:
                    pass
            return jsonify({'status': 'success', 'count': count, 'scheduled': False})
            
    except Exception as e:
        print(f"[Error] Broadcast failed: {e}", flush=True)
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print(f"--- Broadcast Dashboard starting on http://localhost:9011 ---", flush=True)
    app.run(host='0.0.0.0', port=9011, debug=False)
