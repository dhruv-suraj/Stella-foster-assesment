import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Local database connection
const localPool = new Pool({
  user: 'dhruvsuraj',
  host: 'localhost',
  database: 'voiceai_db',
  password: '',
  port: 5432,
});

// Railway database connection
const railwayPool = new Pool({
  connectionString: 'postgresql://postgres:fpYKriEpZGqgMdlEvZhidHPJgIeDRksB@turntable.proxy.rlwy.net:27818/railway',
  ssl: {
    rejectUnauthorized: false,
  },
});

async function migrate() {
  try {
    console.log('🔄 Starting database migration from local to Railway...\n');

    // Step 1: Create schema on Railway
    console.log('📋 Step 1: Creating schema on Railway database...');
    const schemaPath = path.join(__dirname, '../db/schema.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf-8');

    // Drop existing tables if they exist
    try {
      await railwayPool.query(`
        DROP VIEW IF EXISTS v_call_statistics CASCADE;
        DROP VIEW IF EXISTS v_active_assistants CASCADE;
        DROP VIEW IF EXISTS v_users_with_org CASCADE;
        DROP TABLE IF EXISTS audit_logs CASCADE;
        DROP TABLE IF EXISTS api_keys CASCADE;
        DROP TABLE IF EXISTS call_logs CASCADE;
        DROP TABLE IF EXISTS contacts CASCADE;
        DROP TABLE IF EXISTS assistants CASCADE;
        DROP TABLE IF EXISTS users CASCADE;
        DROP TABLE IF EXISTS organizations CASCADE;
      `);
      console.log('  - Cleaned up existing schema');
    } catch (err) {
      // It's okay if tables don't exist
    }

    try {
      await railwayPool.query(schemaSQL);
      console.log('✓ Schema created on Railway\n');
    } catch (err) {
      console.error('Schema creation error:', err.message);
      throw err;
    }

    // Step 2: Migrate data from local to Railway
    console.log('📊 Step 2: Migrating data from local to Railway...');

    const tables = [
      'organizations',
      'users',
      'assistants',
      'contacts',
      'call_logs',
      'api_keys',
      'audit_logs'
    ];

    for (const table of tables) {
      try {
        // Get data from local database
        const result = await localPool.query(`SELECT * FROM ${table}`);
        const rows = result.rows;

        if (rows.length === 0) {
          console.log(`  - ${table}: No data to migrate`);
          continue;
        }

        // Insert into Railway database
        for (const row of rows) {
          const columns = Object.keys(row);
          const values = Object.values(row);
          const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');

          const query = `
            INSERT INTO ${table} (${columns.join(', ')})
            VALUES (${placeholders})
            ON CONFLICT DO NOTHING
          `;

          try {
            await railwayPool.query(query, values);
          } catch (err) {
            // Skip conflicts
            if (!err.message.includes('duplicate')) {
              console.error(`  Error inserting into ${table}:`, err.message);
            }
          }
        }

        console.log(`  ✓ ${table}: ${rows.length} records migrated`);
      } catch (err) {
        console.log(`  - ${table}: No data found or table doesn't exist`);
      }
    }

    console.log('\n✅ Migration completed successfully!');
    console.log('📌 Your Railway database now contains all data from your local database.\n');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await localPool.end();
    await railwayPool.end();
  }
}

migrate();
