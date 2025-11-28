-- =============================================================================
-- TrueVow Customer Interaction Recording System
-- Migration 028: Recording toggle, consent, storage, and retention
-- =============================================================================
-- 
-- Purpose:
-- - Record TrueVow ↔ Law Firm interactions (customer success, support, sales, BD)
-- - Opt-in toggle (OFF by default, requires written consent)
-- - 7-day retention with export capability
-- - Reminder system (before deletion, 24-hour warning, 48-hour grace)
-- - Integration across all modules (support, sales, customer success, BD)
--
-- Prefix Convention:
-- - tenant_* for tenant-specific configuration
-- - support_* for support-related recordings
-- =============================================================================

-- =============================================================================
-- 1. TENANT RECORDING CONFIGURATION (tenant_* prefix)
-- =============================================================================

CREATE TABLE IF NOT EXISTS tenant_recording_config (
    config_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Recording Toggle (OFF by default)
    recording_enabled BOOLEAN DEFAULT FALSE,
    
    -- Consent Management
    consent_provided BOOLEAN DEFAULT FALSE,
    consent_document_url TEXT,  -- Link to written consent document
    consent_signed_date TIMESTAMP,
    consent_signed_by VARCHAR(255),  -- Law firm contact who signed
    consent_signed_email VARCHAR(255),
    
    -- Recording Settings
    record_phone_calls BOOLEAN DEFAULT TRUE,
    record_video_calls BOOLEAN DEFAULT TRUE,
    record_email_threads BOOLEAN DEFAULT FALSE,  -- Email is already stored, this is for completeness
    record_chat_conversations BOOLEAN DEFAULT TRUE,
    
    -- Retention Settings (Fixed: 7 days)
    retention_days INTEGER DEFAULT 7,  -- Hard limit: 7 days
    grace_period_hours INTEGER DEFAULT 48,  -- Additional 48 hours after 7 days
    
    -- Audit
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    created_by UUID,
    updated_by UUID,
    
    UNIQUE(tenant_id)
);

COMMENT ON TABLE tenant_recording_config IS 
    'Recording configuration for TrueVow ↔ Law Firm interactions. OFF by default, requires written consent.';

COMMENT ON COLUMN tenant_recording_config.recording_enabled IS 
    'Toggle switch: FALSE = OFF (default), TRUE = ON (requires consent)';

COMMENT ON COLUMN tenant_recording_config.retention_days IS 
    'Hard limit: Always 7 days (cannot be changed)';

COMMENT ON COLUMN tenant_recording_config.grace_period_hours IS 
    'Additional 48 hours after 7 days before final deletion';

-- =============================================================================
-- 2. INTERACTION RECORDINGS TABLE (support_* prefix)
-- =============================================================================

CREATE TABLE IF NOT EXISTS support_interaction_recordings (
    recording_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Interaction Details
    interaction_type VARCHAR(50) NOT NULL,  -- 'phone_call', 'video_call', 'email', 'chat', 'meeting'
    interaction_channel VARCHAR(50) NOT NULL,  -- 'inbound', 'outbound', 'email', 'chat', 'video'
    module VARCHAR(50) NOT NULL,  -- 'customer_support', 'customer_success', 'sales', 'business_development'
    
    -- Related Entities
    ticket_id UUID REFERENCES support_tickets(ticket_id) ON DELETE SET NULL,
    lead_id UUID,  -- Sales lead ID
    task_id UUID,  -- Task ID if related
    outcome_id UUID,  -- Outcome ID if related
    
    -- Participants
    truevow_user_id UUID REFERENCES core_users(user_id) ON DELETE SET NULL,
    truevow_user_name VARCHAR(255),
    truevow_user_email VARCHAR(255),
    law_firm_contact_name VARCHAR(255),
    law_firm_contact_email VARCHAR(255),
    law_firm_contact_phone VARCHAR(50),
    
    -- Call/Interaction Details
    call_sid VARCHAR(255),  -- Twilio call SID
    from_number VARCHAR(50),
    to_number VARCHAR(50),
    duration_seconds INTEGER,
    started_at TIMESTAMP NOT NULL,
    ended_at TIMESTAMP,
    
    -- Recording Data
    recording_url TEXT,  -- URL to encrypted recording file
    recording_storage_path TEXT,  -- Internal storage path
    recording_format VARCHAR(50),  -- 'mp3', 'wav', 'mp4', etc.
    recording_size_bytes BIGINT,
    
    -- Transcript Data
    transcript_text TEXT,  -- Full transcript (encrypted at application level)
    transcript_language VARCHAR(10) DEFAULT 'en',
    transcript_confidence DECIMAL(5,2),  -- 0.00 to 1.00
    
    -- Email/Chat Content (if applicable)
    email_subject TEXT,
    email_body TEXT,
    chat_messages JSONB,  -- Array of chat messages
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,  -- Additional context
    
    -- Retention & Deletion
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP NOT NULL,  -- created_at + 7 days
    reminder_sent_at TIMESTAMP,  -- Reminder sent before deletion
    warning_sent_at TIMESTAMP,  -- 24-hour warning sent
    grace_period_ends_at TIMESTAMP,  -- expires_at + 48 hours
    deleted_at TIMESTAMP,  -- Actual deletion timestamp
    
    -- Export Tracking
    export_count INTEGER DEFAULT 0,
    last_exported_at TIMESTAMP,
    last_exported_by UUID,
    
    -- Constraints
    CONSTRAINT check_retention_7_days CHECK (expires_at <= created_at + INTERVAL '7 days'),
    CONSTRAINT check_grace_period CHECK (grace_period_ends_at <= expires_at + INTERVAL '48 hours'),
    CONSTRAINT check_not_deleted CHECK (deleted_at IS NULL OR deleted_at >= created_at)
);

