-- =====================================================
-- Migration: 006_create_missing_tables
-- Created: January 2025
-- Purpose: Create missing tables identified in schema analysis
-- =====================================================
--
-- TABLES TO CREATE (with proper category prefixes matching existing patterns):
-- 1. core_addresses - Normalized addresses (matches core_* prefix)
-- 2. core_bar_associations - Bar associations (matches core_* prefix)
-- 3. pricing_plan_features - Plan features junction (matches pricing_* prefix)
-- 4. pricing_subscription_history - Subscription audit trail (matches pricing_* prefix)
-- 5. billing_invoice_line_items - Invoice line items (matches billing_* prefix)
-- 6. system_admin_users - Admin user management (matches system_* prefix)
-- 7. system_health_checks - System monitoring (matches system_* prefix)
--
-- NOTE: These use prefixes to match existing table naming patterns:
-- - core_* for foundational tables (core_tenants, core_users, core_contacts)
-- - pricing_* for pricing/subscription tables (pricing_tiers, pricing_subscriptions)
-- - billing_* for billing tables (billing_invoices, billing_transactions)
-- - system_* for system tables (system_audit_log, system_feature_flags)
-- =====================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";  -- Case-insensitive text

BEGIN;

-- =====================================================
-- 1. CORE_ADDRESSES (Normalized Address Data)
-- =====================================================

