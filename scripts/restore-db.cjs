/**
 * Database Restore Script for BarakaUP / FoodGO (PostgreSQL + PostGIS).
 * Restores a pg_dump custom format (-Fc) archive using pg_restore.
 *
 * Usage:
 *   node scripts/restore-db.cjs [--file=path/to/backup.dump] [--dbname=target_db] [--clean]
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function loadEnv() {
  const envPath = path.resolve(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx > 0) {
        const key = trimmed.slice(0, idx).trim();
        let val = trimmed.slice(idx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

loadEnv();

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('[RESTORE ERROR] DATABASE_URL is not set.');
  process.exit(1);
}

let parsedUrl;
try {
  parsedUrl = new URL(dbUrl);
} catch (err) {
  console.error('[RESTORE ERROR] Invalid DATABASE_URL:', err.message);
  process.exit(1);
}

const pgUser = decodeURIComponent(parsedUrl.username || 'postgres');
const pgPassword = decodeURIComponent(parsedUrl.password || '');
const pgHost = parsedUrl.hostname || 'localhost';
const pgPort = parsedUrl.port || '5432';

// Parse CLI args
const args = process.argv.slice(2);
let targetDb = parsedUrl.pathname.replace(/^\//, '') || 'barakaup';
let backupFile = null;
let cleanBeforeRestore = false;

for (const arg of args) {
  if (arg.startsWith('--file=')) {
    backupFile = arg.split('=')[1];
  } else if (arg.startsWith('--dbname=')) {
    targetDb = arg.split('=')[1];
  } else if (arg === '--clean') {
    cleanBeforeRestore = true;
  }
}

const backupDir = path.resolve(__dirname, '..', 'backups');
if (!backupFile) {
  // Find latest dump file in backups/
  if (fs.existsSync(backupDir)) {
    const files = fs.readdirSync(backupDir)
      .filter(f => f.endsWith('.dump'))
      .map(f => ({ name: f, path: path.join(backupDir, f), time: fs.statSync(path.join(backupDir, f)).mtimeMs }))
      .sort((a, b) => b.time - a.time);

    if (files.length > 0) {
      backupFile = files[0].path;
    }
  }
}

if (!backupFile || !fs.existsSync(backupFile)) {
  console.error('[RESTORE ERROR] No valid backup file found to restore.');
  process.exit(1);
}

function findPgRestore() {
  const localWinPath = 'C:\\Users\\Kiot\\pg16\\pgsql\\bin\\pg_restore.exe';
  if (process.platform === 'win32' && fs.existsSync(localWinPath)) {
    return `"${localWinPath}"`;
  }
  return 'pg_restore';
}

console.log(`[RESTORE] Restoring ${backupFile} into database '${targetDb}' at ${pgHost}:${pgPort}...`);

const pgRestoreCmd = findPgRestore();
const envVars = { ...process.env, PGPASSWORD: pgPassword };

const cleanFlag = cleanBeforeRestore ? '--clean --if-exists' : '';
const command = `${pgRestoreCmd} -h ${pgHost} -p ${pgPort} -U ${pgUser} -d ${targetDb} ${cleanFlag} --no-owner --no-privileges -v "${backupFile}"`;

try {
  execSync(command, { env: envVars, stdio: ['ignore', 'pipe', 'pipe'] });
  console.log('[RESTORE SUCCESS] Database restore completed successfully.');
  process.exit(0);
} catch (error) {
  // pg_restore returns 1 on warnings (e.g. extension already exists), check stderr
  const stderr = error.stderr ? error.stderr.toString() : '';
  if (stderr.includes('warning') && !stderr.includes('FATAL')) {
    console.log('[RESTORE COMPLETED WITH WARNINGS]', stderr);
    process.exit(0);
  }
  console.error('[RESTORE FAILED]', error.message);
  if (stderr) console.error(stderr);
  process.exit(1);
}
