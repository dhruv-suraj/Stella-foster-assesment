const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  connectionString: 'postgresql://postgres:fpYKriEpZGqgMdlEvZhidHPJgIeDRksB@turntable.proxy.rlwy.net:27818/railway'
});

async function runMigration() {
  try {
    console.log('🔄 Connecting to Railway database...');

    // Test connection
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Connected to Railway database at:', result.rows[0].now);

    // Read migration file
    const migrationPath = path.join(__dirname, 'add-deleted-at-columns.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('📝 Running migration...\n');

    // Split and execute each statement
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    for (const statement of statements) {
      if (statement.includes('SELECT')) {
        const selectResult = await pool.query(statement);
        console.log('📊 Query Result:');
        console.table(selectResult.rows);
      } else {
        await pool.query(statement);
        console.log('✓', statement.substring(0, 80) + (statement.length > 80 ? '...' : ''));
      }
    }

    console.log('\n✅ Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();
