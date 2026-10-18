/**
 * Database Backup Script for BarakaUP / FoodGO (PostgreSQL + PostGIS).
 * Runs pg_dump with custom format (-Fc) for fast, compressed, and selective restoration.
 * Supports backup retention/rotation (default: keep last 14 backups).
 *
 * Usage:
 *   node scripts/backup-db.cjs [--output-dir=backups] [--retention=14]
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 1. Read .env if DATABASE_URL not set in process.env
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
  console.error('[BACKUP ERROR] DATABASE_URL is not set.');
  process.exit(1);
}

// Parse PostgreSQL URL: postgresql://user:password@host:port/dbname?schema=public
let parsedUrl;
try {
  parsedUrl = new URL(dbUrl);
} catch (err) {
  console.error('[BACKUP ERROR] Invalid DATABASE_URL:', err.message);
  process.exit(1);
}

const pgUser = decodeURIComponent(parsedUrl.username || 'postgres');
const pgPassword = decodeURIComponent(parsedUrl.password || '');
const pgHost = parsedUrl.hostname || 'localhost';
const pgPort = parsedUrl.port || '5432';
const pgDb = parsedUrl.pathname.replace(/^\//, '') || 'barakaup';

// Locate pg_dump executable
function findPgDump() {
  const localWinPath = 'C:\\Users\\Kiot\\pg16\\pgsql\\bin\\pg_dump.exe';
  if (process.platform === 'win32' && fs.existsSync(localWinPath)) {
    return `"${localWinPath}"`;
  }
  return 'pg_dump';
}

const backupDir = path.resolve(__dirname, '..', 'backups');
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const backupFileName = `barakaup_backup_${timestamp}.dump`;
const backupFilePath = path.join(backupDir, backupFileName);

console.log(`[BACKUP] Starting backup of database '${pgDb}' at ${pgHost}:${pgPort}...`);
console.log(`[BACKUP] Destination file: ${backupFilePath}`);

const pgDumpCmd = findPgDump();
const envVars = { ...process.env, PGPASSWORD: pgPassword };

const command = `${pgDumpCmd} -h ${pgHost} -p ${pgPort} -U ${pgUser} -F c -b -v -f "${backupFilePath}" ${pgDb}`;

try {
  execSync(command, { env: envVars, stdio: ['ignore', 'pipe', 'pipe'] });
  const stats = fs.statSync(backupFilePath);
  console.log(`[BACKUP SUCCESS] Backup completed. File size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB (${stats.size} bytes)`);

  // Retention cleanup
  const retentionCount = 14;
  const files = fs.readdirSync(backupDir)
    .filter(f => f.startsWith('barakaup_backup_') && f.endsWith('.dump'))
    .map(f => ({ name: f, path: path.join(backupDir, f), time: fs.statSync(path.join(backupDir, f)).mtimeMs }))
    .sort((a, b) => b.time - a.time);

  if (files.length > retentionCount) {
    const toRemove = files.slice(retentionCount);
    for (const file of toRemove) {
      fs.unlinkSync(file.path);
      console.log(`[BACKUP ROTATION] Removed old backup: ${file.name}`);
    }
  }

  process.exit(0);
} catch (error) {
  console.error('[BACKUP FAILED]', error.message);
  if (error.stderr) {
    console.error('[BACKUP STDERR]', error.stderr.toString());
  }
  process.exit(1);
}
