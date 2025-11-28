-- Migration: CRM Integration & Timesheet Tables
-- Date: 2025-01-19
-- Purpose: Support CRM sync from Tenant App and timesheet tracking

-- Create timesheet_entries table
CREATE TABLE IF NOT EXISTS timesheet_entries (
    entry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL,
    user_id UUID NOT NULL,
    
    -- Time tracking
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ,
    duration_minutes INTEGER, -- Calculated or manual
    
    -- Activity details
    activity_description TEXT,
    notes TEXT,
    
    -- Billing
    is_billable BOOLEAN DEFAULT TRUE,
    billing_rate DECIMAL(10, 2), -- Rate per hour
    
    -- Links
    client_id UUID, -- Link to client/contact
    matter_id UUID, -- Link to matter/case
    session_id UUID, -- Link to intake session
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_tenant ON timesheet_entries(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_user ON timesheet_entries(user_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_date ON timesheet_entries(start_time) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_billable ON timesheet_entries(is_billable) WHERE is_billable = TRUE AND deleted_at IS NULL;

-- Update integration_catalog to include PI-specific CRMs (only if table exists and has required columns)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'integration_catalog'
    ) THEN
        -- Check what columns exist
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'integration_catalog' 
            AND column_name = 'integration_name'
        ) THEN
            -- Check if integration_code is required (not null)
            IF EXISTS (
                SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'integration_catalog' 
                AND column_name = 'integration_code'
                AND is_nullable = 'NO'
            ) THEN
                -- Add with integration_code
                INSERT INTO integration_catalog (integration_name, integration_code, is_active)
                SELECT 'CASEpeer', 'casepeer', TRUE
                WHERE NOT EXISTS (
                    SELECT 1 FROM integration_catalog 
                    WHERE integration_name = 'CASEpeer' OR integration_code = 'casepeer'
                );

                INSERT INTO integration_catalog (integration_name, integration_code, is_active)
                SELECT 'CloudLex', 'cloudlex', TRUE
                WHERE NOT EXISTS (
                    SELECT 1 FROM integration_catalog 
                    WHERE integration_name = 'CloudLex' OR integration_code = 'cloudlex'
                );

                INSERT INTO integration_catalog (integration_name, integration_code, is_active)
                SELECT 'Filevine', 'filevine', TRUE
                WHERE NOT EXISTS (
                    SELECT 1 FROM integration_catalog 
                    WHERE integration_name = 'Filevine' OR integration_code = 'filevine'
                );
            ELSE
                -- Add without integration_code
                INSERT INTO integration_catalog (integration_name, is_active)
                SELECT 'CASEpeer', TRUE
                WHERE NOT EXISTS (
                    SELECT 1 FROM integration_catalog 
                    WHERE integration_name = 'CASEpeer'
                );

                INSERT INTO integration_catalog (integration_name, is_active)
                SELECT 'CloudLex', TRUE
                WHERE NOT EXISTS (
                    SELECT 1 FROM integration_catalog 
                    WHERE integration_name = 'CloudLex'
                );

                INSERT INTO integration_catalog (integration_name, is_active)
                SELECT 'Filevine', TRUE
                WHERE NOT EXISTS (
                    SELECT 1 FROM integration_catalog 
                    WHERE integration_name = 'Filevine'
                );
            END IF;
        END IF;
    END IF;
END $$;

-- Comments
COMMENT ON TABLE timesheet_entries IS 'Timesheet entries from Tenant App - centralized tracking';
COMMENT ON COLUMN timesheet_entries.duration_minutes IS 'Can be calculated from start/end time or manually entered';
COMMENT ON COLUMN timesheet_entries.billing_rate IS 'Rate per hour for billing calculations';

