-- =====================================================
-- Add Connect Service Toggle to Founding Member Table
-- Migration: 026_add_connect_service_toggle
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Add connect service toggle for future use

DO $$ 
BEGIN
    -- Connect services opt-in (default: false)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'sales_founding_members' AND column_name = 'connect_services_opted_in') THEN
        ALTER TABLE sales_founding_members 
        ADD COLUMN connect_services_opted_in BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

-- Add comment
COMMENT ON COLUMN sales_founding_members.connect_services_opted_in IS 'Whether law firm opted in for connect services (future feature)';

