const { Client } = require('pg');

async function main() {
  const client = new Client('postgresql://postgres:postgrespassword@localhost:5432/barakaup');
  await client.connect();

  console.log('--- Checking Cyrillic in "District".name ---');
  const districts = await client.query(`
    SELECT code, name
    FROM "District"
    WHERE name ~ '[\\u0400-\\u04FF]';
  `);
  console.log(`Found ${districts.rowCount} districts with Cyrillic:`);
  console.table(districts.rows);

  console.log('--- Checking Cyrillic in "Mahalla".name ---');
  const mahallas = await client.query(`
    SELECT id, "districtCode", "districtName", name
    FROM "Mahalla"
    WHERE name ~ '[\\u0400-\\u04FF]';
  `);
  console.log(`Found ${mahallas.rowCount} mahallas with Cyrillic:`);
  console.table(mahallas.rows);

  console.log('--- Checking Cyrillic in "Street".name ---');
  const streetCount = await client.query(`
    SELECT count(*) AS total
    FROM "Street"
    WHERE name ~ '[\\u0400-\\u04FF]';
  `);
  console.log(`Found ${streetCount.rows[0].total} streets with Cyrillic:`);

  const streets = await client.query(`
    SELECT id, "kochaId", name, "districtName"
    FROM "Street"
    WHERE name ~ '[\\u0400-\\u04FF]'
    LIMIT 25;
  `);
  console.table(streets.rows);

  await client.end();
}

main().catch(console.error);
