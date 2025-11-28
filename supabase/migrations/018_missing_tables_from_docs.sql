-- =====================================================
-- Missing Tables from Documentation Review
-- Migration: 018_missing_tables_from_docs
-- Created: 2025-01-19
-- =====================================================
-- 
-- PURPOSE: Create all tables mentioned in documentation but never migrated
-- Source: Review of 21+ .md documentation files
-- Total: 23 missing tables
-- =====================================================

-- =====================================================
-- SECTION 1: MARKETING TABLES (7 tables)
-- =====================================================

-- 1.1 Marketing Campaigns (General)
CREATE TABLE IF NOT EXISTS marketing_campaigns (
    campaign_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_name VARCHAR(255) NOT NULL,
    channel VARCHAR(50) NOT NULL CHECK (channel IN ('linkedin', 'facebook', 'google', 'instagram', 'twitter', 'other')),
    status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'completed', 'cancelled')),
    start_date DATE,
    end_date DATE,
    budget_amount DECIMAL(10, 2) DEFAULT 0,
    spend_amount DECIMAL(10, 2) DEFAULT 0,
    impressions INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0,
    conversions INTEGER DEFAULT 0,
    conversion_rate DECIMAL(5, 2),
    cost_per_click DECIMAL(10, 2),
    cost_per_conversion DECIMAL(10, 2),
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_channel ON marketing_campaigns(channel) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_status ON marketing_campaigns(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_dates ON marketing_campaigns(start_date, end_date) WHERE deleted_at IS NULL;

-- 1.2 Marketing Email Campaigns
CREATE TABLE IF NOT EXISTS marketing_email_campaigns (
    campaign_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_name VARCHAR(255) NOT NULL,
    campaign_type VARCHAR(50) CHECK (campaign_type IN ('newsletter', 'drip', 'announcement', 'promotional', 'transactional')),
    subject_line VARCHAR(255) NOT NULL,
    from_email VARCHAR(255) NOT NULL,
    from_name VARCHAR(255),
    template_id UUID, -- References email template if exists
    status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'paused', 'cancelled')),
    scheduled_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    total_recipients INTEGER DEFAULT 0,
    delivered_count INTEGER DEFAULT 0,
    opened_count INTEGER DEFAULT 0,
    clicked_count INTEGER DEFAULT 0,
    bounced_count INTEGER DEFAULT 0,
    unsubscribed_count INTEGER DEFAULT 0,
    open_rate DECIMAL(5, 2),
    click_rate DECIMAL(5, 2),
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_marketing_email_campaigns_status ON marketing_email_campaigns(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_email_campaigns_scheduled ON marketing_email_campaigns(scheduled_at) WHERE scheduled_at IS NOT NULL AND deleted_at IS NULL;

-- 1.3 Marketing SMS Campaigns
CREATE TABLE IF NOT EXISTS marketing_sms_campaigns (
    campaign_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_name VARCHAR(255) NOT NULL,
    message_text TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'paused', 'cancelled')),
    scheduled_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    total_recipients INTEGER DEFAULT 0,
    delivered_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    opt_out_count INTEGER DEFAULT 0,
    delivery_rate DECIMAL(5, 2),
    tcpa_compliant BOOLEAN DEFAULT TRUE, -- TCPA compliance flag
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_marketing_sms_campaigns_status ON marketing_sms_campaigns(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_sms_campaigns_tcpa ON marketing_sms_campaigns(tcpa_compliant) WHERE tcpa_compliant = TRUE AND deleted_at IS NULL;

-- 1.4 Marketing WhatsApp Campaigns
CREATE TABLE IF NOT EXISTS marketing_whatsapp_campaigns (
    campaign_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_name VARCHAR(255) NOT NULL,
    message_text TEXT NOT NULL,
    media_url TEXT, -- For images/videos
    status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'paused', 'cancelled')),
    scheduled_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    total_recipients INTEGER DEFAULT 0,
    delivered_count INTEGER DEFAULT 0,
    read_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    delivery_rate DECIMAL(5, 2),
    read_rate DECIMAL(5, 2),
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

