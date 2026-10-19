const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const connectionString =
  process.env.DIRECT_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgrespassword@localhost:5432/barakaup';

const client = new Client({
  connectionString,
  ssl: connectionString.includes('neon.tech') || connectionString.includes('sslmode=require')
    ? { rejectUnauthorized: false }
    : undefined,
});

const TOPONYMS_PATH = path.resolve(__dirname, '../../data/reference/toponyms.json');
const DISTRICTS_PATH = path.resolve(__dirname, '../../data/processed/districts.geojson');
const MAHALLAS_PATH = path.resolve(__dirname, '../../data/processed/mahallas.geojson');
const STREETS_PATH = path.resolve(__dirname, '../../data/processed/streets.geojson');

const toponyms = JSON.parse(fs.readFileSync(TOPONYMS_PATH, 'utf8'));

// Cyrillic to Uzbek Latin character transliteration map
const CYRILLIC_TO_LATIN_MAP = {
  'А': 'A', 'а': 'a',
  'Б': 'B', 'б': 'b',
  'В': 'V', 'в': 'v',
  'Г': 'G', 'г': 'g',
  'Д': 'D', 'д': 'd',
  'Е': 'E', 'е': 'e',
  'Ё': 'Yo', 'ё': 'yo',
  'Ж': 'J', 'ж': 'j',
  'З': 'Z', 'з': 'z',
  'И': 'I', 'и': 'i',
  'Й': 'Y', 'й': 'y',
  'К': 'K', 'к': 'k',
  'Л': 'L', 'л': 'l',
  'М': 'M', 'м': 'm',
  'Н': 'N', 'н': 'n',
  'О': 'O', 'о': 'o',
  'П': 'P', 'п': 'p',
  'Р': 'R', 'р': 'r',
  'С': 'S', 'с': 's',
  'Т': 'T', 'т': 't',
  'У': 'U', 'у': 'u',
  'Ф': 'F', 'ф': 'f',
  'Х': 'X', 'х': 'x',
  'Ц': 'S', 'ц': 's',
  'Ч': 'Ch', 'ч': 'ch',
  'Ш': 'Sh', 'ш': 'sh',
  'Щ': 'Sh', 'щ': 'sh',
  'Ъ': '', 'ъ': '',
  'Ы': 'I', 'ы': 'i',
  'Ь': '', 'ь': '',
  'Э': 'E', 'э': 'e',
  'Ю': 'Yu', 'ю': 'yu',
  'Я': 'Ya', 'я': 'ya',
  'Ў': 'O‘', 'ў': 'o‘',
  'Қ': 'Q', 'қ': 'q',
  'Ғ': 'G‘', 'ғ': 'g‘',
  'Ҳ': 'H', 'ҳ': 'h',
};

