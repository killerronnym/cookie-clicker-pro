import os
import requests
from dotenv import load_dotenv

load_dotenv()
TELEGRAM_BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')

print(f"Checking Webhook info for token: {TELEGRAM_BOT_TOKEN[:10]}...")

url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/getWebhookInfo"
res = requests.get(url)
print('Webhook Info:', res.json())

url2 = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/getUpdates"
res2 = requests.get(url2)
print('getUpdates Test:', res2.json())
