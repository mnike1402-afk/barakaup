const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const target = path.resolve(__dirname, '../docs/screenshots/admin_heatmap.png');
const artifactTarget = path.join('C:\\Users\\Kiot\\.gemini\\antigravity-ide\\brain\\b767bbc2-0e4b-4166-90be-dec68999c6f5', 'admin_heatmap.png');
const tempProfile = path.join(os.tmpdir(), `edge_admin_${Date.now()}`);

const cmd = `"${EDGE_PATH}" --headless=new --disable-gpu --user-data-dir="${tempProfile}" --virtual-time-budget=1500 --window-size=1280,950 --screenshot="${target}" "http://localhost:3000/admin?tab=heatmap"`;

try {
  execSync(cmd, { stdio: 'inherit', timeout: 15000 });
  const size = fs.statSync(target).size;
  console.log('Successfully captured admin_heatmap.png:', size, 'bytes');
  try {
    fs.copyFileSync(target, artifactTarget);
  } catch {}
} catch (e) {
  console.error('Failed to capture admin heatmap:', e.message);
} finally {
  try {
    fs.rmSync(tempProfile, { recursive: true, force: true });
  } catch {}
}
