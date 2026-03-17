import Client from 'ssh2-sftp-client';
import path from 'path';
import fs from 'fs';

import dotenv from 'dotenv';

// Load .env from the project root (one level up from /scripts)
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const config = {
    host: process.env.NAS_HOST || '10.0.0.85',
    port: parseInt(process.env.NAS_PORT || '22'),
    username: process.env.NAS_USER || 'RonnyM',
    password: process.env.NAS_PASSWORD,
};

const remoteDir = process.env.NAS_APP_PATH || '/docker/CookieclickerApp';
const localDir = path.resolve(__dirname, '..');

const sftp = new Client();

async function sync() {
    try {
        console.log(`Connecting to ${config.host} as ${config.username}...`);
        await sftp.connect(config);
        console.log('Connected!');

        console.log('Checking current directory...');
        const pwd = await sftp.realPath('.');
        console.log('Remote PWD:', pwd);

        // Try to list the target directory directly instead of checking parents
        console.log(`Checking if ${remoteDir} is accessible...`);
        try {
            await sftp.list(remoteDir);
            console.log('Target directory is accessible.');
        } catch (e: any) {
            console.log(`Target directory ${remoteDir} might not be accessible directly:`, e.message);
            console.log('Trying to upload anyway...');
        }

        const itemsToUpload = [
            '.dockerignore',
            '.env',
            'Dockerfile',
            'Dockerfile.bot',
            'docker-compose.yml',
            'package.json',
            'package-lock.json',
            'next.config.ts',
            'tsconfig.json',
            'tailwind.config.ts',
            'postcss.config.mjs',
            'components.json',
            'src',
            'public',
            'prisma',
            'scripts',
            'Alternativification'
        ];

        for (const item of itemsToUpload) {
            const localPath = path.join(localDir, item);
            const remotePath = `${remoteDir}/${item}`; // Using forward slashes for Linux

            if (!fs.existsSync(localPath)) continue;

            try {
                const stats = fs.statSync(localPath);
                if (stats.isDirectory()) {
                    console.log(`Uploading directory: ${item}...`);
                    await sftp.uploadDir(localPath, remotePath);
                } else {
                    console.log(`Uploading file: ${item}...`);
                    await sftp.put(localPath, remotePath);
                }
            } catch (uploadErr: any) {
                console.error(`Failed to upload ${item}:`, uploadErr.message);
            }
        }

        console.log('Upload finished!');
    } catch (err: any) {
        console.error('Connection error:', err.message);
    } finally {
        await sftp.end();
    }
}

sync();
