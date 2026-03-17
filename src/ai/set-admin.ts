import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';

dotenv.config();

if (getApps().length === 0) {
  initializeApp({
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });
}

const db = getFirestore();
const userId = "7570977259";

async function setAdmin() {
  try {
    const userRef = db.collection('users').doc(userId);
    await userRef.set({ isAdmin: true }, { merge: true });
    console.log(`Successfully set user ${userId} as Admin in Firestore.`);
  } catch (error) {
    console.error('Error setting admin:', error);
  }
}

setAdmin();