function cyrillicToUzbekLatin(text) {
  if (!text) return '';
  let normalized = text
    .replace(/МФЙ/g, 'MFY')
    .replace(/мфй/g, 'MFY')
    .replace(/кўчаси/gi, "ko‘chasi")
    .replace(/кўча/gi, "ko‘cha")
    .replace(/берк/gi, 'berk')
    .replace(/тор/gi, 'tor')
    .replace(/шох/gi, 'shox')
    .replace(/проспект/gi, "shox ko‘chasi")
    .replace(/шаҳри/gi, 'shahri')
    .replace(/тумани/gi, 'tumani');

  normalized = normalized
    .replace(/Ё/g, 'Yo').replace(/ё/g, 'yo')
    .replace(/Ю/g, 'Yu').replace(/ю/g, 'yu')
    .replace(/Я/g, 'Ya').replace(/я/g, 'ya')
    .replace(/Ч/g, 'Ch').replace(/ч/g, 'ch')
    .replace(/Ш/g, 'Sh').replace(/ш/g, 'sh')
    .replace(/Щ/g, 'Sh').replace(/щ/g, 'sh')
    .replace(/Ў/g, 'O‘').replace(/ў/g, 'o‘')
    .replace(/Ғ/g, 'G‘').replace(/ғ/g, 'g‘')
    .replace(/Қ/g, 'Q').replace(/қ/g, 'q')
    .replace(/Ҳ/g, 'H').replace(/ҳ/g, 'h');

  let res = '';
  for (const ch of normalized) {
    res += CYRILLIC_TO_LATIN_MAP[ch] !== undefined ? CYRILLIC_TO_LATIN_MAP[ch] : ch;
  }
  return res.replace(/([oOgG])['`ʼʻ]/g, '$1‘');
}

function toRussianCyrillic(text) {
  if (!text) return '';
  return text
    .replace(/\bMFY\b/g, 'МФЙ')
    .replace(/ko‘chasi/g, 'улица')
    .replace(/ko‘cha/g, 'улица')
    .replace(/shox ko‘chasi/g, 'проспект')
    .replace(/berk/g, 'тупик')
    .replace(/tor/g, 'проезд');
}

async function run() {
  await client.connect();
  console.log('Connected to PostgreSQL barakaup database.');

  // Ensure extensions
  await client.query('CREATE EXTENSION IF NOT EXISTS postgis;');
  await client.query('CREATE EXTENSION IF NOT EXISTS pg_trgm;');

  console.log('--- Loading Districts ---');
  const districts = JSON.parse(fs.readFileSync(DISTRICTS_PATH, 'utf8'));
  const districtMap = {};
  for (const d of toponyms.districts) {
    districtMap[d.code] = d;
  }

  for (const f of districts.features) {
    const p = f.properties;
    const geomStr = JSON.stringify(f.geometry);
    const ref = districtMap[p.code];
    const cleanName = cyrillicToUzbekLatin(ref ? ref.name : p.name);
    const nameRu = ref ? ref.nameRu : toRussianCyrillic(cleanName);

    await client.query(
      `INSERT INTO "District" (code, name, "nameRu", "regionName", "isLaunchZone", geom, "createdAt")
       VALUES ($1, $2, $3, $4, $5, ST_SetSRID(ST_GeomFromGeoJSON($6), 4326), NOW())
       ON CONFLICT (code) DO UPDATE
       SET name = EXCLUDED.name, "nameRu" = EXCLUDED."nameRu", geom = EXCLUDED.geom;`,
      [p.code, cleanName, nameRu, p.regionName || 'Andijon viloyati', p.isLaunchZone ?? true, geomStr]
    );
  }
  const districtCountRes = await client.query('SELECT count(*) FROM "District";');
  console.log(`✅ Loaded ${districtCountRes.rows[0].count} districts.`);

  console.log('--- Loading Mahallas ---');
  const mahallas = JSON.parse(fs.readFileSync(MAHALLAS_PATH, 'utf8'));
  for (const f of mahallas.features) {
    const p = f.properties;
    const geomStr = JSON.stringify(f.geometry);
    const override = toponyms.mahallaOverrides[p.soatoCode] || toponyms.mahallaOverrides[p.id];
    const cleanName = override ? override.name : cyrillicToUzbekLatin(p.name);
    const nameRu = override ? override.nameRu : toRussianCyrillic(cleanName);

    await client.query(
      `INSERT INTO "Mahalla" (id, "soatoCode", name, "nameRu", "districtName", "districtCode", version, "centerLat", "centerLng", "areaM2", geom, "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, ST_SetSRID(ST_GeomFromGeoJSON($11), 4326), NOW())
       ON CONFLICT (id) DO UPDATE
       SET name = EXCLUDED.name, "nameRu" = EXCLUDED."nameRu", geom = EXCLUDED.geom;`,
      [
        p.id,
        p.soatoCode,
        cleanName,
        nameRu,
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
      const cleanName = cyrillicToUzbekLatin(p.name);
      const nameRu = toRussianCyrillic(cleanName);

      valueClauses.push(
        `($${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, ST_SetSRID(ST_GeomFromGeoJSON($${paramIdx++}), 4326), NOW())`
      );
      params.push(uniqueId, p.kochaId || null, cleanName, nameRu, p.type, p.mahallaSoato, p.districtName, geomStr);
    });

    const query = `
      INSERT INTO "Street" (id, "kochaId", name, "nameRu", type, "mahallaSoato", "districtName", geom, "createdAt")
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

  console.log('--- STRICT CYRILLIC AUDIT ---');
  const dCyr = await client.query(`SELECT count(*) FROM "District" WHERE name ~ '[\\u0400-\\u04FF]';`);
  const mCyr = await client.query(`SELECT count(*) FROM "Mahalla" WHERE name ~ '[\\u0400-\\u04FF]';`);
  const sCyr = await client.query(`SELECT count(*) FROM "Street" WHERE name ~ '[\\u0400-\\u04FF]';`);

  console.log(`Cyrillic in District.name: ${dCyr.rows[0].count}`);
  console.log(`Cyrillic in Mahalla.name:  ${mCyr.rows[0].count}`);
  console.log(`Cyrillic in Street.name:   ${sCyr.rows[0].count}`);

  if (Number(dCyr.rows[0].count) > 0 || Number(mCyr.rows[0].count) > 0 || Number(sCyr.rows[0].count) > 0) {
    throw new Error('FAIL: Cyrillic characters still detected in name columns!');
  }
  console.log('✅ 100% Zero Cyrillic Verified across all name fields.');

  await client.end();
  console.log('🎉 Geodata ingestion into PostGIS complete!');
}

run().catch((e) => {
  console.error('Fatal load error:', e);
  process.exit(1);
});
