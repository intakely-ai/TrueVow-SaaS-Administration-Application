-- ============================================================================
-- Migration: SSO & 2FA Support
-- Date: 2025-01-20
-- Description: Adds SSO (SAML/OAuth) and Two-Factor Authentication support
-- ============================================================================

-- ============================================================================
-- TABLE: auth_sso_providers
-- Purpose: Store SSO provider configurations (SAML, OAuth)
-- ============================================================================

CREATE TABLE IF NOT EXISTS auth_sso_providers (
    provider_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_name VARCHAR(100) NOT NULL UNIQUE,  -- 'google', 'microsoft', 'okta', 'auth0', 'saml_custom'
    provider_type VARCHAR(50) NOT NULL CHECK (provider_type IN ('oauth2', 'saml2', 'openid_connect')),
    
    -- OAuth2/OIDC Configuration
    client_id VARCHAR(500),
    client_secret_encrypted TEXT,  -- Encrypted client secret
    authorization_url TEXT,
    token_url TEXT,
    userinfo_url TEXT,
    redirect_uri TEXT,
    scopes TEXT[],  -- ['openid', 'profile', 'email']
    
    -- SAML Configuration
    saml_entity_id TEXT,
    saml_sso_url TEXT,
    saml_certificate TEXT,  -- Public certificate for signature verification
    saml_private_key_encrypted TEXT,  -- Encrypted private key for signing
    
    -- Provider Metadata
    issuer TEXT,
    jwks_uri TEXT,
    
    -- Settings
    is_enabled BOOLEAN DEFAULT TRUE,
    auto_provision_users BOOLEAN DEFAULT FALSE,  -- Auto-create users on first SSO login
    default_role VARCHAR(50),  -- Default role for auto-provisioned users
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES system_admin_users(admin_id),
    updated_by UUID REFERENCES system_admin_users(admin_id)
);

CREATE INDEX IF NOT EXISTS idx_auth_sso_providers_enabled ON auth_sso_providers(is_enabled) WHERE is_enabled = TRUE;
CREATE INDEX IF NOT EXISTS idx_auth_sso_providers_type ON auth_sso_providers(provider_type);

-- ============================================================================
-- TABLE: auth_sso_user_mappings
-- Purpose: Map external SSO user IDs to internal user IDs
-- ============================================================================

CREATE TABLE IF NOT EXISTS auth_sso_user_mappings (
    mapping_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES auth_sso_providers(provider_id) ON DELETE CASCADE,
    external_user_id VARCHAR(500) NOT NULL,  -- User ID from SSO provider
    external_email VARCHAR(255),  -- Email from SSO provider
    
    -- Metadata
    last_login_at TIMESTAMPTZ,
    last_sync_at TIMESTAMPTZ,
    attributes JSONB DEFAULT '{}',  -- Additional attributes from SSO provider
    
    -- Unique constraint
    UNIQUE(provider_id, external_user_id),
    UNIQUE(user_id, provider_id)
);

CREATE INDEX IF NOT EXISTS idx_auth_sso_user_mappings_user ON auth_sso_user_mappings(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_sso_user_mappings_provider ON auth_sso_user_mappings(provider_id);
CREATE INDEX IF NOT EXISTS idx_auth_sso_user_mappings_external ON auth_sso_user_mappings(provider_id, external_user_id);

-- ============================================================================
-- TABLE: auth_two_factor
-- Purpose: Store 2FA configurations and backup codes
-- ============================================================================

CREATE TABLE IF NOT EXISTS auth_two_factor (
    two_factor_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    
    -- TOTP (Time-based One-Time Password) Configuration
    totp_secret_encrypted TEXT,  -- Encrypted TOTP secret
    totp_enabled BOOLEAN DEFAULT FALSE,
    totp_verified_at TIMESTAMPTZ,
    
    -- SMS 2FA
    sms_phone_number VARCHAR(50),  -- Phone number for SMS codes
    sms_enabled BOOLEAN DEFAULT FALSE,
    sms_verified_at TIMESTAMPTZ,
    
    -- Email 2FA
    email_2fa_enabled BOOLEAN DEFAULT FALSE,
    
    -- Backup Codes (encrypted)
    backup_codes_encrypted TEXT,  -- JSON array of encrypted backup codes
    backup_codes_generated_at TIMESTAMPTZ,
    
    -- Recovery
    recovery_email VARCHAR(255),
    recovery_phone VARCHAR(50),
    
    -- Settings
    preferred_method VARCHAR(50) DEFAULT 'totp' CHECK (preferred_method IN ('totp', 'sms', 'email')),
    require_2fa BOOLEAN DEFAULT FALSE,  -- Force 2FA for this user
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_auth_two_factor_user ON auth_two_factor(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_two_factor_enabled ON auth_two_factor(user_id) WHERE totp_enabled = TRUE OR sms_enabled = TRUE OR email_2fa_enabled = TRUE;

-- ============================================================================
-- TABLE: auth_2fa_verification_attempts
-- Purpose: Track 2FA verification attempts (for rate limiting and security)
-- ============================================================================

CREATE TABLE IF NOT EXISTS auth_2fa_verification_attempts (
    attempt_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    method VARCHAR(50) NOT NULL CHECK (method IN ('totp', 'sms', 'email', 'backup_code')),
    code_attempted VARCHAR(20),  -- Hashed/encrypted
    success BOOLEAN DEFAULT FALSE,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_2fa_attempts_user ON auth_2fa_verification_attempts(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_auth_2fa_attempts_success ON auth_2fa_verification_attempts(user_id, success, created_at);

-- ============================================================================
-- TABLE: auth_sso_sessions
-- Purpose: Track SSO login sessions
-- ============================================================================

CREATE TABLE IF NOT EXISTS auth_sso_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES auth_sso_providers(provider_id) ON DELETE CASCADE,
    external_session_id VARCHAR(500),  -- Session ID from SSO provider
    
    -- Session Data
    access_token_encrypted TEXT,  -- Encrypted access token (if OAuth)
    refresh_token_encrypted TEXT,  -- Encrypted refresh token (if OAuth)
    id_token_encrypted TEXT,  -- Encrypted ID token (if OIDC)
    expires_at TIMESTAMPTZ,
    
    -- Metadata
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_activity_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_sso_sessions_user ON auth_sso_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_sso_sessions_provider ON auth_sso_sessions(provider_id);
CREATE INDEX IF NOT EXISTS idx_auth_sso_sessions_expires ON auth_sso_sessions(expires_at) WHERE expires_at > NOW();

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_auth_sso_providers_updated_at
    BEFORE UPDATE ON auth_sso_providers
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_auth_two_factor_updated_at
    BEFORE UPDATE ON auth_two_factor
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE auth_sso_providers IS 'SSO provider configurations (OAuth2, SAML2, OpenID Connect)';
COMMENT ON TABLE auth_sso_user_mappings IS 'Maps external SSO user IDs to internal user IDs';
COMMENT ON TABLE auth_two_factor IS 'Two-factor authentication configurations and backup codes';
COMMENT ON TABLE auth_2fa_verification_attempts IS 'Tracks 2FA verification attempts for security';
COMMENT ON TABLE auth_sso_sessions IS 'Tracks active SSO login sessions';

