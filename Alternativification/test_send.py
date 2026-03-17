import os
import requests
from io import BytesIO
from dotenv import load_dotenv

load_dotenv()
TELEGRAM_BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')
CHAT_ID = "1032410054"  # Ronny's ID from getUpdates

# Create dummy image data
dummy_image = b'GIF89a\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;'

print("Testing sendPhoto directly...")
url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendPhoto"
payload = {'chat_id': CHAT_ID, 'caption': 'Test Image'}

# Test 1: Just BytesIO (Like currently in broadcast_app.py)
file_obj1 = BytesIO(dummy_image)
files1 = {'photo': file_obj1}
try:
    res1 = requests.post(url, data=payload, files=files1)
    print("Test 1 Result:", res1.json())
except Exception as e:
    print("Test 1 failed:", e)

# Test 2: Tuple with filename
file_obj2 = BytesIO(dummy_image)
files2 = {'photo': ('image.gif', file_obj2, 'image/gif')}
try:
    res2 = requests.post(url, data=payload, files=files2)
    print("Test 2 Result:", res2.json())
except Exception as e:
    print("Test 2 failed:", e)

print("Testing sendMessage directly...")
url_msg = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
try:
    res3 = requests.post(url_msg, json={'chat_id': CHAT_ID, 'text': 'Test Info Message'})
    print("Test 3 Result:", res3.json())
except Exception as e:
    print("Test 3 failed:", e)
