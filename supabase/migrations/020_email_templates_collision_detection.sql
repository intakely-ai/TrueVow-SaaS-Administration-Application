-- ============================================================================
-- Migration: Email Templates, Canned Responses, Collision Detection, CSAT
-- Date: 2025-01-20
-- Description: Adds email templates, canned responses, collision detection, and CSAT surveys
-- ============================================================================

-- ============================================================================
-- TABLE: support_email_templates
-- Purpose: Store email templates for quick replies
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_email_templates (
    template_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_name VARCHAR(255) NOT NULL,
    template_subject VARCHAR(500),
    template_body TEXT NOT NULL,
    template_type VARCHAR(50) DEFAULT 'canned_response' CHECK (template_type IN (
        'canned_response',  -- Quick reply templates
        'email_template',   -- Full email templates
        'macro'             -- Keyboard shortcuts
    )),
    
    -- Organization
    category VARCHAR(100),  -- 'greeting', 'closing', 'technical', 'billing', etc.
    tags TEXT[],  -- ['refund', 'technical', 'urgent']
    
    -- Ownership
    is_shared BOOLEAN DEFAULT TRUE,  -- Shared with team or personal
    created_by UUID REFERENCES system_admin_users(admin_id),
    team_id UUID REFERENCES support_teams(team_id) ON DELETE SET NULL,  -- Team-specific templates
    
    -- Usage tracking
    usage_count INTEGER DEFAULT 0,
    last_used_at TIMESTAMPTZ,
    
    -- Variables/Placeholders
    variables TEXT[],  -- ['{{customer_name}}', '{{ticket_number}}', '{{agent_name}}']
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_support_email_templates_category ON support_email_templates(category) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_email_templates_tags ON support_email_templates USING GIN(tags) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_email_templates_shared ON support_email_templates(is_shared, created_by) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_email_templates_active ON support_email_templates(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- ============================================================================
-- TABLE: support_ticket_collisions
-- Purpose: Track who is currently viewing/editing a ticket to prevent conflicts
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_ticket_collisions (
    collision_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    
    -- Activity tracking
    activity_type VARCHAR(50) NOT NULL CHECK (activity_type IN (
        'viewing',      -- User is viewing the ticket
        'typing',       -- User is typing a reply
        'editing'        -- User is editing ticket details
    )),
    
    -- Timestamps
    started_at TIMESTAMPTZ DEFAULT NOW(),
    last_activity_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Expiration (auto-cleanup after 5 minutes of inactivity)
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '5 minutes'),
    
    -- Metadata
    user_agent TEXT,
    ip_address INET
);

CREATE INDEX IF NOT EXISTS idx_support_ticket_collisions_ticket ON support_ticket_collisions(ticket_id);
CREATE INDEX IF NOT EXISTS idx_support_ticket_collisions_user ON support_ticket_collisions(user_id);
CREATE INDEX IF NOT EXISTS idx_support_ticket_collisions_expires ON support_ticket_collisions(expires_at) WHERE expires_at > NOW();
CREATE UNIQUE INDEX IF NOT EXISTS idx_support_ticket_collisions_unique ON support_ticket_collisions(ticket_id, user_id) WHERE expires_at > NOW();

-- Function to clean up expired collisions
CREATE OR REPLACE FUNCTION cleanup_expired_collisions()
RETURNS void AS $$
BEGIN
    DELETE FROM support_ticket_collisions
    WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TABLE: support_csat_surveys
-- Purpose: Store CSAT (Customer Satisfaction) and NPS surveys
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_csat_surveys (
    survey_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    
    -- Survey Type
    survey_type VARCHAR(50) NOT NULL CHECK (survey_type IN (
        'csat',  -- Customer Satisfaction (1-5 stars)
        'nps',   -- Net Promoter Score (0-10)
        'ces'    -- Customer Effort Score (1-7)
    )),
    
    -- Survey Data
    rating INTEGER NOT NULL CHECK (
        (survey_type = 'csat' AND rating >= 1 AND rating <= 5) OR
        (survey_type = 'nps' AND rating >= 0 AND rating <= 10) OR
        (survey_type = 'ces' AND rating >= 1 AND rating <= 7)
    ),
    
    -- Optional feedback
    comment TEXT,
    feedback_categories TEXT[],  -- ['response_time', 'helpfulness', 'resolution']
    
    -- Customer Info
    customer_email VARCHAR(255),
    customer_name VARCHAR(255),
    tenant_id UUID REFERENCES core_tenants(tenant_id) ON DELETE SET NULL,
    
    -- Agent/Ticket Info
    agent_id UUID REFERENCES system_admin_users(admin_id) ON DELETE SET NULL,
    ticket_number VARCHAR(100),
    
    -- Survey Metadata
    survey_sent_at TIMESTAMPTZ,
    survey_completed_at TIMESTAMPTZ DEFAULT NOW(),
    survey_channel VARCHAR(50),  -- 'email', 'sms', 'in_app', 'web'
    
    -- Follow-up
    follow_up_sent BOOLEAN DEFAULT FALSE,
    follow_up_sent_at TIMESTAMPTZ,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_csat_surveys_ticket ON support_csat_surveys(ticket_id);
CREATE INDEX IF NOT EXISTS idx_support_csat_surveys_type ON support_csat_surveys(survey_type);
CREATE INDEX IF NOT EXISTS idx_support_csat_surveys_rating ON support_csat_surveys(survey_type, rating);
CREATE INDEX IF NOT EXISTS idx_support_csat_surveys_agent ON support_csat_surveys(agent_id) WHERE agent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_support_csat_surveys_tenant ON support_csat_surveys(tenant_id) WHERE tenant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_support_csat_surveys_completed ON support_csat_surveys(survey_completed_at) WHERE survey_completed_at IS NOT NULL;

-- ============================================================================
-- TABLE: support_analytics_metrics
-- Purpose: Store aggregated analytics metrics for reporting
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_analytics_metrics (
    metric_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Time Period
    metric_date DATE NOT NULL,
    metric_hour INTEGER CHECK (metric_hour >= 0 AND metric_hour <= 23),  -- NULL = daily aggregate
    metric_type VARCHAR(50) NOT NULL CHECK (metric_type IN (
        'ticket_volume',
        'response_time',
        'resolution_time',
        'first_response_time',
        'csat_score',
        'nps_score',
        'agent_performance',
        'channel_performance',
        'category_performance'
    )),
    
    -- Dimensions
    tenant_id UUID REFERENCES core_tenants(tenant_id) ON DELETE SET NULL,
    agent_id UUID REFERENCES system_admin_users(admin_id) ON DELETE SET NULL,
    channel VARCHAR(50),  -- 'email', 'sms', 'chat', 'call'
    category VARCHAR(100),
    status VARCHAR(50),
    
    -- Metrics
    metric_value DECIMAL(12,4),  -- Numeric value (e.g., average response time in seconds)
    metric_count INTEGER,  -- Count (e.g., number of tickets)
    metric_percentage DECIMAL(5,2),  -- Percentage (e.g., CSAT %)
    
    -- Aggregations
    p50_value DECIMAL(12,4),  -- Median
    p95_value DECIMAL(12,4),  -- 95th percentile
    p99_value DECIMAL(12,4),  -- 99th percentile
    min_value DECIMAL(12,4),
    max_value DECIMAL(12,4),
    
    -- Metadata
    calculated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Unique constraint
    UNIQUE(metric_date, metric_hour, metric_type, tenant_id, agent_id, channel, category, status)
);

CREATE INDEX IF NOT EXISTS idx_support_analytics_metrics_date ON support_analytics_metrics(metric_date);
CREATE INDEX IF NOT EXISTS idx_support_analytics_metrics_type ON support_analytics_metrics(metric_type);
CREATE INDEX IF NOT EXISTS idx_support_analytics_metrics_tenant ON support_analytics_metrics(tenant_id) WHERE tenant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_support_analytics_metrics_agent ON support_analytics_metrics(agent_id) WHERE agent_id IS NOT NULL;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Update updated_at timestamp
CREATE TRIGGER update_support_email_templates_updated_at
    BEFORE UPDATE ON support_email_templates
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_support_csat_surveys_updated_at
    BEFORE UPDATE ON support_csat_surveys
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- Auto-cleanup expired collisions (runs every minute via cron)
-- Note: This should be set up as a cron job in production

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE support_email_templates IS 'Email templates and canned responses for support agents';
COMMENT ON TABLE support_ticket_collisions IS 'Tracks active users on tickets to prevent collision (multiple agents replying)';
COMMENT ON TABLE support_csat_surveys IS 'Customer satisfaction surveys (CSAT, NPS, CES)';
COMMENT ON TABLE support_analytics_metrics IS 'Aggregated analytics metrics for reporting and dashboards';

