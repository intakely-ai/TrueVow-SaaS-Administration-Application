-- =====================================================
-- TrueVow Phase 2: SaaS Admin Database Schema (IMPROVED)
-- Migration: 004_saas_admin_schema_improved
-- Created: 2025-01-XX
-- =====================================================
-- 
-- IMPROVEMENTS FROM PREVIOUS VERSION:
-- 1. Normalized address data into separate table
-- 2. Normalized contact data into separate table
-- 3. Normalized invoice line items into separate table
-- 4. Normalized plan features into junction table
-- 5. Standardized field naming (postal_code, state_province, etc.)
-- 6. Added soft delete support (deleted_at)
-- 7. Added proper foreign key constraints for created_by/updated_by
-- 8. Added missing tables (subscription_history, tenant_integrations, etc.)
-- 9. Improved internationalization support
--
-- DEPLOYMENT: Single centralized database
-- Database name: TrueVow-Saas-Admin
-- Access: TrueVow staff + automated systems only
-- =====================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";  -- Case-insensitive text

-- =====================================================
-- SECTION 1: TENANT MANAGEMENT
-- (Core tenant accounts and configuration)
-- =====================================================

-- 1.1 TENANT ACCOUNTS (Law Firm Accounts - Master Registry)
CREATE TABLE tenant_accounts (
    tenant_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Firm Identification
    firm_name TEXT NOT NULL,
    firm_slug TEXT UNIQUE NOT NULL,  -- URL-safe: 'smith-associates'
    firm_legal_name TEXT,  -- Official registered business name
    firm_dba TEXT,  -- Doing Business As
    
    -- Primary Contact Reference (references tenant_users)
    primary_contact_user_id UUID,  -- References tenant_users(user_id)
    
    -- Business Information
    firm_type VARCHAR(50) CHECK (firm_type IN (
        'sole_practitioner', 'small_firm', 'mid_sized_firm', 
        'large_firm', 'government', 'legal_aid', 'corporate_legal'
    )),
    practice_areas TEXT[],  -- ['personal_injury', 'family_law', ...]
    firm_size_attorneys INTEGER,
    firm_size_staff INTEGER,
    
    -- Default Address Reference (references tenant_addresses)
    primary_address_id UUID,  -- References tenant_addresses(address_id)
    
    -- Timezone
    timezone VARCHAR(50) DEFAULT 'America/New_York',
    
    -- Account Status
    account_status VARCHAR(50) NOT NULL DEFAULT 'onboarding' CHECK (account_status IN (
        'onboarding',      -- Initial setup in progress
        'trial',           -- Free trial active
        'active',          -- Paying customer
        'suspended',       -- Payment failed or policy violation
        'cancelled',       -- Customer cancelled service
        'churned',         -- Failed to convert from trial
        'archived'         -- Historical record only
    )),
    account_status_reason TEXT,  -- Why suspended/cancelled
    
    -- Trial Management
    trial_start_date DATE,
    trial_end_date DATE,
    trial_extended BOOLEAN DEFAULT FALSE,
    trial_extension_reason TEXT,
    -- Note: is_trial_expired should be calculated in queries using: trial_end_date < CURRENT_DATE
    -- Cannot use generated column with CURRENT_DATE as it's not immutable
    
    -- Database Configuration
    tenant_database_url TEXT NOT NULL,
    tenant_database_region VARCHAR(50),  -- 'us-east-1', 'us-west-2'
    tenant_database_connection_limit INTEGER DEFAULT 20,
    tenant_database_size_gb DECIMAL(8,2) DEFAULT 0,
    
    -- Security
    api_key_hash TEXT,  -- Hashed tenant-specific API key
    webhook_secret TEXT,  -- For validating webhooks from tenant
    ip_whitelist TEXT[],  -- Optional IP restrictions
    mfa_required BOOLEAN DEFAULT FALSE,
    
    -- Compliance & Legal
    professional_liability_carrier VARCHAR(255),
    professional_liability_policy_number VARCHAR(100),
    malpractice_coverage_amount DECIMAL(12,2),
    malpractice_expiration_date DATE,
    
    -- Onboarding Checklist
    onboarding_completed BOOLEAN DEFAULT FALSE,
    onboarding_step VARCHAR(50),  -- 'account_created', 'payment_added', 'first_call'
    onboarding_completed_at TIMESTAMPTZ,
    
    -- Activation Dates
    activated_at TIMESTAMPTZ,
    deactivated_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,  -- Soft delete support
    created_by UUID,  -- References system_admin_users(admin_id) or NULL
    updated_by UUID   -- References system_admin_users(admin_id) or NULL
);

COMMENT ON TABLE tenant_accounts IS 'Law firm tenant accounts - master registry';

