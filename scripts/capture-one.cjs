const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const targetPath = 'C:\\Users\\Kiot\\.gemini\\antigravity-ide\\brain\\b767bbc2-0e4b-4166-90be-dec68999c6f5\\mobile_marketplace.png';
const tempProfile = path.join(os.tmpdir(), `edge_prof_m_mp_${Date.now()}`);

const cmd = `"${EDGE_PATH}" --headless=new --disable-gpu --user-data-dir="${tempProfile}" --virtual-time-budget=2000 --user-agent="Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1" --window-size=375,812 --screenshot="${targetPath}" "http://localhost:3000/marketplace"`;

try {
  execSync(cmd, { stdio: 'inherit', timeout: 25000 });
  console.log('Done mobile_marketplace:', fs.statSync(targetPath).size, 'bytes');
} catch (e) {
  console.error('Error:', e.message);
} finally {
  try { fs.rmSync(tempProfile, { recursive: true, force: true }); } catch {}
}