COMMENT ON TABLE support_interaction_recordings IS 
    'Stores recordings and transcripts of TrueVow ↔ Law Firm interactions. 7-day retention with export capability.';

COMMENT ON COLUMN support_interaction_recordings.expires_at IS 
    'Auto-delete timestamp: created_at + 7 days';

COMMENT ON COLUMN support_interaction_recordings.grace_period_ends_at IS 
    'Final deletion timestamp: expires_at + 48 hours (silent grace period)';

-- =============================================================================
-- 3. EXPORT LOG TABLE (support_* prefix)
-- =============================================================================

CREATE TABLE IF NOT EXISTS support_recording_exports (
    export_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recording_id UUID NOT NULL REFERENCES support_interaction_recordings(recording_id) ON DELETE CASCADE,
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Export Details
    export_type VARCHAR(50) NOT NULL,  -- 'recording', 'transcript', 'both'
    export_format VARCHAR(50),  -- 'mp3', 'txt', 'json', 'zip'
    export_file_url TEXT,  -- Temporary download URL (24-hour expiration)
    export_file_path TEXT,  -- Internal storage path
    
    -- Exported By
    exported_by UUID REFERENCES core_users(user_id) ON DELETE SET NULL,
    exported_by_name VARCHAR(255),
    exported_by_email VARCHAR(255),
    
    -- Expiration
    export_expires_at TIMESTAMP NOT NULL,  -- created_at + 24 hours
    downloaded_at TIMESTAMP,
    download_count INTEGER DEFAULT 0,
    
    -- Audit
    created_at TIMESTAMP DEFAULT NOW(),
    ip_address INET,
    user_agent TEXT
);

COMMENT ON TABLE support_recording_exports IS 
    'Audit log of all recording exports. Export links expire after 24 hours.';

-- =============================================================================
-- 4. REMINDER LOG TABLE (support_* prefix)
-- =============================================================================

