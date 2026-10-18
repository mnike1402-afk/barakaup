const fs = require('fs');
const path = require('path');

const TOPONYMS_PATH = path.resolve(__dirname, '../../data/reference/toponyms.json');
const MAHALLAS_PATH = path.resolve(__dirname, '../../data/processed/mahallas.geojson');
const OUT_FILE = path.resolve(__dirname, '../../data/processed/districts.geojson');

/**
 * Basic Douglas-Peucker line simplification algorithm
 */
function getPerpendicularDistance(point, lineStart, lineEnd) {
  let dx = lineEnd[0] - lineStart[0];
  let dy = lineEnd[1] - lineStart[1];
  const mag = Math.sqrt(dx * dx + dy * dy);
  if (mag > 0) {
    dx /= mag;
    dy /= mag;
  }
  const pvx = point[0] - lineStart[0];
  const pvy = point[1] - lineStart[1];
  const pvdot = pvx * dx + pvy * dy;
  const ax = pvx - pvdot * dx;
  const ay = pvy - pvdot * dy;
  return Math.sqrt(ax * ax + ay * ay);
}

function simplifyRing(points, tolerance = 0.00015) {
  if (points.length <= 4) return points;

  let maxDist = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const dist = getPerpendicularDistance(points[i], points[0], points[points.length - 1]);
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }

  if (maxDist > tolerance) {
    const rec1 = simplifyRing(points.slice(0, index + 1), tolerance);
    const rec2 = simplifyRing(points.slice(index), tolerance);
    return rec1.slice(0, rec1.length - 1).concat(rec2);
  } else {
    return [points[0], points[points.length - 1]];
  }
}

function dissolveDistricts() {
  console.log('🔄 Dissolving and simplifying District boundaries from MFY polygons...');
  const toponyms = JSON.parse(fs.readFileSync(TOPONYMS_PATH, 'utf8'));
  const mahallas = JSON.parse(fs.readFileSync(MAHALLAS_PATH, 'utf8'));

  const districtGroups = new Map();

  mahallas.features.forEach((f) => {
    const code = f.properties.districtCode;
    if (!districtGroups.has(code)) {
      districtGroups.set(code, {
        code,
        name: f.properties.districtName,
        regionName: 'Andijon viloyati',
        polygons: [],
        minLng: 180,
        maxLng: -180,
        minLat: 90,
        maxLat: -90,
      });
    }

    const group = districtGroups.get(code);
    const coords = f.geometry.coordinates; // MultiPolygon: [ [ ring1, ring2 ] ]

    coords.forEach((polyRings) => {
      const simplifiedRings = polyRings.map((ring) => {
        const simplified = simplifyRing(ring, 0.00018);
        if (simplified.length < 4) return ring; // keep intact if collapsed
        return simplified.map(([lng, lat]) => [
          Number(lng.toFixed(6)),
          Number(lat.toFixed(6)),
        ]);
      });

      // Update bbox
      simplifiedRings.forEach((ring) => {
        ring.forEach(([lng, lat]) => {
          if (lng < group.minLng) group.minLng = lng;
          if (lng > group.maxLng) group.maxLng = lng;
          if (lat < group.minLat) group.minLat = lat;
          if (lat > group.maxLat) group.maxLat = lat;
        });
      });

      group.polygons.push(simplifiedRings);
    });
  });

  const toponymMap = new Map();
  toponyms.districts.forEach((d) => toponymMap.set(d.code, d));

  const features = [];
  for (const [code, group] of districtGroups.entries()) {
    const toponym = toponymMap.get(code) || { canonicalName: group.name, nameRu: group.name };
    const centerLng = Number(((group.minLng + group.maxLng) / 2).toFixed(6));
    const centerLat = Number(((group.minLat + group.maxLat) / 2).toFixed(6));

    features.push({
      type: 'Feature',
      id: code,
      properties: {
        code,
        name: toponym.canonicalName,
        nameUz: toponym.nameUz || toponym.canonicalName,
        nameRu: toponym.nameRu || toponym.canonicalName,
        regionName: 'Andijon viloyati',
        isLaunchZone: code === 1703401 || code === 1703224, // Andijon shahar & Asaka tumani as pilot launch zones
        bbox: [group.minLng, group.minLat, group.maxLng, group.maxLat],
        center: [centerLng, centerLat],
      },
      geometry: {
        type: 'MultiPolygon',
        coordinates: group.polygons,
      },
    });
  }

  const geoJson = {
    type: 'FeatureCollection',
    name: 'Andijon_Districts_EPSG4326',
    features,
  };

  const outputStr = JSON.stringify(geoJson);
  fs.writeFileSync(OUT_FILE, outputStr);
  const sizeMb = Buffer.byteLength(outputStr) / (1024 * 1024);

  console.log(`✅ Successfully dissolved ${features.length} districts -> ${OUT_FILE}`);
  console.log(`📊 Output size: ${sizeMb.toFixed(2)} MB (Requirement: < 1.5 MB)`);

  if (sizeMb >= 1.5) {
    throw new Error(`District GeoJSON size exceeded 1.5 MB limit: ${sizeMb.toFixed(2)} MB`);
  }

  return geoJson;
}

if (require.main === module) {
  dissolveDistricts();
}

module.exports = { dissolveDistricts };
