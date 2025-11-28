-- ============================================================================
-- Migration: SSO & 2FA
-- Date: 2025-01-20
-- Description: Adds Single Sign-On (SAML/OAuth) and Two-Factor Authentication
-- ============================================================================

-- ============================================================================
-- TABLE: sso_configurations
-- Purpose: Store SSO provider configurations (SAML, OAuth)
-- ============================================================================

CREATE TABLE IF NOT EXISTS sso_configurations (
    sso_config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Provider Type
    provider_type VARCHAR(50) NOT NULL CHECK (provider_type IN (
        'saml',
        'oauth_google',
        'oauth_microsoft',
        'oauth_okta',
        'oauth_custom'
    )),
    
    -- Provider Details
    provider_name VARCHAR(255) NOT NULL,
    provider_domain VARCHAR(255),  -- Domain for auto-detection
    
    -- SAML Configuration
    saml_entity_id TEXT,
    saml_sso_url TEXT,
    saml_certificate TEXT,  -- X.509 certificate
    saml_private_key_encrypted TEXT,  -- Encrypted private key
    
    -- OAuth Configuration
    oauth_client_id TEXT,
    oauth_client_secret_encrypted TEXT,  -- Encrypted client secret
    oauth_authorization_url TEXT,
    oauth_token_url TEXT,
    oauth_user_info_url TEXT,
    oauth_scopes TEXT[],  -- ['openid', 'profile', 'email']
    
    -- Attribute Mapping
    attribute_mapping JSONB DEFAULT '{}',
    -- Example: {"email": "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"}
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_default BOOLEAN DEFAULT FALSE,  -- Default SSO for tenant
    
    -- Security
    enforce_sso BOOLEAN DEFAULT FALSE,  -- Require SSO login
    allow_password_fallback BOOLEAN DEFAULT TRUE,  -- Allow password login as fallback
    
    -- Audit
    created_by UUID REFERENCES system_admin_users(admin_id),
    updated_by UUID REFERENCES system_admin_users(admin_id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sso_configurations_tenant ON sso_configurations(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sso_configurations_active ON sso_configurations(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sso_configurations_domain ON sso_configurations(provider_domain) WHERE provider_domain IS NOT NULL;

-- ============================================================================
-- TABLE: user_2fa_settings
-- Purpose: Store 2FA settings for users
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_2fa_settings (
    setting_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    
    -- 2FA Method
    method VARCHAR(50) NOT NULL CHECK (method IN (
        'totp',      -- Time-based One-Time Password (Google Authenticator, Authy)
        'sms',       -- SMS-based codes
        'email',     -- Email-based codes
        'backup_codes'  -- Backup recovery codes
    )),
    
    -- TOTP Configuration
    totp_secret_encrypted TEXT,  -- Encrypted TOTP secret
    totp_backup_codes_encrypted TEXT[],  -- Encrypted backup codes
    
    -- SMS Configuration
    sms_phone_number_encrypted TEXT,  -- Encrypted phone number
    
    -- Status
    is_enabled BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,  -- User has verified 2FA setup
    
    -- Metadata
    last_used_at TIMESTAMPTZ,
    setup_completed_at TIMESTAMPTZ,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, method)
);

CREATE INDEX IF NOT EXISTS idx_user_2fa_settings_user ON user_2fa_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_user_2fa_settings_enabled ON user_2fa_settings(user_id, is_enabled) WHERE is_enabled = TRUE;

-- ============================================================================
-- TABLE: user_2fa_verification_attempts
-- Purpose: Track 2FA verification attempts (for rate limiting and security)
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_2fa_verification_attempts (
    attempt_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    
    -- Attempt Details
    method VARCHAR(50) NOT NULL,
    code_entered VARCHAR(20),  -- Hashed code (for audit)
    is_successful BOOLEAN DEFAULT FALSE,
    
    -- Security
    ip_address INET,
    user_agent TEXT,
    
    -- Audit
    attempted_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_2fa_attempts_user ON user_2fa_verification_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_2fa_attempts_time ON user_2fa_verification_attempts(attempted_at);
CREATE INDEX IF NOT EXISTS idx_user_2fa_attempts_ip ON user_2fa_verification_attempts(ip_address);

-- ============================================================================
-- TABLE: sso_sessions
-- Purpose: Track SSO login sessions
-- ============================================================================

CREATE TABLE IF NOT EXISTS sso_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    sso_config_id UUID REFERENCES sso_configurations(sso_config_id) ON DELETE SET NULL,
    
    -- Session Details
    provider_type VARCHAR(50) NOT NULL,
    provider_user_id TEXT,  -- User ID from SSO provider
    provider_email VARCHAR(255),
    
    -- Session Management
    access_token_hash TEXT,  -- Hashed access token
    refresh_token_hash TEXT,  -- Hashed refresh token (if OAuth)
    expires_at TIMESTAMPTZ NOT NULL,
    
    -- Security
    ip_address INET,
    user_agent TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_activity_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sso_sessions_user ON sso_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sso_sessions_provider ON sso_sessions(provider_type, provider_user_id);
CREATE INDEX IF NOT EXISTS idx_sso_sessions_expires ON sso_sessions(expires_at) WHERE is_active = TRUE;

-- ============================================================================
-- FUNCTION: Generate TOTP backup codes
-- Purpose: Generate secure backup codes for 2FA recovery
-- ============================================================================

CREATE OR REPLACE FUNCTION generate_2fa_backup_codes(count INTEGER DEFAULT 10)
RETURNS TEXT[] AS $$
DECLARE
    codes TEXT[];
    i INTEGER;
    code TEXT;
BEGIN
    codes := ARRAY[]::TEXT[];
    FOR i IN 1..count LOOP
        -- Generate 8-character alphanumeric code
        code := upper(
            encode(gen_random_bytes(4), 'base64')
            || encode(gen_random_bytes(4), 'base64')
        );
        code := regexp_replace(code, '[^A-Z0-9]', '', 'g');
        code := substring(code FROM 1 FOR 8);
        codes := array_append(codes, code);
    END LOOP;
    RETURN codes;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_sso_configurations_updated_at
    BEFORE UPDATE ON sso_configurations
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_user_2fa_settings_updated_at
    BEFORE UPDATE ON user_2fa_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE sso_configurations IS 'SSO provider configurations (SAML, OAuth)';
COMMENT ON TABLE user_2fa_settings IS 'Two-factor authentication settings for users';
COMMENT ON TABLE user_2fa_verification_attempts IS '2FA verification attempt logs (for security and rate limiting)';
COMMENT ON TABLE sso_sessions IS 'SSO login sessions';
COMMENT ON FUNCTION generate_2fa_backup_codes IS 'Generate secure backup codes for 2FA recovery';

