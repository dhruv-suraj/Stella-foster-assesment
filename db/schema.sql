-- Multi-tenant Database Schema for Voice AI Platform
-- Ensures strict data isolation between organizations

-- ============================================================================
-- EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ORGANIZATIONS TABLE - Top level tenant
-- ============================================================================
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    subscription_tier VARCHAR(50) DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'enterprise')),
    max_users INT DEFAULT 5,
    max_assistants INT DEFAULT 10,
    max_monthly_calls INT DEFAULT 1000,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);

-- ============================================================================
-- USERS TABLE - Multi-tenant user records
-- ============================================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    email VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20),
    avatar_url TEXT,
    role VARCHAR(50) DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMP,
    email_verified BOOLEAN DEFAULT false,
    email_verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,

    CONSTRAINT fk_user_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT unique_email_per_org UNIQUE(organization_id, email)
);

-- ============================================================================
-- ASSISTANTS TABLE - AI Assistant configurations per organization
-- ============================================================================
CREATE TABLE assistants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    vapi_assistant_id VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    voice_id VARCHAR(255),
    voice_name VARCHAR(255),
    model VARCHAR(100) DEFAULT 'gpt-4',
    system_prompt TEXT,
    first_message TEXT,
    end_call_message TEXT,
    backchanneling_enabled BOOLEAN DEFAULT false,
    transcriber_type VARCHAR(50),
    full_config JSONB,
    is_active BOOLEAN DEFAULT true,
    created_by UUID NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,

    CONSTRAINT fk_assistant_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_assistant_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT unique_vapi_id_per_org UNIQUE(organization_id, vapi_assistant_id)
);

-- ============================================================================
-- CONTACTS TABLE - Customer contacts for batch calling
-- ============================================================================
CREATE TABLE contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    phone_number_normalized VARCHAR(20),
    email VARCHAR(255),
    assigned_assistant_id UUID,
    metadata JSONB,
    is_active BOOLEAN DEFAULT true,
    created_by UUID NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,

    CONSTRAINT fk_contact_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_contact_assigned_assistant FOREIGN KEY (assigned_assistant_id) REFERENCES assistants(id) ON DELETE SET NULL,
    CONSTRAINT fk_contact_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT unique_phone_per_org UNIQUE(organization_id, phone_number_normalized)
);

-- ============================================================================
-- CALL_LOGS TABLE - Call history with full multi-tenant isolation
-- ============================================================================
CREATE TABLE call_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    vapi_call_id VARCHAR(255) UNIQUE,
    assistant_id UUID NOT NULL,
    contact_id UUID,
    caller_number VARCHAR(20),
    caller_name VARCHAR(255),
    customer_number VARCHAR(20) NOT NULL,
    customer_name VARCHAR(255),
    duration_seconds INT,
    transcript TEXT,
    recording_url TEXT,
    recording_duration INT,
    status VARCHAR(50) DEFAULT 'queued' CHECK (status IN ('scheduled', 'queued', 'ringing', 'in-progress', 'forwarding', 'ended', 'failed')),
    end_reason VARCHAR(255),
    call_messages JSONB,
    metadata JSONB,
    created_by UUID,
    started_at TIMESTAMP,
    ended_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_calllog_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_calllog_assistant FOREIGN KEY (assistant_id) REFERENCES assistants(id) ON DELETE RESTRICT,
    CONSTRAINT fk_calllog_contact FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL,
    CONSTRAINT fk_calllog_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================================
-- API_KEYS TABLE - Secure API key storage per organization
-- ============================================================================
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    key_hash VARCHAR(255) NOT NULL UNIQUE,
    key_preview VARCHAR(10),
    last_used_at TIMESTAMP,
    expires_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_by UUID NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_apikey_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_apikey_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- ============================================================================
-- AUDIT_LOGS TABLE - Track all sensitive operations
-- ============================================================================
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL,
    user_id UUID,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100),
    resource_id VARCHAR(255),
    changes JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_auditlog_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_auditlog_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Organizations
CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_is_active ON organizations(is_active);

