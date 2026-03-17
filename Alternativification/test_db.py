import os
import firebase_admin
from firebase_admin import credentials, firestore
from dotenv import load_dotenv

load_dotenv()
TELEGRAM_BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')
FIREBASE_PROJECT_ID = os.getenv('NEXT_PUBLIC_FIREBASE_PROJECT_ID')

print(f"Token loaded: {'Yes' if TELEGRAM_BOT_TOKEN else 'No'}")
print(f"Project ID loaded: {'Yes' if FIREBASE_PROJECT_ID else 'No'}")

try:
    if not firebase_admin._apps:
        cred_path = os.path.join(os.path.dirname(__file__), 'serviceAccountKey.json')
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred, {'projectId': FIREBASE_PROJECT_ID})
    db = firestore.client()
    
    users_ref = db.collection('users')
    docs = users_ref.stream()
    
    total = 0
    valid_users = 0
    guests = 0
    for doc in docs:
        total += 1
        if doc.id.startswith('guest_'):
            guests += 1
        else:
            valid_users += 1
            if valid_users <= 3:
                print(f"Valid User ID: {doc.id}")

    print(f"Total Users: {total}, Guests: {guests}, Valid targets for broadcast: {valid_users}")

except Exception as e:
    print(f"Error: {e}")
