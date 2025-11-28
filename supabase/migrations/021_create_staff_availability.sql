-- =====================================================
-- Create Staff Availability Table
-- Migration: 021_create_staff_availability
-- Created: 2025-01-19
-- =====================================================
-- 
-- PURPOSE: Create staff_availability table for calendar/appointment system
-- Source: Phase 2 documentation Section 11.6
-- =====================================================

BEGIN;

-- =====================================================
-- STAFF_AVAILABILITY (Staff Availability Schedules)
-- =====================================================

CREATE TABLE IF NOT EXISTS staff_availability (
    availability_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Staff Reference
    staff_user_id UUID NOT NULL, -- References tenant_users or system_admin_users
    staff_type VARCHAR(50) NOT NULL CHECK (staff_type IN ('tenant_user', 'admin_user')),
    
    -- Availability Schedule
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday, 6=Saturday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_available BOOLEAN DEFAULT TRUE,
    
    -- Recurrence (if needed)
    is_recurring BOOLEAN DEFAULT TRUE,
    recurrence_pattern VARCHAR(50), -- 'weekly', 'biweekly', 'monthly', 'custom'
    recurrence_end_date DATE,
    
    -- Timezone
    timezone VARCHAR(50) DEFAULT 'America/New_York',
    
    -- Notes
    notes TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID,
    
    -- Ensure no overlapping availability for same staff/day
    CONSTRAINT check_time_order CHECK (end_time > start_time)
);

COMMENT ON TABLE staff_availability IS 'Staff availability schedules for calendar/appointment system';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_staff_availability_staff ON staff_availability(staff_user_id, staff_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_staff_availability_day ON staff_availability(day_of_week) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_staff_availability_available ON staff_availability(is_available) WHERE is_available = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_staff_availability_recurring ON staff_availability(is_recurring) WHERE is_recurring = TRUE AND deleted_at IS NULL;

-- Unique constraint: one availability per staff/day/time slot (when not deleted)
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_availability_unique 
    ON staff_availability(staff_user_id, staff_type, day_of_week, start_time, end_time) 
    WHERE deleted_at IS NULL;

-- Trigger for updated_at
CREATE TRIGGER trg_staff_availability_updated 
    BEFORE UPDATE ON staff_availability 
    FOR EACH ROW 
    EXECUTE FUNCTION update_timestamp();

COMMIT;

-- =====================================================
-- Migration Complete
-- =====================================================
-- 
-- Created Table:
-- 1. staff_availability - Staff availability schedules
-- 
-- =====================================================

