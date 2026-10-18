const fs = require('fs');
const path = require('path');
const { normalizeText, mercatorToWgs84 } = require('./normalize-toponyms.cjs');

const TOPONYMS_PATH = path.resolve(__dirname, '../../data/reference/toponyms.json');
const RAW_MFY_PATH = path.resolve(__dirname, '../../data/raw/JSON_MFY_CHEGARA.json');
const OUT_DIR = path.resolve(__dirname, '../../data/processed');
const OUT_FILE = path.join(OUT_DIR, 'mahallas.geojson');

function calculatePolygonCentroid(coordinates) {
  let totalArea = 0;
  let cx = 0;
  let cy = 0;

  // Approximate using vertices mean if small or first ring
  const ring = coordinates[0];
  if (!ring || ring.length === 0) return [0, 0];

  let sumLng = 0;
  let sumLat = 0;
  for (let i = 0; i < ring.length; i++) {
    sumLng += ring[i][0];
    sumLat += ring[i][1];
  }
  return [Number((sumLng / ring.length).toFixed(7)), Number((sumLat / ring.length).toFixed(7))];
}

function processMfy() {
  console.log('🔄 Processing MFY (Mahallas) GeoJSON...');
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  const toponyms = JSON.parse(fs.readFileSync(TOPONYMS_PATH, 'utf8'));
  const rawData = JSON.parse(fs.readFileSync(RAW_MFY_PATH, 'utf8'));

  const districtMap = new Map();
  toponyms.districts.forEach((d) => districtMap.set(d.code, d.canonicalName));

  const features = [];
  let nullIdRestoredCount = 0;

  rawData.features.forEach((f, idx) => {
    const a = f.attributes;
    const districtCode = a.code;
    const canonicalDistrictName = districtMap.get(districtCode) || normalizeText(a.district);

    // Restore missing SOATO IDs
    let soatoCode = a.mahalla_id ? String(a.mahalla_id) : null;
    let mahallaName = normalizeText(a.mahalla_nomi);

    if (!soatoCode) {
      if (districtCode === 1703230 && mahallaName.includes('Baxor')) {
        soatoCode = '1703230076';
        nullIdRestoredCount++;
      } else if (districtCode === 1703203 && mahallaName.includes('rikzor 2')) {
        soatoCode = '1703203079';
        nullIdRestoredCount++;
      } else {
        soatoCode = `${districtCode}${String(idx).padStart(3, '0')}`;
      }
    }

    // Convert rings from EPSG:3857 to EPSG:4326
    const convertedRings = (f.geometry.rings || []).map((ring) =>
      ring.map(([x, y]) => mercatorToWgs84(x, y))
    );

    // Ensure rings are closed
    convertedRings.forEach((ring) => {
      if (ring.length > 0) {
        const first = ring[0];
        const last = ring[ring.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
          ring.push([first[0], first[1]]);
        }
      }
    });

    const [centerLng, centerLat] = calculatePolygonCentroid(convertedRings);

    features.push({
      type: 'Feature',
      id: soatoCode,
      properties: {
        id: soatoCode,
        soatoCode,
        name: mahallaName,
        districtCode,
        districtName: canonicalDistrictName,
        regionName: 'Andijon viloyati',
        version: a.Yangi_tahrir || 'eski tahrir',
        areaM2: a.Shape_Area || null,
        lengthM: a.Shape_Length || null,
        centerLng,
        centerLat,
      },
      geometry: {
        type: 'MultiPolygon',
        coordinates: [convertedRings],
      },
    });
  });

  const geoJson = {
    type: 'FeatureCollection',
    name: 'Andijon_Mahallas_EPSG4326',
    crs: {
      type: 'name',
      properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' },
    },
    features,
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(geoJson));
  console.log(`✅ Successfully generated ${features.length} mahallas -> ${OUT_FILE}`);
  console.log(`ℹ️ Restored ${nullIdRestoredCount} missing SOATO mahalla IDs`);
  return geoJson;
}

if (require.main === module) {
  processMfy();
}

module.exports = { processMfy };
