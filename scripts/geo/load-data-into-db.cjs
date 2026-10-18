const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const client = new Client({
  connectionString: 'postgresql://postgres:postgrespassword@localhost:5432/barakaup',
});

const DISTRICTS_PATH = path.resolve(__dirname, '../../data/processed/districts.geojson');
const MAHALLAS_PATH = path.resolve(__dirname, '../../data/processed/mahallas.geojson');
const STREETS_PATH = path.resolve(__dirname, '../../data/processed/streets.geojson');

async function run() {
  await client.connect();
  console.log('Connected to PostgreSQL barakaup database.');

  // Ensure extensions
  await client.query('CREATE EXTENSION IF NOT EXISTS postgis;');
  await client.query('CREATE EXTENSION IF NOT EXISTS pg_trgm;');

  console.log('--- Loading Districts ---');
  const districts = JSON.parse(fs.readFileSync(DISTRICTS_PATH, 'utf8'));
  for (const f of districts.features) {
    const p = f.properties;
    const geomStr = JSON.stringify(f.geometry);
    await client.query(
      `INSERT INTO "District" (code, name, "regionName", "isLaunchZone", geom, "createdAt")
       VALUES ($1, $2, $3, $4, ST_SetSRID(ST_GeomFromGeoJSON($5), 4326), NOW())
       ON CONFLICT (code) DO UPDATE
       SET name = EXCLUDED.name, geom = EXCLUDED.geom;`,
      [p.code, p.name, p.regionName || 'Andijon viloyati', p.isLaunchZone ?? true, geomStr]
    );
  }
  const districtCountRes = await client.query('SELECT count(*) FROM "District";');
  console.log(`✅ Loaded ${districtCountRes.rows[0].count} districts.`);

  console.log('--- Loading Mahallas ---');
  const mahallas = JSON.parse(fs.readFileSync(MAHALLAS_PATH, 'utf8'));
  for (const f of mahallas.features) {
    const p = f.properties;
    const geomStr = JSON.stringify(f.geometry);
    await client.query(
      `INSERT INTO "Mahalla" (id, "soatoCode", name, "districtName", "districtCode", version, "centerLat", "centerLng", "areaM2", geom, "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, ST_SetSRID(ST_GeomFromGeoJSON($10), 4326), NOW())
       ON CONFLICT (id) DO UPDATE
       SET name = EXCLUDED.name, geom = EXCLUDED.geom;`,
      [
        p.id,
        p.soatoCode,
        p.name,
        p.districtName,
        p.districtCode,
        p.version || '2023',
        p.centerLat,
        p.centerLng,
        p.areaM2 || null,
        geomStr,
      ]
    );
  }
  const mahallaCountRes = await client.query('SELECT count(*) FROM "Mahalla";');
  console.log(`✅ Loaded ${mahallaCountRes.rows[0].count} mahallas.`);

  console.log('--- Loading Streets (in batches) ---');
  const streets = JSON.parse(fs.readFileSync(STREETS_PATH, 'utf8'));
  console.log(`Found ${streets.features.length} streets in GeoJSON.`);

  // Clear existing streets for idempotency
  await client.query('DELETE FROM "Street";');

  const batchSize = 500;
  for (let i = 0; i < streets.features.length; i += batchSize) {
    const batch = streets.features.slice(i, i + batchSize);
    const valueClauses = [];
    const params = [];
    let paramIdx = 1;

    batch.forEach((f, subIdx) => {
      const p = f.properties;
      const geomStr = JSON.stringify(f.geometry);
      const uniqueId = `st_${i + subIdx + 1}`;
      valueClauses.push(
        `($${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, ST_SetSRID(ST_GeomFromGeoJSON($${paramIdx++}), 4326), NOW())`
      );
      params.push(uniqueId, p.kochaId || null, p.name, p.type, p.mahallaSoato, p.districtName, geomStr);
    });

    const query = `
      INSERT INTO "Street" (id, "kochaId", name, type, "mahallaSoato", "districtName", geom, "createdAt")
      VALUES ${valueClauses.join(', ')}
      ON CONFLICT (id) DO NOTHING;
    `;
    await client.query(query, params);
    if ((i + batchSize) % 5000 === 0 || i + batchSize >= streets.features.length) {
      console.log(`... inserted ${Math.min(i + batchSize, streets.features.length)} / ${streets.features.length} streets`);
    }
  }

  const streetCountRes = await client.query('SELECT count(*) FROM "Street";');
  console.log(`✅ Loaded ${streetCountRes.rows[0].count} streets.`);

  console.log('--- Creating Spatial and Autocomplete Indexes ---');
  await client.query('CREATE INDEX IF NOT EXISTS idx_district_geom ON "District" USING gist (geom);');
  await client.query('CREATE INDEX IF NOT EXISTS idx_mahalla_geom ON "Mahalla" USING gist (geom);');
  await client.query('CREATE INDEX IF NOT EXISTS idx_street_geom ON "Street" USING gist (geom);');
  await client.query('CREATE INDEX IF NOT EXISTS idx_street_name_trgm ON "Street" USING gin (name gin_trgm_ops);');
  console.log('✅ GIST spatial and pg_trgm indices created.');

  await client.end();
  console.log('🎉 Geodata ingestion into PostGIS complete!');
}

run().catch((e) => {
  console.error('Fatal load error:', e);
  process.exit(1);
});
