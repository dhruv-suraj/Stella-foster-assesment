import { Pool } from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    }
  : {
      user: process.env.DB_USER || 'dhruvsuraj',
      host: process.env.DB_HOST || 'localhost',
      database: process.env.DB_NAME || 'voiceai_db',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 5432,
    };

const pool = new Pool(poolConfig);

async function setupDatabase() {
  console.log('🔧 Setting up database...');

  try {
    // Check if reminders table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_name = 'reminders'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      console.log('📝 Creating reminders table...');

      // Create reminders table
      await pool.query(`
        CREATE TABLE reminders (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          message TEXT NOT NULL,
          timezone VARCHAR(50) DEFAULT 'UTC',
          earliest_at TIMESTAMP,
          to_phone_number VARCHAR(20) NOT NULL,
          status VARCHAR(50) DEFAULT 'scheduled',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          completed_at TIMESTAMP
        )
      `);

      // Add constraint
      await pool.query(`
        ALTER TABLE reminders ADD CONSTRAINT chk_status
        CHECK (status IN ('scheduled', 'completed', 'cancelled', 'failed'))
      `);

      // Create indexes
      await pool.query('CREATE INDEX idx_reminders_status ON reminders(status)');
      await pool.query('CREATE INDEX idx_reminders_earliest_at ON reminders(earliest_at)');
      await pool.query('CREATE INDEX idx_reminders_phone_number ON reminders(to_phone_number)');

      // Create trigger function
      await pool.query(`
        CREATE OR REPLACE FUNCTION update_reminders_updated_at()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = CURRENT_TIMESTAMP;
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql
      `);

      // Create trigger
      await pool.query(`
        CREATE TRIGGER reminders_updated_at
        BEFORE UPDATE ON reminders
        FOR EACH ROW
        EXECUTE FUNCTION update_reminders_updated_at()
      `);

      console.log('✅ Reminders table created successfully');
    } else {
      console.log('✅ Reminders table already exists');
    }
  } catch (error) {
    console.error('❌ Error setting up database:', error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  setupDatabase()
    .then(() => {
      console.log('✅ Database setup complete');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Database setup failed:', error);
      process.exit(1);
    });
}

export default setupDatabase;
