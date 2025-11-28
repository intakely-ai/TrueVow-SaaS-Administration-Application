-- =====================================================
-- Insider Threat Protection Schema
-- Migration: 028_insider_threat_protection_schema
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Protect against malicious internal users, data exfiltration,
--          unauthorized access, and client data manipulation

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- PART 1: USER ACTIVITY MONITORING
-- =====================================================

CREATE TABLE IF NOT EXISTS security_user_activity_logs (
    activity_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    action_type VARCHAR(100) NOT NULL, -- 'view', 'create', 'update', 'delete', 'export', 'download', 'copy', 'search'
    resource_type VARCHAR(100), -- 'tenant', 'contact', 'ticket', 'document', 'billing', etc.
    resource_id VARCHAR(255),
    tenant_id VARCHAR(100), -- Which tenant's data was accessed
    endpoint VARCHAR(255),
    ip_address INET,
    user_agent TEXT,
    request_method VARCHAR(10),
    request_path TEXT,
    request_params JSONB DEFAULT '{}'::JSONB,
    response_status INTEGER,
    data_accessed JSONB DEFAULT '{}'::JSONB, -- What data was accessed (sanitized)
    data_modified JSONB DEFAULT '{}'::JSONB, -- What data was modified
    sensitive_data_accessed BOOLEAN DEFAULT FALSE,
    pii_accessed BOOLEAN DEFAULT FALSE,
    phi_accessed BOOLEAN DEFAULT FALSE,
    billing_data_accessed BOOLEAN DEFAULT FALSE,
    export_performed BOOLEAN DEFAULT FALSE,
    download_performed BOOLEAN DEFAULT FALSE,
    copy_performed BOOLEAN DEFAULT FALSE,
    session_id VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_user_activity_logs IS 'Complete audit log of all user activities for insider threat detection';
COMMENT ON COLUMN security_user_activity_logs.sensitive_data_accessed IS 'Flag if sensitive data was accessed';
COMMENT ON COLUMN security_user_activity_logs.export_performed IS 'Flag if data export was performed';

CREATE INDEX IF NOT EXISTS idx_security_user_activity_user ON security_user_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_security_user_activity_tenant ON security_user_activity_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_security_user_activity_type ON security_user_activity_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_security_user_activity_sensitive ON security_user_activity_logs(sensitive_data_accessed) WHERE sensitive_data_accessed = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_user_activity_export ON security_user_activity_logs(export_performed) WHERE export_performed = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_user_activity_created ON security_user_activity_logs(created_at DESC);

-- =====================================================
-- PART 2: DATA ACCESS CONTROLS
-- =====================================================

CREATE TABLE IF NOT EXISTS security_data_access_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_name VARCHAR(255) NOT NULL UNIQUE,
    user_role VARCHAR(50), -- NULL = applies to all roles
    user_id UUID, -- NULL = applies to all users
    resource_type VARCHAR(100) NOT NULL, -- 'tenant', 'contact', 'ticket', 'billing', etc.
    access_level VARCHAR(50) NOT NULL CHECK (access_level IN ('read', 'write', 'delete', 'export', 'none')),
    requires_approval BOOLEAN DEFAULT FALSE,
    approval_required_for VARCHAR(50) CHECK (approval_required_for IN ('read', 'write', 'delete', 'export', 'all')),
    max_records_per_query INTEGER, -- Limit bulk access
    max_exports_per_day INTEGER DEFAULT 10,
    max_downloads_per_day INTEGER DEFAULT 20,
    allowed_tenants JSONB DEFAULT '[]'::JSONB, -- Array of tenant_ids (empty = all)
    blocked_tenants JSONB DEFAULT '[]'::JSONB, -- Array of tenant_ids to block
    time_restrictions JSONB DEFAULT '{}'::JSONB, -- e.g., {"allowed_hours": [9, 10, 11, 12, 13, 14, 15, 16, 17]}
    ip_whitelist JSONB DEFAULT '[]'::JSONB, -- Array of allowed IPs
    ip_blacklist JSONB DEFAULT '[]'::JSONB, -- Array of blocked IPs
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE security_data_access_rules IS 'Access control rules for data protection';
COMMENT ON COLUMN security_data_access_rules.max_records_per_query IS 'Limit on number of records that can be accessed in a single query';

CREATE INDEX IF NOT EXISTS idx_security_data_access_rules_role ON security_data_access_rules(user_role);
CREATE INDEX IF NOT EXISTS idx_security_data_access_rules_user ON security_data_access_rules(user_id);
CREATE INDEX IF NOT EXISTS idx_security_data_access_rules_resource ON security_data_access_rules(resource_type);
CREATE INDEX IF NOT EXISTS idx_security_data_access_rules_active ON security_data_access_rules(is_active) WHERE is_active = TRUE;

-- =====================================================
-- PART 3: DATA EXPORT TRACKING
-- =====================================================

CREATE TABLE IF NOT EXISTS security_data_exports (
    export_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    export_type VARCHAR(50) NOT NULL CHECK (export_type IN ('csv', 'json', 'pdf', 'excel', 'api', 'bulk_download')),
    resource_type VARCHAR(100) NOT NULL,
    tenant_id VARCHAR(100),
    record_count INTEGER,
    file_size_bytes BIGINT,
    file_path TEXT, -- Where file is stored (if applicable)
    file_hash VARCHAR(64), -- SHA-256 hash of exported file
    filters_applied JSONB DEFAULT '{}'::JSONB, -- What filters were used
    columns_exported JSONB DEFAULT '[]'::JSONB, -- Which columns/fields were exported
    sensitive_data_included BOOLEAN DEFAULT FALSE,
    pii_included BOOLEAN DEFAULT FALSE,
    phi_included BOOLEAN DEFAULT FALSE,
    billing_data_included BOOLEAN DEFAULT FALSE,
    approval_required BOOLEAN DEFAULT FALSE,
    approval_status VARCHAR(50) CHECK (approval_status IN ('pending', 'approved', 'rejected', 'not_required')),
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    ip_address INET,
    download_count INTEGER DEFAULT 0,
    last_downloaded_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ, -- Auto-delete after expiration
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_data_exports IS 'Track all data exports for audit and DLP';
COMMENT ON COLUMN security_data_exports.file_hash IS 'SHA-256 hash for integrity verification';

CREATE INDEX IF NOT EXISTS idx_security_data_exports_user ON security_data_exports(user_id);
CREATE INDEX IF NOT EXISTS idx_security_data_exports_tenant ON security_data_exports(tenant_id);
CREATE INDEX IF NOT EXISTS idx_security_data_exports_type ON security_data_exports(export_type);
CREATE INDEX IF NOT EXISTS idx_security_data_exports_sensitive ON security_data_exports(sensitive_data_included) WHERE sensitive_data_included = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_data_exports_created ON security_data_exports(created_at DESC);

-- =====================================================
-- PART 4: ANOMALY DETECTION
-- =====================================================

CREATE TABLE IF NOT EXISTS security_anomaly_events (
    anomaly_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    anomaly_type VARCHAR(50) NOT NULL CHECK (anomaly_type IN (
        'unusual_access_pattern',
        'bulk_data_access',
        'after_hours_access',
        'unusual_ip',
        'excessive_exports',
        'excessive_downloads',
        'unusual_tenant_access',
        'privilege_escalation_attempt',
        'data_modification_outside_scope',
        'suspicious_search_pattern',
        'rapid_succession_actions',
        'other'
    )),
    anomaly_severity VARCHAR(20) NOT NULL CHECK (anomaly_severity IN ('low', 'medium', 'high', 'critical')),
    description TEXT NOT NULL,
    detected_pattern JSONB DEFAULT '{}'::JSONB, -- Pattern that triggered detection
    baseline_data JSONB DEFAULT '{}'::JSONB, -- Normal baseline for comparison
    activity_log_ids UUID[], -- Related activity log IDs
    flagged BOOLEAN DEFAULT FALSE,
    reviewed BOOLEAN DEFAULT FALSE,
    reviewed_by UUID,
    reviewed_at TIMESTAMPTZ,
    review_notes TEXT,
    action_taken VARCHAR(50) CHECK (action_taken IN (
        'none',
        'alerted',
        'blocked',
        'suspended',
        'escalated',
        'investigated'
    )),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_anomaly_events IS 'Detected anomalies in user behavior for insider threat detection';

CREATE INDEX IF NOT EXISTS idx_security_anomaly_events_user ON security_anomaly_events(user_id);
CREATE INDEX IF NOT EXISTS idx_security_anomaly_events_type ON security_anomaly_events(anomaly_type);
CREATE INDEX IF NOT EXISTS idx_security_anomaly_events_severity ON security_anomaly_events(anomaly_severity);
CREATE INDEX IF NOT EXISTS idx_security_anomaly_events_flagged ON security_anomaly_events(flagged) WHERE flagged = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_anomaly_events_reviewed ON security_anomaly_events(reviewed) WHERE reviewed = FALSE;
CREATE INDEX IF NOT EXISTS idx_security_anomaly_events_created ON security_anomaly_events(created_at DESC);

-- =====================================================
-- PART 5: USER SESSION MONITORING
-- =====================================================

CREATE TABLE IF NOT EXISTS security_user_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    session_token VARCHAR(255) UNIQUE NOT NULL,
    ip_address INET,
    user_agent TEXT,
    login_at TIMESTAMPTZ DEFAULT NOW(),
    last_activity_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE,
    terminated_by UUID, -- User who terminated (if admin terminated)
    terminated_at TIMESTAMPTZ,
    termination_reason TEXT,
    suspicious_activity_detected BOOLEAN DEFAULT FALSE,
    concurrent_sessions INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_user_sessions IS 'Monitor active user sessions for security';

CREATE INDEX IF NOT EXISTS idx_security_user_sessions_user ON security_user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_security_user_sessions_token ON security_user_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_security_user_sessions_active ON security_user_sessions(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_security_user_sessions_suspicious ON security_user_sessions(suspicious_activity_detected) WHERE suspicious_activity_detected = TRUE;

-- =====================================================
-- PART 6: DATA MODIFICATION TRACKING
-- =====================================================

CREATE TABLE IF NOT EXISTS security_data_modifications (
    modification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    action_type VARCHAR(50) NOT NULL CHECK (action_type IN ('create', 'update', 'delete', 'bulk_update', 'bulk_delete')),
    resource_type VARCHAR(100) NOT NULL,
    resource_id VARCHAR(255) NOT NULL,
    tenant_id VARCHAR(100),
    old_values JSONB DEFAULT '{}'::JSONB, -- Previous values (for updates/deletes)
    new_values JSONB DEFAULT '{}'::JSONB, -- New values (for creates/updates)
    changed_fields JSONB DEFAULT '[]'::JSONB, -- Array of field names that changed
    sensitive_fields_modified JSONB DEFAULT '[]'::JSONB, -- Array of sensitive fields modified
    approval_required BOOLEAN DEFAULT FALSE,
    approval_status VARCHAR(50) CHECK (approval_status IN ('pending', 'approved', 'rejected', 'not_required')),
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    ip_address INET,
    endpoint VARCHAR(255),
    can_rollback BOOLEAN DEFAULT TRUE,
    rolled_back BOOLEAN DEFAULT FALSE,
    rolled_back_by UUID,
    rolled_back_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_data_modifications IS 'Track all data modifications for audit and rollback capability';

CREATE INDEX IF NOT EXISTS idx_security_data_modifications_user ON security_data_modifications(user_id);
CREATE INDEX IF NOT EXISTS idx_security_data_modifications_resource ON security_data_modifications(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_security_data_modifications_tenant ON security_data_modifications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_security_data_modifications_sensitive ON security_data_modifications(sensitive_fields_modified) WHERE jsonb_array_length(sensitive_fields_modified) > 0;
CREATE INDEX IF NOT EXISTS idx_security_data_modifications_created ON security_data_modifications(created_at DESC);

-- =====================================================
-- PART 7: APPROVAL WORKFLOWS
-- =====================================================

CREATE TABLE IF NOT EXISTS security_approval_requests (
    approval_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requestor_user_id UUID NOT NULL,
    requestor_email CITEXT,
    request_type VARCHAR(50) NOT NULL CHECK (request_type IN (
        'data_access',
        'data_export',
        'data_modification',
        'bulk_operation',
        'sensitive_data_access',
        'privilege_escalation',
        'other'
    )),
    resource_type VARCHAR(100),
    resource_id VARCHAR(255),
    tenant_id VARCHAR(100),
    request_details JSONB DEFAULT '{}'::JSONB,
    justification TEXT,
    approval_status VARCHAR(50) DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected', 'expired')),
    approver_user_id UUID,
    approver_email CITEXT,
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    expires_at TIMESTAMPTZ,
    related_activity_id UUID, -- Link to activity log
    related_export_id UUID, -- Link to export
    related_modification_id UUID, -- Link to modification
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE security_approval_requests IS 'Approval workflows for sensitive operations';

CREATE INDEX IF NOT EXISTS idx_security_approval_requests_requestor ON security_approval_requests(requestor_user_id);
CREATE INDEX IF NOT EXISTS idx_security_approval_requests_status ON security_approval_requests(approval_status);
CREATE INDEX IF NOT EXISTS idx_security_approval_requests_tenant ON security_approval_requests(tenant_id);
CREATE INDEX IF NOT EXISTS idx_security_approval_requests_pending ON security_approval_requests(approval_status) WHERE approval_status = 'pending';

-- =====================================================
-- PART 8: INSERT DEFAULT ACCESS RULES
-- =====================================================

-- Default rules for different roles
INSERT INTO security_data_access_rules (rule_name, user_role, resource_type, access_level, max_exports_per_day, max_downloads_per_day, requires_approval) VALUES
('support_read_only', 'support', 'tenant', 'read', 5, 10, FALSE),
('support_ticket_access', 'support', 'ticket', 'write', 10, 20, FALSE),
('support_no_billing', 'support', 'billing', 'none', 0, 0, FALSE),
('finance_billing_access', 'finance', 'billing', 'read', 20, 50, FALSE),
('finance_export_approval', 'finance', 'billing', 'export', 10, 20, TRUE),
('admin_full_access', 'admin', '*', 'write', 100, 200, FALSE),
('readonly_view_only', 'readonly', '*', 'read', 0, 0, FALSE)
ON CONFLICT (rule_name) DO NOTHING;

-- =====================================================
-- PART 9: FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_security_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_security_data_access_rules_updated_at
    BEFORE UPDATE ON security_data_access_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

