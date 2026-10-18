const { Client } = require('pg');

async function main() {
  const client = new Client('postgresql://postgres:postgrespassword@localhost:5432/barakaup');
  await client.connect();

  console.log('========================================================');
  console.log('1. VERIFICATION QUERY 1: Center Point in Andijan');
  console.log('   Coordinates: Lat 40.7825, Lng 72.3442');
  console.log('========================================================\n');

  console.log('--- Raw PostgreSQL Query Output ---');
  const q1Sql = [
    'SELECT ',
    '  d.code as district_code,',
    '  d.name as district_name,',
    '  m.id as mahalla_id,',
    '  m.name as mahalla_name',
    'FROM "District" d',
    'LEFT JOIN "Mahalla" m ON ST_Contains(m.geom, ST_SetSRID(ST_Point(72.3442, 40.7825), 4326))',
    'WHERE ST_Contains(d.geom, ST_SetSRID(ST_Point(72.3442, 40.7825), 4326))',
    'LIMIT 1;'
  ].join('\n');
  const q1Db = await client.query(q1Sql);
  console.table(q1Db.rows);

  console.log('--- Parallel API Route Output (/api/geo/lookup) ---');
  const apiLookup = await fetch('http://localhost:3000/api/geo/lookup?lat=40.7825&lng=72.3442').then((r) => r.json());
  console.log(JSON.stringify(apiLookup, null, 2));

  console.log('\n========================================================');
  console.log('2. VERIFICATION QUERY 2: Venues in Radius (2,500m)');
  console.log('   Center: Lat 40.7825, Lng 72.3442');
  console.log('========================================================\n');

  console.log('--- Raw PostgreSQL Proximity Output ---');
  const q2Sql = [
    'SELECT ',
    '  id,',
    '  "businessName",',
    '  category,',
    '  address,',
    '  ROUND(ST_Distance(location, ST_SetSRID(ST_Point(72.3442, 40.7825), 4326)::geography)) AS distance_meters,',
    '  ST_DWithin(location, ST_SetSRID(ST_Point(72.3442, 40.7825), 4326)::geography, 2500) AS in_2500m_radius',
    'FROM "BusinessProfile"',
    'ORDER BY distance_meters ASC;'
  ].join('\n');
  const q2Db = await client.query(q2Sql);
  console.table(q2Db.rows);

  console.log('--- Parallel API Route Output (/api/geo/venues?lat=40.7825&lng=72.3442&radius=2500) ---');
  const apiVenues = await fetch('http://localhost:3000/api/geo/venues?lat=40.7825&lng=72.3442&radius=2500').then((r) => r.json());
  console.log(JSON.stringify(apiVenues, null, 2));

  console.log('\n========================================================');
  console.log('3. VERIFICATION QUERY 3: Street Autocomplete for "Navoiy"');
  console.log('========================================================\n');

  console.log('--- (A) Prefix Search: "Navoiy%" ---');
  const prefixCount = await client.query([
    'SELECT count(*) AS prefix_count FROM "Street"',
    "WHERE replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE 'Navoiy%';"
  ].join('\n'));
  console.log('Total prefix matches: ' + prefixCount.rows[0].prefix_count);

  const prefixList = await client.query([
    'SELECT DISTINCT name, type, "districtName"',
    'FROM "Street"',
    "WHERE replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE 'Navoiy%'",
    'ORDER BY name ASC',
    'LIMIT 10;'
  ].join('\n'));
  console.table(prefixList.rows);

  console.log('--- (B) Contains Search: "%Navoiy%" ---');
  const containsCount = await client.query([
    'SELECT count(*) AS contains_count FROM "Street"',
    "WHERE replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE '%Navoiy%';"
  ].join('\n'));
  console.log('Total contains matches: ' + containsCount.rows[0].contains_count);

  const containsList = await client.query([
    'SELECT DISTINCT name, type, "districtName"',
    'FROM "Street"',
    "WHERE replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE '%Navoiy%'",
    'ORDER BY name ASC',
    'LIMIT 10;'
  ].join('\n'));
  console.table(containsList.rows);

  console.log('--- (C) Parallel API Route Output (/api/geo/streets?q=Navoiy&limit=10) ---');
  const apiStreets = await fetch('http://localhost:3000/api/geo/streets?q=Navoiy&limit=10').then((r) => r.json());
  console.table(apiStreets.streets);

  await client.end();
}

main().catch(console.error);