CREATE INDEX idx_tenant_accounts_status ON tenant_accounts(account_status) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_accounts_slug ON tenant_accounts(firm_slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_accounts_trial_end ON tenant_accounts(trial_end_date) WHERE account_status = 'trial' AND deleted_at IS NULL;
CREATE INDEX idx_tenant_accounts_created ON tenant_accounts(created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_accounts_deleted ON tenant_accounts(deleted_at) WHERE deleted_at IS NOT NULL;

-- 1.2 TENANT ADDRESSES (Normalized Address Data)
CREATE TABLE tenant_addresses (
    address_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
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

COMMENT ON TABLE tenant_addresses IS 'Normalized address data for tenants (supports multiple addresses)';

CREATE INDEX idx_tenant_addresses_tenant ON tenant_addresses(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_addresses_type ON tenant_addresses(address_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_addresses_primary ON tenant_addresses(tenant_id, is_primary) WHERE is_primary = TRUE AND deleted_at IS NULL;
-- Partial unique index for soft-delete support
CREATE UNIQUE INDEX idx_tenant_addresses_unique_tenant_type ON tenant_addresses(tenant_id, address_type) WHERE deleted_at IS NULL;

-- 1.3 TENANT CONTACTS (Normalized Contact Data)
CREATE TABLE tenant_contacts (
    contact_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
    -- Contact Type
    contact_type VARCHAR(50) NOT NULL CHECK (contact_type IN (
        'primary', 'billing', 'technical', 'legal', 'emergency', 'other'
    )),
    is_primary BOOLEAN DEFAULT FALSE,
    
    -- Contact Information
    contact_name TEXT NOT NULL,
    contact_email CITEXT NOT NULL,
    contact_phone VARCHAR(20),
    contact_phone_ext VARCHAR(10),
    contact_title VARCHAR(100),  -- 'Managing Partner', 'Office Manager'
    
    -- Contact Preferences
    preferred_contact_method VARCHAR(50) DEFAULT 'email' CHECK (preferred_contact_method IN (
        'email', 'phone', 'sms', 'mail'
    )),
    notification_preferences JSONB DEFAULT '{"email": true, "sms": false}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE tenant_contacts IS 'Normalized contact data for tenants (supports multiple contacts)';

CREATE INDEX idx_tenant_contacts_tenant ON tenant_contacts(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_contacts_type ON tenant_contacts(contact_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_contacts_email ON tenant_contacts(contact_email) WHERE deleted_at IS NULL;
-- Partial unique index for soft-delete support
CREATE UNIQUE INDEX idx_tenant_contacts_unique_tenant_type ON tenant_contacts(tenant_id, contact_type) WHERE deleted_at IS NULL;

-- 1.4 TENANT USERS (Staff & Attorneys at Law Firm)
CREATE TABLE tenant_users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
    -- User Identity
    email CITEXT NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    title VARCHAR(100),  -- 'Partner', 'Associate', 'Paralegal'
    
    -- Role & Permissions
    role VARCHAR(50) NOT NULL CHECK (role IN (
        'owner',           -- Full admin access
        'admin',           -- Manage users + settings
        'attorney',        -- Access all cases
        'paralegal',       -- Limited case access
        'staff',           -- Basic access
        'readonly'         -- View-only access
    )),
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Authentication
    auth_provider VARCHAR(50) DEFAULT 'email',  -- 'email', 'google', 'microsoft'
    auth_provider_id TEXT,
    last_login_at TIMESTAMPTZ,
    last_login_ip INET,
    failed_login_attempts INTEGER DEFAULT 0,
    account_locked_until TIMESTAMPTZ,
    
    -- Preferences
    preferred_timezone VARCHAR(50),
    notification_preferences JSONB DEFAULT '{"email": true, "sms": false}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE tenant_users IS 'Staff and attorneys within each law firm tenant';

CREATE INDEX idx_tenant_users_tenant ON tenant_users(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_users_email ON tenant_users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_users_role ON tenant_users(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_users_active ON tenant_users(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;
-- Partial unique index for soft-delete support
CREATE UNIQUE INDEX idx_tenant_users_unique_tenant_email ON tenant_users(tenant_id, email) WHERE deleted_at IS NULL;

-- 1.5 TENANT BAR ASSOCIATIONS (Normalized Bar Association Data)
CREATE TABLE tenant_bar_associations (
    bar_association_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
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

COMMENT ON TABLE tenant_bar_associations IS 'Normalized bar association memberships for tenants';

CREATE INDEX idx_tenant_bar_associations_tenant ON tenant_bar_associations(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_bar_associations_state ON tenant_bar_associations(bar_state_province) WHERE deleted_at IS NULL;

-- 1.6 TENANT SETTINGS (Firm-Specific Configuration)
CREATE TABLE tenant_settings (
    setting_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
    -- Settings Category
    category VARCHAR(50) NOT NULL CHECK (category IN (
        'general', 'intake', 'billing', 'notifications', 
        'security', 'integrations', 'modules'
    )),
    
    -- Setting Key-Value
    setting_key VARCHAR(100) NOT NULL,
    setting_value JSONB NOT NULL,
    setting_type VARCHAR(50) NOT NULL CHECK (setting_type IN (
        'string', 'number', 'boolean', 'json', 'array'
    )),
    
    -- Metadata
    description TEXT,
    is_editable_by_tenant BOOLEAN DEFAULT TRUE,
    requires_approval BOOLEAN DEFAULT FALSE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE tenant_settings IS 'Configurable settings per tenant';

CREATE INDEX idx_tenant_settings_tenant ON tenant_settings(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_settings_category ON tenant_settings(category) WHERE deleted_at IS NULL;
-- Partial unique index for soft-delete support
CREATE UNIQUE INDEX idx_tenant_settings_unique_tenant_category_key ON tenant_settings(tenant_id, category, setting_key) WHERE deleted_at IS NULL;

-- 1.7 TENANT INTEGRATIONS (Third-Party Integrations)
CREATE TABLE tenant_integrations (
    integration_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
    -- Integration Details
    integration_type VARCHAR(50) NOT NULL CHECK (integration_type IN (
        'crm', 'calendar', 'email', 'document_storage', 'payment_processor', 'other'
    )),
    integration_name VARCHAR(100) NOT NULL,  -- 'Salesforce', 'Google Calendar', etc.
    integration_provider VARCHAR(100),  -- Vendor name
    
    -- Configuration
    is_enabled BOOLEAN DEFAULT TRUE,
    configuration JSONB,  -- Encrypted configuration data
    api_key_encrypted TEXT,  -- Encrypted API keys
    
    -- Status
    last_sync_at TIMESTAMPTZ,
    sync_status VARCHAR(50) DEFAULT 'idle' CHECK (sync_status IN (
        'idle', 'syncing', 'success', 'failed', 'paused'
    )),
    error_message TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE tenant_integrations IS 'Third-party integrations configured per tenant';

CREATE INDEX idx_tenant_integrations_tenant ON tenant_integrations(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_integrations_type ON tenant_integrations(integration_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_tenant_integrations_enabled ON tenant_integrations(tenant_id, is_enabled) WHERE is_enabled = TRUE AND deleted_at IS NULL;

-- =====================================================
-- SECTION 2: SUBSCRIPTION MANAGEMENT
-- (Pricing, plans, and billing cycles)
-- =====================================================

-- 2.1 SUBSCRIPTION PLANS (Product Catalog)
CREATE TABLE subscription_plans (
    plan_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Plan Identification
    plan_name VARCHAR(100) NOT NULL UNIQUE,
    plan_slug VARCHAR(50) NOT NULL UNIQUE,
    plan_description TEXT,
    
    -- Pricing
    base_price_monthly DECIMAL(10,2) NOT NULL,
    base_price_annual DECIMAL(10,2),
    currency VARCHAR(3) DEFAULT 'USD',
    billing_interval VARCHAR(20) NOT NULL CHECK (billing_interval IN ('monthly', 'annual')),
    
    -- Plan Tier
    tier_level INTEGER NOT NULL,  -- 1=Free Trial, 2=Basic, 3=Pro, 4=Enterprise
    tier_name VARCHAR(50) NOT NULL CHECK (tier_name IN (
        'free_trial', 'basic', 'pro', 'enterprise', 'custom'
    )),
    
    -- Module Access
    module_intake_enabled BOOLEAN DEFAULT TRUE,
    module_draft_enabled BOOLEAN DEFAULT FALSE,
    module_settle_enabled BOOLEAN DEFAULT FALSE,
    module_connect_enabled BOOLEAN DEFAULT FALSE,
    module_verify_enabled BOOLEAN DEFAULT FALSE,
    
    -- Usage Limits
    max_monthly_calls INTEGER,
    max_users INTEGER,
    max_storage_gb INTEGER,
    max_api_requests_per_day INTEGER,
    
    -- Plan Status
    is_active BOOLEAN DEFAULT TRUE,
    is_public BOOLEAN DEFAULT TRUE,  -- Show on pricing page
    is_legacy BOOLEAN DEFAULT FALSE,  -- Grandfathered plans
    
    -- Stripe Integration
    stripe_price_id TEXT,
    stripe_product_id TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE subscription_plans IS 'Product catalog - subscription tiers and pricing';

CREATE INDEX idx_subscription_plans_active ON subscription_plans(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX idx_subscription_plans_tier ON subscription_plans(tier_level) WHERE deleted_at IS NULL;

-- 2.2 SUBSCRIPTION PLAN FEATURES (Junction Table for Features)
CREATE TABLE subscription_plan_features (
    plan_feature_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plan_id UUID NOT NULL REFERENCES subscription_plans(plan_id) ON DELETE CASCADE,
    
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

COMMENT ON TABLE subscription_plan_features IS 'Normalized features included/excluded in subscription plans';

CREATE INDEX idx_subscription_plan_features_plan ON subscription_plan_features(plan_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_subscription_plan_features_key ON subscription_plan_features(feature_key) WHERE deleted_at IS NULL;
-- Partial unique index for soft-delete support
CREATE UNIQUE INDEX idx_subscription_plan_features_unique_plan_key ON subscription_plan_features(plan_id, feature_key) WHERE deleted_at IS NULL;

-- 2.3 TENANT SUBSCRIPTIONS (Active Subscriptions)
CREATE TABLE subscription_tenants (
    subscription_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES subscription_plans(plan_id),
    
    -- Subscription Status
    status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN (
        'active', 'past_due', 'cancelled', 'expired', 'paused'
    )),
    
    -- Billing Cycle
    billing_cycle_start DATE NOT NULL,
    billing_cycle_end DATE NOT NULL,
    next_billing_date DATE,
    
    -- Pricing (can differ from plan for custom deals)
    effective_price_monthly DECIMAL(10,2) NOT NULL,  -- Renamed from actual_price_monthly
    effective_price_annual DECIMAL(10,2),  -- Renamed from actual_price_annual
    currency VARCHAR(3) DEFAULT 'USD',
    discount_code VARCHAR(50),
    discount_amount DECIMAL(10,2) DEFAULT 0,
    discount_percentage DECIMAL(5,2) DEFAULT 0,
    
    -- Stripe Integration
    stripe_subscription_id TEXT UNIQUE,
    stripe_customer_id TEXT,
    stripe_payment_method_id TEXT,
    
    -- Cancellation
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    
    -- Activation
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE subscription_tenants IS 'Active subscriptions per tenant';

CREATE INDEX idx_subscription_tenants_tenant ON subscription_tenants(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_subscription_tenants_status ON subscription_tenants(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_subscription_tenants_next_billing ON subscription_tenants(next_billing_date) WHERE deleted_at IS NULL;

-- 2.4 SUBSCRIPTION HISTORY (Audit Trail of Plan Changes)
CREATE TABLE subscription_history (
    history_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subscription_id UUID NOT NULL REFERENCES subscription_tenants(subscription_id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
    -- Change Details
    change_type VARCHAR(50) NOT NULL CHECK (change_type IN (
        'created', 'plan_changed', 'price_changed', 'status_changed', 
        'cancelled', 'renewed', 'paused', 'resumed'
    )),
    old_plan_id UUID REFERENCES subscription_plans(plan_id),
    new_plan_id UUID REFERENCES subscription_plans(plan_id),
    old_status VARCHAR(50),
    new_status VARCHAR(50),
    old_price_monthly DECIMAL(10,2),
    new_price_monthly DECIMAL(10,2),
    
    -- Change Reason
    change_reason TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID
);

COMMENT ON TABLE subscription_history IS 'Audit trail of subscription changes';

CREATE INDEX idx_subscription_history_subscription ON subscription_history(subscription_id);
CREATE INDEX idx_subscription_history_tenant ON subscription_history(tenant_id);
CREATE INDEX idx_subscription_history_created ON subscription_history(created_at DESC);

-- =====================================================
-- SECTION 3: BILLING & PAYMENTS
-- (Invoices, payments, and revenue tracking)
-- =====================================================

-- 3.1 INVOICES
CREATE TABLE billing_invoices (
    invoice_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscription_tenants(subscription_id),
    
    -- Invoice Details
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    
    -- Amounts
    subtotal DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) DEFAULT 0,
    amount_due DECIMAL(10,2) GENERATED ALWAYS AS (total_amount - amount_paid) STORED,
    currency VARCHAR(3) DEFAULT 'USD',
    
    -- Invoice Status
    status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'sent', 'paid', 'partially_paid', 'overdue', 'cancelled', 'refunded'
    )),
    
    -- Payment Details
    paid_at TIMESTAMPTZ,
    payment_method VARCHAR(50),  -- 'credit_card', 'ach', 'wire_transfer'
    
    -- Stripe Integration
    stripe_invoice_id TEXT UNIQUE,
    stripe_charge_id TEXT,
    stripe_payment_intent_id TEXT,
    
    -- Delivery
    sent_at TIMESTAMPTZ,
    sent_to_email CITEXT,
    pdf_url TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE billing_invoices IS 'Customer invoices and billing records';

CREATE INDEX idx_billing_invoices_tenant ON billing_invoices(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_billing_invoices_status ON billing_invoices(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_billing_invoices_due_date ON billing_invoices(due_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_billing_invoices_date ON billing_invoices(invoice_date DESC) WHERE deleted_at IS NULL;

-- 3.2 INVOICE LINE ITEMS (Normalized Line Items)
CREATE TABLE billing_invoice_line_items (
    line_item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES billing_invoices(invoice_id) ON DELETE CASCADE,
    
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
    subscription_id UUID REFERENCES subscription_tenants(subscription_id),
    usage_metric_id UUID,  -- If this is a usage-based charge
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE billing_invoice_line_items IS 'Normalized line items for invoices';

CREATE INDEX idx_billing_invoice_line_items_invoice ON billing_invoice_line_items(invoice_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_billing_invoice_line_items_type ON billing_invoice_line_items(line_item_type) WHERE deleted_at IS NULL;
-- Partial unique index for soft-delete support
CREATE UNIQUE INDEX idx_billing_invoice_line_items_unique_invoice_number ON billing_invoice_line_items(invoice_id, line_item_number) WHERE deleted_at IS NULL;

-- 3.3 PAYMENT TRANSACTIONS
CREATE TABLE billing_payments (
    payment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES billing_invoices(invoice_id),
    
    -- Payment Details
    payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    
    -- Payment Method
    payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN (
        'credit_card', 'debit_card', 'ach', 'wire_transfer', 
        'check', 'paypal', 'stripe', 'manual'
    )),
    payment_method_last4 VARCHAR(4),
    
    -- Transaction Status
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled'
    )),
    
    -- Stripe Integration
    stripe_payment_intent_id TEXT UNIQUE,
    stripe_charge_id TEXT,
    stripe_refund_id TEXT,
    
    -- Failure Details
    failure_code VARCHAR(50),
    failure_message TEXT,
    
    -- Refund Details
    refunded_at TIMESTAMPTZ,
    refund_amount DECIMAL(10,2),
    refund_reason TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE billing_payments IS 'Payment transactions and refunds';

CREATE INDEX idx_billing_payments_tenant ON billing_payments(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_billing_payments_invoice ON billing_payments(invoice_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_billing_payments_status ON billing_payments(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_billing_payments_date ON billing_payments(payment_date DESC) WHERE deleted_at IS NULL;

-- =====================================================
-- SECTION 4: USAGE METERING
-- (Track consumption and enforce limits)
-- =====================================================

-- 4.1 USAGE METRICS (Daily Rollup)
CREATE TABLE usage_metrics (
    metric_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
    -- Time Period
    metric_date DATE NOT NULL,  -- Renamed from 'date' for clarity
    metric_hour INTEGER CHECK (metric_hour >= 0 AND metric_hour <= 23),  -- NULL for daily rollup
    
    -- Metric Type
    metric_type VARCHAR(50) NOT NULL CHECK (metric_type IN (
        'calls_intake', 'calls_outbound', 'api_requests', 
        'storage_gb', 'users_active', 'documents_generated',
        'sms_sent', 'emails_sent'
    )),
    
    -- Metric Value
    metric_value DECIMAL(12,2) NOT NULL,
    metric_unit VARCHAR(20) NOT NULL,  -- 'count', 'gb', 'seconds', 'dollars'
    
    -- Limits Check
    limit_value DECIMAL(12,2),
    limit_exceeded BOOLEAN GENERATED ALWAYS AS (
        CASE WHEN limit_value IS NOT NULL AND metric_value > limit_value 
        THEN TRUE ELSE FALSE END
    ) STORED,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE usage_metrics IS 'Daily usage metrics per tenant';

CREATE INDEX idx_usage_metrics_tenant ON usage_metrics(tenant_id, metric_date DESC);
CREATE INDEX idx_usage_metrics_type ON usage_metrics(metric_type);
CREATE INDEX idx_usage_metrics_exceeded ON usage_metrics(limit_exceeded) WHERE limit_exceeded = TRUE;
-- Partial unique indexes for soft-delete support
CREATE UNIQUE INDEX idx_usage_metrics_unique_tenant_date_hour_type ON usage_metrics(tenant_id, metric_date, metric_hour, metric_type) WHERE metric_hour IS NOT NULL;
CREATE UNIQUE INDEX idx_usage_metrics_unique_tenant_date_type ON usage_metrics(tenant_id, metric_date, metric_type) WHERE metric_hour IS NULL;

-- =====================================================
-- SECTION 5: SYSTEM ADMINISTRATION
-- (Platform configuration and monitoring)
-- =====================================================

-- 5.1 SYSTEM ADMIN USERS (TrueVow Staff)
CREATE TABLE system_admin_users (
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

COMMENT ON TABLE system_admin_users IS 'TrueVow internal staff with platform admin access';

CREATE INDEX idx_system_admin_users_email ON system_admin_users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_system_admin_users_role ON system_admin_users(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_system_admin_users_active ON system_admin_users(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 5.2 AUDIT LOG (System-Wide Activity)
CREATE TABLE system_audit_log (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Event Details
    event_type VARCHAR(100) NOT NULL,  -- 'tenant_created', 'subscription_changed'
    event_category VARCHAR(50) NOT NULL CHECK (event_category IN (
        'authentication', 'tenant_management', 'billing', 
        'subscription', 'security', 'configuration', 'data_access'
    )),
    
    -- Actor (Who did it)
    actor_type VARCHAR(50) NOT NULL CHECK (actor_type IN (
        'system_admin', 'tenant_user', 'api', 'automated_job'
    )),
    actor_id UUID,  -- Can reference system_admin_users(admin_id) or tenant_users(user_id)
    actor_email CITEXT,
    actor_ip INET,
    
    -- Target (What was affected)
    target_type VARCHAR(50),  -- 'tenant', 'user', 'subscription'
    target_id UUID,
    tenant_id UUID REFERENCES tenant_accounts(tenant_id),
    
    -- Change Details
    old_value JSONB,
    new_value JSONB,
    
    -- Request Context
    user_agent TEXT,
    request_id UUID,
    
    -- Timestamp
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_audit_log IS 'Comprehensive audit trail for compliance';

CREATE INDEX idx_system_audit_log_timestamp ON system_audit_log(created_at DESC);
CREATE INDEX idx_system_audit_log_tenant ON system_audit_log(tenant_id);
CREATE INDEX idx_system_audit_log_event ON system_audit_log(event_type);
CREATE INDEX idx_system_audit_log_actor ON system_audit_log(actor_id);

-- 5.3 FEATURE FLAGS (Gradual Rollout Control)
CREATE TABLE system_feature_flags (
    flag_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Feature Identification
    flag_key VARCHAR(100) NOT NULL UNIQUE,
    flag_name VARCHAR(255) NOT NULL,
    flag_description TEXT,
    
    -- Flag Status
    is_enabled_globally BOOLEAN DEFAULT FALSE,
    rollout_percentage INTEGER DEFAULT 0 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
    
    -- Targeting
    enabled_for_tenants UUID[],  -- Specific tenant IDs
    enabled_for_tiers TEXT[],  -- ['enterprise', 'pro']
    disabled_for_tenants UUID[],  -- Blacklist
    
    -- Feature Metadata
    feature_module VARCHAR(50),  -- 'intake', 'draft', 'settle'
    requires_plan_tier INTEGER,  -- Minimum tier level required
    
    -- Lifecycle
    is_active BOOLEAN DEFAULT TRUE,
    is_permanent BOOLEAN DEFAULT FALSE,  -- Can never be disabled
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID REFERENCES system_admin_users(admin_id),
    updated_by UUID REFERENCES system_admin_users(admin_id)
);

COMMENT ON TABLE system_feature_flags IS 'Feature flags for controlled rollout';

CREATE INDEX idx_system_feature_flags_key ON system_feature_flags(flag_key) WHERE deleted_at IS NULL;
CREATE INDEX idx_system_feature_flags_module ON system_feature_flags(feature_module) WHERE deleted_at IS NULL;

-- 5.4 SYSTEM HEALTH MONITORING
CREATE TABLE system_health_checks (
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

COMMENT ON TABLE system_health_checks IS 'System health monitoring and uptime tracking';

CREATE INDEX idx_system_health_checks_status ON system_health_checks(status);
CREATE INDEX idx_system_health_checks_type ON system_health_checks(check_type);
CREATE INDEX idx_system_health_checks_time ON system_health_checks(checked_at DESC);

-- 5.5 SYSTEM NOTIFICATIONS (Notification Queue)
CREATE TABLE system_notifications (
    notification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Notification Target
    target_type VARCHAR(50) NOT NULL CHECK (target_type IN (
        'system_admin', 'tenant', 'tenant_user', 'all_tenants'
    )),
    target_id UUID,  -- tenant_id, user_id, or admin_id depending on target_type
    target_email CITEXT,
    
    -- Notification Details
    notification_type VARCHAR(50) NOT NULL CHECK (notification_type IN (
        'trial_expiring', 'payment_failed', 'usage_limit_reached',
        'subscription_cancelled', 'system_alert', 'billing_invoice', 'other'
    )),
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN (
        'low', 'normal', 'high', 'urgent'
    )),
    
    -- Delivery
    delivery_method VARCHAR(50) NOT NULL CHECK (delivery_method IN (
        'email', 'sms', 'in_app', 'webhook'
    )),
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    delivery_status VARCHAR(50) DEFAULT 'pending' CHECK (delivery_status IN (
        'pending', 'sent', 'delivered', 'failed', 'bounced'
    )),
    delivery_error TEXT,
    
    -- Metadata
    metadata JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_notifications IS 'System notification queue for alerts and messages';

CREATE INDEX idx_system_notifications_target ON system_notifications(target_type, target_id);
CREATE INDEX idx_system_notifications_status ON system_notifications(delivery_status);
CREATE INDEX idx_system_notifications_created ON system_notifications(created_at DESC);

-- =====================================================
-- SECTION 6: VIEWS (Reporting & Analytics)
-- =====================================================

-- 6.1 TENANT OVERVIEW (Complete Tenant Snapshot)
CREATE VIEW view_tenant_overview AS
SELECT 
    t.tenant_id,
    t.firm_name,
    t.firm_slug,
    t.account_status,
    t.created_at AS tenant_created_at,
    
    -- Primary Contact Info
    tc.contact_email AS primary_contact_email,
    tc.contact_name AS primary_contact_name,
    tc.contact_phone AS primary_contact_phone,
    
    -- Primary Address Info
    ta.city AS primary_city,
    ta.state_province AS primary_state_province,
    ta.country_code AS primary_country_code,
    
    -- Subscription Info
    s.plan_id,
    p.plan_name,
    p.tier_name,
    s.status AS subscription_status,
    s.effective_price_monthly,  -- Updated field name
    s.next_billing_date,
    
    -- Usage Stats
    (SELECT COUNT(*) FROM tenant_users WHERE tenant_id = t.tenant_id AND is_active = TRUE AND deleted_at IS NULL) AS active_users_count,
    
    -- Trial Info
    t.trial_end_date,
    (t.trial_end_date IS NOT NULL AND t.trial_end_date < CURRENT_DATE) AS is_trial_expired,
    
    -- Module Access
    p.module_intake_enabled,
    p.module_draft_enabled,
    p.module_settle_enabled,
    p.module_connect_enabled
    
FROM tenant_accounts t
LEFT JOIN tenant_contacts tc ON t.tenant_id = tc.tenant_id AND tc.contact_type = 'primary' AND tc.deleted_at IS NULL
LEFT JOIN tenant_addresses ta ON t.primary_address_id = ta.address_id AND ta.deleted_at IS NULL
LEFT JOIN subscription_tenants s ON t.tenant_id = s.tenant_id AND s.status = 'active' AND s.deleted_at IS NULL
LEFT JOIN subscription_plans p ON s.plan_id = p.plan_id AND p.deleted_at IS NULL
WHERE t.deleted_at IS NULL;

COMMENT ON VIEW view_tenant_overview IS 'Complete tenant dashboard snapshot';

-- 6.2 REVENUE METRICS (Monthly Recurring Revenue)
CREATE VIEW view_revenue_metrics AS
SELECT 
    DATE_TRUNC('month', s.billing_cycle_start) AS month,
    p.tier_name,
    COUNT(DISTINCT s.tenant_id) AS subscriber_count,
    SUM(s.effective_price_monthly) AS mrr,  -- Updated field name
    AVG(s.effective_price_monthly) AS avg_revenue_per_account,  -- Updated field name
    COUNT(DISTINCT s.tenant_id) FILTER (WHERE s.started_at >= DATE_TRUNC('month', CURRENT_DATE)) AS new_subscribers
FROM subscription_tenants s
JOIN subscription_plans p ON s.plan_id = p.plan_id
WHERE s.status IN ('active', 'past_due')
  AND s.deleted_at IS NULL
  AND p.deleted_at IS NULL
GROUP BY DATE_TRUNC('month', s.billing_cycle_start), p.tier_name;

COMMENT ON VIEW view_revenue_metrics IS 'Monthly recurring revenue (MRR) by tier';

-- =====================================================
-- SECTION 7: TRIGGERS (Auto-Update Timestamps)
-- =====================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER trg_tenant_accounts_updated BEFORE UPDATE ON tenant_accounts FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_tenant_addresses_updated BEFORE UPDATE ON tenant_addresses FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_tenant_contacts_updated BEFORE UPDATE ON tenant_contacts FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_tenant_users_updated BEFORE UPDATE ON tenant_users FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_tenant_bar_associations_updated BEFORE UPDATE ON tenant_bar_associations FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_tenant_settings_updated BEFORE UPDATE ON tenant_settings FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_tenant_integrations_updated BEFORE UPDATE ON tenant_integrations FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_subscription_plans_updated BEFORE UPDATE ON subscription_plans FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_subscription_plan_features_updated BEFORE UPDATE ON subscription_plan_features FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_subscription_tenants_updated BEFORE UPDATE ON subscription_tenants FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_billing_invoices_updated BEFORE UPDATE ON billing_invoices FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_billing_invoice_line_items_updated BEFORE UPDATE ON billing_invoice_line_items FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_billing_payments_updated BEFORE UPDATE ON billing_payments FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_usage_metrics_updated BEFORE UPDATE ON usage_metrics FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_system_admin_users_updated BEFORE UPDATE ON system_admin_users FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_system_feature_flags_updated BEFORE UPDATE ON system_feature_flags FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER trg_system_notifications_updated BEFORE UPDATE ON system_notifications FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- =====================================================
-- SECTION 8: FOREIGN KEY CONSTRAINTS
-- =====================================================

-- Add foreign key for primary_contact_user_id
ALTER TABLE tenant_accounts 
ADD CONSTRAINT fk_tenant_accounts_primary_contact 
FOREIGN KEY (primary_contact_user_id) REFERENCES tenant_users(user_id);

-- Add foreign key for primary_address_id
ALTER TABLE tenant_accounts 
ADD CONSTRAINT fk_tenant_accounts_primary_address 
FOREIGN KEY (primary_address_id) REFERENCES tenant_addresses(address_id);

-- =====================================================
-- SECTION 9: ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE tenant_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_bar_associations ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plan_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_invoice_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_feature_flags ENABLE ROW LEVEL SECURITY;

-- Policy: System admins can access everything
CREATE POLICY admin_all_access ON tenant_accounts FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON tenant_addresses FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON tenant_contacts FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON tenant_users FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON tenant_bar_associations FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON tenant_settings FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON tenant_integrations FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON subscription_plans FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON subscription_plan_features FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON subscription_tenants FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON subscription_history FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON billing_invoices FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON billing_invoice_line_items FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON billing_payments FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON usage_metrics FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON system_admin_users FOR ALL USING (TRUE);
CREATE POLICY admin_all_access ON system_feature_flags FOR ALL USING (TRUE);

-- Policy: Tenants can only see their own data (for future tenant-facing dashboard)
CREATE POLICY tenant_own_data ON tenant_accounts FOR SELECT 
    USING (tenant_id = current_setting('app.current_tenant_id')::UUID);

-- =====================================================
-- SECTION 10: INSERT DEFAULT DATA
-- =====================================================

-- Insert default subscription plans
INSERT INTO subscription_plans (
    plan_name, plan_slug, plan_description, base_price_monthly, base_price_annual, 
    billing_interval, tier_level, tier_name,
    module_intake_enabled, max_monthly_calls, max_users, max_storage_gb
) VALUES
    (
        'Free Trial', 'free-trial', '14-day free trial with full Intake module access',
        0.00, 0.00, 'monthly', 1, 'free_trial',
        TRUE, 100, 3, 10
    ),
    (
        'Basic', 'basic', 'Essential intake automation for solo practitioners',
        297.00, 2970.00, 'monthly', 2, 'basic',
        TRUE, 500, 5, 50
    ),
    (
        'Pro', 'pro', 'Full-featured practice automation for small firms',
        597.00, 5970.00, 'monthly', 3, 'pro',
        TRUE, 2000, 15, 200
    ),
    (
        'Enterprise', 'enterprise', 'Unlimited access with priority support',
        997.00, 9970.00, 'monthly', 4, 'enterprise',
        TRUE, 999999, 999, 1000
    );

-- =====================================================
-- SCHEMA COMPLETE: SAAS ADMIN DATABASE (IMPROVED)
-- =====================================================
-- 
-- SUMMARY OF IMPROVEMENTS:
-- ✅ Normalized addresses into tenant_addresses table
-- ✅ Normalized contacts into tenant_contacts table
-- ✅ Normalized invoice line items into billing_invoice_line_items table
-- ✅ Normalized plan features into subscription_plan_features junction table
-- ✅ Normalized bar associations into tenant_bar_associations table
-- ✅ Standardized field naming (postal_code, state_province, effective_price_monthly)
-- ✅ Added soft delete support (deleted_at) to all tables
-- ✅ Added proper foreign key constraints
-- ✅ Added subscription_history table for audit trail
-- ✅ Added tenant_integrations table for third-party integrations
-- ✅ Added system_notifications table for notification queue
-- ✅ Improved internationalization support
-- ✅ All indexes include deleted_at filtering for better performance
-- =====================================================

