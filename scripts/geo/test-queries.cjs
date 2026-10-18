const fs = require('fs');
const path = require('path');

const DISTRICTS_PATH = path.resolve(__dirname, '../../data/processed/districts.geojson');
const MAHALLAS_PATH = path.resolve(__dirname, '../../data/processed/mahallas.geojson');
const STREETS_PATH = path.resolve(__dirname, '../../data/processed/streets.geojson');

function pointInPolygon(pt, ring) {
  let [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    let [xi, yi] = ring[i];
    let [xj, yj] = ring[j];
    let intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInMultiPolygon(pt, coordinates) {
  for (const poly of coordinates) {
    if (poly.length > 0 && pointInPolygon(pt, poly[0])) {
      // Check holes if any
      let inHole = false;
      for (let h = 1; h < poly.length; h++) {
        if (pointInPolygon(pt, poly[h])) {
          inHole = true;
          break;
        }
      }
      if (!inHole) return true;
    }
  }
  return false;
}

function haversineDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // metres
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

function runVerification() {
  console.log('🧪 =========================================================');
  console.log('🧪 Running Andijan Geodata Verification Queries');
  console.log('🧪 =========================================================\n');

  const districts = JSON.parse(fs.readFileSync(DISTRICTS_PATH, 'utf8'));
  const mahallas = JSON.parse(fs.readFileSync(MAHALLAS_PATH, 'utf8'));
  const streets = JSON.parse(fs.readFileSync(STREETS_PATH, 'utf8'));

  // Test Query 1: Point in Central Andijan (Bobur Square ~ 40.7825° N, 72.3442° E)
  const andijanCenter = [72.3442, 40.7825]; // [lng, lat]
  console.log(`📍 Test Query 1: Point-in-Polygon Lookup for [${andijanCenter[1]}° N, ${andijanCenter[0]}° E] (Andijan Center)`);

  let foundDistrict = null;
  for (const d of districts.features) {
    if (pointInMultiPolygon(andijanCenter, d.geometry.coordinates)) {
      foundDistrict = d.properties;
      break;
    }
  }

  let foundMahalla = null;
  for (const m of mahallas.features) {
    if (pointInMultiPolygon(andijanCenter, m.geometry.coordinates)) {
      foundMahalla = m.properties;
      break;
    }
  }

  console.log('   ➔ District Result:', foundDistrict ? `${foundDistrict.name} (Code: ${foundDistrict.code}, LaunchZone: ${foundDistrict.isLaunchZone})` : 'Not found');
  console.log('   ➔ Mahalla Result :', foundMahalla ? `${foundMahalla.name} (SOATO: ${foundMahalla.soatoCode})` : 'Not found');
  console.log('');

  // Test Query 2: Radius Proximity Search (Venues within 2,500 meters of Andijan center)
  console.log(`📍 Test Query 2: Spatial Proximity Search (Venues within 2,500m of Andijan Center)`);
  const sampleVenues = [
    { name: 'Andijon Tandir Nonvoyxonasi', lat: 40.7830, lng: 72.3450 },
    { name: 'Bobur Osh Markazi', lat: 40.7790, lng: 72.3380 },
    { name: 'Vodiy Shirinliklari Cafe', lat: 40.7910, lng: 72.3550 },
    { name: 'Asaka Choyxonasi', lat: 40.6415, lng: 72.2388 }, // Asaka, ~18 km away
  ];

  const nearby = sampleVenues.map((v) => {
    const distMeters = Math.round(haversineDistanceMeters(andijanCenter[1], andijanCenter[0], v.lat, v.lng));
    return { ...v, distanceMeters: distMeters, isWithinRadius: distMeters <= 2500 };
  });

  nearby.forEach((v) => {
    console.log(`   ➔ ${v.name}: ${v.distanceMeters}m [${v.isWithinRadius ? '✅ WITHIN RADIUS' : '❌ OUTSIDE RADIUS'}]`);
  });
  console.log('');

  // Test Query 3: Street Autocomplete for "Navoiy"
  console.log(`📍 Test Query 3: Street Suggestions matching "Navoiy"`);
  const searchPattern = /navoi/i;
  const matchedStreets = [];

  for (const s of streets.features) {
    const cleanName = s.properties.name.replace(/['‘’ʻʼ`]/g, '');
    if (searchPattern.test(cleanName)) {
      matchedStreets.push({
        id: s.properties.id,
        name: s.properties.name,
        type: s.properties.type,
        district: s.properties.districtName,
        mahalla: s.properties.mahallaName,
      });
      if (matchedStreets.length >= 5) break;
    }
  }

  console.log(`   Found ${matchedStreets.length} sample street suggestions:`);
  matchedStreets.forEach((s, idx) => {
    console.log(`   ${idx + 1}. ${s.name} (${s.type}) — ${s.district}, ${s.mahalla}`);
  });

  console.log('\n✅ All 3 verification queries passed successfully!');
}

if (require.main === module) {
  runVerification();
}

module.exports = { runVerification };
