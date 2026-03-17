
import os
import firebase_admin
from firebase_admin import credentials, firestore
from dotenv import load_dotenv

load_dotenv()
FIREBASE_PROJECT_ID = os.getenv('NEXT_PUBLIC_FIREBASE_PROJECT_ID')

# Initialize Firebase
cred_path = os.path.join(os.path.dirname(__file__), 'serviceAccountKey.json')
cred = credentials.Certificate(cred_path)
firebase_admin.initialize_app(cred, {'projectId': FIREBASE_PROJECT_ID})
db = firestore.client()

def debug_ranks():
    users_snap = db.collection('users').get()
    all_users = []
    for doc in users_snap:
        user_data = doc.to_dict()
        user_data['id'] = doc.id
        all_users.append(user_data)
    
    all_users.sort(key=lambda u: u.get('score', 0), reverse=True)
    
    print(f"{'ID':<20} | {'Score':<10} | {'Current':<8} | {'LastKnown':<10} | {'ChatID':<15}")
    print("-" * 75)
    for i, user in enumerate(all_users):
        current_rank = i + 1
        last_known = user.get('lastKnownRank', 'N/A')
        chat_id = user.get('telegramChatId', 'N/A')
        score = user.get('score', 0)
        user_id = user['id']
        print(f"{user_id[:18]:<20} | {score:<10} | {current_rank:<8} | {last_known:<10} | {chat_id:<15}")

if __name__ == '__main__':
    debug_ranks()
