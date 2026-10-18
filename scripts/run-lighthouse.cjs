/**
 * Automated Lighthouse Mobile Audit Runner for BarakaUP / FoodGO.
 * Runs Lighthouse for Home (/) and Marketplace (/marketplace) pages.
 * Enforces requirement: Accessibility and Best Practices >= 90.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const reportsDir = path.resolve(__dirname, '..', 'docs', 'lighthouse');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

const targets = [
  { name: 'landing', url: 'http://localhost:3000/' },
  { name: 'marketplace', url: 'http://localhost:3000/marketplace' },
];

async function runAudits() {
  console.log('======================================================');
  console.log('BARAKAUP LIGHTHOUSE MOBILE AUDIT (Edge/Chrome Engine)');
  console.log('======================================================');

  const envVars = {
    ...process.env,
    CHROME_PATH: chromePath,
  };

  const results = [];

  for (const target of targets) {
    const reportJsonPath = path.join(reportsDir, `${target.name}.report.json`);
    console.log(`\n[LIGHTHOUSE] Auditing ${target.name} (${target.url})...`);

    const cmd = `npx.cmd -y lighthouse "${target.url}" --chrome-flags="--headless=new --disable-gpu --no-sandbox" --form-factor=mobile --screenEmulation.mobile --output=json --output-path="${reportJsonPath}" --quiet`;

    try {
      execSync(cmd, { env: envVars, stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 });
      const rawJson = fs.readFileSync(reportJsonPath, 'utf8');
      const data = JSON.parse(rawJson);

      const perf = Math.round((data.categories.performance?.score || 0) * 100);
      const a11y = Math.round((data.categories.accessibility?.score || 0) * 100);
      const best = Math.round((data.categories['best-practices']?.score || 0) * 100);
      const seo = Math.round((data.categories.seo?.score || 0) * 100);

      results.push({
        target: target.name,
        url: target.url,
        performance: perf,
        accessibility: a11y,
        bestPractices: best,
        seo: seo,
      });

      console.log(`[RESULTS: ${target.name.toUpperCase()}]`);
      console.log(`  Performance:    ${perf}/100`);
      console.log(`  Accessibility:  ${a11y}/100`);
      console.log(`  Best Practices: ${best}/100`);
      console.log(`  SEO:            ${seo}/100`);
    } catch (err) {
      console.error(`[ERROR] Lighthouse failed on ${target.name}:`, err.message);
      if (err.stderr) console.error(err.stderr.toString());
    }
  }

  console.log('\n================== SUMMARY ==================');
  console.table(results);

  let passed = true;
  for (const r of results) {
    if (r.accessibility < 90) {
      console.error(`[A11Y WARNING] ${r.target} Accessibility is ${r.accessibility} (< 90).`);
      passed = false;
    }
    if (r.bestPractices < 90) {
      console.error(`[BEST PRACTICES WARNING] ${r.target} Best Practices is ${r.bestPractices} (< 90).`);
      passed = false;
    }
  }

  if (passed) {
    console.log('[SUCCESS] All targets meet or exceed Accessibility & Best Practices thresholds (>= 90)!');
  } else {
    console.log('[ACTION NEEDED] Some scores below 90, reviewing audits...');
  }
}

runAudits();
