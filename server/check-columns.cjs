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

async function compareColumns() {
  try {
    console.log('🔍 Comparing Column Structures...\n');

    const tables = ['organizations', 'users', 'assistants', 'contacts', 'call_logs', 'api_keys', 'audit_logs'];

    for (const table of tables) {
      console.log(`\n📋 TABLE: ${table.toUpperCase()}`);
      console.log('═'.repeat(60));

      // Get columns from Railway
      const railwayResult = await railwayPool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = $1 AND table_schema = 'public'
        ORDER BY ordinal_position;
      `, [table]);

      // Get columns from Local
      const localResult = await localPool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = $1 AND table_schema = 'public'
        ORDER BY ordinal_position;
      `, [table]);

      const railwayColumns = railwayResult.rows.map(r => `${r.column_name} (${r.data_type})`);
      const localColumns = localResult.rows.map(r => `${r.column_name} (${r.data_type})`);

      if (railwayColumns.length !== localColumns.length) {
        console.log(`⚠️  COLUMN COUNT MISMATCH!`);
        console.log(`   Railway: ${railwayColumns.length} columns`);
        console.log(`   Local: ${localColumns.length} columns\n`);
      }

      console.log('🚂 Railway Columns:');
      railwayResult.rows.forEach((col, i) => {
        console.log(`   ${i + 1}. ${col.column_name} (${col.data_type}) ${col.is_nullable === 'YES' ? 'nullable' : 'NOT NULL'}`);
      });

      console.log('\n💻 Local Columns:');
      localResult.rows.forEach((col, i) => {
        console.log(`   ${i + 1}. ${col.column_name} (${col.data_type}) ${col.is_nullable === 'YES' ? 'nullable' : 'NOT NULL'}`);
      });

      // Find differences
      const extraInRailway = railwayColumns.filter(c => !localColumns.includes(c));
      const missingInRailway = localColumns.filter(c => !railwayColumns.includes(c));

      if (extraInRailway.length > 0) {
        console.log('\n⚠️  EXTRA IN RAILWAY:');
        extraInRailway.forEach(col => console.log(`   - ${col}`));
      }

      if (missingInRailway.length > 0) {
        console.log('\n⚠️  MISSING IN RAILWAY:');
        missingInRailway.forEach(col => console.log(`   - ${col}`));
      }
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

compareColumns();
