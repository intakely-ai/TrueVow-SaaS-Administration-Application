-- =====================================================
-- Phase 3: Outcome-Based Billing & Marketing Automation
-- Migration: 023_phase3_outcome_billing_marketing
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Implement outcome-based billing, founding member program,
--          and marketing automation features

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";

-- =====================================================
-- PART 1: OUTCOME-BASED BILLING
-- =====================================================

-- 1.1 Outcome Tracking (Qualified Bookings, Closed Cases)
CREATE TABLE IF NOT EXISTS billing_outcome_tracking (
    outcome_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES pricing_subscriptions(subscription_id),
    
    -- Outcome Type
    outcome_type VARCHAR(50) NOT NULL CHECK (outcome_type IN (
        'qualified_booking', 'closed_case', 'settlement_contribution'
    )),
    
    -- Booking Details (for qualified_booking)
    booking_id UUID, -- Reference to booking/appointment
    booking_date TIMESTAMPTZ,
    qualification_rating VARCHAR(1) CHECK (qualification_rating IN ('A', 'B', 'C', 'F')),
    is_qualified BOOLEAN DEFAULT FALSE,
    
    -- Case Details (for closed_case)
    case_id UUID, -- Reference to case in tenant app
    case_value DECIMAL(12,2), -- Revenue from closed case
    case_closed_date DATE,
    
    -- Settlement Details (for settlement_contribution)
    settlement_id UUID,
    settlement_amount DECIMAL(12,2),
    settlement_date DATE,
    
    -- Billing Calculation
    billing_amount DECIMAL(10,2), -- Amount to bill for this outcome
    is_billable BOOLEAN DEFAULT TRUE,
    is_free_allocation_used BOOLEAN DEFAULT FALSE, -- Used free booking allocation
    
    -- Free Tier Tracking
    is_free_tier BOOLEAN DEFAULT FALSE,
    free_allocation_id UUID, -- Reference to free allocation used
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE billing_outcome_tracking IS 'Track qualified bookings, closed cases, and settlement contributions for outcome-based billing';
COMMENT ON COLUMN billing_outcome_tracking.qualification_rating IS 'A=Excellent, B=Good, C=Fair, F=Poor/Spam';
COMMENT ON COLUMN billing_outcome_tracking.is_free_allocation_used IS 'Whether this outcome used a free booking allocation';

CREATE INDEX IF NOT EXISTS idx_billing_outcome_tracking_tenant ON billing_outcome_tracking(tenant_id);
CREATE INDEX IF NOT EXISTS idx_billing_outcome_tracking_type ON billing_outcome_tracking(outcome_type);
CREATE INDEX IF NOT EXISTS idx_billing_outcome_tracking_billable ON billing_outcome_tracking(is_billable) WHERE is_billable = TRUE;
CREATE INDEX IF NOT EXISTS idx_billing_outcome_tracking_date ON billing_outcome_tracking(booking_date, case_closed_date, settlement_date);

-- 1.2 Free Booking Allocations
CREATE TABLE IF NOT EXISTS billing_free_allocations (
    allocation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES pricing_subscriptions(subscription_id),
    
    -- Allocation Details
    allocation_type VARCHAR(50) NOT NULL CHECK (allocation_type IN (
        'free_tier_11_bookings', 'founding_member_monthly', 'trial_period'
    )),
    total_allocated INTEGER NOT NULL, -- Total free bookings allocated
    used_count INTEGER DEFAULT 0, -- Number used
    remaining_count INTEGER GENERATED ALWAYS AS (
        GREATEST(total_allocated - used_count, 0)
    ) STORED,
    
    -- Period Tracking
    period_start_date DATE NOT NULL,
    period_end_date DATE, -- NULL for unlimited
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Trial Period (90 days for new signups)
    trial_days INTEGER DEFAULT 90,
    trial_start_date DATE,
    trial_end_date DATE,
    
    -- Metadata
    notes TEXT,
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE billing_free_allocations IS 'Track free booking allocations (11 free bookings, founding member monthly, trial periods)';
COMMENT ON COLUMN billing_free_allocations.allocation_type IS 'Type of free allocation: free_tier_11_bookings, founding_member_monthly, trial_period';

CREATE INDEX IF NOT EXISTS idx_billing_free_allocations_tenant ON billing_free_allocations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_billing_free_allocations_active ON billing_free_allocations(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_billing_free_allocations_period ON billing_free_allocations(period_start_date, period_end_date);

-- 1.3 Settlement Contributions (for Founding Member eligibility)
CREATE TABLE IF NOT EXISTS billing_settlement_contributions (
    contribution_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Settlement Data
    settlement_case_id UUID, -- Reference to case in tenant app
    settlement_amount DECIMAL(12,2),
    settlement_date DATE,
    practice_area VARCHAR(100),
    jurisdiction VARCHAR(100),
    
    -- Anonymization
    is_anonymized BOOLEAN DEFAULT TRUE,
    anonymized_data JSONB, -- Anonymized settlement data
    
    -- Contribution Status
    contribution_status VARCHAR(50) DEFAULT 'pending' CHECK (contribution_status IN (
        'pending', 'submitted', 'verified', 'rejected'
    )),
    verified_at TIMESTAMPTZ,
    verified_by UUID,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE billing_settlement_contributions IS 'Track settlement data contributions for Founding Member eligibility';

CREATE INDEX IF NOT EXISTS idx_billing_settlement_contributions_tenant ON billing_settlement_contributions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_billing_settlement_contributions_status ON billing_settlement_contributions(contribution_status);
CREATE INDEX IF NOT EXISTS idx_billing_settlement_contributions_date ON billing_settlement_contributions(settlement_date);

-- 1.4 Outcome-Based Invoices
CREATE TABLE IF NOT EXISTS billing_outcome_invoices (
    invoice_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES pricing_subscriptions(subscription_id),
    
    -- Invoice Period
    billing_period_start DATE NOT NULL,
    billing_period_end DATE NOT NULL,
    
    -- Outcome Summary
    qualified_bookings_count INTEGER DEFAULT 0,
    free_bookings_used INTEGER DEFAULT 0,
    billable_bookings_count INTEGER DEFAULT 0,
    total_billable_amount DECIMAL(10,2) DEFAULT 0,
    
    -- Pricing
    price_per_booking DECIMAL(10,2) NOT NULL, -- $29 standard, $19 founding member
    founding_member_discount DECIMAL(10,2) DEFAULT 0,
    
    -- Invoice Details
    invoice_number VARCHAR(50) UNIQUE,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN (
        'draft', 'sent', 'paid', 'partially_paid', 'overdue', 'cancelled'
    )),
    
    -- Amounts
    subtotal DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) DEFAULT 0,
    
    -- Line Items (JSONB for flexibility)
    line_items JSONB DEFAULT '[]'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE billing_outcome_invoices IS 'Invoices generated from outcome-based billing (qualified bookings)';

CREATE INDEX IF NOT EXISTS idx_billing_outcome_invoices_tenant ON billing_outcome_invoices(tenant_id);
CREATE INDEX IF NOT EXISTS idx_billing_outcome_invoices_period ON billing_outcome_invoices(billing_period_start, billing_period_end);
CREATE INDEX IF NOT EXISTS idx_billing_outcome_invoices_status ON billing_outcome_invoices(status);

-- =====================================================
-- PART 2: FOUNDING MEMBER PROGRAM
-- =====================================================

-- 2.1 Founding Members
CREATE TABLE IF NOT EXISTS sales_founding_members (
    founding_member_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Status
    membership_status VARCHAR(50) DEFAULT 'pending' CHECK (membership_status IN (
        'pending', 'active', 'inactive', 'suspended', 'expired'
    )),
    application_date DATE NOT NULL,
    activation_date DATE,
    expiration_date DATE,
    
    -- Eligibility Requirements
    is_paid_member BOOLEAN DEFAULT FALSE,
    has_settlement_contribution BOOLEAN DEFAULT FALSE,
    referral_count INTEGER DEFAULT 0, -- Number of referrals who converted
    referral_requirement INTEGER DEFAULT 3, -- Required referrals per year
    
    -- Activity Tracking
    last_booking_date DATE, -- Last qualified booking
    last_settlement_date DATE, -- Last settlement contribution
    last_referral_date DATE, -- Last referral conversion
    
    -- Activity Requirements
    activity_requirement_met BOOLEAN DEFAULT FALSE, -- 1 booking/month OR 1 settlement/month OR 3 referrals/year
    
    -- Pricing Benefits
    booking_price DECIMAL(10,2) DEFAULT 19.00, -- $19 vs $29 standard
    monthly_free_bookings INTEGER DEFAULT 3, -- 3 free bookings per month
    
    -- Metadata
    notes TEXT,
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE sales_founding_members IS 'Founding Member program tracking and eligibility';
COMMENT ON COLUMN sales_founding_members.booking_price IS 'Founding Member rate: $19 vs $29 standard';

CREATE INDEX IF NOT EXISTS idx_sales_founding_members_tenant ON sales_founding_members(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_founding_members_status ON sales_founding_members(membership_status);
CREATE INDEX IF NOT EXISTS idx_sales_founding_members_active ON sales_founding_members(membership_status) WHERE membership_status = 'active';

-- 2.2 Referrals
CREATE TABLE IF NOT EXISTS sales_referrals (
    referral_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    referrer_tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    referred_tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    
    -- Referral Details
    referred_email CITEXT NOT NULL,
    referred_name VARCHAR(255),
    referral_code VARCHAR(50) UNIQUE, -- Unique referral code
    referral_source VARCHAR(100), -- How they were referred
    
    -- Status
    referral_status VARCHAR(50) DEFAULT 'pending' CHECK (referral_status IN (
        'pending', 'signed_up', 'converted', 'expired'
    )),
    
    -- Conversion Tracking
    signed_up_at TIMESTAMPTZ,
    converted_at TIMESTAMPTZ, -- When they became a paid member
    conversion_value DECIMAL(10,2), -- Value of conversion
    
    -- Rewards
    reward_type VARCHAR(50), -- 'free_booking', 'discount', 'credit'
    reward_amount DECIMAL(10,2),
    reward_applied BOOLEAN DEFAULT FALSE,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_referrals IS 'Track attorney referrals for Founding Member program';

CREATE INDEX IF NOT EXISTS idx_sales_referrals_referrer ON sales_referrals(referrer_tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_referrals_referred ON sales_referrals(referred_tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_referrals_code ON sales_referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_sales_referrals_status ON sales_referrals(referral_status);
CREATE INDEX IF NOT EXISTS idx_sales_referrals_converted ON sales_referrals(referral_status) WHERE referral_status = 'converted';

-- =====================================================
-- PART 3: MARKETING AUTOMATION
-- =====================================================

-- 3.1 Marketing Campaigns (Alter existing table to add Phase 3 columns)
-- Note: marketing_campaigns already exists from migration 018, so we add new columns

-- Add new columns for Phase 3 automation features
DO $$ 
BEGIN
    -- Add campaign_type if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'marketing_campaigns' AND column_name = 'campaign_type') THEN
        ALTER TABLE marketing_campaigns 
        ADD COLUMN campaign_type VARCHAR(50) CHECK (campaign_type IN (
            'referral', 'outbound', 'inbound', 'gtm', 'retention'
        ));
    END IF;
    
    -- Add target_audience if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'marketing_campaigns' AND column_name = 'target_audience') THEN
        ALTER TABLE marketing_campaigns 
        ADD COLUMN target_audience JSONB DEFAULT '{}'::JSONB;
    END IF;
    
    -- Add target_channels if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'marketing_campaigns' AND column_name = 'target_channels') THEN
        ALTER TABLE marketing_campaigns 
        ADD COLUMN target_channels JSONB DEFAULT '[]'::JSONB;
    END IF;
    
    -- Add goal_type if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'marketing_campaigns' AND column_name = 'goal_type') THEN
        ALTER TABLE marketing_campaigns 
        ADD COLUMN goal_type VARCHAR(50);
    END IF;
    
    -- Add goal_value if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'marketing_campaigns' AND column_name = 'goal_value') THEN
        ALTER TABLE marketing_campaigns 
        ADD COLUMN goal_value DECIMAL(12,2);
    END IF;
    
    -- Add current_value if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'marketing_campaigns' AND column_name = 'current_value') THEN
        ALTER TABLE marketing_campaigns 
        ADD COLUMN current_value DECIMAL(12,2) DEFAULT 0;
    END IF;
    
    -- Add campaign_config if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'marketing_campaigns' AND column_name = 'campaign_config') THEN
        ALTER TABLE marketing_campaigns 
        ADD COLUMN campaign_config JSONB DEFAULT '{}'::JSONB;
    END IF;
    
    -- Rename spent_amount to spent_amount if needed (keep existing)
    -- Note: existing table has spend_amount, we'll keep it for backward compatibility
END $$;

COMMENT ON TABLE marketing_campaigns IS 'Marketing campaign management (Phase 3: Enhanced with automation features)';

-- Create indexes for new columns
CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_type ON marketing_campaigns(campaign_type) WHERE campaign_type IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_goal ON marketing_campaigns(goal_type) WHERE goal_type IS NOT NULL;

-- 3.2 Channel Automation Rules
CREATE TABLE IF NOT EXISTS marketing_channel_automation (
    automation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID REFERENCES marketing_campaigns(campaign_id) ON DELETE CASCADE,
    
    -- Channel Details
    channel_type VARCHAR(50) NOT NULL CHECK (channel_type IN (
        'email', 'sms', 'phone', 'website', 'social', 'referral'
    )),
    channel_config JSONB DEFAULT '{}'::JSONB,
    
    -- Automation Rules
    trigger_condition JSONB NOT NULL, -- When to trigger
    action_type VARCHAR(50) NOT NULL, -- What action to take
    action_config JSONB NOT NULL, -- Action configuration
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    execution_count INTEGER DEFAULT 0,
    last_executed_at TIMESTAMPTZ,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE marketing_channel_automation IS 'Channel-specific automation rules for marketing campaigns';

CREATE INDEX IF NOT EXISTS idx_marketing_channel_automation_campaign ON marketing_channel_automation(campaign_id);
CREATE INDEX IF NOT EXISTS idx_marketing_channel_automation_channel ON marketing_channel_automation(channel_type);
CREATE INDEX IF NOT EXISTS idx_marketing_channel_automation_active ON marketing_channel_automation(is_active) WHERE is_active = TRUE;

-- 3.3 Lead Processing Automation
CREATE TABLE IF NOT EXISTS marketing_lead_processing (
    processing_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    
    -- Processing Workflow
    workflow_type VARCHAR(50) NOT NULL CHECK (workflow_type IN (
        'inbound', 'outbound', 'referral', 'website', 'social'
    )),
    workflow_steps JSONB DEFAULT '[]'::JSONB,
    
    -- Status
    processing_status VARCHAR(50) DEFAULT 'pending' CHECK (processing_status IN (
        'pending', 'processing', 'completed', 'failed', 'skipped'
    )),
    current_step INTEGER DEFAULT 0,
    
    -- Results
    qualification_result VARCHAR(50), -- 'qualified', 'unqualified', 'spam'
    qualification_score DECIMAL(5,2),
    routing_decision VARCHAR(50), -- Where to route the lead
    
    -- Automation
    auto_actions_taken JSONB DEFAULT '[]'::JSONB, -- Actions automatically taken
    manual_intervention_required BOOLEAN DEFAULT FALSE,
    
    -- Metadata
    processing_log JSONB DEFAULT '[]'::JSONB,
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

COMMENT ON TABLE marketing_lead_processing IS 'Automated lead processing workflows';

CREATE INDEX IF NOT EXISTS idx_marketing_lead_processing_lead ON marketing_lead_processing(lead_id);
CREATE INDEX IF NOT EXISTS idx_marketing_lead_processing_status ON marketing_lead_processing(processing_status);
CREATE INDEX IF NOT EXISTS idx_marketing_lead_processing_workflow ON marketing_lead_processing(workflow_type);

-- 3.4 GTM Strategy Execution
CREATE TABLE IF NOT EXISTS marketing_gtm_strategies (
    strategy_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Strategy Details
    strategy_name VARCHAR(255) NOT NULL,
    strategy_type VARCHAR(50) NOT NULL CHECK (strategy_type IN (
        'launch', 'expansion', 'retention', 'referral', 'partnership'
    )),
    strategy_status VARCHAR(50) DEFAULT 'draft' CHECK (strategy_status IN (
        'draft', 'active', 'paused', 'completed', 'cancelled'
    )),
    
    -- Execution Plan
    execution_plan JSONB DEFAULT '{}'::JSONB, -- Step-by-step execution plan
    target_metrics JSONB DEFAULT '{}'::JSONB, -- Target KPIs
    
    -- Timeline
    start_date DATE,
    end_date DATE,
    milestones JSONB DEFAULT '[]'::JSONB, -- Key milestones
    
    -- Progress
    current_phase VARCHAR(100),
    completion_percentage DECIMAL(5,2) DEFAULT 0,
    milestones_completed INTEGER DEFAULT 0,
    total_milestones INTEGER DEFAULT 0,
    
    -- Results
    results JSONB DEFAULT '{}'::JSONB, -- Strategy results
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE marketing_gtm_strategies IS 'Go-to-market strategy execution and tracking';

CREATE INDEX IF NOT EXISTS idx_marketing_gtm_strategies_type ON marketing_gtm_strategies(strategy_type);
CREATE INDEX IF NOT EXISTS idx_marketing_gtm_strategies_status ON marketing_gtm_strategies(strategy_status);
CREATE INDEX IF NOT EXISTS idx_marketing_gtm_strategies_dates ON marketing_gtm_strategies(start_date, end_date);

-- =====================================================
-- INDEXES AND CONSTRAINTS
-- =====================================================

-- Additional indexes for performance
CREATE INDEX IF NOT EXISTS idx_billing_outcome_tracking_subscription ON billing_outcome_tracking(subscription_id);
CREATE INDEX IF NOT EXISTS idx_billing_free_allocations_subscription ON billing_free_allocations(subscription_id);
CREATE INDEX IF NOT EXISTS idx_sales_founding_members_application ON sales_founding_members(application_date);
CREATE INDEX IF NOT EXISTS idx_sales_referrals_email ON sales_referrals(referred_email);

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON SCHEMA public IS 'Phase 3: Outcome-based billing, Founding Member program, and Marketing Automation';

