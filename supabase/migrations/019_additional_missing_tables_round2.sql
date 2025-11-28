-- =====================================================
-- Additional Missing Tables - Round 2
-- Migration: 019_additional_missing_tables_round2
-- Created: 2025-01-19
-- =====================================================
-- 
-- PURPOSE: Create tables mentioned in older documentation files
-- Source: Review of additional 21+ .md documentation files
-- Total: 14 truly missing tables (after accounting for name variations)
-- =====================================================

-- =====================================================
-- SECTION 1: TENANT USER MANAGEMENT TABLES (2 tables)
-- =====================================================

-- 1.1 Tenant User Roles
CREATE TABLE IF NOT EXISTS tenant_user_roles (
    role_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    role_name VARCHAR(100) NOT NULL, -- 'owner', 'admin', 'attorney', 'paralegal', 'staff'
    role_description TEXT,
    is_system_role BOOLEAN DEFAULT FALSE, -- System roles cannot be deleted
    is_active BOOLEAN DEFAULT TRUE,
    display_order INTEGER DEFAULT 0,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_user_roles_unique ON tenant_user_roles(tenant_id, role_name) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenant_user_roles_tenant ON tenant_user_roles(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenant_user_roles_active ON tenant_user_roles(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 1.2 Tenant User Permissions
CREATE TABLE IF NOT EXISTS tenant_user_permissions (
    permission_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_id UUID NOT NULL REFERENCES tenant_user_roles(role_id) ON DELETE CASCADE,
    permission_name VARCHAR(255) NOT NULL,
    resource_type VARCHAR(100) NOT NULL, -- 'contacts', 'leads', 'calendar', 'settings', etc.
    action VARCHAR(50) NOT NULL CHECK (action IN ('read', 'write', 'delete', 'admin')),
    description TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_user_permissions_unique ON tenant_user_permissions(role_id, permission_name, resource_type, action) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenant_user_permissions_role ON tenant_user_permissions(role_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenant_user_permissions_resource ON tenant_user_permissions(resource_type, action) WHERE deleted_at IS NULL;

-- =====================================================
-- SECTION 2: REPORTING TABLES (2 tables)
-- =====================================================

-- 2.1 Report Templates
CREATE TABLE IF NOT EXISTS report_templates (
    template_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_name VARCHAR(255) NOT NULL,
    template_description TEXT,
    report_type VARCHAR(50) NOT NULL CHECK (report_type IN ('analytics', 'billing', 'usage', 'support', 'sales', 'custom')),
    data_source VARCHAR(100), -- Which tables/views to query
    query_config JSONB NOT NULL DEFAULT '{}'::jsonb, -- Query configuration, filters, aggregations
    column_config JSONB NOT NULL DEFAULT '[]'::jsonb, -- Which columns to include
    filter_config JSONB DEFAULT '{}'::jsonb, -- Default filters
    format VARCHAR(50) DEFAULT 'table' CHECK (format IN ('table', 'chart', 'graph', 'list', 'summary')),
    is_public BOOLEAN DEFAULT FALSE, -- Can all users access or just creator
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_report_templates_type ON report_templates(report_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_report_templates_active ON report_templates(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 2.2 Report Runs
CREATE TABLE IF NOT EXISTS report_runs (
    run_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id UUID NOT NULL REFERENCES report_templates(template_id) ON DELETE CASCADE,
    run_by UUID, -- References system_admin_users
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
    parameters JSONB DEFAULT '{}'::jsonb, -- Runtime parameters/filters
    result_data JSONB, -- Report results (for small reports)
    result_file_url TEXT, -- URL to file for large reports
    row_count INTEGER,
    execution_time_ms INTEGER,
    error_message TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_report_runs_template ON report_runs(template_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_report_runs_status ON report_runs(status) WHERE status IN ('pending', 'running') AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_report_runs_created ON report_runs(created_at DESC) WHERE deleted_at IS NULL;

-- =====================================================
-- SECTION 3: TENANT CONFIGURATION TABLES (2 tables)
-- =====================================================

-- 3.1 Tenant FSM Config
CREATE TABLE IF NOT EXISTS tenant_fsm_config (
    config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL UNIQUE REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    fsm_config JSONB NOT NULL DEFAULT '{}'::jsonb, -- FSM state machine configuration
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    last_validated_at TIMESTAMPTZ,
    validation_errors JSONB, -- Array of validation errors if any
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_tenant_fsm_config_active ON tenant_fsm_config(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenant_fsm_config_validated ON tenant_fsm_config(last_validated_at) WHERE deleted_at IS NULL;

-- 3.2 Tenant API Keys
CREATE TABLE IF NOT EXISTS tenant_api_keys (
    api_key_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    key_name VARCHAR(255) NOT NULL,
    api_key_hash TEXT NOT NULL, -- Hashed API key (never store plain text)
    api_key_prefix VARCHAR(20), -- First few chars for identification (e.g., "tv_live_abc...")
    scopes TEXT[] NOT NULL DEFAULT '{}'::text[], -- Array of permissions: ['read:contacts', 'write:leads']
    rate_limit_per_minute INTEGER DEFAULT 60,
    rate_limit_per_hour INTEGER DEFAULT 1000,
    rate_limit_per_day INTEGER DEFAULT 10000,
    is_active BOOLEAN DEFAULT TRUE,
    last_used_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_tenant_api_keys_tenant ON tenant_api_keys(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenant_api_keys_active ON tenant_api_keys(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenant_api_keys_prefix ON tenant_api_keys(api_key_prefix) WHERE deleted_at IS NULL;

-- =====================================================
-- SECTION 4: JUNCTION/RELATIONSHIP TABLES (4 tables)
-- =====================================================

-- 4.1 Contact Tags (Junction Table)
CREATE TABLE IF NOT EXISTS contact_tags (
    contact_tag_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contact_id UUID NOT NULL, -- References contacts (may be in tenant DB)
    tag_id UUID NOT NULL, -- References system_tags or tags table
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_contact_tags_unique ON contact_tags(contact_id, tag_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_contact_tags_contact ON contact_tags(contact_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_contact_tags_tag ON contact_tags(tag_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_contact_tags_tenant ON contact_tags(tenant_id) WHERE deleted_at IS NULL;

-- 4.2 Custom Field Values
CREATE TABLE IF NOT EXISTS custom_field_values (
    value_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    field_id UUID NOT NULL REFERENCES custom_fields(field_id) ON DELETE CASCADE,
    entity_type VARCHAR(50) NOT NULL CHECK (entity_type IN ('contact', 'lead', 'tenant', 'ticket', 'invoice', 'task', 'other')),
    entity_id UUID NOT NULL, -- ID of the entity this value belongs to
    field_value TEXT, -- Stored as text, can be JSON for complex types
    field_value_json JSONB, -- For structured data (select/multiselect)
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_custom_field_values_unique ON custom_field_values(field_id, entity_type, entity_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_custom_field_values_field ON custom_field_values(field_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_custom_field_values_entity ON custom_field_values(entity_type, entity_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_custom_field_values_json ON custom_field_values USING GIN (field_value_json) WHERE deleted_at IS NULL;

-- 4.3 Role Permissions (Junction for System Admin Roles)
CREATE TABLE IF NOT EXISTS role_permissions (
    role_permission_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_id UUID NOT NULL REFERENCES system_admin_roles(role_id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES system_admin_permissions(permission_id) ON DELETE CASCADE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_role_permissions_unique ON role_permissions(role_id, permission_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission ON role_permissions(permission_id) WHERE deleted_at IS NULL;

-- 4.4 Support Team Members (Junction Table)
CREATE TABLE IF NOT EXISTS support_team_members (
    team_member_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_id UUID NOT NULL REFERENCES support_teams(team_id) ON DELETE CASCADE,
    user_id UUID NOT NULL, -- References system_admin_users
    role VARCHAR(50) DEFAULT 'member' CHECK (role IN ('manager', 'lead', 'member', 'watcher')),
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_support_team_members_unique ON support_team_members(team_id, user_id) WHERE deleted_at IS NULL AND is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_support_team_members_team ON support_team_members(team_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_team_members_user ON support_team_members(user_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_team_members_active ON support_team_members(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- =====================================================
-- SECTION 5: ANALYTICS/REPORTING TABLES (2 tables)
-- =====================================================

-- 5.1 Analytics Reports
CREATE TABLE IF NOT EXISTS analytics_reports (
    report_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_name VARCHAR(255) NOT NULL,
    report_description TEXT,
    report_type VARCHAR(50) NOT NULL CHECK (report_type IN ('dashboard', 'custom', 'scheduled', 'ad_hoc')),
    data_source VARCHAR(100), -- Which analytics tables/views
    query_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    visualization_config JSONB, -- Chart/graph configuration
    filters JSONB DEFAULT '{}'::jsonb,
    is_public BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_analytics_reports_type ON analytics_reports(report_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_analytics_reports_active ON analytics_reports(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 5.2 Analytics Report Schedules
CREATE TABLE IF NOT EXISTS analytics_report_schedules (
    schedule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_id UUID NOT NULL REFERENCES analytics_reports(report_id) ON DELETE CASCADE,
    schedule_name VARCHAR(255) NOT NULL,
    schedule_type VARCHAR(50) NOT NULL CHECK (schedule_type IN ('daily', 'weekly', 'monthly', 'custom')),
    schedule_config JSONB NOT NULL DEFAULT '{}'::jsonb, -- Cron expression or schedule details
    recipients TEXT[] NOT NULL DEFAULT '{}'::text[], -- Array of email addresses
    format VARCHAR(50) DEFAULT 'pdf' CHECK (format IN ('pdf', 'csv', 'excel', 'json')),
    is_active BOOLEAN DEFAULT TRUE,
    last_run_at TIMESTAMPTZ,
    next_run_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_analytics_report_schedules_report ON analytics_report_schedules(report_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_analytics_report_schedules_active ON analytics_report_schedules(is_active, next_run_at) WHERE is_active = TRUE AND deleted_at IS NULL;

-- =====================================================
-- SECTION 6: INTEGRATION TRACKING TABLES (2 tables)
-- =====================================================

-- 6.1 Integration Sync Logs (General)
CREATE TABLE IF NOT EXISTS integration_sync_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    integration_id UUID, -- References integration_tenant_connections
    integration_type VARCHAR(50) NOT NULL, -- 'crm', 'calendar', 'email', 'other'
    sync_type VARCHAR(50) NOT NULL, -- 'full', 'incremental', 'manual', 'scheduled'
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'partial')),
    records_synced INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    duration_seconds INTEGER,
    error_message TEXT,
    error_details JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_integration_sync_logs_integration ON integration_sync_logs(integration_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_integration_sync_logs_type ON integration_sync_logs(integration_type, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_integration_sync_logs_created ON integration_sync_logs(created_at DESC) WHERE deleted_at IS NULL;

-- 6.2 Integration Webhook Events
CREATE TABLE IF NOT EXISTS integration_webhook_events (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    webhook_id UUID, -- References integration_webhooks
    event_type VARCHAR(100) NOT NULL, -- 'incoming', 'outgoing', 'retry', 'failure'
    event_name VARCHAR(255), -- e.g., 'ticket.created', 'contact.updated'
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    headers JSONB DEFAULT '{}'::jsonb,
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'processed', 'failed', 'retrying')),
    response_status_code INTEGER,
    response_body TEXT,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    processed_at TIMESTAMPTZ,
    error_message TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_integration_webhook_events_webhook ON integration_webhook_events(webhook_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_integration_webhook_events_type ON integration_webhook_events(event_type, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_integration_webhook_events_name ON integration_webhook_events(event_name) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_integration_webhook_events_status ON integration_webhook_events(status) WHERE status IN ('pending', 'retrying') AND deleted_at IS NULL;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE tenant_user_roles IS 'Role definitions for tenant users (owner, admin, attorney, etc.)';
COMMENT ON TABLE tenant_user_permissions IS 'RBAC permissions per role for tenant users';
COMMENT ON TABLE report_templates IS 'Custom report templates with query configuration';
COMMENT ON TABLE report_runs IS 'Report execution history and results';
COMMENT ON TABLE tenant_fsm_config IS 'FSM script configuration for tenants (deterministic, no LLM)';
COMMENT ON TABLE tenant_api_keys IS 'API key management for tenants with rate limiting';
COMMENT ON TABLE contact_tags IS 'Junction table for contacts and tags';
COMMENT ON TABLE custom_field_values IS 'Custom field values for entities';
COMMENT ON TABLE role_permissions IS 'Junction table for system admin roles and permissions';
COMMENT ON TABLE support_team_members IS 'Junction table for support teams and members';
COMMENT ON TABLE analytics_reports IS 'Analytics report definitions';
COMMENT ON TABLE analytics_report_schedules IS 'Scheduled report execution';
COMMENT ON TABLE integration_sync_logs IS 'General integration sync operation logs';
COMMENT ON TABLE integration_webhook_events IS 'Webhook event tracking and processing';

-- =====================================================
-- TRIGGERS FOR updated_at
-- =====================================================

-- Add triggers for all tables (only if they don't exist)
DO $$
DECLARE
    table_name TEXT;
    trigger_name TEXT;
BEGIN
    FOR table_name IN 
        SELECT unnest(ARRAY[
            'tenant_user_roles', 'tenant_user_permissions', 'report_templates', 'report_runs',
            'tenant_fsm_config', 'tenant_api_keys', 'contact_tags', 'custom_field_values',
            'role_permissions', 'support_team_members', 'analytics_reports', 'analytics_report_schedules',
            'integration_sync_logs', 'integration_webhook_events'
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

