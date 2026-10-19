const fs = require('fs');
const path = require('path');

const srcPath = path.join(__dirname, '..', '.env.local');
const targetPath = path.join(__dirname, '..', '.vercel', '.env.preview.local');

if (fs.existsSync(srcPath) && fs.existsSync(targetPath)) {
  const src = fs.readFileSync(srcPath, 'utf8');
  let target = fs.readFileSync(targetPath, 'utf8');

  for (const line of src.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      // Replace [SENSITIVE] for this key in target
      const regex = new RegExp(`^${key}="?\\[SENSITIVE\\]"?`, 'm');
      if (regex.test(target)) {
        target = target.replace(regex, `${key}=${val}`);
      }
    }
  }

  fs.writeFileSync(targetPath, target, 'utf8');
  console.log('✓ Successfully synced real secret values into .vercel/.env.preview.local');
}
