const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACT_DIR = 'C:\\Users\\Kiot\\.gemini\\antigravity-ide\\brain\\b767bbc2-0e4b-4166-90be-dec68999c6f5';
const DOCS_DIR = path.join(__dirname, '..', 'docs', 'screenshots');

const BASE_URL = 'https://barakaup.vercel.app';
const LISTING_ID = 'cmvelzzwu000fdac4q0mqsw1k';
const ORDER_ID = 'cmvem6hj1000rl307zjgk2e6g';

const screens = [
  // Desktop
  { name: 'desktop_marketplace.png', url: `${BASE_URL}/marketplace`, width: 1280, height: 800 },
  { name: 'desktop_listing_detail.png', url: `${BASE_URL}/listing/${LISTING_ID}`, width: 1280, height: 800 },
  { name: 'desktop_checkout.png', url: `${BASE_URL}/checkout`, width: 1280, height: 800 },
  { name: 'desktop_order_qr_pin.png', url: `${BASE_URL}/orders/${ORDER_ID}`, width: 1280, height: 800 },
  { name: 'desktop_seller_dashboard.png', url: `${BASE_URL}/seller`, width: 1280, height: 800 },
  { name: 'map_clusters.png', url: `${BASE_URL}/map`, width: 1280, height: 800 },
  { name: 'admin_heatmap.png', url: `${BASE_URL}/admin?tab=heatmap`, width: 1280, height: 800 },

  // Mobile
  { name: 'mobile_marketplace.png', url: `${BASE_URL}/marketplace`, width: 375, height: 812, mobile: true },
  { name: 'mobile_listing_detail.png', url: `${BASE_URL}/listing/${LISTING_ID}`, width: 375, height: 812, mobile: true },
  { name: 'mobile_checkout.png', url: `${BASE_URL}/checkout`, width: 375, height: 812, mobile: true },
  { name: 'mobile_order_qr_pin.png', url: `${BASE_URL}/orders/${ORDER_ID}`, width: 375, height: 812, mobile: true },
  { name: 'mobile_seller_dashboard.png', url: `${BASE_URL}/seller`, width: 375, height: 812, mobile: true },
];

console.log(`📸 Capturing ${screens.length} live UI verification screenshots from ${BASE_URL}...`);

for (const screen of screens) {
  const artifactPath = path.join(ARTIFACT_DIR, screen.name);
  const docsPath = path.join(DOCS_DIR, screen.name);
  const tempProfile = path.join(os.tmpdir(), `edge_prof_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);

  const userAgentFlag = screen.mobile
    ? '--user-agent="Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1"'
    : '';

  const cmd = `"${EDGE_PATH}" --headless=new --disable-gpu --user-data-dir="${tempProfile}" --virtual-time-budget=3000 ${userAgentFlag} --window-size=${screen.width},${screen.height} --screenshot="${artifactPath}" "${screen.url}"`;

  try {
    execSync(cmd, { stdio: 'ignore', timeout: 20000 });
    if (fs.existsSync(artifactPath)) {
      // Copy to docs/screenshots
      fs.copyFileSync(artifactPath, docsPath);
      const stats = fs.statSync(artifactPath);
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

console.log('🎉 Live screenshot capture sequence complete.');
