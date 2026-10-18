const { execSync } = require('child_process');
const { Client } = require('pg');

async function run() {
  const adminConn = 'postgresql://postgres:postgrespassword@localhost:5432/postgres';
  const testDbName = 'barakaup_clean_test';
  const testConn = `postgresql://postgres:postgrespassword@localhost:5432/${testDbName}?schema=public`;

  console.log('--- Step 1: Re-creating fresh empty database: ' + testDbName + ' ---');
  const client = new Client({ connectionString: adminConn });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS ${testDbName}`);
  await client.query(`CREATE DATABASE ${testDbName}`);
  await client.end();
  console.log('✅ Empty database created: ' + testDbName);

  const env = {
    ...process.env,
    DATABASE_URL: testConn,
    DIRECT_URL: testConn,
  };

  console.log('\n--- Step 2: Executing prisma migrate deploy ---');
  const deployOut = execSync('npx prisma migrate deploy', { env, encoding: 'utf8' });
  console.log(deployOut);

  console.log('\n--- Step 3: Executing prisma migrate diff --exit-code ---');
  try {
    const diffOut = execSync('npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code', { env, encoding: 'utf8' });
    console.log('Diff output:\n' + (diffOut || 'No difference detected (clean).'));
    console.log('✅ prisma migrate diff --exit-code exited 0 (no drift).');
  } catch (err) {
    console.error('❌ Schema drift detected in diff:');
    console.error(err.stdout || err.message);
    process.exit(1);
  }

  console.log('\n--- Step 4: Seeding fresh database ---');
  const seedOut = execSync('npx tsx prisma/seed.ts', { env, encoding: 'utf8' });
  console.log(seedOut);

  console.log('\n--- Step 5: Querying _prisma_migrations table ---');
  const testClient = new Client({ connectionString: testConn });
  await testClient.connect();
  const res = await testClient.query('SELECT migration_name, finished_at, rolled_back_at FROM "_prisma_migrations" ORDER BY finished_at ASC');
  console.log('Applied migrations in _prisma_migrations:');
  console.table(res.rows);
  await testClient.end();

  console.log('\n--- Step 6: Running full test suite against clean DB ---');
  const testOut = execSync('npx vitest run', { env, encoding: 'utf8' });
  console.log(testOut);

  console.log('\n✅ PROOF COMPLETE: migrate deploy -> migrate diff --exit-code empty -> seed -> all tests passing on clean DB!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
