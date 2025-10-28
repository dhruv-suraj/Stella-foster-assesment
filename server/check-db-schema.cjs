const { Pool } = require('pg');

const railwayPool = new Pool({
  connectionString: 'postgresql://postgres:fpYKriEpZGqgMdlEvZhidHPJgIeDRksB@turntable.proxy.rlwy.net:27818/railway'
});

const localPool = new Pool({
  user: 'dhruvsuraj',
  host: 'localhost',
  database: 'voiceai_db',
  password: '',
  port: 5432,
});

async function compareSchemas() {
  try {
    console.log('🔍 Comparing Railway and Local Database Schemas...\n');

    // Get tables from Railway
    const railwayResult = await railwayPool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    // Get tables from Local
    const localResult = await localPool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    const railwayTables = railwayResult.rows.map(r => r.table_name);
    const localTables = localResult.rows.map(r => r.table_name);

    console.log('📍 Railway Database Tables:');
    console.table(railwayTables);

    console.log('\n📍 Local Database Tables:');
    console.table(localTables);

    // Find differences
    const extraInRailway = railwayTables.filter(t => !localTables.includes(t));
    const missingInRailway = localTables.filter(t => !railwayTables.includes(t));

    if (extraInRailway.length > 0) {
      console.log('\n⚠️ EXTRA TABLES IN RAILWAY (not in local):');
      console.table(extraInRailway);
    }

    if (missingInRailway.length > 0) {
      console.log('\n⚠️ MISSING TABLES IN RAILWAY (in local but not railway):');
      console.table(missingInRailway);
    }

    if (extraInRailway.length === 0 && missingInRailway.length === 0) {
      console.log('\n✅ Both databases have the same tables!');
    }

    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  } finally {
    await railwayPool.end();
    await localPool.end();
  }
}

compareSchemas();
