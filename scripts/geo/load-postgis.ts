import fs from 'fs';
import path from 'path';
import { prisma } from '../../src/lib/prisma';
import { logger } from '../../src/lib/logger';

const DISTRICTS_PATH = path.resolve(__dirname, '../../data/processed/districts.geojson');
const MAHALLAS_PATH = path.resolve(__dirname, '../../data/processed/mahallas.geojson');
const STREETS_PATH = path.resolve(__dirname, '../../data/processed/streets.geojson');

export async function loadPostgis() {
  logger.info('Starting PostGIS Geodata Ingestion...');

  if (!fs.existsSync(DISTRICTS_PATH) || !fs.existsSync(MAHALLAS_PATH)) {
    throw new Error('Processed GeoJSON files not found. Run "npm run geo:pipeline" first.');
  }

  const districts = JSON.parse(fs.readFileSync(DISTRICTS_PATH, 'utf8'));
  const mahallas = JSON.parse(fs.readFileSync(MAHALLAS_PATH, 'utf8'));

  // 1. Ingest Districts
  logger.info(`Ingesting ${districts.features.length} districts into PostGIS...`);
  for (const f of districts.features) {
    const p = f.properties;
    const geomJson = JSON.stringify(f.geometry);

    await prisma.$executeRaw`
      INSERT INTO "District" ("code", "name", "regionName", "isLaunchZone", "geom")
      VALUES (
        ${p.code},
        ${p.name},
        ${p.regionName},
        ${p.isLaunchZone},
        ST_SetSRID(ST_GeomFromGeoJSON(${geomJson}), 4326)
      )
      ON CONFLICT ("code") DO UPDATE
      SET "name" = ${p.name},
          "isLaunchZone" = ${p.isLaunchZone},
          "geom" = ST_SetSRID(ST_GeomFromGeoJSON(${geomJson}), 4326);
    `;
  }
  logger.info('✅ Districts successfully ingested into PostGIS');

  // 2. Ingest Mahallas (in batches of 50)
  logger.info(`Ingesting ${mahallas.features.length} mahallas into PostGIS...`);
  for (const f of mahallas.features) {
    const p = f.properties;
    const geomJson = JSON.stringify(f.geometry);

    await prisma.$executeRaw`
      INSERT INTO "Mahalla" (
        "id", "soatoCode", "name", "districtName", "districtCode", "version",
        "centerLat", "centerLng", "areaM2", "geom"
      )
      VALUES (
        ${p.id},
        ${p.soatoCode},
        ${p.name},
        ${p.districtName},
        ${p.districtCode},
        ${p.version},
        ${p.centerLat},
        ${p.centerLng},
        ${p.areaM2},
        ST_SetSRID(ST_GeomFromGeoJSON(${geomJson}), 4326)
      )
      ON CONFLICT ("id") DO UPDATE
      SET "name" = ${p.name},
          "districtName" = ${p.districtName},
          "centerLat" = ${p.centerLat},
          "centerLng" = ${p.centerLng},
          "areaM2" = ${p.areaM2},
          "geom" = ST_SetSRID(ST_GeomFromGeoJSON(${geomJson}), 4326);
    `;
  }
  logger.info('✅ Mahallas successfully ingested into PostGIS');

  // 3. Ingest Streets if present (sampling/full)
  if (fs.existsSync(STREETS_PATH)) {
    const streets = JSON.parse(fs.readFileSync(STREETS_PATH, 'utf8'));
    logger.info(`Ingesting streets (batch count: ${streets.features.length}) into PostGIS...`);
    
    // Batch processing to maximize throughput
    const batchSize = 100;
    for (let i = 0; i < streets.features.length; i += batchSize) {
      const batch = streets.features.slice(i, i + batchSize);
      for (const f of batch) {
        const p = f.properties;
        const geomJson = JSON.stringify(f.geometry);
        await prisma.$executeRaw`
          INSERT INTO "Street" ("id", "kochaId", "name", "type", "mahallaSoato", "districtName", "geom")
          VALUES (
            ${p.id},
            ${p.kochaId},
            ${p.name},
            ${p.type},
            ${p.mahallaSoato},
            ${p.districtName},
            ST_SetSRID(ST_GeomFromGeoJSON(${geomJson}), 4326)
          )
          ON CONFLICT ("id") DO NOTHING;
        `;
      }
    }
    logger.info('✅ Streets successfully ingested into PostGIS');
  }
}

if (require.main === module) {
  loadPostgis()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error('Failed to load geodata into PostGIS', err);
      process.exit(1);
    });
}
