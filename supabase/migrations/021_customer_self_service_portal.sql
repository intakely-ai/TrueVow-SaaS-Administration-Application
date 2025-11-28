-- ============================================================================
-- Migration: Customer Self-Service Portal
-- Date: 2025-01-20
-- Description: Adds tables for customer-facing ticket portal
-- ============================================================================

-- ============================================================================
-- TABLE: customer_portal_sessions
-- Purpose: Track customer portal sessions (for authentication)
-- ============================================================================

CREATE TABLE IF NOT EXISTS customer_portal_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    customer_email VARCHAR(255) NOT NULL,
    customer_name VARCHAR(255),
    
    -- Session management
    access_token_hash TEXT NOT NULL,  -- Hashed token for security
    expires_at TIMESTAMPTZ NOT NULL,
    last_activity_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Security
    ip_address INET,
    user_agent TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_portal_sessions_tenant ON customer_portal_sessions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customer_portal_sessions_email ON customer_portal_sessions(customer_email);
CREATE INDEX IF NOT EXISTS idx_customer_portal_sessions_token ON customer_portal_sessions(access_token_hash);
CREATE INDEX IF NOT EXISTS idx_customer_portal_sessions_expires ON customer_portal_sessions(expires_at) WHERE is_active = TRUE;

-- ============================================================================
-- TABLE: customer_portal_access_tokens
-- Purpose: Generate secure access tokens for customer portal (magic links)
-- ============================================================================

CREATE TABLE IF NOT EXISTS customer_portal_access_tokens (
    token_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    ticket_id UUID REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    customer_email VARCHAR(255) NOT NULL,
    
    -- Token details
    token_hash TEXT NOT NULL UNIQUE,  -- SHA-256 hash of the token
    token_type VARCHAR(50) DEFAULT 'magic_link' CHECK (token_type IN ('magic_link', 'api_key')),
    
    -- Expiration
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,  -- Track if token was used
    
    -- Usage limits
    max_uses INTEGER DEFAULT 1,
    use_count INTEGER DEFAULT 0,
    
    -- Metadata
    created_by UUID REFERENCES system_admin_users(admin_id),  -- Admin who generated it
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_portal_tokens_hash ON customer_portal_access_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_customer_portal_tokens_email ON customer_portal_access_tokens(customer_email);
CREATE INDEX IF NOT EXISTS idx_customer_portal_tokens_ticket ON customer_portal_access_tokens(ticket_id);
CREATE INDEX IF NOT EXISTS idx_customer_portal_tokens_expires ON customer_portal_access_tokens(expires_at) WHERE used_at IS NULL;

-- ============================================================================
-- TABLE: customer_portal_preferences
-- Purpose: Store customer preferences for portal (notifications, etc.)
-- ============================================================================

CREATE TABLE IF NOT EXISTS customer_portal_preferences (
    preference_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    customer_email VARCHAR(255) NOT NULL,
    
    -- Preferences
    email_notifications BOOLEAN DEFAULT TRUE,
    sms_notifications BOOLEAN DEFAULT FALSE,
    preferred_language VARCHAR(10) DEFAULT 'en',
    timezone VARCHAR(50) DEFAULT 'UTC',
    
    -- UI preferences
    theme VARCHAR(20) DEFAULT 'light',  -- 'light', 'dark', 'auto'
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(tenant_id, customer_email)
);

CREATE INDEX IF NOT EXISTS idx_customer_portal_preferences_tenant_email ON customer_portal_preferences(tenant_id, customer_email);

-- ============================================================================
-- FUNCTION: Generate magic link token
-- Purpose: Create a secure token for customer portal access
-- ============================================================================

CREATE OR REPLACE FUNCTION generate_customer_portal_token(
    p_tenant_id UUID,
    p_ticket_id UUID,
    p_customer_email VARCHAR,
    p_expires_in_hours INTEGER DEFAULT 168  -- 7 days default
)
RETURNS TEXT AS $$
DECLARE
    v_token TEXT;
    v_token_hash TEXT;
    v_expires_at TIMESTAMPTZ;
BEGIN
    -- Generate a secure random token
    v_token := encode(gen_random_bytes(32), 'base64');
    v_token_hash := encode(digest(v_token, 'sha256'), 'hex');
    v_expires_at := NOW() + (p_expires_in_hours || ' hours')::INTERVAL;
    
    -- Store token hash
    INSERT INTO customer_portal_access_tokens (
        tenant_id,
        ticket_id,
        customer_email,
        token_hash,
        expires_at
    ) VALUES (
        p_tenant_id,
        p_ticket_id,
        p_customer_email,
        v_token_hash,
        v_expires_at
    );
    
    RETURN v_token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- FUNCTION: Validate and use magic link token
-- Purpose: Verify token and mark as used
-- ============================================================================

CREATE OR REPLACE FUNCTION validate_customer_portal_token(
    p_token TEXT
)
RETURNS TABLE (
    tenant_id UUID,
    ticket_id UUID,
    customer_email VARCHAR,
    is_valid BOOLEAN
) AS $$
DECLARE
    v_token_hash TEXT;
    v_token_record RECORD;
BEGIN
    -- Hash the provided token
    v_token_hash := encode(digest(p_token, 'sha256'), 'hex');
    
    -- Find token record
    SELECT * INTO v_token_record
    FROM customer_portal_access_tokens
    WHERE token_hash = v_token_hash
    AND expires_at > NOW()
    AND (used_at IS NULL OR use_count < max_uses);
    
    IF v_token_record IS NULL THEN
        RETURN QUERY SELECT NULL::UUID, NULL::UUID, NULL::VARCHAR, FALSE;
        RETURN;
    END IF;
    
    -- Increment use count
    UPDATE customer_portal_access_tokens
    SET use_count = use_count + 1,
        used_at = CASE WHEN used_at IS NULL THEN NOW() ELSE used_at END
    WHERE token_id = v_token_record.token_id;
    
    -- Return token details
    RETURN QUERY SELECT
        v_token_record.tenant_id,
        v_token_record.ticket_id,
        v_token_record.customer_email,
        TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_customer_portal_sessions_updated_at
    BEFORE UPDATE ON customer_portal_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_customer_portal_preferences_updated_at
    BEFORE UPDATE ON customer_portal_preferences
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE customer_portal_sessions IS 'Active customer portal sessions';
COMMENT ON TABLE customer_portal_access_tokens IS 'Magic link tokens for customer portal access';
COMMENT ON TABLE customer_portal_preferences IS 'Customer preferences for portal experience';
COMMENT ON FUNCTION generate_customer_portal_token IS 'Generate a secure magic link token for customer portal';
COMMENT ON FUNCTION validate_customer_portal_token IS 'Validate and consume a magic link token';

