import { Pool } from 'pg';

const railwayPool = new Pool({
  connectionString: 'postgresql://postgres:fpYKriEpZGqgMdlEvZhidHPJgIeDRksB@turntable.proxy.rlwy.net:27818/railway',
  ssl: {
    rejectUnauthorized: false,
  },
});

async function clearDatabase() {
  const client = await railwayPool.connect();

  try {
    console.log('🔄 Starting database cleanup...\n');

    // Delete all data from tables in the correct order (respecting foreign keys)
    console.log('Deleting audit logs...');
    await client.query('DELETE FROM audit_logs');

    console.log('Deleting call logs...');
    await client.query('DELETE FROM call_logs');

    console.log('Deleting API keys...');
    await client.query('DELETE FROM api_keys');

    console.log('Deleting contacts...');
    await client.query('DELETE FROM contacts');

    console.log('Deleting assistants...');
    await client.query('DELETE FROM assistants');

    console.log('Deleting users...');
    await client.query('DELETE FROM users');

    console.log('Deleting organizations...');
    await client.query('DELETE FROM organizations');

    console.log('\n✅ Database cleared successfully!');
    console.log('📌 All data has been deleted. Ready for fresh setup.\n');

  } catch (error) {
    console.error('❌ Error clearing database:', error.message);
  } finally {
    client.release();
    await railwayPool.end();
  }
}

clearDatabase();
