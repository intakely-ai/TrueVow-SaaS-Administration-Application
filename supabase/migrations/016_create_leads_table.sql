-- =====================================================
-- Create Leads Table for Sales Pipeline
-- Migration: 016_create_leads_table
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Track law firm prospects before they become tenants
-- This table is for the sales pipeline in SaaS Admin

-- Create leads table if it doesn't exist
CREATE TABLE IF NOT EXISTS leads (
    lead_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Lead Identification
    firm_name TEXT NOT NULL,
    contact_name TEXT,
    contact_email CITEXT NOT NULL,
    contact_phone VARCHAR(50),
    
    -- Pipeline Information
    pipeline_stage VARCHAR(50) NOT NULL DEFAULT 'new' CHECK (pipeline_stage IN (
        'new', 'contacted', 'qualified', 'negotiation', 'won', 'lost'
    )),
    source VARCHAR(100),  -- 'website_form', 'phone_call', 'referral', 'linkedin', etc.
    estimated_arr DECIMAL(10,2),  -- Estimated Annual Recurring Revenue
    estimated_mrr DECIMAL(10,2),  -- Estimated Monthly Recurring Revenue
    
    -- Lead Details
    notes TEXT,
    owner_id UUID,  -- References system_admin_users(admin_id) - sales rep assigned
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    
    -- Conversion Tracking
    converted_to_tenant_id VARCHAR(100),  -- References core_tenants(tenant_id) when converted
    converted_at TIMESTAMPTZ,
    
    -- Qualification Details
    qualified_at TIMESTAMPTZ,
    qualified_by UUID,  -- References system_admin_users(admin_id)
    
    -- Practice Areas (if known)
    practice_areas TEXT[],
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE leads IS 'Sales pipeline - law firm prospects before tenant conversion';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_leads_pipeline_stage ON leads(pipeline_stage) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_leads_owner ON leads(owner_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(contact_email) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_leads_converted ON leads(converted_to_tenant_id) WHERE converted_to_tenant_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC) WHERE deleted_at IS NULL;

-- Foreign key to tenant_accounts (when converted)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'fk_leads_tenant' 
        AND conrelid = 'leads'::regclass
    ) THEN
        ALTER TABLE leads 
        ADD CONSTRAINT fk_leads_tenant 
        FOREIGN KEY (converted_to_tenant_id) 
        REFERENCES core_tenants(tenant_id) 
        ON DELETE SET NULL;
    END IF;
END $$;

-- Auto-update updated_at trigger
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger 
        WHERE tgname = 'trg_leads_updated'
    ) THEN
        CREATE TRIGGER trg_leads_updated 
        BEFORE UPDATE ON leads 
        FOR EACH ROW 
        EXECUTE FUNCTION update_timestamp();
    END IF;
END $$;

-- Enable RLS
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- Policy: System admins can access everything
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'leads' 
        AND policyname = 'admin_all_access'
    ) THEN
        CREATE POLICY admin_all_access ON leads FOR ALL USING (TRUE);
    END IF;
END $$;

