import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });

const poolConfig = {
  user: process.env.DB_USER || 'dhruvsuraj',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'voiceai_db',
  password: process.env.DB_PASSWORD || '',
  port: process.env.DB_PORT || 5432,
};

const pool = new Pool(poolConfig);

const createRemindersTable = async () => {
  try {
    // Drop table if it exists to recreate fresh
    console.log('Dropping existing reminders table if exists...');
    await pool.query('DROP TABLE IF EXISTS reminders CASCADE');

    // Create reminders table
    console.log('Creating reminders table...');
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
    console.log('Creating indexes...');
    await pool.query('CREATE INDEX idx_reminders_status ON reminders(status)');
    await pool.query('CREATE INDEX idx_reminders_earliest_at ON reminders(earliest_at)');
    await pool.query('CREATE INDEX idx_reminders_phone_number ON reminders(to_phone_number)');

    // Create trigger function
    console.log('Creating trigger function...');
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
  } catch (error) {
    console.error('❌ Error creating reminders table:', error.message);
  } finally {
    await pool.end();
  }
};

createRemindersTable();
