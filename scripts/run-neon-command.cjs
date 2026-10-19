const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const envPath = path.join(__dirname, '..', '.env.local');
if (!fs.existsSync(envPath)) {
  console.error('.env.local not found');
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf8');
const env = { ...process.env };

for (const line of envContent.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eqIdx = trimmed.indexOf('=');
  if (eqIdx !== -1) {
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
}

if (!env.DIRECT_URL && env.DATABASE_URL_UNPOOLED) {
  env.DIRECT_URL = env.DATABASE_URL_UNPOOLED;
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log('No command specified to run-neon-command.cjs');
  process.exit(1);
}

console.log(`Running against Neon DB: ${args.join(' ')}`);
const res = spawnSync(args[0], args.slice(1), {
  env,
  stdio: 'inherit',
  shell: true,
  cwd: path.join(__dirname, '..'),
});

process.exit(res.status || 0);
