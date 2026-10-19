const { Client } = require('pg');
const client = new Client({
  connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function run() {
  await client.connect();
  const d = await client.query('SELECT count(*) FROM "District";');
  const m = await client.query('SELECT count(*) FROM "Mahalla";');
  const s = await client.query('SELECT count(*) FROM "Street";');
  console.log(`District: ${d.rows[0].count}, Mahalla: ${m.rows[0].count}, Street: ${s.rows[0].count}`);

  const migs = await client.query('SELECT migration_name, finished_at, applied_steps_count FROM _prisma_migrations ORDER BY finished_at ASC;');
  console.log('\n--- Applied Migrations ---');
  console.table(migs.rows);

  await client.end();
}

run().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
