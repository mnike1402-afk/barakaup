const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');
if (!fs.existsSync(envPath)) {
  console.log('No .env.local found');
  process.exit(0);
}

let content = fs.readFileSync(envPath, 'utf8');
if (!content.includes('DIRECT_URL=')) {
  const match = content.match(/DATABASE_URL_UNPOOLED="?([^"\r\n]+)"?/);
  if (match) {
    fs.appendFileSync(envPath, `\nDIRECT_URL="${match[1]}"\n`);
    console.log('Successfully mapped DIRECT_URL to DATABASE_URL_UNPOOLED in .env.local');
  } else {
    console.log('DATABASE_URL_UNPOOLED not found in .env.local');
  }
} else {
  console.log('DIRECT_URL is already present in .env.local');
}
