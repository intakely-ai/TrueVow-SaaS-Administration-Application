-- =====================================================
-- Timesheet Based on Activity Only
-- Migration: 031_timesheet_based_on_activity
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Ensure timesheets are based ONLY on activity, not login time
--          Login time is tracked for reference but NOT counted

-- =====================================================
-- PART 1: TIMESHEET ENTRIES (Activity-Based)
-- =====================================================

CREATE TABLE IF NOT EXISTS system_timesheet_entries (
    entry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    date DATE NOT NULL,
    
    -- Activity-Based Time (ONLY THIS COUNTS)
    active_time_seconds INTEGER NOT NULL DEFAULT 0, -- ONLY THIS COUNTS FOR TIMESHEET
    billable_hours DECIMAL(10,2), -- Calculated: active_time_seconds / 3600.0
    
    -- Reference Time (NOT COUNTED)
    logged_in_time_seconds INTEGER DEFAULT 0, -- For reference only
    idle_time_seconds INTEGER DEFAULT 0, -- For reference only
    break_time_seconds INTEGER DEFAULT 0, -- For reference only
    
    -- Activity Breakdown
    activity_count INTEGER DEFAULT 0,
    unique_resources_accessed INTEGER DEFAULT 0,
    unique_tenants_accessed INTEGER DEFAULT 0,
    activity_types JSONB DEFAULT '[]'::JSONB, -- Types of activities performed
    resource_types JSONB DEFAULT '[]'::JSONB, -- Types of resources accessed
    
    -- Productivity Metrics
    productivity_score DECIMAL(5,2), -- 0-100 based on activity quality
    high_value_activities INTEGER DEFAULT 0, -- Count of high-value activities
    low_value_activities INTEGER DEFAULT 0, -- Count of low-value activities
    
    -- Session Info
    total_sessions INTEGER DEFAULT 0,
    first_activity_at TIMESTAMPTZ,
    last_activity_at TIMESTAMPTZ,
    
    -- Device Info
    desktop_time_seconds INTEGER DEFAULT 0, -- Time on desktop
    mobile_time_seconds INTEGER DEFAULT 0, -- Time on mobile app
    
    -- Notes
    notes TEXT, -- Employee notes (if manual entry allowed)
    approved BOOLEAN DEFAULT FALSE,
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
);

COMMENT ON TABLE system_timesheet_entries IS 'Employee timesheet entries - ONLY ACTIVE TIME COUNTS';
COMMENT ON COLUMN system_timesheet_entries.active_time_seconds IS 'Active work time - ONLY THIS COUNTS FOR TIMESHEET';
COMMENT ON COLUMN system_timesheet_entries.billable_hours IS 'Billable hours = active_time_seconds / 3600 (ONLY active time)';
COMMENT ON COLUMN system_timesheet_entries.logged_in_time_seconds IS 'Total logged in time - For reference only, NOT counted';
COMMENT ON COLUMN system_timesheet_entries.idle_time_seconds IS 'Idle time - For reference only, NOT counted';
COMMENT ON COLUMN system_timesheet_entries.break_time_seconds IS 'Break time - For reference only, NOT counted';

