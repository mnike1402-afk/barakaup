const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');
let cronSecret = '';
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  const match = content.match(/CRON_SECRET="?([^"\r\n]+)"?/);
  if (match) cronSecret = match[1];
}

const BASE_URL = process.env.BASE_URL || 'https://barakaup.vercel.app';
console.log(`\n======================================================`);
console.log(`🚀 Starting Comprehensive Live Smoke Tests on ${BASE_URL}`);
console.log(`======================================================\n`);

let passedTests = 0;
let totalTests = 0;

async function runStep(name, fn) {
  totalTests++;
  console.log(`\n------------------------------------------------------`);
  console.log(`[TEST ${totalTests}] ${name}`);
  console.log(`------------------------------------------------------`);
  try {
    const res = await fn();
    console.log(`✅ PASSED: ${name}`);
    passedTests++;
    return res;
  } catch (err) {
    console.error(`❌ FAILED: ${name}`);
    console.error(err.message || err);
    throw err;
  }
}

async function fetchJson(url, options = {}) {
  const fullUrl = url.startsWith('http') ? url : `${BASE_URL}${url}`;
  console.log(`--> ${options.method || 'GET'} ${fullUrl}`);
  const res = await fetch(fullUrl, options);
  const text = await res.text();
  console.log(`<-- Status: ${res.status} ${res.statusText}`);
  let json = null;
  try {
    json = JSON.parse(text);
    console.log(`<-- Body:`, JSON.stringify(json, null, 2).slice(0, 500));
  } catch {
    console.log(`<-- Body (raw):`, text.slice(0, 300));
  }
  return { status: res.status, headers: res.headers, json, text };
}

