import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const railwayPool = new Pool({
  connectionString: 'postgresql://postgres:fpYKriEpZGqgMdlEvZhidHPJgIeDRksB@turntable.proxy.rlwy.net:27818/railway',
  ssl: {
    rejectUnauthorized: false,
  },
});

async function seedDeveloper() {
  const client = await railwayPool.connect();

  try {
    console.log('🔄 Seeding developer account...\n');

    // Create organization for developer
    const orgId = uuidv4();
    const orgResult = await client.query(
      `INSERT INTO organizations (id, name, slug, subscription_tier, max_users, max_assistants, max_monthly_calls)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [orgId, 'Developer Organization', 'developer-org', 'enterprise', 100, 100, 100000]
    );

    console.log('✓ Created organization:', orgId);

    // Create developer user
    const passwordHash = await bcrypt.hash('developer123', 10);
    const userId = uuidv4();

    await client.query(
      `INSERT INTO users (id, organization_id, email, full_name, password_hash, role, email_verified)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [userId, orgId, 'developer@voiceai.com', 'Developer', passwordHash, 'owner', true]
    );

    console.log('✓ Created developer user');
    console.log('  Email: developer@voiceai.com');
    console.log('  Password: developer123\n');

    console.log('✅ Seeding completed!');
    console.log('📌 You can now log in with the developer account.\n');

  } catch (error) {
    console.error('❌ Error seeding database:', error.message);
  } finally {
    client.release();
    await railwayPool.end();
  }
}

seedDeveloper();
