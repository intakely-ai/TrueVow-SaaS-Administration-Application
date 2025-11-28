-- =====================================================
-- Add Toggle Fields to Founding Member Table
-- Migration: 024_add_founding_member_toggles
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Add service opt-in/opt-out toggles and notes section
--          for Founding Member applications and management

-- Add service opt-in/opt-out toggles
DO $$ 
BEGIN
    -- Intake services opt-in
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sales_founding_members' AND column_name = 'intake_services_opted_in') THEN
        ALTER TABLE sales_founding_members 
        ADD COLUMN intake_services_opted_in BOOLEAN DEFAULT TRUE;
    END IF;
    
    -- Settle services opt-in
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sales_founding_members' AND column_name = 'settle_services_opted_in') THEN
        ALTER TABLE sales_founding_members 
        ADD COLUMN settle_services_opted_in BOOLEAN DEFAULT FALSE;
    END IF;
    
    -- Draft services opt-in
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sales_founding_members' AND column_name = 'draft_services_opted_in') THEN
        ALTER TABLE sales_founding_members 
        ADD COLUMN draft_services_opted_in BOOLEAN DEFAULT FALSE;
    END IF;
    
    -- Additional custom toggle condition (for TrueVow team/success manager)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sales_founding_members' AND column_name = 'custom_toggle_condition') THEN
        ALTER TABLE sales_founding_members 
        ADD COLUMN custom_toggle_condition JSONB DEFAULT '{}'::JSONB;
    END IF;
    
    -- Notes section for law firm customer
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sales_founding_members' AND column_name = 'customer_notes') THEN
        ALTER TABLE sales_founding_members 
        ADD COLUMN customer_notes TEXT;
    END IF;
    
    -- Track who set the custom toggle and when
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sales_founding_members' AND column_name = 'custom_toggle_set_by') THEN
        ALTER TABLE sales_founding_members 
        ADD COLUMN custom_toggle_set_by UUID;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sales_founding_members' AND column_name = 'custom_toggle_set_at') THEN
        ALTER TABLE sales_founding_members 
        ADD COLUMN custom_toggle_set_at TIMESTAMPTZ;
    END IF;
END $$;

-- Add comments
COMMENT ON COLUMN sales_founding_members.intake_services_opted_in IS 'Whether law firm opted in for intake services during application';
COMMENT ON COLUMN sales_founding_members.settle_services_opted_in IS 'Whether law firm opted in for settle services during application';
COMMENT ON COLUMN sales_founding_members.draft_services_opted_in IS 'Whether law firm opted in for draft services during application';
COMMENT ON COLUMN sales_founding_members.custom_toggle_condition IS 'Additional toggle conditions set by TrueVow team/success manager (JSONB: {"condition_name": true/false, ...})';
COMMENT ON COLUMN sales_founding_members.customer_notes IS 'Notes section for remembering particular things about the law firm customer';
COMMENT ON COLUMN sales_founding_members.custom_toggle_set_by IS 'User ID who set the custom toggle condition';
COMMENT ON COLUMN sales_founding_members.custom_toggle_set_at IS 'Timestamp when custom toggle was set';

