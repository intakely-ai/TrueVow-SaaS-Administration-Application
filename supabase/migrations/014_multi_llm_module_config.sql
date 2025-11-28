-- =====================================================
-- Multi-LLM Module Configuration
-- Migration: 014_multi_llm_module_config
-- Created: 2025-01-19
-- =====================================================
-- 
-- PURPOSE: Support different LLM providers/models per module
-- - Sales: OpenAI
-- - Support: Claude + Kimi K2
-- - Other modules can have their own LLM configs
-- =====================================================

-- Drop old single config table if exists (will be replaced)
-- ALTER TABLE support_ai_config RENAME TO support_ai_config_old;

-- =====================================================
-- SECTION 1: MODULE-BASED LLM CONFIGURATION
-- =====================================================

-- 1.1 MODULE LLM CONFIGURATION
CREATE TABLE module_llm_config (
    config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Module Identification
    module_name VARCHAR(100) NOT NULL UNIQUE,  -- 'support', 'sales', 'intake', etc.
    module_display_name VARCHAR(255) NOT NULL,
    module_description TEXT,
    
    -- Primary LLM Provider
    primary_llm_provider VARCHAR(50) NOT NULL DEFAULT 'openai' CHECK (primary_llm_provider IN (
        'openai', 'anthropic', 'kimi', 'custom'
    )),
    primary_llm_model VARCHAR(100) NOT NULL DEFAULT 'gpt-4',
    primary_llm_api_key_encrypted TEXT,  -- Encrypted API key
    primary_llm_temperature DECIMAL(3,2) DEFAULT 0.7 CHECK (primary_llm_temperature >= 0 AND primary_llm_temperature <= 2),
    primary_llm_max_tokens INTEGER DEFAULT 1000,
    
    -- Secondary LLM Provider (for fallback or ensemble)
    secondary_llm_provider VARCHAR(50) CHECK (secondary_llm_provider IN (
        'openai', 'anthropic', 'kimi', 'custom'
    )),
    secondary_llm_model VARCHAR(100),
    secondary_llm_api_key_encrypted TEXT,
    secondary_llm_temperature DECIMAL(3,2) DEFAULT 0.7,
    secondary_llm_max_tokens INTEGER DEFAULT 1000,
    
    -- Ensemble Strategy (if using multiple LLMs)
    use_ensemble BOOLEAN DEFAULT FALSE,
    ensemble_strategy VARCHAR(50) CHECK (ensemble_strategy IN (
        'primary_only',      -- Use primary LLM only
        'fallback',          -- Use secondary if primary fails
        'consensus',         -- Use both, take consensus
        'weighted_average'   -- Weighted average of responses
    )),
    
    -- Feature Flags
    is_enabled BOOLEAN DEFAULT TRUE,
    auto_respond_enabled BOOLEAN DEFAULT FALSE,
    suggest_responses_enabled BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES system_admin_users(admin_id)
);

COMMENT ON TABLE module_llm_config IS 'Per-module LLM configuration (Sales: OpenAI, Support: Claude+Kimi, etc.)';

-- Insert default configs
INSERT INTO module_llm_config (module_name, module_display_name, module_description, primary_llm_provider, primary_llm_model, use_ensemble, ensemble_strategy)
VALUES 
    ('support', 'Customer Support', 'LLM configuration for customer support module', 'anthropic', 'claude-3-opus', TRUE, 'consensus'),
    ('sales', 'Sales', 'LLM configuration for sales module', 'openai', 'gpt-4', FALSE, 'primary_only'),
    ('intake', 'Intake', 'LLM configuration for intake module', 'openai', 'gpt-4', FALSE, 'primary_only');

-- 1.2 MODULE LLM RESPONSES (Track responses per module)
CREATE TABLE module_llm_responses (
    response_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Context
    module_name VARCHAR(100) NOT NULL REFERENCES module_llm_config(module_name),
    context_id UUID,  -- ticket_id, lead_id, etc. (flexible)
    context_type VARCHAR(50),  -- 'support_ticket', 'sales_lead', 'intake_call', etc.
    
    -- Query
    query_text TEXT NOT NULL,
    retrieved_context JSONB,  -- Retrieved knowledge base articles, etc.
    
    -- Primary LLM Response
    primary_response_text TEXT,
    primary_confidence_score DECIMAL(5,4) CHECK (primary_confidence_score >= 0 AND primary_confidence_score <= 1),
    primary_llm_provider VARCHAR(50),
    primary_llm_model VARCHAR(100),
    primary_llm_tokens_used INTEGER,
    primary_llm_cost DECIMAL(10,6),
    
    -- Secondary LLM Response (if using ensemble)
    secondary_response_text TEXT,
    secondary_confidence_score DECIMAL(5,4),
    secondary_llm_provider VARCHAR(50),
    secondary_llm_model VARCHAR(100),
    secondary_llm_tokens_used INTEGER,
    secondary_llm_cost DECIMAL(10,6),
    
    -- Final Response (after ensemble)
    final_response_text TEXT,
    final_confidence_score DECIMAL(5,4),
    response_type VARCHAR(50) NOT NULL CHECK (response_type IN (
        'auto_responded', 'suggested', 'escalated'
    )),
    
    -- Human Review
    human_reviewed BOOLEAN DEFAULT FALSE,
    human_approved BOOLEAN,
    human_feedback TEXT,
    reviewed_by UUID REFERENCES system_admin_users(admin_id),
    reviewed_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE module_llm_responses IS 'LLM responses per module with ensemble support';

CREATE INDEX idx_module_llm_responses_module ON module_llm_responses(module_name);
CREATE INDEX idx_module_llm_responses_context ON module_llm_responses(context_id, context_type);
CREATE INDEX idx_module_llm_responses_confidence ON module_llm_responses(final_confidence_score);

-- =====================================================
-- SECTION 2: ESCALATION MANAGEMENT
-- =====================================================

-- 2.1 ESCALATION RULES
CREATE TABLE support_escalation_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Rule Identification
    rule_name VARCHAR(255) NOT NULL,
    rule_description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0,  -- Higher priority = checked first
    
    -- Trigger Conditions
    trigger_conditions JSONB NOT NULL,  -- {'status': 'open', 'priority': 'urgent', 'ai_confidence': {'lt': 0.5}}
    
    -- Escalation Actions
    escalate_to_user_id UUID REFERENCES system_admin_users(admin_id),
    escalate_to_team VARCHAR(100),  -- 'support', 'sales', 'engineering', etc.
    escalate_priority VARCHAR(50) CHECK (escalate_priority IN ('low', 'medium', 'high', 'urgent')),
    escalate_message TEXT,
    auto_assign BOOLEAN DEFAULT FALSE,
    
    -- Notification Settings
    notify_on_escalation BOOLEAN DEFAULT TRUE,
    notify_channels TEXT[],  -- ['email', 'slack', 'sms']
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES system_admin_users(admin_id),
    updated_by UUID REFERENCES system_admin_users(admin_id)
);

