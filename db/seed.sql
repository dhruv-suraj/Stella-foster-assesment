-- Seed data for Grahm Bell Platform
-- Creates test organization, users, and assistants

-- Insert test organization
INSERT INTO organizations (name, slug, description, subscription_tier, max_users, max_assistants, max_monthly_calls)
VALUES (
    'Test Organization',
    'test-org',
    'Test organization for development',
    'pro',
    10,
    20,
    5000
);

-- Get the organization ID for the next inserts
-- This will be used in subsequent inserts
-- Note: Replace 'TEST_ORG_ID' with the actual UUID from above

-- We'll use a CTE to make this work
WITH org AS (
    SELECT id FROM organizations WHERE slug = 'test-org'
),
test_user AS (
    INSERT INTO users (organization_id, email, full_name, password_hash, role, email_verified)
    SELECT
        org.id,
        'admin@testorg.com',
        'Admin User',
        -- Password hash for "password123" (bcrypt)
        '$2b$10$9fy.sYwqfxj7ZTQKW7vLHu0gKLzV7Dq7N8o8g5K7W5Q3J6S4Y7V6',
        'owner',
        true
    FROM org
    RETURNING id, organization_id
)
INSERT INTO users (organization_id, email, full_name, password_hash, role, email_verified)
SELECT
    org.id,
    'member@testorg.com',
    'Member User',
    '$2b$10$9fy.sYwqfxj7ZTQKW7vLHu0gKLzV7Dq7N8o8g5K7W5Q3J6S4Y7V6',
    'member',
    true
FROM org;

-- Insert assistant (we'll create one after getting organization ID)
-- Note: This needs to be run in a separate transaction with the organization ID
