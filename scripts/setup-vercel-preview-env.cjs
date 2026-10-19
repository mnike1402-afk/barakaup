const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

const envPath = path.join(__dirname, '..', '.env.local');
let unpooledDbUrl = '';
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  const match = content.match(/DATABASE_URL_UNPOOLED="?([^"\r\n]+)"?/);
  if (match) {
    unpooledDbUrl = match[1];
  }
}

const envVars = [
  { name: 'DEMO_MODE', value: 'true', sensitive: false },
  { name: 'STORAGE_DRIVER', value: 'vercel-blob', sensitive: false },
  { name: 'NEXT_PUBLIC_MAP_STYLE_URL', value: 'https://tiles.openfreemap.org/styles/bright', sensitive: false },
  { name: 'JWT_SECRET', value: crypto.randomBytes(32).toString('hex'), sensitive: true },
  { name: 'QR_HMAC_SECRET', value: crypto.randomBytes(32).toString('hex'), sensitive: true },
  { name: 'CRON_SECRET', value: crypto.randomBytes(32).toString('hex'), sensitive: true },
];

if (unpooledDbUrl) {
  envVars.push({ name: 'DIRECT_URL', value: unpooledDbUrl, sensitive: true });
}

console.log('Adding environment variables to Vercel (production, preview, development)...');

for (const { name, value, sensitive } of envVars) {
  try {
    const sensitiveFlag = sensitive ? '--sensitive' : '--no-sensitive';
    // Using stdin via execSync or passing safely to prevent shell echo of secrets
    execSync(`vercel env add ${name} production,preview,development ${sensitiveFlag} --force --value "${value}" --yes`, {
      stdio: 'pipe',
      cwd: path.join(__dirname, '..'),
    });
    console.log(`✓ Added ${name} (${sensitive ? 'secret' : 'config'})`);
  } catch (err) {
    console.error(`✗ Failed to add ${name}:`, err.message);
  }
}

console.log('Finished configuring Vercel environment variables.');