COMMENT ON TABLE support_escalation_rules IS 'Rules for automatic escalation of support tickets';

-- 2.2 ESCALATION HISTORY
CREATE TABLE support_escalation_history (
    escalation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    
    -- Escalation Details
    escalated_from_user_id UUID REFERENCES system_admin_users(admin_id),
    escalated_to_user_id UUID REFERENCES system_admin_users(admin_id),
    escalated_to_team VARCHAR(100),
    escalation_reason TEXT,
    escalation_rule_id UUID REFERENCES support_escalation_rules(rule_id),
    
    -- Status
    escalation_status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (escalation_status IN (
        'pending', 'accepted', 'rejected', 'resolved'
    )),
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES system_admin_users(admin_id)
);

COMMENT ON TABLE support_escalation_history IS 'History of ticket escalations';

CREATE INDEX idx_support_escalation_history_ticket ON support_escalation_history(ticket_id);
CREATE INDEX idx_support_escalation_history_status ON support_escalation_history(escalation_status);

-- =====================================================
-- SECTION 3: CONVERSATION PARTICIPANTS (Add to Conversation)
-- =====================================================

-- 3.1 CONVERSATION PARTICIPANTS
CREATE TABLE support_conversation_participants (
    participant_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    
    -- Participation Details
    added_by UUID REFERENCES system_admin_users(admin_id),
    added_at TIMESTAMPTZ DEFAULT NOW(),
    role VARCHAR(50) DEFAULT 'participant' CHECK (role IN (
        'owner',        -- Ticket owner/assignee
        'participant',  -- Added to conversation
        'watcher'       -- Watching but not actively participating
    )),
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Notification Preferences
    notify_on_new_message BOOLEAN DEFAULT TRUE,
    notify_on_status_change BOOLEAN DEFAULT TRUE,
    notify_on_escalation BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    removed_at TIMESTAMPTZ,
    removed_by UUID REFERENCES system_admin_users(admin_id)
);

COMMENT ON TABLE support_conversation_participants IS 'Team members added to conversations (like Basecamp/Slack)';

CREATE UNIQUE INDEX idx_support_conversation_participants_unique ON support_conversation_participants(ticket_id, user_id) WHERE is_active = TRUE;
CREATE INDEX idx_support_conversation_participants_ticket ON support_conversation_participants(ticket_id);
CREATE INDEX idx_support_conversation_participants_user ON support_conversation_participants(user_id);
CREATE INDEX idx_support_conversation_participants_active ON support_conversation_participants(ticket_id, is_active) WHERE is_active = TRUE;

-- =====================================================
-- SECTION 4: HELPER FUNCTIONS
-- =====================================================

-- Function to check escalation rules
CREATE OR REPLACE FUNCTION check_escalation_rules(ticket_uuid UUID)
RETURNS TABLE (
    rule_id UUID,
    escalate_to_user_id UUID,
    escalate_to_team VARCHAR,
    escalate_priority VARCHAR,
    escalate_message TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        er.rule_id,
        er.escalate_to_user_id,
        er.escalate_to_team,
        er.escalate_priority,
        er.escalate_message
    FROM support_escalation_rules er
    CROSS JOIN support_tickets t
    WHERE 
        t.ticket_id = ticket_uuid
        AND er.is_active = TRUE
        -- TODO: Implement condition matching logic
        -- This is a placeholder - actual condition matching should be done in application code
    ORDER BY er.priority DESC
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- SECTION 5: ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE module_llm_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE module_llm_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_escalation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_escalation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_conversation_participants ENABLE ROW LEVEL SECURITY;

-- Policies: System admins can manage everything
CREATE POLICY "System admins can manage LLM config"
    ON module_llm_config FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM system_admin_users
            WHERE admin_id = auth.uid()::UUID
            AND role IN ('super_admin', 'admin')
        )
    );

CREATE POLICY "System admins can view LLM responses"
    ON module_llm_responses FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM system_admin_users
            WHERE admin_id = auth.uid()::UUID
        )
    );

CREATE POLICY "Support team can manage escalations"
    ON support_escalation_rules FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM system_admin_users
            WHERE admin_id = auth.uid()::UUID
            AND role IN ('super_admin', 'admin', 'support')
        )
    );

CREATE POLICY "Support team can view escalation history"
    ON support_escalation_history FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM system_admin_users
            WHERE admin_id = auth.uid()::UUID
        )
    );

CREATE POLICY "Support team can manage participants"
    ON support_conversation_participants FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM system_admin_users
            WHERE admin_id = auth.uid()::UUID
        )
    );

