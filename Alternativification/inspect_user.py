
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

def inspect_user():
    users_snap = db.collection('users').limit(1).get()
    if not users_snap:
        print("No users found.")
        return
    
    for doc in users_snap:
        print(f"User ID: {doc.id}")
        data = doc.to_dict()
        for key in sorted(data.keys()):
            print(f"  {key}: {data[key]}")

if __name__ == '__main__':
    inspect_user()