CREATE TABLE IF NOT EXISTS core_addresses (
    address_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL,  -- References core_tenants(tenant_id)
    
    -- Address Type
    address_type VARCHAR(50) NOT NULL CHECK (address_type IN (
        'primary', 'billing', 'shipping', 'legal', 'other'
    )),
    is_primary BOOLEAN DEFAULT FALSE,
    
    -- Address Fields (International Support)
    street_address_line1 TEXT NOT NULL,
    street_address_line2 TEXT,
    city VARCHAR(100) NOT NULL,
    state_province VARCHAR(100),  -- Changed from 'state' for international support
    postal_code VARCHAR(20),  -- Changed from 'zip_code' for international support
    country_code VARCHAR(2) DEFAULT 'US',  -- ISO 3166-1 alpha-2
    country_name VARCHAR(100) DEFAULT 'United States',
    
    -- Address Validation
    is_verified BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE core_addresses IS 'Normalized address data for tenants (supports multiple addresses)';

CREATE INDEX IF NOT EXISTS idx_core_addresses_tenant ON core_addresses(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_core_addresses_type ON core_addresses(address_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_core_addresses_primary ON core_addresses(tenant_id, is_primary) WHERE is_primary = TRUE AND deleted_at IS NULL;
-- Partial unique index for soft-delete support
CREATE UNIQUE INDEX IF NOT EXISTS idx_core_addresses_unique_tenant_type 
    ON core_addresses(tenant_id, address_type) 
    WHERE deleted_at IS NULL;

-- =====================================================
-- 2. CORE_BAR_ASSOCIATIONS (Bar Association Memberships)
-- =====================================================

CREATE TABLE IF NOT EXISTS core_bar_associations (
    bar_association_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL,  -- References core_tenants(tenant_id)
    
    -- Bar Association Information
    bar_association_name TEXT NOT NULL,  -- 'California State Bar', 'NY Bar'
    bar_number VARCHAR(50),  -- Bar registration number
    bar_state_province VARCHAR(100),  -- State or province
    bar_country_code VARCHAR(2) DEFAULT 'US',
    admission_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE core_bar_associations IS 'Bar association memberships for tenants';

CREATE INDEX IF NOT EXISTS idx_core_bar_associations_tenant ON core_bar_associations(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_core_bar_associations_state ON core_bar_associations(bar_state_province) WHERE deleted_at IS NULL;

-- =====================================================
-- 3. PRICING_PLAN_FEATURES (Plan Features Junction Table)
-- =====================================================

CREATE TABLE IF NOT EXISTS pricing_plan_features (
    plan_feature_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plan_id UUID NOT NULL,  -- References pricing_tiers(tier_id)
    
    -- Feature Details
    feature_key VARCHAR(100) NOT NULL,  -- 'ai_assistant', 'priority_support', etc.
    feature_name VARCHAR(255) NOT NULL,
    feature_description TEXT,
    is_included BOOLEAN DEFAULT TRUE,  -- TRUE = included, FALSE = explicitly excluded
    
    -- Feature Limits (if applicable)
    feature_limit_value DECIMAL(12,2),  -- e.g., 100 API calls per day
    feature_limit_unit VARCHAR(20),  -- 'count', 'gb', 'minutes', etc.
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE pricing_plan_features IS 'Plan features junction table (normalized)';

-- Unique constraint: one feature per plan (when not deleted)
CREATE UNIQUE INDEX IF NOT EXISTS idx_pricing_plan_features_plan_key 
    ON pricing_plan_features(plan_id, feature_key) 
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_pricing_plan_features_plan ON pricing_plan_features(plan_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_pricing_plan_features_key ON pricing_plan_features(feature_key) WHERE deleted_at IS NULL;

-- =====================================================
-- 4. PRICING_SUBSCRIPTION_HISTORY (Subscription Audit Trail)
-- =====================================================

CREATE TABLE IF NOT EXISTS pricing_subscription_history (
    history_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subscription_id UUID NOT NULL,  -- References pricing_subscriptions(subscription_id)
    tenant_id VARCHAR(100) NOT NULL,  -- References core_tenants(tenant_id)
    
    -- Change Details
    change_type VARCHAR(50) NOT NULL CHECK (change_type IN (
        'created', 'plan_changed', 'status_changed', 'price_changed', 
        'cancelled', 'reactivated', 'expired', 'trial_started', 'trial_ended'
    )),
    change_reason TEXT,
    
    -- Previous Values
    previous_plan_id UUID,
    previous_status VARCHAR(50),
    previous_price DECIMAL(10, 2),
    
    -- New Values
    new_plan_id UUID,
    new_status VARCHAR(50),
    new_price DECIMAL(10, 2),
    
    -- Metadata
    changed_by UUID,  -- References system_admin_users(admin_id) or NULL for system
    changed_at TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb
);

COMMENT ON TABLE pricing_subscription_history IS 'Subscription change audit trail';

CREATE INDEX IF NOT EXISTS idx_pricing_subscription_history_subscription 
    ON pricing_subscription_history(subscription_id);
CREATE INDEX IF NOT EXISTS idx_pricing_subscription_history_tenant 
    ON pricing_subscription_history(tenant_id);
CREATE INDEX IF NOT EXISTS idx_pricing_subscription_history_change_type 
    ON pricing_subscription_history(change_type);
CREATE INDEX IF NOT EXISTS idx_pricing_subscription_history_changed_at 
    ON pricing_subscription_history(changed_at DESC);

-- =====================================================
-- 5. BILLING_INVOICE_LINE_ITEMS (Normalized Invoice Line Items)
-- =====================================================

CREATE TABLE IF NOT EXISTS billing_invoice_line_items (
    line_item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL,  -- References billing_invoices(invoice_id)
    
    -- Line Item Details
    line_item_number INTEGER NOT NULL,  -- Order within invoice
    description TEXT NOT NULL,
    quantity DECIMAL(10,2) DEFAULT 1,
    unit_price DECIMAL(10,2) NOT NULL,
    line_total DECIMAL(10,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    
    -- Line Item Type
    line_item_type VARCHAR(50) DEFAULT 'subscription' CHECK (line_item_type IN (
        'subscription', 'usage', 'one_time', 'discount', 'tax', 'other'
    )),
    
    -- Reference to Source
    subscription_id UUID,  -- References pricing_subscriptions(subscription_id)
    usage_metric_id UUID,  -- If this is a usage-based charge
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE billing_invoice_line_items IS 'Normalized invoice line items';

-- Unique constraint: one line item number per invoice (when not deleted)
CREATE UNIQUE INDEX IF NOT EXISTS idx_billing_invoice_line_items_invoice_number 
    ON billing_invoice_line_items(invoice_id, line_item_number) 
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_billing_invoice_line_items_invoice 
    ON billing_invoice_line_items(invoice_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_billing_invoice_line_items_type 
    ON billing_invoice_line_items(line_item_type) WHERE deleted_at IS NULL;

-- =====================================================
-- 6. SYSTEM_ADMIN_USERS (TrueVow Staff)
-- =====================================================

CREATE TABLE IF NOT EXISTS system_admin_users (
    admin_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Admin Identity
    email CITEXT NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    title VARCHAR(100),  -- 'CEO', 'CTO', 'Support Engineer'
    
    -- Access Level
    role VARCHAR(50) NOT NULL CHECK (role IN (
        'super_admin',     -- Full platform access
        'admin',           -- Most administrative tasks
        'support',         -- Customer support tasks
        'finance',         -- Billing & invoicing
        'readonly'         -- View-only access
    )),
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Permissions (JSONB for flexibility)
    permissions JSONB DEFAULT '[]'::JSONB,
    
    -- Authentication
    auth_provider VARCHAR(50) DEFAULT 'email',
    last_login_at TIMESTAMPTZ,
    last_login_ip INET,
    
    -- Security
    mfa_enabled BOOLEAN DEFAULT TRUE,
    mfa_secret TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID REFERENCES system_admin_users(admin_id),  -- Self-reference
    updated_by UUID REFERENCES system_admin_users(admin_id)    -- Self-reference
);

COMMENT ON TABLE system_admin_users IS 'TrueVow staff/admin users';

CREATE INDEX IF NOT EXISTS idx_system_admin_users_email ON system_admin_users(email) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_system_admin_users_role ON system_admin_users(role) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_system_admin_users_active ON system_admin_users(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- =====================================================
-- 7. SYSTEM_HEALTH_CHECKS (System Monitoring)
-- =====================================================

CREATE TABLE IF NOT EXISTS system_health_checks (
    check_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Check Details
    check_name VARCHAR(100) NOT NULL,
    check_type VARCHAR(50) NOT NULL CHECK (check_type IN (
        'database', 'api', 'service', 'integration', 'scheduled_job'
    )),
    
    -- Status
    status VARCHAR(50) NOT NULL CHECK (status IN (
        'healthy', 'degraded', 'down', 'maintenance'
    )),
    
    -- Performance Metrics
    response_time_ms INTEGER,
    error_count INTEGER DEFAULT 0,
    
    -- Details
    details JSONB,
    error_message TEXT,
    
    -- Timestamp
    checked_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_health_checks IS 'System health monitoring checks';

CREATE INDEX IF NOT EXISTS idx_system_health_checks_status ON system_health_checks(status);
CREATE INDEX IF NOT EXISTS idx_system_health_checks_type ON system_health_checks(check_type);
CREATE INDEX IF NOT EXISTS idx_system_health_checks_time ON system_health_checks(checked_at DESC);

-- =====================================================
-- Add update_timestamp trigger function if not exists
-- =====================================================

CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER trg_core_addresses_updated 
    BEFORE UPDATE ON core_addresses 
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_core_bar_associations_updated 
    BEFORE UPDATE ON core_bar_associations 
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_pricing_plan_features_updated 
    BEFORE UPDATE ON pricing_plan_features 
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_billing_invoice_line_items_updated 
    BEFORE UPDATE ON billing_invoice_line_items 
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trg_system_admin_users_updated 
    BEFORE UPDATE ON system_admin_users 
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- =====================================================
-- Verification
-- =====================================================

DO $$
DECLARE
    created_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO created_count
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN (
        'core_addresses',
        'core_bar_associations',
        'pricing_plan_features',
        'pricing_subscription_history',
        'billing_invoice_line_items',
        'system_admin_users',
        'system_health_checks'
      );
    
    IF created_count = 7 THEN
        RAISE NOTICE '✓ All 7 missing tables created successfully';
    ELSE
        RAISE WARNING 'Only % of 7 tables created - manual review needed', created_count;
    END IF;
END $$;

COMMIT;

-- =====================================================
-- Migration Complete
-- =====================================================
-- 
-- Created Tables:
-- 1. core_addresses - Normalized addresses
-- 2. core_bar_associations - Bar associations
-- 3. pricing_plan_features - Plan features junction
-- 4. pricing_subscription_history - Subscription audit trail
-- 5. billing_invoice_line_items - Invoice line items
-- 6. system_admin_users - Admin user management
-- 7. system_health_checks - System monitoring
-- =====================================================

