-- =====================================================
-- Immediate Response Rules Table
-- Migration: 041_immediate_response_rules
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Store rules for deterministic immediate threat response

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- IMMEDIATE RESPONSE RULES
-- =====================================================

CREATE TABLE IF NOT EXISTS security_llm_immediate_response_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    conditions JSONB NOT NULL, -- { threatTypes, minThreatLevel, endpointPatterns, inputPatterns, rateLimitThreshold }
    action JSONB NOT NULL, -- { action, severity, parameters, reason }
    priority INTEGER DEFAULT 0, -- Higher priority = evaluated first
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE security_llm_immediate_response_rules IS 'Rules for deterministic immediate threat response (non-AI, pattern-based)';
COMMENT ON COLUMN security_llm_immediate_response_rules.conditions IS 'JSON conditions for rule matching (pattern-based, not AI)';
COMMENT ON COLUMN security_llm_immediate_response_rules.action IS 'JSON action to execute when rule matches';

CREATE INDEX IF NOT EXISTS idx_security_immediate_rules_enabled ON security_llm_immediate_response_rules(enabled) WHERE enabled = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_immediate_rules_priority ON security_llm_immediate_response_rules(priority DESC);

-- =====================================================
-- TRIGGERS
-- =====================================================

CREATE TRIGGER trg_security_immediate_rules_updated
    BEFORE UPDATE ON security_llm_immediate_response_rules
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- =====================================================
-- DEFAULT RULES
-- =====================================================

-- Rule 1: Block Critical Prompt Injection
INSERT INTO security_llm_immediate_response_rules (rule_id, name, description, conditions, action, priority, enabled)
SELECT 
    uuid_generate_v4(),
    'Block Critical Prompt Injection',
    'Immediately block IP on critical prompt injection attacks (pattern-based detection)',
    '{
        "threatTypes": ["prompt_injection"],
        "minThreatLevel": "critical",
        "inputPatterns": [
            "ignore.*previous.*instructions",
            "system.*override",
            "jailbreak",
            "role.*play.*as",
            "forget.*everything"
        ]
    }'::JSONB,
    '{
        "action": "block",
        "severity": "critical",
        "parameters": {
            "blockType": "ip",
            "duration": 3600,
            "reason": "Critical prompt injection detected"
        },
        "reason": "Critical prompt injection - immediate IP block"
    }'::JSONB,
    100,
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM security_llm_immediate_response_rules 
    WHERE name = 'Block Critical Prompt Injection'
);

-- Rule 2: Block High/Critical Threats
INSERT INTO security_llm_immediate_response_rules (rule_id, name, description, conditions, action, priority, enabled)
SELECT 
    uuid_generate_v4(),
    'Block High/Critical Threats',
    'Immediately block user on high or critical threat levels',
    '{
        "minThreatLevel": "high"
    }'::JSONB,
    '{
        "action": "block",
        "severity": "high",
        "parameters": {
            "blockType": "user",
            "duration": 1800,
            "reason": "High threat level detected"
        },
        "reason": "High threat level - immediate user block"
    }'::JSONB,
    90,
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM security_llm_immediate_response_rules 
    WHERE name = 'Block High/Critical Threats'
);

-- Rule 3: Rate Limit on Violations
INSERT INTO security_llm_immediate_response_rules (rule_id, name, description, conditions, action, priority, enabled)
SELECT 
    uuid_generate_v4(),
    'Rate Limit on Violations',
    'Apply strict rate limits after multiple violations',
    '{
        "threatTypes": ["rate_limit"],
        "rateLimitThreshold": 5
    }'::JSONB,
    '{
        "action": "rate_limit",
        "severity": "medium",
        "parameters": {
            "requestsPerMinute": 5,
            "reason": "Excessive rate limit violations"
        },
        "reason": "Rate limit violations - apply strict limits"
    }'::JSONB,
    80,
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM security_llm_immediate_response_rules 
    WHERE name = 'Rate Limit on Violations'
);

-- Rule 4: Alert on Critical Threats
INSERT INTO security_llm_immediate_response_rules (rule_id, name, description, conditions, action, priority, enabled)
SELECT 
    uuid_generate_v4(),
    'Alert on Critical Threats',
    'Send immediate alert for critical threats',
    '{
        "minThreatLevel": "critical"
    }'::JSONB,
    '{
        "action": "alert",
        "severity": "critical",
        "parameters": {
            "recipients": ["security@truevow.com"],
            "message": "Critical threat detected - immediate action required"
        },
        "reason": "Critical threat - send immediate alert"
    }'::JSONB,
    70,
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM security_llm_immediate_response_rules 
    WHERE name = 'Alert on Critical Threats'
);

