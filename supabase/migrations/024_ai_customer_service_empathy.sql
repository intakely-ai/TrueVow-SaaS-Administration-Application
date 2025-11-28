-- ============================================================================
-- Migration: AI Customer Service with Empathy
-- Date: 2025-01-20
-- Description: Adds AI customer service capabilities with empathetic responses
-- ============================================================================

-- ============================================================================
-- TABLE: ai_customer_service_config
-- Purpose: Configuration for AI customer service capabilities
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_customer_service_config (
    config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- AI Settings
    llm_provider VARCHAR(50) DEFAULT 'openai' CHECK (llm_provider IN ('openai', 'anthropic', 'google')),
    llm_model VARCHAR(100) DEFAULT 'gpt-4',
    llm_temperature DECIMAL(3,2) DEFAULT 0.7,
    
    -- Empathy Settings
    empathy_enabled BOOLEAN DEFAULT TRUE,
    emotion_detection_enabled BOOLEAN DEFAULT TRUE,
    sentiment_analysis_enabled BOOLEAN DEFAULT TRUE,
    
    -- Response Style
    response_tone VARCHAR(50) DEFAULT 'empathetic' CHECK (response_tone IN (
        'empathetic',
        'professional',
        'friendly',
        'formal'
    )),
    
    -- Transparency Settings
    disclose_limitations BOOLEAN DEFAULT TRUE,
    disclose_ai_nature BOOLEAN DEFAULT TRUE,  -- "I'm an AI assistant"
    show_escalation_options BOOLEAN DEFAULT TRUE,
    
    -- Capability Management
    auto_respond_enabled BOOLEAN DEFAULT TRUE,
    auto_escalate_frustration BOOLEAN DEFAULT TRUE,  -- Auto-escalate after N frustrated messages
    max_auto_responses INTEGER DEFAULT 5,  -- Max AI responses before escalation
    
    -- Escalation Rules
    escalation_triggers JSONB DEFAULT '{}',
    -- Example: {"frustration_score": 0.8, "refund_request": true, "billing_dispute": true}
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES system_admin_users(admin_id)
);

CREATE INDEX IF NOT EXISTS idx_ai_customer_service_config_tenant ON ai_customer_service_config(tenant_id);

