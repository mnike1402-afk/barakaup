const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACT_DIR = 'C:\\Users\\Kiot\\.gemini\\antigravity-ide\\brain\\b767bbc2-0e4b-4166-90be-dec68999c6f5';

const screens = [
  // Desktop
  { name: 'desktop_landing.png', url: 'http://localhost:3000/', width: 1280, height: 800 },
  { name: 'desktop_marketplace.png', url: 'http://localhost:3000/marketplace', width: 1280, height: 800 },
  { name: 'desktop_listing_detail.png', url: 'http://localhost:3000/listing/listing-andijan-1', width: 1280, height: 800 },
  { name: 'desktop_checkout.png', url: 'http://localhost:3000/checkout', width: 1280, height: 800 },
  { name: 'desktop_seller_dashboard.png', url: 'http://localhost:3000/seller', width: 1280, height: 800 },

  // Mobile
  { name: 'mobile_landing.png', url: 'http://localhost:3000/', width: 375, height: 812, mobile: true },
  { name: 'mobile_marketplace.png', url: 'http://localhost:3000/marketplace', width: 375, height: 812, mobile: true },
  { name: 'mobile_listing_detail.png', url: 'http://localhost:3000/listing/listing-andijan-1', width: 375, height: 812, mobile: true },
  { name: 'mobile_checkout.png', url: 'http://localhost:3000/checkout', width: 375, height: 812, mobile: true },
  { name: 'mobile_seller_dashboard.png', url: 'http://localhost:3000/seller', width: 375, height: 812, mobile: true },

  // States
  { name: 'state_empty.png', url: 'http://localhost:3000/marketplace?q=xyznonexistent', width: 1280, height: 800 },
  { name: 'state_error.png', url: 'http://localhost:3000/listing/invalid-id', width: 1280, height: 800 },
  { name: 'state_skeleton.png', url: 'http://localhost:3000/marketplace?skeleton=1', width: 1280, height: 800 },

  // Epic 2: Maps
  { name: 'map_clusters.png', url: 'http://localhost:3000/map', width: 1280, height: 800 },
  { name: 'map_location_picker.png', url: 'http://localhost:3000/register?role=seller', width: 1280, height: 950 },
  { name: 'admin_heatmap.png', url: 'http://localhost:3000/admin?tab=heatmap', width: 1280, height: 800 },
];

console.log(`📸 Capturing ${screens.length} UI verification screenshots...`);

for (const screen of screens) {
  const targetPath = path.join(ARTIFACT_DIR, screen.name);
  const tempProfile = path.join(os.tmpdir(), `edge_prof_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);

  const userAgentFlag = screen.mobile
    ? '--user-agent="Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1"'
    : '';

  const cmd = `"${EDGE_PATH}" --headless=new --disable-gpu --user-data-dir="${tempProfile}" --virtual-time-budget=2000 ${userAgentFlag} --window-size=${screen.width},${screen.height} --screenshot="${targetPath}" "${screen.url}"`;

  try {
    execSync(cmd, { stdio: 'ignore', timeout: 15000 });
    if (fs.existsSync(targetPath)) {
      const stats = fs.statSync(targetPath);
      console.log(`✅ [${screen.name}] (${(stats.size / 1024).toFixed(1)} KB) - ${screen.url}`);
    } else {
      console.log(`⚠️ [${screen.name}] File not created.`);
    }
  } catch (err) {
    console.error(`❌ Error capturing ${screen.name}:`, err.message);
  } finally {
    try {
      fs.rmSync(tempProfile, { recursive: true, force: true });
    } catch {}
  }
}

console.log('🎉 Screenshot capture sequence complete.');