CREATE INDEX IF NOT EXISTS idx_timesheet_entries_user ON system_timesheet_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_date ON system_timesheet_entries(date DESC);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_user_date ON system_timesheet_entries(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_approved ON system_timesheet_entries(approved) WHERE approved = FALSE;

-- =====================================================
-- PART 2: ACTIVITY-BASED TIME CALCULATION FUNCTION
-- =====================================================

CREATE OR REPLACE FUNCTION calculate_timesheet_from_activity(
    p_user_id UUID,
    p_date DATE DEFAULT CURRENT_DATE
)
RETURNS VOID AS $$
DECLARE
    v_active_time INTEGER;
    v_idle_time INTEGER;
    v_break_time INTEGER;
    v_logged_in_time INTEGER;
    v_activity_count INTEGER;
    v_tenants INTEGER;
    v_resources INTEGER;
    v_activity_types JSONB;
    v_resource_types JSONB;
    v_productivity_score DECIMAL;
    v_high_value INTEGER;
    v_low_value INTEGER;
    v_sessions INTEGER;
    v_first_activity TIMESTAMPTZ;
    v_last_activity TIMESTAMPTZ;
    v_desktop_time INTEGER;
    v_mobile_time INTEGER;
BEGIN
    -- Calculate active time from activity periods (ONLY THIS COUNTS)
    SELECT 
        COALESCE(SUM(CASE WHEN period_type = 'active' THEN duration_seconds ELSE 0 END), 0),
        COALESCE(SUM(CASE WHEN period_type = 'idle' THEN duration_seconds ELSE 0 END), 0),
        COALESCE(SUM(CASE WHEN period_type = 'break' THEN duration_seconds ELSE 0 END), 0)
    INTO v_active_time, v_idle_time, v_break_time
    FROM system_activity_time_periods
    WHERE user_id = p_user_id
    AND DATE(start_time) = p_date;

    -- Calculate logged in time (for reference only)
    SELECT 
        COUNT(DISTINCT session_id),
        COALESCE(SUM(total_session_time_seconds), 0),
        MIN(login_at),
        MAX(COALESCE(logout_at, last_activity_at))
    INTO v_sessions, v_logged_in_time, v_first_activity, v_last_activity
    FROM system_time_tracking_sessions
    WHERE user_id = p_user_id
    AND DATE(login_at) = p_date;

    -- Calculate activity metrics
    SELECT 
        COUNT(*),
        COUNT(DISTINCT tenant_id),
        COUNT(DISTINCT resource_type),
        jsonb_agg(DISTINCT action_type),
        jsonb_agg(DISTINCT resource_type)
    INTO v_activity_count, v_tenants, v_resources, v_activity_types, v_resource_types
    FROM security_user_activity_logs
    WHERE user_id = p_user_id
    AND DATE(created_at) = p_date;

    -- Calculate productivity score
    SELECT 
        COALESCE(AVG(productivity_score), 0),
        COUNT(*) FILTER (WHERE productivity_score >= 80),
        COUNT(*) FILTER (WHERE productivity_score < 50)
    INTO v_productivity_score, v_high_value, v_low_value
    FROM system_activity_time_periods
    WHERE user_id = p_user_id
    AND DATE(start_time) = p_date
    AND period_type = 'active'
    AND productivity_score IS NOT NULL;

    -- Calculate device time (from user_agent in activity logs)
    SELECT 
        COALESCE(SUM(CASE WHEN user_agent ILIKE '%mobile%' OR user_agent ILIKE '%android%' OR user_agent ILIKE '%iphone%' THEN 1 ELSE 0 END), 0) * 60, -- Approximate
        COALESCE(SUM(CASE WHEN user_agent NOT ILIKE '%mobile%' AND user_agent NOT ILIKE '%android%' AND user_agent NOT ILIKE '%iphone%' THEN 1 ELSE 0 END), 0) * 60
    INTO v_mobile_time, v_desktop_time
    FROM security_user_activity_logs
    WHERE user_id = p_user_id
    AND DATE(created_at) = p_date;

    -- Insert or update timesheet entry
    INSERT INTO system_timesheet_entries (
        user_id, date,
        active_time_seconds, -- ONLY THIS COUNTS
        billable_hours, -- Calculated: active_time_seconds / 3600.0
        logged_in_time_seconds, -- Reference only
        idle_time_seconds, -- Reference only
        break_time_seconds, -- Reference only
        activity_count,
        unique_resources_accessed,
        unique_tenants_accessed,
        activity_types,
        resource_types,
        productivity_score,
        high_value_activities,
        low_value_activities,
        total_sessions,
        first_activity_at,
        last_activity_at,
        desktop_time_seconds,
        mobile_time_seconds
    )
    VALUES (
        p_user_id, p_date,
        v_active_time, -- ONLY THIS COUNTS FOR TIMESHEET
        v_active_time::DECIMAL / 3600.0, -- Calculate billable hours
        v_logged_in_time, -- Reference only
        v_idle_time, -- Reference only
        v_break_time, -- Reference only
        COALESCE(v_activity_count, 0),
        COALESCE(v_tenants, 0),
        COALESCE(v_resources, 0),
        COALESCE(v_activity_types, '[]'::JSONB),
        COALESCE(v_resource_types, '[]'::JSONB),
        COALESCE(v_productivity_score, 0),
        COALESCE(v_high_value, 0),
        COALESCE(v_low_value, 0),
        COALESCE(v_sessions, 0),
        v_first_activity,
        v_last_activity,
        COALESCE(v_desktop_time, 0),
        COALESCE(v_mobile_time, 0)
    )
    ON CONFLICT (user_id, date) DO UPDATE SET
        active_time_seconds = EXCLUDED.active_time_seconds, -- ONLY THIS COUNTS
        billable_hours = EXCLUDED.active_time_seconds::DECIMAL / 3600.0, -- Recalculate
        logged_in_time_seconds = EXCLUDED.logged_in_time_seconds, -- Reference only
        idle_time_seconds = EXCLUDED.idle_time_seconds, -- Reference only
        break_time_seconds = EXCLUDED.break_time_seconds, -- Reference only
        activity_count = EXCLUDED.activity_count,
        unique_resources_accessed = EXCLUDED.unique_resources_accessed,
        unique_tenants_accessed = EXCLUDED.unique_tenants_accessed,
        activity_types = EXCLUDED.activity_types,
        resource_types = EXCLUDED.resource_types,
        productivity_score = EXCLUDED.productivity_score,
        high_value_activities = EXCLUDED.high_value_activities,
        low_value_activities = EXCLUDED.low_value_activities,
        total_sessions = EXCLUDED.total_sessions,
        first_activity_at = EXCLUDED.first_activity_at,
        last_activity_at = EXCLUDED.last_activity_at,
        desktop_time_seconds = EXCLUDED.desktop_time_seconds,
        mobile_time_seconds = EXCLUDED.mobile_time_seconds,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_timesheet_from_activity IS 'Calculate timesheet entry from activity logs - ONLY ACTIVE TIME COUNTS';

-- =====================================================
-- PART 3: WEEKLY/MONTHLY TIMESHEET SUMMARIES
-- =====================================================

CREATE TABLE IF NOT EXISTS system_timesheet_summaries (
    summary_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    period_type VARCHAR(20) NOT NULL CHECK (period_type IN ('weekly', 'monthly')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Activity-Based Time (ONLY THIS COUNTS)
    total_active_hours DECIMAL(10,2) NOT NULL DEFAULT 0, -- ONLY THIS COUNTS FOR TIMESHEET
    total_billable_hours DECIMAL(10,2) DEFAULT 0, -- Same as active hours (calculated on update)
    
    -- Reference Time (NOT COUNTED)
    total_logged_in_hours DECIMAL(10,2) DEFAULT 0, -- For reference only
    total_idle_hours DECIMAL(10,2) DEFAULT 0, -- For reference only
    total_break_hours DECIMAL(10,2) DEFAULT 0, -- For reference only
    
    -- Activity Metrics
    total_activities INTEGER DEFAULT 0,
    average_productivity_score DECIMAL(5,2),
    desktop_hours DECIMAL(10,2) DEFAULT 0,
    mobile_hours DECIMAL(10,2) DEFAULT 0,
    
    -- Days Worked
    days_with_activity INTEGER DEFAULT 0, -- Days with actual activity
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, period_type, period_start)
);

COMMENT ON TABLE system_timesheet_summaries IS 'Weekly/monthly timesheet summaries - ONLY ACTIVE TIME COUNTS';
COMMENT ON COLUMN system_timesheet_summaries.total_active_hours IS 'Total active work hours - ONLY THIS COUNTS FOR TIMESHEET';
COMMENT ON COLUMN system_timesheet_summaries.total_billable_hours IS 'Billable hours = active hours (ONLY active time counts)';
COMMENT ON COLUMN system_timesheet_summaries.total_logged_in_hours IS 'Total logged in hours - For reference only, NOT counted';

CREATE INDEX IF NOT EXISTS idx_timesheet_summaries_user ON system_timesheet_summaries(user_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_summaries_period ON system_timesheet_summaries(period_type, period_start DESC);

-- =====================================================
-- PART 4: TRIGGER TO AUTO-CALCULATE TIMESHEET
-- =====================================================

-- Function to auto-calculate timesheet when activity period ends
CREATE OR REPLACE FUNCTION auto_calculate_timesheet()
RETURNS TRIGGER AS $$
BEGIN
    -- Calculate timesheet for the day when period ends
    IF NEW.end_time IS NOT NULL AND OLD.end_time IS NULL THEN
        PERFORM calculate_timesheet_from_activity(NEW.user_id, DATE(NEW.start_time));
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on activity periods
CREATE TRIGGER trigger_auto_calculate_timesheet
    AFTER UPDATE ON system_activity_time_periods
    FOR EACH ROW
    WHEN (NEW.end_time IS NOT NULL AND OLD.end_time IS NULL)
    EXECUTE FUNCTION auto_calculate_timesheet();

-- Function wrapper for trigger
CREATE OR REPLACE FUNCTION trigger_calculate_timesheet_on_logout()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM calculate_timesheet_from_activity(NEW.user_id, DATE(NEW.login_at));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on session end
CREATE TRIGGER trigger_auto_calculate_timesheet_on_logout
    AFTER UPDATE ON system_time_tracking_sessions
    FOR EACH ROW
    WHEN (NEW.is_active = FALSE AND OLD.is_active = TRUE)
    EXECUTE FUNCTION trigger_calculate_timesheet_on_logout();

-- =====================================================
-- PART 5: UPDATE COMMENTS FOR CLARITY
-- =====================================================

COMMENT ON COLUMN system_daily_time_summaries.total_active_time_seconds IS 'Active work time - ONLY THIS COUNTS FOR TIMESHEET (NOT login time)';
COMMENT ON COLUMN system_daily_time_summaries.total_logged_in_time_seconds IS 'Total logged in time - For reference only, NOT counted in timesheet';

-- Triggers
CREATE TRIGGER update_timesheet_entries_updated_at
    BEFORE UPDATE ON system_timesheet_entries
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

CREATE TRIGGER update_timesheet_summaries_updated_at
    BEFORE UPDATE ON system_timesheet_summaries
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