CREATE TABLE IF NOT EXISTS support_recording_reminders (
    reminder_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recording_id UUID NOT NULL REFERENCES support_interaction_recordings(recording_id) ON DELETE CASCADE,
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Reminder Details
    reminder_type VARCHAR(50) NOT NULL,  -- 'before_deletion', '24_hour_warning', 'deletion_notice'
    reminder_sent_at TIMESTAMP DEFAULT NOW(),
    reminder_sent_to VARCHAR(255) NOT NULL,  -- Email address
    reminder_subject TEXT,
    reminder_body TEXT,
    
    -- Status
    email_delivered BOOLEAN DEFAULT FALSE,
    email_opened BOOLEAN DEFAULT FALSE,
    email_opened_at TIMESTAMP,
    
    -- Audit
    created_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE support_recording_reminders IS 
    'Log of all reminders sent to law firms about recording deletion.';

-- =============================================================================
-- 5. INDEXES
-- =============================================================================

-- Tenant recording config
CREATE INDEX IF NOT EXISTS idx_recording_config_tenant ON tenant_recording_config(tenant_id);
CREATE INDEX IF NOT EXISTS idx_recording_config_enabled ON tenant_recording_config(recording_enabled) WHERE recording_enabled = TRUE;

-- Interaction recordings
CREATE INDEX IF NOT EXISTS idx_recordings_tenant ON support_interaction_recordings(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_recordings_type ON support_interaction_recordings(interaction_type, module);
CREATE INDEX IF NOT EXISTS idx_recordings_expires ON support_interaction_recordings(expires_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_recordings_grace_period ON support_interaction_recordings(grace_period_ends_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_recordings_ticket ON support_interaction_recordings(ticket_id) WHERE ticket_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_recordings_call_sid ON support_interaction_recordings(call_sid) WHERE call_sid IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_recordings_truevow_user ON support_interaction_recordings(truevow_user_id, created_at DESC);

-- Export log
CREATE INDEX IF NOT EXISTS idx_export_log_recording ON support_recording_exports(recording_id);
CREATE INDEX IF NOT EXISTS idx_export_log_tenant ON support_recording_exports(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_export_log_expires ON support_recording_exports(export_expires_at) WHERE downloaded_at IS NULL;

-- Reminder log
CREATE INDEX IF NOT EXISTS idx_reminder_log_recording ON support_recording_reminders(recording_id);
CREATE INDEX IF NOT EXISTS idx_reminder_log_tenant ON support_recording_reminders(tenant_id, reminder_sent_at DESC);

-- =============================================================================
-- 6. FUNCTIONS
-- =============================================================================

-- Function: Auto-set expires_at and grace_period_ends_at
CREATE OR REPLACE FUNCTION set_recording_expiration()
RETURNS TRIGGER AS $$
BEGIN
    -- Set expires_at to 7 days from created_at
    IF NEW.expires_at IS NULL THEN
        NEW.expires_at := NEW.created_at + INTERVAL '7 days';
    END IF;
    
    -- Set grace_period_ends_at to expires_at + 48 hours
    IF NEW.grace_period_ends_at IS NULL THEN
        NEW.grace_period_ends_at := NEW.expires_at + INTERVAL '48 hours';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-set expiration dates
CREATE TRIGGER trigger_set_recording_expiration
    BEFORE INSERT ON support_interaction_recordings
    FOR EACH ROW
    EXECUTE FUNCTION set_recording_expiration();

-- Function: Auto-set export expiration (24 hours)
CREATE OR REPLACE FUNCTION set_export_expiration()
RETURNS TRIGGER AS $$
BEGIN
    -- Set export_expires_at to 24 hours from created_at
    IF NEW.export_expires_at IS NULL THEN
        NEW.export_expires_at := NEW.created_at + INTERVAL '24 hours';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-set export expiration
CREATE TRIGGER trigger_set_export_expiration
    BEFORE INSERT ON support_recording_exports
    FOR EACH ROW
    EXECUTE FUNCTION set_export_expiration();

-- =============================================================================
-- 7. VIEWS
-- =============================================================================

-- View: Recordings pending deletion (within 24 hours)
CREATE OR REPLACE VIEW v_support_recordings_pending_deletion AS
SELECT 
    r.recording_id,
    r.tenant_id,
    t.firm_name,
    r.interaction_type,
    r.module,
    r.created_at,
    r.expires_at,
    r.grace_period_ends_at,
    r.reminder_sent_at,
    r.warning_sent_at,
    r.deleted_at,
    CASE 
        WHEN r.warning_sent_at IS NULL AND r.expires_at <= NOW() + INTERVAL '24 hours' THEN 'needs_24h_warning'
        WHEN r.deleted_at IS NULL AND r.grace_period_ends_at <= NOW() THEN 'ready_for_deletion'
        ELSE 'active'
    END AS status
FROM support_interaction_recordings r
JOIN core_tenants t ON r.tenant_id = t.tenant_id
WHERE r.deleted_at IS NULL
    AND r.expires_at <= NOW() + INTERVAL '24 hours';

-- View: Recordings ready for deletion (grace period ended)
CREATE OR REPLACE VIEW v_support_recordings_ready_for_deletion AS
SELECT 
    r.recording_id,
    r.tenant_id,
    t.firm_name,
    r.interaction_type,
    r.module,
    r.created_at,
    r.expires_at,
    r.grace_period_ends_at,
    r.deleted_at
FROM support_interaction_recordings r
JOIN core_tenants t ON r.tenant_id = t.tenant_id
WHERE r.deleted_at IS NULL
    AND r.grace_period_ends_at <= NOW();

COMMENT ON VIEW v_support_recordings_pending_deletion IS 
    'Recordings that need reminders or are ready for deletion.';

COMMENT ON VIEW v_support_recordings_ready_for_deletion IS 
    'Recordings that have passed grace period and should be deleted.';