-- ============================================================================
-- TABLE: ai_customer_service_capabilities
-- Purpose: Define what AI can and cannot handle
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_customer_service_capabilities (
    capability_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Capability Definition
    capability_name VARCHAR(255) NOT NULL,  -- e.g., "Process refunds", "Answer billing questions"
    capability_category VARCHAR(100),  -- 'billing', 'technical', 'account', 'general'
    capability_description TEXT,
    
    -- Scope
    can_handle BOOLEAN DEFAULT TRUE,  -- Can AI handle this?
    requires_verification BOOLEAN DEFAULT FALSE,  -- Requires human verification?
    auto_escalate BOOLEAN DEFAULT FALSE,  -- Always escalate to human?
    
    -- Limitations
    limitations TEXT[],  -- Array of limitations
    -- Example: ["Only for recent invoices", "Within 30 days", "Up to $100"]
    
    -- Conditions
    conditions JSONB DEFAULT '{}',
    -- Example: {"max_amount": 100, "time_limit_days": 30, "requires_account_verification": true}
    
    -- Response Templates
    success_message_template TEXT,
    limitation_message_template TEXT,
    escalation_message_template TEXT,
    
    -- Priority
    priority INTEGER DEFAULT 0,  -- Higher = more important
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_capabilities_tenant ON ai_customer_service_capabilities(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_capabilities_category ON ai_customer_service_capabilities(capability_category);
CREATE INDEX IF NOT EXISTS idx_ai_capabilities_active ON ai_customer_service_capabilities(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- TABLE: ai_customer_service_conversations
-- Purpose: Track AI customer service interactions
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_customer_service_conversations (
    conversation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Conversation State
    customer_email VARCHAR(255) NOT NULL,
    conversation_context JSONB DEFAULT '{}',  -- Maintains context across messages
    emotion_history JSONB DEFAULT '[]',  -- Track emotion changes
    sentiment_scores JSONB DEFAULT '[]',  -- Track sentiment over time
    
    -- AI Interaction
    ai_responses_count INTEGER DEFAULT 0,
    last_ai_response_at TIMESTAMPTZ,
    escalation_reason TEXT,  -- Why was it escalated?
    escalated_at TIMESTAMPTZ,
    escalated_to UUID REFERENCES system_admin_users(admin_id),
    
    -- Capability Usage
    capabilities_used TEXT[],  -- Which capabilities were used
    limitations_encountered TEXT[],  -- What limitations were hit
    
    -- Status
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN (
        'active',  -- AI is handling
        'escalated',  -- Escalated to human
        'resolved',  -- Resolved by AI
        'closed'
    )),
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_ticket ON ai_customer_service_conversations(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_tenant ON ai_customer_service_conversations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_status ON ai_customer_service_conversations(status);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_customer ON ai_customer_service_conversations(customer_email);

-- ============================================================================
-- TABLE: ai_customer_service_responses
-- Purpose: Store AI-generated responses with empathy analysis
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_customer_service_responses (
    response_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID REFERENCES ai_customer_service_conversations(conversation_id) ON DELETE CASCADE,
    ticket_id UUID REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    
    -- Customer Message Analysis
    customer_message TEXT NOT NULL,
    detected_emotion VARCHAR(50),  -- 'frustrated', 'angry', 'confused', 'neutral', 'happy'
    sentiment_score DECIMAL(3,2),  -- -1.0 to 1.0
    urgency_score DECIMAL(3,2),  -- 0.0 to 1.0
    
    -- AI Response
    ai_response_text TEXT NOT NULL,
    empathy_level DECIMAL(3,2),  -- How empathetic was the response (0.0 to 1.0)
    response_type VARCHAR(50),  -- 'answer', 'escalation', 'limitation_disclosure', 'capability_list'
    
    -- Capabilities Used
    capabilities_used TEXT[],
    limitations_disclosed TEXT[],
    
    -- Transparency
    disclosed_ai_nature BOOLEAN DEFAULT FALSE,
    disclosed_limitations BOOLEAN DEFAULT FALSE,
    offered_escalation BOOLEAN DEFAULT FALSE,
    
    -- LLM Metadata
    llm_provider VARCHAR(50),
    llm_model VARCHAR(100),
    llm_tokens_used INTEGER,
    llm_cost DECIMAL(10,6),
    
    -- Human Review
    human_reviewed BOOLEAN DEFAULT FALSE,
    human_approved BOOLEAN,
    human_feedback TEXT,
    reviewed_by UUID REFERENCES system_admin_users(admin_id),
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_responses_conversation ON ai_customer_service_responses(conversation_id);
CREATE INDEX IF NOT EXISTS idx_ai_responses_ticket ON ai_customer_service_responses(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ai_responses_emotion ON ai_customer_service_responses(detected_emotion);
CREATE INDEX IF NOT EXISTS idx_ai_responses_sentiment ON ai_customer_service_responses(sentiment_score);

-- ============================================================================
-- TABLE: ai_escalation_rules
-- Purpose: Define when to escalate to human agents
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_escalation_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Rule Definition
    rule_name VARCHAR(255) NOT NULL,
    rule_description TEXT,
    
    -- Trigger Conditions
    trigger_conditions JSONB NOT NULL,
    -- Example: {
    --   "frustration_score": { "gte": 0.8 },
    --   "ai_responses_count": { "gte": 5 },
    --   "keywords": ["refund", "cancel", "dispute"],
    --   "sentiment_score": { "lt": -0.5 }
    -- }
    
    -- Escalation Action
    escalation_message TEXT,  -- Message to customer when escalating
    escalation_priority VARCHAR(50) DEFAULT 'normal',
    assign_to_team UUID REFERENCES support_teams(team_id),
    assign_to_user UUID REFERENCES system_admin_users(admin_id),
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0,  -- Rule evaluation order
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_escalation_rules_tenant ON ai_escalation_rules(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_escalation_rules_active ON ai_escalation_rules(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_ai_customer_service_config_updated_at
    BEFORE UPDATE ON ai_customer_service_config
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_ai_customer_service_capabilities_updated_at
    BEFORE UPDATE ON ai_customer_service_capabilities
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_ai_customer_service_conversations_updated_at
    BEFORE UPDATE ON ai_customer_service_conversations
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_ai_escalation_rules_updated_at
    BEFORE UPDATE ON ai_escalation_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE ai_customer_service_config IS 'Configuration for empathetic AI customer service';
COMMENT ON TABLE ai_customer_service_capabilities IS 'Defines what AI can and cannot handle with limitations';
COMMENT ON TABLE ai_customer_service_conversations IS 'Tracks AI customer service interactions with emotion/sentiment tracking';
COMMENT ON TABLE ai_customer_service_responses IS 'Stores AI responses with empathy analysis and transparency metrics';
COMMENT ON TABLE ai_escalation_rules IS 'Rules for when to escalate AI conversations to human agents';

