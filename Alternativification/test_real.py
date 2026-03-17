import os
import requests
from io import BytesIO
from dotenv import load_dotenv

load_dotenv()
TELEGRAM_BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')
CHAT_ID = "1032410054"  # Ronny's ID

image_path = r"C:\Users\Ronny M PC\.gemini\antigravity\brain\6e7fbb85-10ca-47de-abf5-31b530404fa7\dashboard_with_upload_button_1773088332180.png"
with open(image_path, "rb") as f:
    image_data = f.read()

print("Testing sendPhoto directly with REAL image...")
url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendPhoto"
payload = {'chat_id': CHAT_ID, 'caption': 'Test Real Image'}

# Test tuple with content type
file_obj = BytesIO(image_data)
files = {'photo': ('dashboard.png', file_obj, 'image/png')}

try:
    res = requests.post(url, data=payload, files=files)
    print("Status Code:", res.status_code)
    print("Result:", res.json())
except Exception as e:
    print("Exception failed:", e)