-- 1.5 Marketing Blog Posts
CREATE TABLE IF NOT EXISTS marketing_blog_posts (
    post_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    content TEXT,
    excerpt TEXT,
    author_id UUID, -- References system_admin_users
    status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    published_at TIMESTAMPTZ,
    seo_title VARCHAR(255),
    seo_description TEXT,
    seo_keywords TEXT[],
    view_count INTEGER DEFAULT 0,
    share_count INTEGER DEFAULT 0,
    category VARCHAR(100),
    tags TEXT[],
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_marketing_blog_posts_status ON marketing_blog_posts(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_blog_posts_published ON marketing_blog_posts(published_at) WHERE published_at IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_blog_posts_slug ON marketing_blog_posts(slug) WHERE deleted_at IS NULL;

-- 1.6 Marketing Videos
CREATE TABLE IF NOT EXISTS marketing_videos (
    video_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    video_url TEXT NOT NULL,
    thumbnail_url TEXT,
    platform VARCHAR(50) CHECK (platform IN ('youtube', 'vimeo', 'self_hosted', 'other')),
    platform_video_id VARCHAR(255), -- External platform video ID
    duration_seconds INTEGER,
    status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    published_at TIMESTAMPTZ,
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    share_count INTEGER DEFAULT 0,
    category VARCHAR(100),
    tags TEXT[],
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_marketing_videos_platform ON marketing_videos(platform) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_videos_status ON marketing_videos(status) WHERE deleted_at IS NULL;

-- 1.7 System Marketing Integrations
CREATE TABLE IF NOT EXISTS system_marketing_integrations (
    integration_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    marketing_record_type VARCHAR(50) NOT NULL CHECK (marketing_record_type IN ('demo_request', 'application', 'contact_form', 'other')),
    marketing_record_id UUID,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_system_marketing_integrations_tenant ON system_marketing_integrations(tenant_id) WHERE tenant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_system_marketing_integrations_status ON system_marketing_integrations(status) WHERE status IN ('pending', 'processing');
CREATE INDEX IF NOT EXISTS idx_system_marketing_integrations_record ON system_marketing_integrations(marketing_record_type, marketing_record_id);

-- =====================================================
-- SECTION 2: SALES/LEADS TABLES (2 tables)
-- =====================================================

-- 2.1 Partners
CREATE TABLE IF NOT EXISTS partners (
    partner_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    partner_name VARCHAR(255) NOT NULL,
    partner_type VARCHAR(50) CHECK (partner_type IN ('referral_network', 'strategic_partner', 'technology_partner', 'affiliate', 'other')),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    contact_name VARCHAR(255),
    website_url TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending', 'suspended')),
    commission_rate DECIMAL(5, 2), -- Percentage commission
    notes TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_partners_type ON partners(partner_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_partners_status ON partners(status) WHERE deleted_at IS NULL;

-- 2.2 Territories
CREATE TABLE IF NOT EXISTS territories (
    territory_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    territory_name VARCHAR(255) NOT NULL,
    region VARCHAR(100),
    country VARCHAR(100) DEFAULT 'USA',
    state_province VARCHAR(100),
    assigned_team_id UUID, -- References organization_teams when created
    assigned_user_id UUID, -- References system_admin_users
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_territories_region ON territories(region) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_territories_active ON territories(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- =====================================================
-- SECTION 3: CUSTOMER SUCCESS TABLES (1 table)
-- =====================================================

-- 3.1 Customer Success Metrics
CREATE TABLE IF NOT EXISTS customer_success_metrics (
    metric_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    metric_date DATE NOT NULL,
    health_score INTEGER CHECK (health_score >= 0 AND health_score <= 100), -- 0-100
    onboarding_progress_pct INTEGER CHECK (onboarding_progress_pct >= 0 AND onboarding_progress_pct <= 100),
    adoption_score INTEGER CHECK (adoption_score >= 0 AND adoption_score <= 100),
    churn_risk_score INTEGER CHECK (churn_risk_score >= 0 AND churn_risk_score <= 100),
    engagement_score INTEGER CHECK (engagement_score >= 0 AND engagement_score <= 100),
    nps_score INTEGER, -- Net Promoter Score
    usage_trend VARCHAR(20) CHECK (usage_trend IN ('increasing', 'stable', 'decreasing')),
    notes TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID,
    
    UNIQUE(tenant_id, metric_date)
);

CREATE INDEX IF NOT EXISTS idx_customer_success_metrics_tenant ON customer_success_metrics(tenant_id, metric_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_customer_success_metrics_health ON customer_success_metrics(health_score) WHERE health_score < 50 AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_customer_success_metrics_churn ON customer_success_metrics(churn_risk_score) WHERE churn_risk_score > 70 AND deleted_at IS NULL;

-- =====================================================
-- SECTION 4: BILLING TABLES (2 tables)
-- =====================================================

-- 4.1 Billing Discounts
CREATE TABLE IF NOT EXISTS billing_discounts (
    discount_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    discount_code VARCHAR(100) UNIQUE NOT NULL,
    discount_name VARCHAR(255),
    discount_type VARCHAR(50) NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount')),
    discount_value DECIMAL(10, 2) NOT NULL,
    applicable_plans TEXT[], -- Array of plan_slugs
    valid_from DATE NOT NULL,
    valid_until DATE,
    max_uses INTEGER,
    used_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    description TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_billing_discounts_code ON billing_discounts(discount_code) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_billing_discounts_active ON billing_discounts(is_active, valid_from, valid_until) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 4.2 Billing Disputes
CREATE TABLE IF NOT EXISTS billing_disputes (
    dispute_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    invoice_id UUID, -- References billing_invoices if exists
    dispute_reason TEXT NOT NULL,
    disputed_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'resolved', 'rejected', 'cancelled')),
    resolution_notes TEXT,
    resolved_by UUID, -- References system_admin_users
    resolved_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_billing_disputes_tenant ON billing_disputes(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_billing_disputes_status ON billing_disputes(status) WHERE status IN ('open', 'under_review') AND deleted_at IS NULL;

-- =====================================================
-- SECTION 5: CALENDAR TABLES (1 table)
-- =====================================================

-- 5.1 Tenant Calendar Sync Settings
CREATE TABLE IF NOT EXISTS tenant_calendar_sync_settings (
    settings_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL UNIQUE REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    sync_frequency_minutes INTEGER DEFAULT 5 CHECK (sync_frequency_minutes > 0),
    realtime_sync_window_hours INTEGER DEFAULT 24 CHECK (realtime_sync_window_hours > 0),
    conflict_resolution_strategy VARCHAR(50) DEFAULT 'newest_wins' CHECK (conflict_resolution_strategy IN ('newest_wins', 'manual', 'tenant_wins', 'external_wins')),
    two_way_sync_enabled BOOLEAN DEFAULT TRUE,
    sync_event_details BOOLEAN DEFAULT TRUE,
    sync_reminders BOOLEAN DEFAULT TRUE,
    sync_meeting_links BOOLEAN DEFAULT TRUE,
    sync_participant_info BOOLEAN DEFAULT TRUE,
    sync_attachments BOOLEAN DEFAULT FALSE,
    sync_private_notes BOOLEAN DEFAULT FALSE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

-- =====================================================
-- SECTION 6: SUPPORT/WORKFLOW TABLES (4 tables)
-- =====================================================

-- 6.1 Support Teams
CREATE TABLE IF NOT EXISTS support_teams (
    team_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_name VARCHAR(255) NOT NULL,
    team_description TEXT,
    team_type VARCHAR(50) CHECK (team_type IN ('support', 'sales', 'customer_success', 'technical', 'general')),
    manager_id UUID, -- References system_admin_users
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_support_teams_type ON support_teams(team_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_teams_active ON support_teams(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 6.2 Support Auto Assignment Rules
CREATE TABLE IF NOT EXISTS support_auto_assignment_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_name VARCHAR(255) NOT NULL,
    rule_description TEXT,
    priority INTEGER DEFAULT 0, -- Higher priority = evaluated first
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Conditions (JSONB for flexibility)
    conditions JSONB NOT NULL DEFAULT '{}'::jsonb, -- e.g., {"channel": "email", "priority": "high", "tags": ["urgent"]}
    
    -- Actions
    assign_to_user_id UUID, -- References system_admin_users
    assign_to_team_id UUID REFERENCES support_teams(team_id),
    add_tags TEXT[],
    set_priority VARCHAR(20) CHECK (set_priority IN ('low', 'normal', 'high', 'urgent')),
    set_status VARCHAR(50),
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_support_auto_assignment_rules_active ON support_auto_assignment_rules(is_active, priority DESC) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_auto_assignment_rules_conditions ON support_auto_assignment_rules USING GIN (conditions) WHERE deleted_at IS NULL;

-- 6.3 Support SLA Tracking
CREATE TABLE IF NOT EXISTS support_sla_tracking (
    tracking_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL, -- References support_tickets
    sla_type VARCHAR(50) NOT NULL CHECK (sla_type IN ('first_response', 'resolution', 'update')),
    target_minutes INTEGER NOT NULL, -- Target time in minutes
    started_at TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ,
    status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'met', 'breached', 'paused', 'cancelled')),
    breached_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_support_sla_tracking_ticket ON support_sla_tracking(ticket_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_sla_tracking_status ON support_sla_tracking(status) WHERE status IN ('active', 'breached') AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_sla_tracking_started ON support_sla_tracking(started_at) WHERE deleted_at IS NULL;

-- 6.4 Support Workflow Rules
CREATE TABLE IF NOT EXISTS support_workflow_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_name VARCHAR(255) NOT NULL,
    rule_description TEXT,
    trigger_event VARCHAR(50) NOT NULL CHECK (trigger_event IN ('ticket_created', 'ticket_updated', 'message_received', 'status_changed', 'tag_added', 'sla_breached')),
    priority INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Conditions (JSONB for flexibility)
    conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
    
    -- Actions (JSONB for flexibility)
    actions JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of actions: [{"type": "send_email", "template": "welcome"}, {"type": "add_tag", "tag": "vip"}]
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_support_workflow_rules_trigger ON support_workflow_rules(trigger_event, is_active, priority DESC) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_workflow_rules_conditions ON support_workflow_rules USING GIN (conditions) WHERE deleted_at IS NULL;

-- =====================================================
-- SECTION 7: SYSTEM/ADMIN TABLES (3 tables)
-- =====================================================

-- 7.1 Organization Teams
CREATE TABLE IF NOT EXISTS organization_teams (
    team_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_name VARCHAR(255) NOT NULL,
    team_type VARCHAR(50) CHECK (team_type IN ('sales', 'support', 'engineering', 'customer_success', 'marketing', 'finance', 'operations', 'other')),
    manager_id UUID, -- References system_admin_users
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_organization_teams_type ON organization_teams(team_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_organization_teams_active ON organization_teams(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 7.2 System Admin Roles
CREATE TABLE IF NOT EXISTS system_admin_roles (
    role_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_name VARCHAR(100) UNIQUE NOT NULL, -- 'super_admin', 'admin', 'support', 'sales', 'finance', 'readonly'
    role_description TEXT,
    is_system_role BOOLEAN DEFAULT FALSE, -- System roles cannot be deleted
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_system_admin_roles_name ON system_admin_roles(role_name) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_system_admin_roles_active ON system_admin_roles(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 7.3 System Admin Permissions
CREATE TABLE IF NOT EXISTS system_admin_permissions (
    permission_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    permission_name VARCHAR(255) UNIQUE NOT NULL,
    resource_type VARCHAR(100) NOT NULL, -- 'tenant', 'billing', 'analytics', 'settings', 'support', 'leads', etc.
    action VARCHAR(50) NOT NULL CHECK (action IN ('read', 'write', 'delete', 'admin')),
    description TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_system_admin_permissions_resource ON system_admin_permissions(resource_type, action) WHERE deleted_at IS NULL;

-- =====================================================
-- SECTION 8: OTHER TABLES (3 tables)
-- =====================================================

-- 8.1 Communications Log
CREATE TABLE IF NOT EXISTS communications_log (
    communication_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE SET NULL,
    contact_id UUID, -- FK to contacts (may be in tenant DB)
    channel VARCHAR(50) NOT NULL CHECK (channel IN ('email', 'sms', 'whatsapp', 'in_app', 'phone', 'chat')),
    direction VARCHAR(20) NOT NULL CHECK (direction IN ('inbound', 'outbound')),
    subject VARCHAR(255),
    body TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'read', 'failed', 'bounced')),
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    error_message TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_communications_log_tenant ON communications_log(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_communications_log_channel ON communications_log(channel, direction) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_communications_log_status ON communications_log(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_communications_log_sent ON communications_log(sent_at DESC) WHERE deleted_at IS NULL;

-- 8.2 Tasks
CREATE TABLE IF NOT EXISTS tasks (
    task_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE SET NULL,
    assigned_to UUID, -- References system_admin_users
    task_title VARCHAR(255) NOT NULL,
    task_description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed', 'cancelled', 'on_hold')),
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    due_date DATE,
    completed_at TIMESTAMPTZ,
    related_entity_type VARCHAR(50), -- 'ticket', 'lead', 'tenant', 'invoice', etc.
    related_entity_id UUID,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_tasks_tenant ON tasks(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date) WHERE due_date IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status) WHERE status IN ('todo', 'in_progress') AND deleted_at IS NULL;

-- 8.3 Custom Fields
CREATE TABLE IF NOT EXISTS custom_fields (
    field_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    field_name VARCHAR(255) NOT NULL,
    field_type VARCHAR(50) NOT NULL CHECK (field_type IN ('text', 'number', 'date', 'datetime', 'boolean', 'select', 'multiselect', 'textarea', 'url', 'email')),
    field_options JSONB, -- For select/multiselect: {"options": ["Option 1", "Option 2"]}
    entity_type VARCHAR(50) NOT NULL CHECK (entity_type IN ('contact', 'lead', 'tenant', 'ticket', 'invoice', 'task', 'other')),
    is_required BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    display_order INTEGER DEFAULT 0,
    validation_rules JSONB, -- e.g., {"min": 0, "max": 100, "pattern": "^[A-Z]+$"}
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_custom_fields_entity ON custom_fields(entity_type, is_active) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_custom_fields_order ON custom_fields(entity_type, display_order) WHERE deleted_at IS NULL;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE marketing_campaigns IS 'General marketing campaigns across all channels';
COMMENT ON TABLE marketing_email_campaigns IS 'Email marketing campaigns, newsletters, drip sequences';
COMMENT ON TABLE marketing_sms_campaigns IS 'SMS marketing campaigns (TCPA-compliant)';
COMMENT ON TABLE marketing_whatsapp_campaigns IS 'WhatsApp marketing campaigns';
COMMENT ON TABLE marketing_blog_posts IS 'Blog post management and SEO tracking';
COMMENT ON TABLE marketing_videos IS 'Video content library and platform integration';
COMMENT ON TABLE system_marketing_integrations IS 'Track Marketing database → SaaS Admin integrations';
COMMENT ON TABLE partners IS 'Partner law firms and referral networks';
COMMENT ON TABLE territories IS 'Territory-based lead/sales team distribution';
COMMENT ON TABLE customer_success_metrics IS 'Customer success metrics: health scores, onboarding, adoption, churn risk';
COMMENT ON TABLE billing_discounts IS 'Promotional discounts, coupon codes, founder pricing';
COMMENT ON TABLE billing_disputes IS 'Billing disputes, manual credits, adjustments';
COMMENT ON TABLE tenant_calendar_sync_settings IS 'Global calendar sync settings per tenant';
COMMENT ON TABLE support_teams IS 'Support team management';
COMMENT ON TABLE support_auto_assignment_rules IS 'Auto-assignment rules for support tickets';
COMMENT ON TABLE support_sla_tracking IS 'SLA tracking and monitoring for support tickets';
COMMENT ON TABLE support_workflow_rules IS 'Workflow automation rules for support';
COMMENT ON TABLE organization_teams IS 'Internal TrueVow teams (Sales, Support, Engineering, etc.)';
COMMENT ON TABLE system_admin_roles IS 'Role definitions for system admin users';
COMMENT ON TABLE system_admin_permissions IS 'RBAC permissions for system admin roles';
COMMENT ON TABLE communications_log IS 'Customer-facing communications log (emails, SMS, in-app)';
COMMENT ON TABLE tasks IS 'Internal tasks, follow-ups, reminders';
COMMENT ON TABLE custom_fields IS 'Custom field definitions and metadata';

-- =====================================================
-- TRIGGERS FOR updated_at
-- =====================================================

-- Create update_timestamp function if it doesn't exist
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for all tables (only if they don't exist)
DO $$
DECLARE
    table_name TEXT;
    trigger_name TEXT;
BEGIN
    FOR table_name IN 
        SELECT unnest(ARRAY[
            'marketing_campaigns', 'marketing_email_campaigns', 'marketing_sms_campaigns',
            'marketing_whatsapp_campaigns', 'marketing_blog_posts', 'marketing_videos',
            'system_marketing_integrations', 'partners', 'territories',
            'customer_success_metrics', 'billing_discounts', 'billing_disputes',
            'tenant_calendar_sync_settings', 'support_teams', 'support_auto_assignment_rules',
            'support_sla_tracking', 'support_workflow_rules', 'organization_teams',
            'system_admin_roles', 'system_admin_permissions', 'communications_log',
            'tasks', 'custom_fields'
        ])
    LOOP
        trigger_name := 'trg_' || table_name || '_updated';
        IF NOT EXISTS (
            SELECT 1 FROM pg_trigger WHERE tgname = trigger_name
        ) THEN
            EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_timestamp()', 
                trigger_name, table_name);
        END IF;
    END LOOP;
END $$;

