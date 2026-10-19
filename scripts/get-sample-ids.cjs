const { Client } = require('pg');
const client = new Client({
  connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function run() {
  await client.connect();
  const l = await client.query('SELECT id, title FROM "Listing" LIMIT 1;');
  const o = await client.query('SELECT id, "orderNumber" FROM "Order" ORDER BY "createdAt" DESC LIMIT 1;');
  console.log('SAMPLE_LISTING_ID=' + l.rows[0].id);
  console.log('SAMPLE_ORDER_ID=' + o.rows[0].id);
  await client.end();
}

run().catch(console.error);