-- Users
CREATE INDEX idx_users_organization_id ON users(organization_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_organization_email ON users(organization_id, email);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_deleted_at ON users(deleted_at);

-- Assistants
CREATE INDEX idx_assistants_organization_id ON assistants(organization_id);
CREATE INDEX idx_assistants_vapi_id ON assistants(vapi_assistant_id);
CREATE INDEX idx_assistants_is_active ON assistants(is_active);
CREATE INDEX idx_assistants_created_by ON assistants(created_by);

-- Contacts
CREATE INDEX idx_contacts_organization_id ON contacts(organization_id);
CREATE INDEX idx_contacts_phone_number ON contacts(phone_number_normalized);
CREATE INDEX idx_contacts_assigned_assistant ON contacts(assigned_assistant_id);
CREATE INDEX idx_contacts_created_by ON contacts(created_by);

-- Call Logs
CREATE INDEX idx_calllogs_organization_id ON call_logs(organization_id);
CREATE INDEX idx_calllogs_assistant_id ON call_logs(assistant_id);
CREATE INDEX idx_calllogs_contact_id ON call_logs(contact_id);
CREATE INDEX idx_calllogs_vapi_call_id ON call_logs(vapi_call_id);
CREATE INDEX idx_calllogs_customer_number ON call_logs(customer_number);
CREATE INDEX idx_calllogs_started_at ON call_logs(started_at);
CREATE INDEX idx_calllogs_created_at ON call_logs(created_at);
CREATE INDEX idx_calllogs_status ON call_logs(status);

-- API Keys
CREATE INDEX idx_apikeys_organization_id ON api_keys(organization_id);
CREATE INDEX idx_apikeys_is_active ON api_keys(is_active);

-- Audit Logs
CREATE INDEX idx_auditlogs_organization_id ON audit_logs(organization_id);
CREATE INDEX idx_auditlogs_user_id ON audit_logs(user_id);
CREATE INDEX idx_auditlogs_created_at ON audit_logs(created_at);
CREATE INDEX idx_auditlogs_action ON audit_logs(action);

-- ============================================================================
-- TRIGGERS FOR UPDATED_AT TIMESTAMPS
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assistants_updated_at BEFORE UPDATE ON assistants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contacts_updated_at BEFORE UPDATE ON contacts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_calllogs_updated_at BEFORE UPDATE ON call_logs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_apikeys_updated_at BEFORE UPDATE ON api_keys
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- VIEWS FOR CONVENIENCE
-- ============================================================================

-- View to get user info with organization details
CREATE OR REPLACE VIEW v_users_with_org AS
SELECT
    u.id,
    u.organization_id,
    u.email,
    u.full_name,
    u.role,
    u.is_active,
    u.created_at,
    o.name as organization_name,
    o.subscription_tier
FROM users u
JOIN organizations o ON u.organization_id = o.id
WHERE u.deleted_at IS NULL AND o.deleted_at IS NULL;

-- View to get active assistants per organization
CREATE OR REPLACE VIEW v_active_assistants AS
SELECT
    a.id,
    a.organization_id,
    a.name,
    a.vapi_assistant_id,
    a.model,
    a.voice_name,
    COUNT(DISTINCT c.id) as assigned_contacts,
    COUNT(DISTINCT cl.id) as total_calls
FROM assistants a
LEFT JOIN contacts c ON a.id = c.assigned_assistant_id AND c.deleted_at IS NULL
LEFT JOIN call_logs cl ON a.id = cl.assistant_id
WHERE a.is_active = true AND a.deleted_at IS NULL
GROUP BY a.id, a.organization_id, a.name, a.vapi_assistant_id, a.model, a.voice_name;

-- View for call statistics
CREATE OR REPLACE VIEW v_call_statistics AS
SELECT
    cl.organization_id,
    cl.assistant_id,
    COUNT(*) as total_calls,
    COUNT(CASE WHEN cl.status = 'ended' THEN 1 END) as completed_calls,
    COUNT(CASE WHEN cl.status = 'failed' THEN 1 END) as failed_calls,
    AVG(CASE WHEN cl.duration_seconds IS NOT NULL THEN cl.duration_seconds ELSE 0 END) as avg_duration_seconds,
    SUM(CASE WHEN cl.duration_seconds IS NOT NULL THEN cl.duration_seconds ELSE 0 END) as total_duration_seconds,
    DATE(cl.created_at) as date
FROM call_logs cl
WHERE cl.deleted_at IS NULL
GROUP BY cl.organization_id, cl.assistant_id, DATE(cl.created_at);
