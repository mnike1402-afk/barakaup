const fs = require('fs');
const path = require('path');
const { normalizeText } = require('./normalize-toponyms.cjs');

const TOPONYMS_PATH = path.resolve(__dirname, '../../data/reference/toponyms.json');
const RAW_STREETS_PATH = path.resolve(__dirname, '../../data/raw/JSON_KOCHALAR.json');
const OUT_DIR = path.resolve(__dirname, '../../data/processed');
const OUT_FILE = path.join(OUT_DIR, 'streets.geojson');

function processStreets() {
  console.log('🔄 Processing Streets GeoJSON...');
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  const toponyms = JSON.parse(fs.readFileSync(TOPONYMS_PATH, 'utf8'));
  const rawData = JSON.parse(fs.readFileSync(RAW_STREETS_PATH, 'utf8'));

  const districtMap = new Map();
  toponyms.districts.forEach((d) => districtMap.set(d.code, d.canonicalName));

  const features = [];
  let nullKochaIdCount = 0;

  rawData.features.forEach((f, idx) => {
    const a = f.attributes;
    const districtCode = a.Tuman_shahar_soato_kodi;
    const districtName = districtMap.get(districtCode) || normalizeText(a.Tuman_shahar__nomi);

    let kochaId = a.Kocha_ID;
    if (!kochaId) {
      nullKochaIdCount++;
      // Synthetic deterministic ID for Qo'rg'ontepa streets without Kocha_ID
      kochaId = 900000 + nullKochaIdCount;
    }

    const streetName = normalizeText(a.Kocha_nomi);
    const streetType = normalizeText(a.Kocha_turi || "Ko'cha");
    const mahallaSoato = String(a.Mahalla_soato_kodi_1 || '');

    features.push({
      type: 'Feature',
      id: String(kochaId),
      properties: {
        id: String(kochaId),
        kochaId,
        name: streetName,
        type: streetType,
        districtCode,
        districtName,
        mahallaSoato,
        mahallaName: normalizeText(a.Boshlangich_mahalla_nomi),
        lengthM: a.SHAPE_Length,
      },
      geometry: {
        type: 'MultiLineString',
        coordinates: f.geometry.paths || [],
      },
    });
  });

  const geoJson = {
    type: 'FeatureCollection',
    name: 'Andijon_Streets_EPSG4326',
    crs: {
      type: 'name',
      properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' },
    },
    features,
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(geoJson));
  console.log(`✅ Successfully generated ${features.length} streets -> ${OUT_FILE}`);
  console.log(`ℹ️ Generated fallback IDs for ${nullKochaIdCount} streets without Kocha_ID`);
  return geoJson;
}

if (require.main === module) {
  processStreets();
}

module.exports = { processStreets };