async function main() {
  let authCookie = '';
  let customerUser = null;
  let activeListingId = null;

  // 1. Health check
  await runStep('GET /api/health (Database, Migrations, Rate Limit Mode)', async () => {
    const res = await fetchJson('/api/health');
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (res.json.status !== 'ok') throw new Error('Health status is not ok');
    if (res.json.database.status !== 'connected') throw new Error('Database is not connected');
    if (res.json.database.migrations.appliedCount < 1) throw new Error('No migrations applied');
    console.log(`Database connected: latency ${res.json.database.latencyMs}ms, rateLimit: ${res.json.rateLimit}`);
    console.log(`Latest migration: ${res.json.database.migrations.latest}`);
    return res.json;
  });

  // 2. Main landing page
  await runStep('GET / (Landing Page HTML & Meta)', async () => {
    const res = await fetchJson('/');
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (!res.text.includes('FoodGO') && !res.text.includes('BarakaUP')) {
      throw new Error('Landing page missing branding');
    }
  });

  // 3. Marketplace feed
  await runStep('GET /marketplace (Listings Feed)', async () => {
    const res = await fetchJson('/marketplace');
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
  });

  // 4. Geo lookup inside Andijan
  await runStep('GET /api/geo/lookup (Point inside Andijan City)', async () => {
    const res = await fetchJson('/api/geo/lookup?lat=40.7821&lng=72.3442');
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    if (!res.json.found) throw new Error('Expected coordinates to be found in Andijan');
    console.log(`Resolved District: ${res.json.district?.name}, Mahalla: ${res.json.mahalla?.name}`);
  });

  // 5. Geo lookup outside Andijan (Tashkent)
  await runStep('GET /api/geo/lookup (Point outside Andijan Region)', async () => {
    const res = await fetchJson('/api/geo/lookup?lat=41.2995&lng=69.2401');
    if (res.status !== 200 && res.status !== 404) throw new Error(`Expected 200 or 404, got ${res.status}`);
    if (res.json.found === true) throw new Error('Point in Tashkent should not be in Andijan launch zone');
    console.log(`Correctly identified outside launch region: found = ${res.json.found}`);
  });

  // 6. Geo venues
  await runStep('GET /api/geo/venues (Active venues on map)', async () => {
    const res = await fetchJson('/api/geo/venues');
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const venues = res.json.venues || res.json;
    if (!Array.isArray(venues)) throw new Error('Expected array of venues');
    console.log(`Total active venues returned: ${venues.length}`);
    if (venues.length > 0) {
      console.log(`Sample venue: ${venues[0].businessName || venues[0].name} (${venues[0].latitude}, ${venues[0].longitude})`);
    }
  });

  // 7. Streets autocomplete
  await runStep('GET /api/geo/streets?q=Navoiy (Trigram autocomplete)', async () => {
    const res = await fetchJson('/api/geo/streets?q=Navoiy');
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const streets = res.json.streets || res.json;
    if (!Array.isArray(streets) || streets.length === 0) {
      throw new Error('Expected at least one street match for Navoiy');
    }
    console.log(`Found ${streets.length} matching streets for query "Navoiy"`);
    console.log(`Top match: ${streets[0].name} (${streets[0].districtName})`);
  });

  // 8. User Registration
  await runStep('POST /api/auth/register (New Customer Account)', async () => {
    const randomId = Math.random().toString(36).substring(2, 8);
    const email = `smoke_customer_${randomId}@barakaup.uz`;
    const res = await fetchJson('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password: 'Password123!',
        name: `Smoke Tester ${randomId}`,
        phone: '+998901234567',
        role: 'CUSTOMER',
      }),
    });
    if (res.status !== 200 && res.status !== 201) throw new Error(`Registration failed with status ${res.status}`);
    customerUser = res.json.user;
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      authCookie = setCookie.split(';')[0];
    }
    console.log(`Registered user: ${customerUser.email} (ID: ${customerUser.id})`);
  });

  // 9. Fetch active listings
  await runStep('GET /api/listings (Find active listing for orders)', async () => {
    const res = await fetchJson('/api/listings');
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const listings = res.json.listings || res.json;
    if (!Array.isArray(listings) || listings.length === 0) {
      throw new Error('No active listings found in database to place order against');
    }
    activeListingId = listings[0].id;
    console.log(`Found active listing: "${listings[0].title}" (ID: ${activeListingId}, Price: ${listings[0].discountPrice} UZS)`);
  });

  // 10. Place order with MOCK payment
  let mockOrderId = null;
  await runStep('POST /api/orders (Payment: MOCK)', async () => {
    const res = await fetchJson('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie,
      },
      body: JSON.stringify({
        items: [{ listingId: activeListingId, quantity: 1 }],
        paymentMethod: 'MOCK',
      }),
    });
    if (res.status !== 200 && res.status !== 201) {
      throw new Error(`Order placement failed with status ${res.status}: ${res.text}`);
    }
    const order = res.json.order || res.json;
    mockOrderId = order.id;
    console.log(`Order created: #${order.orderNumber} (Status: ${order.status}, Payment: ${order.paymentMethod})`);
    console.log(`Pickup Code: ${order.pickupCode || 'Generated on payment'}`);
  });

  // 11. Place order with CASH payment & QR/PIN issuance
  await runStep('POST /api/orders (Payment: CASH + QR/PIN verification)', async () => {
    const res = await fetchJson('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie,
      },
      body: JSON.stringify({
        items: [{ listingId: activeListingId, quantity: 1 }],
        paymentMethod: 'CASH',
      }),
    });
    if (res.status !== 200 && res.status !== 201) {
      throw new Error(`CASH order failed with status ${res.status}: ${res.text}`);
    }
    const order = res.json.order || res.json;
    const pin = order.pinCode || order.pickupPin;
    const qr = order.qrToken || order.pickupQrPayload;
    console.log(`CASH Order created: #${order.orderNumber} (Status: ${order.status})`);
    console.log(`Issued Pickup Code: ${order.pickupCode}`);
    console.log(`Issued Pickup PIN: ${pin}`);
    console.log(`QR Token present: ${Boolean(qr)}`);
    if (!order.pickupCode || !pin) {
      throw new Error('CASH order must immediately issue pickupCode and pinCode');
    }
  });

  // 12. Cron unauthorized test
  await runStep('POST /api/cron/release-holds (Without Secret -> 401 Unauthorized)', async () => {
    const res = await fetchJson('/api/cron/release-holds', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer wrong-secret' },
    });
    if (res.status !== 401) throw new Error(`Expected 401 Unauthorized, got ${res.status}`);
    console.log(`Correctly rejected unauthorized cron request with HTTP 401`);
  });

  // 13. Cron authorized test (release-holds)
  await runStep('POST /api/cron/release-holds (With Valid Secret -> 200 OK)', async () => {
    const res = await fetchJson('/api/cron/release-holds', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${cronSecret}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200 OK, got ${res.status}`);
    console.log(`Holds released count: ${res.json.releasedCount}`);
  });

  // 14. Cron authorized test (cleanup)
  await runStep('POST /api/cron/cleanup (Nightly Maintenance -> 200 OK)', async () => {
    const res = await fetchJson('/api/cron/cleanup', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${cronSecret}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200 OK, got ${res.status}`);
    console.log(`Cleanup summary: expiredHoldsReleased = ${res.json.summary?.expiredHoldsReleased}, listingsAutoClosed = ${res.json.summary?.listingsAutoClosed}, noShowOrdersMarked = ${res.json.summary?.noShowOrdersMarked}`);
  });

  // 15. Image upload
  await runStep('POST /api/upload (Vercel Blob Image Upload)', async () => {
    // 1x1 transparent PNG file bytes
    const png1x1Base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const pngBuffer = Buffer.from(png1x1Base64, 'base64');

    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const bodyParts = [
      `--${boundary}\r\n`,
      `Content-Disposition: form-data; name="file"; filename="test-image.png"\r\n`,
      `Content-Type: image/png\r\n\r\n`,
      pngBuffer,
      `\r\n--${boundary}--\r\n`,
    ];

    const body = Buffer.concat(bodyParts.map(p => (typeof p === 'string' ? Buffer.from(p) : p)));

    const res = await fetchJson('/api/upload', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        Cookie: authCookie,
      },
      body,
    });

    if (res.status !== 200) {
      throw new Error(`Upload failed with status ${res.status}: ${res.text}`);
    }
    console.log(`Image uploaded successfully! Public URL: ${res.json.url}`);
    if (!res.json.url) throw new Error('Missing image url in response');
  });

  console.log(`\n======================================================`);
  console.log(`🎉 ALL ${passedTests} / ${totalTests} LIVE SMOKE TESTS PASSED!`);
  console.log(`======================================================\n`);
}

main().catch(err => {
  console.error('\n❌ Smoke testing aborted due to error:', err);
  process.exit(1);
});
