-- =====================================================
-- Security Remediation Tables
-- Migration: 040_security_remediation_tables
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Create tables for automated remediation actions

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- PART 1: REMEDIATION RULES
-- =====================================================

CREATE TABLE IF NOT EXISTS security_llm_remediation_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    conditions JSONB NOT NULL, -- { threatType, threatLevel, endpoint, threshold, timeWindow }
    actions JSONB NOT NULL, -- Array of action configs
    enabled BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0, -- Higher priority = executed first
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE security_llm_remediation_rules IS 'Automated remediation rules for security threats';
COMMENT ON COLUMN security_llm_remediation_rules.conditions IS 'JSON conditions for when to execute this rule';
COMMENT ON COLUMN security_llm_remediation_rules.actions IS 'JSON array of actions to execute when rule matches';

CREATE INDEX IF NOT EXISTS idx_security_remediation_rules_enabled ON security_llm_remediation_rules(enabled) WHERE enabled = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_remediation_rules_priority ON security_llm_remediation_rules(priority DESC);

-- =====================================================
-- PART 2: REMEDIATION ACTIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS security_llm_remediation_actions (
    action_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    threat_event_id UUID REFERENCES security_llm_threat_events(event_id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL CHECK (action_type IN (
        'block_ip',
        'block_user',
        'block_tenant',
        'rate_limit',
        'alert',
        'quarantine'
    )),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
        'pending',
        'executing',
        'completed',
        'failed'
    )),
    parameters JSONB DEFAULT '{}'::JSONB,
    executed_at TIMESTAMPTZ,
    result TEXT,
    error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_llm_remediation_actions IS 'Log of all remediation actions executed';
COMMENT ON COLUMN security_llm_remediation_actions.parameters IS 'Action-specific parameters';

CREATE INDEX IF NOT EXISTS idx_security_remediation_actions_threat ON security_llm_remediation_actions(threat_event_id);
CREATE INDEX IF NOT EXISTS idx_security_remediation_actions_status ON security_llm_remediation_actions(status);
CREATE INDEX IF NOT EXISTS idx_security_remediation_actions_type ON security_llm_remediation_actions(action_type);
CREATE INDEX IF NOT EXISTS idx_security_remediation_actions_created ON security_llm_remediation_actions(created_at DESC);

-- =====================================================
-- PART 3: BLOCKED ENTITIES
-- =====================================================

-- Blocked IPs
CREATE TABLE IF NOT EXISTS security_llm_blocked_ips (
    block_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ip_address INET NOT NULL UNIQUE,
    blocked_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    reason TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_llm_blocked_ips IS 'IP addresses blocked due to security threats';

CREATE INDEX IF NOT EXISTS idx_security_blocked_ips_active ON security_llm_blocked_ips(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_blocked_ips_expires ON security_llm_blocked_ips(expires_at) WHERE expires_at IS NOT NULL;

-- Blocked Users
CREATE TABLE IF NOT EXISTS security_llm_blocked_users (
    block_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    blocked_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    reason TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_llm_blocked_users IS 'Users blocked due to security threats';

CREATE INDEX IF NOT EXISTS idx_security_blocked_users_user ON security_llm_blocked_users(user_id);
CREATE INDEX IF NOT EXISTS idx_security_blocked_users_active ON security_llm_blocked_users(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_blocked_users_expires ON security_llm_blocked_users(expires_at) WHERE expires_at IS NOT NULL;

-- Blocked Tenants
CREATE TABLE IF NOT EXISTS security_llm_blocked_tenants (
    block_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL,
    blocked_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    reason TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_llm_blocked_tenants IS 'Tenants blocked due to security threats';

CREATE INDEX IF NOT EXISTS idx_security_blocked_tenants_tenant ON security_llm_blocked_tenants(tenant_id);
CREATE INDEX IF NOT EXISTS idx_security_blocked_tenants_active ON security_llm_blocked_tenants(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_blocked_tenants_expires ON security_llm_blocked_tenants(expires_at) WHERE expires_at IS NOT NULL;

-- Quarantined Users
CREATE TABLE IF NOT EXISTS security_llm_quarantined_users (
    quarantine_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE,
    quarantined_at TIMESTAMPTZ DEFAULT NOW(),
    reason TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    released_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_llm_quarantined_users IS 'Users quarantined for security review';

CREATE INDEX IF NOT EXISTS idx_security_quarantined_users_user ON security_llm_quarantined_users(user_id);
CREATE INDEX IF NOT EXISTS idx_security_quarantined_users_active ON security_llm_quarantined_users(is_active) WHERE is_active = TRUE;

-- =====================================================
-- PART 4: TRIGGERS
-- =====================================================

-- Auto-update updated_at
CREATE TRIGGER trg_security_remediation_rules_updated
    BEFORE UPDATE ON security_llm_remediation_rules
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_security_remediation_actions_updated
    BEFORE UPDATE ON security_llm_remediation_actions
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_security_blocked_ips_updated
    BEFORE UPDATE ON security_llm_blocked_ips
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_security_blocked_users_updated
    BEFORE UPDATE ON security_llm_blocked_users
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_security_blocked_tenants_updated
    BEFORE UPDATE ON security_llm_blocked_tenants
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_security_quarantined_users_updated
    BEFORE UPDATE ON security_llm_quarantined_users
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- =====================================================
-- PART 5: DEFAULT REMEDIATION RULES
-- =====================================================

-- Rule 1: Block IP on critical prompt injection
INSERT INTO security_llm_remediation_rules (rule_id, name, description, conditions, actions, priority, enabled)
SELECT 
    uuid_generate_v4(),
    'Block IP on Critical Prompt Injection',
    'Automatically block IP address for 1 hour on critical prompt injection attacks',
    '{"threatType": ["prompt_injection"], "threatLevel": ["critical"]}'::JSONB,
    '[{"type": "block_ip", "parameters": {"duration": 60}}]'::JSONB,
    100,
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM security_llm_remediation_rules 
    WHERE name = 'Block IP on Critical Prompt Injection'
);

-- Rule 2: Alert on high threat score
INSERT INTO security_llm_remediation_rules (rule_id, name, description, conditions, actions, priority, enabled)
SELECT 
    uuid_generate_v4(),
    'Alert on High Threat Score',
    'Send security alert for high threat score events',
    '{"threatLevel": ["high", "critical"]}'::JSONB,
    '[{"type": "alert", "parameters": {"recipients": ["security@truevow.com"], "message": "High threat score detected"}}]'::JSONB,
    50,
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM security_llm_remediation_rules 
    WHERE name = 'Alert on High Threat Score'
);

-- Rule 3: Rate limit on repeated violations
INSERT INTO security_llm_remediation_rules (rule_id, name, description, conditions, actions, priority, enabled)
SELECT 
    uuid_generate_v4(),
    'Rate Limit on Repeated Violations',
    'Apply stricter rate limits after multiple violations',
    '{"threatType": ["rate_limit"], "threshold": 5, "timeWindow": 60}'::JSONB,
    '[{"type": "rate_limit", "parameters": {"limits": {"requests_per_minute": 5}}}]'::JSONB,
    75,
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM security_llm_remediation_rules 
    WHERE name = 'Rate Limit on Repeated Violations'
);

