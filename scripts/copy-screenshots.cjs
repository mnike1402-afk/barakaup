const fs = require('fs');
const path = require('path');

const srcDir = 'C:\\Users\\Kiot\\.gemini\\antigravity-ide\\brain\\b767bbc2-0e4b-4166-90be-dec68999c6f5';
const destDir = path.resolve(__dirname, '../docs/screenshots');

if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

const filesToCopy = [
  'desktop_landing.png',
  'mobile_landing.png',
  'desktop_marketplace.png',
  'mobile_marketplace.png',
  'desktop_listing_detail.png',
  'mobile_listing_detail.png',
  'desktop_checkout.png',
  'mobile_checkout.png',
  'desktop_order_qr_pin.png',
  'mobile_order_qr_pin.png',
  'desktop_seller_dashboard.png',
  'mobile_seller_dashboard.png',
  'state_skeleton.png',
  'state_empty.png',
  'state_error.png',
  'state_offline.png',
  'map_clusters.png',
  'map_location_picker.png',
  'admin_heatmap.png',
];

console.log('Copying screenshots to ' + destDir);
for (const file of filesToCopy) {
  const src = path.join(srcDir, file);
  const dest = path.join(destDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    const stat = fs.statSync(dest);
    console.log(`✅ ${file} (${(stat.size / 1024).toFixed(1)} KB)`);
  } else {
    console.error(`❌ Missing: ${file}`);
  }
}
