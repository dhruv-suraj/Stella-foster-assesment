-- Migration: Add deleted_at columns to all required tables
-- This script adds soft-delete support to the database

-- Add deleted_at to organizations table if it doesn't exist
ALTER TABLE organizations
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- Add deleted_at to users table if it doesn't exist
ALTER TABLE users
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- Add deleted_at to assistants table if it doesn't exist
ALTER TABLE assistants
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- Add deleted_at to contacts table if it doesn't exist
ALTER TABLE contacts
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- Create index on users.deleted_at if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users(deleted_at);

-- Create index on organizations.deleted_at if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_organizations_deleted_at ON organizations(deleted_at);

-- Create index on assistants.deleted_at if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_assistants_deleted_at ON assistants(deleted_at);

-- Create index on contacts.deleted_at if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_contacts_deleted_at ON contacts(deleted_at);

-- Verify the columns were added
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_name IN ('organizations', 'users', 'assistants', 'contacts')
AND column_name = 'deleted_at'
ORDER BY table_name;
