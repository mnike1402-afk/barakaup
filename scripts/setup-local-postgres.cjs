const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const BASE_DIR = 'C:\\Users\\Kiot\\pg16';
const PG_ZIP = path.join(BASE_DIR, 'pgsql.zip');
const POSTGIS_ZIP = path.join(BASE_DIR, 'postgis.zip');
const PGSQL_DIR = path.join(BASE_DIR, 'pgsql');
const DATA_DIR = path.join(BASE_DIR, 'data');

async function main() {
  console.log('=== Setting up local PostgreSQL 16 + PostGIS 3.6 ===');

  if (!fs.existsSync(path.join(PGSQL_DIR, 'bin', 'postgres.exe'))) {
    if (!fs.existsSync(PG_ZIP)) {
      console.log('1. Downloading PostgreSQL 16.4 binaries (323 MB)...');
      execSync(`curl.exe -L -o "${PG_ZIP}" "https://get.enterprisedb.com/postgresql/postgresql-16.4-1-windows-x64-binaries.zip"`, { stdio: 'inherit' });
    } else {
      console.log('1. PostgreSQL zip already exists.');
    }

    console.log('2. Extracting PostgreSQL binaries...');
    execSync(`tar -xf "${PG_ZIP}" -C "${BASE_DIR}"`, { stdio: 'inherit' });
  } else {
    console.log('PostgreSQL binaries already extracted.');
  }

  // PostGIS
  const postgisControl = path.join(PGSQL_DIR, 'share', 'extension', 'postgis.control');
  if (!fs.existsSync(postgisControl)) {
    if (!fs.existsSync(POSTGIS_ZIP)) {
      console.log('3. Downloading PostGIS 3.6 bundle (118 MB)...');
      execSync(`curl.exe -L -o "${POSTGIS_ZIP}" "https://download.osgeo.org/postgis/windows/pg16/postgis-bundle-pg16-3.6.2x64.zip"`, { stdio: 'inherit' });
    } else {
      console.log('3. PostGIS bundle zip already exists.');
    }

    console.log('4. Extracting PostGIS bundle into PostgreSQL directory...');
    execSync(`tar -xf "${POSTGIS_ZIP}" -C "${PGSQL_DIR}"`, { stdio: 'inherit' });
  } else {
    console.log('PostGIS bundle already in place.');
  }

  // Init DB
  if (!fs.existsSync(DATA_DIR)) {
    console.log('5. Initializing database cluster with initdb...');
    const initdb = path.join(PGSQL_DIR, 'bin', 'initdb.exe');
    execSync(`"${initdb}" -U postgres -A trust -E UTF8 --locale=C -D "${DATA_DIR}"`, { stdio: 'inherit' });
  } else {
    console.log('Database cluster already initialized.');
  }

  // Start DB
  console.log('6. Starting PostgreSQL daemon...');
  const pg_ctl = path.join(PGSQL_DIR, 'bin', 'pg_ctl.exe');
  const logFile = path.join(BASE_DIR, 'pg.log');
  try {
    execSync(`"${pg_ctl}" -D "${DATA_DIR}" -l "${logFile}" start`, { stdio: 'inherit' });
  } catch (err) {
    console.log('Notice from pg_ctl:', err.message);
  }

  // Wait 3 seconds for server to listen
  await new Promise((r) => setTimeout(r, 3000));

  // Create barakaup database and extensions
  console.log('7. Creating barakaup database & PostGIS + pg_trgm extensions...');
  const psql = path.join(PGSQL_DIR, 'bin', 'psql.exe');
  try {
    execSync(`"${psql}" -U postgres -d postgres -c "CREATE DATABASE barakaup;"`, { stdio: 'inherit' });
  } catch (e) {
    console.log('Database might already exist:', e.message);
  }

  execSync(`"${psql}" -U postgres -d barakaup -c "CREATE EXTENSION IF NOT EXISTS postgis;"`, { stdio: 'inherit' });
  execSync(`"${psql}" -U postgres -d barakaup -c "CREATE EXTENSION IF NOT EXISTS pg_trgm;"`, { stdio: 'inherit' });

  console.log('8. Verifying PostgreSQL + PostGIS installation:');
  execSync(`"${psql}" -U postgres -d barakaup -c "SELECT version(); SELECT postgis_full_version();"`, { stdio: 'inherit' });

  console.log('🎉 PostgreSQL + PostGIS setup completed successfully!');
}

main().catch((err) => {
  console.error('Fatal setup error:', err);
  process.exit(1);
});
