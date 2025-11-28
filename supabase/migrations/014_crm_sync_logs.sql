-- Migration: CRM Sync Logs Table
-- Date: 2025-01-19
-- Purpose: Track CRM sync operations for audit and debugging

-- Create integration_crm_sync_logs table (renamed to match naming convention)
CREATE TABLE IF NOT EXISTS integration_crm_sync_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL,
    integration_id UUID,  -- References integration_tenant_connections if it exists
    sync_type VARCHAR(50) NOT NULL, -- 'lead', 'booking', 'contact', 'matter'
    entity_id VARCHAR(255), -- ID of the entity being synced (lead_id, booking_id, etc.)
    entity_type VARCHAR(50), -- 'lead', 'booking', 'contact', 'matter'
    provider VARCHAR(50) NOT NULL, -- 'clio', 'mycase', 'casepeer', 'cloudlex', 'filevine'
    action VARCHAR(50) NOT NULL, -- 'create', 'update', 'delete'
    status VARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'success', 'failed', 'retrying'
    request_payload JSONB,
    response_payload JSONB,
    error_message TEXT,
    crm_entity_id VARCHAR(255), -- ID returned from CRM (contact_id, event_id, etc.)
    retry_count INTEGER DEFAULT 0,
    last_retry_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_integration_crm_sync_logs_tenant ON integration_crm_sync_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_integration_crm_sync_logs_integration ON integration_crm_sync_logs(integration_id);
CREATE INDEX IF NOT EXISTS idx_integration_crm_sync_logs_entity ON integration_crm_sync_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_integration_crm_sync_logs_status ON integration_crm_sync_logs(status) WHERE status IN ('pending', 'retrying');
CREATE INDEX IF NOT EXISTS idx_integration_crm_sync_logs_created ON integration_crm_sync_logs(created_at DESC);

-- Comments
COMMENT ON TABLE integration_crm_sync_logs IS 'Audit log of all CRM sync operations';
COMMENT ON COLUMN integration_crm_sync_logs.crm_entity_id IS 'ID returned from CRM system (for tracking)';
COMMENT ON COLUMN integration_crm_sync_logs.retry_count IS 'Number of retry attempts for failed syncs';

