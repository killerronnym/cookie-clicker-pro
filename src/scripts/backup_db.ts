import * as dotenv from 'dotenv';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as fs from 'fs';
import * as path from 'path';

// Lade die Umgebungsvariablen (.env)
dotenv.config();

// Initialisiere Firebase Admin
if (getApps().length === 0) {
    const serviceAccount = require('../../serviceAccountKey.json');
    initializeApp({
        credential: cert(serviceAccount),
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'studio-642018423-77ae9',
    });
}

const db = getFirestore();

async function backup() {
    console.log('Starter Firebase Firestore Backup...');
    try {
        const collections = await db.listCollections();
        const backupData: Record<string, any> = {};

        for (const collection of collections) {
            console.log(`Lese Collection: ${collection.id}...`);
            const snapshot = await collection.get();
            backupData[collection.id] = {};

            snapshot.forEach((doc) => {
                backupData[collection.id][doc.id] = doc.data();
            });
        }

        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupDir = path.join(__dirname, '..', '..', 'backups');

        if (!fs.existsSync(backupDir)) {
            fs.mkdirSync(backupDir, { recursive: true });
        }

        const filePath = path.join(backupDir, `firestore_backup_${timestamp}.json`);
        fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2));

        console.log(`\n✅ Backup erfolgreich gespeichert unter:\n${filePath}`);
        process.exit(0);
    } catch (error) {
        console.error('Fehler beim Backup:', error);
        process.exit(1);
    }
}

backup();
