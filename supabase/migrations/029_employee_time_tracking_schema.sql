-- =====================================================
-- Employee Time Tracking Schema
-- Migration: 029_employee_time_tracking_schema
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Track employee productive time based on system activities
--          Distinguish between active work and idle time

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- PART 1: TIME TRACKING SESSIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS system_time_tracking_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    login_at TIMESTAMPTZ DEFAULT NOW(),
    logout_at TIMESTAMPTZ,
    last_activity_at TIMESTAMPTZ DEFAULT NOW(),
    total_active_time_seconds INTEGER DEFAULT 0, -- Sum of all active periods (ONLY THIS COUNTS FOR TIMESHEET)
    total_idle_time_seconds INTEGER DEFAULT 0, -- Sum of all idle periods (NOT COUNTED)
    total_break_time_seconds INTEGER DEFAULT 0, -- Sum of break periods (NOT COUNTED)
    total_session_time_seconds INTEGER, -- Total logged in time (for reference only, NOT for timesheet)
    is_active BOOLEAN DEFAULT TRUE,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_time_tracking_sessions IS 'Time tracking sessions for employees - ONLY ACTIVE TIME COUNTS FOR TIMESHEET';
COMMENT ON COLUMN system_time_tracking_sessions.total_active_time_seconds IS 'Cumulative active time (user performing actions) - ONLY THIS COUNTS FOR TIMESHEET';
COMMENT ON COLUMN system_time_tracking_sessions.total_idle_time_seconds IS 'Cumulative idle time (no activity) - NOT COUNTED FOR TIMESHEET';
COMMENT ON COLUMN system_time_tracking_sessions.total_break_time_seconds IS 'Cumulative break time - NOT COUNTED FOR TIMESHEET';
COMMENT ON COLUMN system_time_tracking_sessions.total_session_time_seconds IS 'Total logged in time (for reference only, NOT for timesheet calculation)';

CREATE INDEX IF NOT EXISTS idx_time_tracking_sessions_user ON system_time_tracking_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_time_tracking_sessions_active ON system_time_tracking_sessions(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_time_tracking_sessions_login ON system_time_tracking_sessions(login_at DESC);

-- =====================================================
-- PART 2: ACTIVITY TIME PERIODS
-- =====================================================

CREATE TABLE IF NOT EXISTS system_activity_time_periods (
    period_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES system_time_tracking_sessions(session_id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    period_type VARCHAR(20) NOT NULL CHECK (period_type IN ('active', 'idle', 'break')),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ,
    duration_seconds INTEGER, -- Calculated on update, not generated
    activity_count INTEGER DEFAULT 0, -- Number of activities in this period
    activity_types JSONB DEFAULT '[]'::JSONB, -- Types of activities performed
    resource_types JSONB DEFAULT '[]'::JSONB, -- Types of resources accessed
    tenant_ids JSONB DEFAULT '[]'::JSONB, -- Tenants accessed during period
    productivity_score DECIMAL(5,2), -- 0-100 score based on activity quality
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_activity_time_periods IS 'Detailed time periods for activity tracking';
COMMENT ON COLUMN system_activity_time_periods.period_type IS 'Type of period: active (working), idle (no activity), break (intentional break)';
COMMENT ON COLUMN system_activity_time_periods.productivity_score IS 'Calculated productivity score based on activity types and patterns';

CREATE INDEX IF NOT EXISTS idx_activity_time_periods_session ON system_activity_time_periods(session_id);
CREATE INDEX IF NOT EXISTS idx_activity_time_periods_user ON system_activity_time_periods(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_time_periods_type ON system_activity_time_periods(period_type);
CREATE INDEX IF NOT EXISTS idx_activity_time_periods_start ON system_activity_time_periods(start_time DESC);

-- =====================================================
-- PART 3: DAILY TIME SUMMARIES
-- =====================================================

CREATE TABLE IF NOT EXISTS system_daily_time_summaries (
    summary_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    date DATE NOT NULL,
    total_sessions INTEGER DEFAULT 0,
    total_active_time_seconds INTEGER DEFAULT 0, -- ONLY THIS COUNTS FOR TIMESHEET
    total_idle_time_seconds INTEGER DEFAULT 0, -- NOT COUNTED
    total_break_time_seconds INTEGER DEFAULT 0, -- NOT COUNTED
    total_logged_in_time_seconds INTEGER DEFAULT 0, -- For reference only, NOT for timesheet
    billable_hours DECIMAL(10,2) GENERATED ALWAYS AS (total_active_time_seconds::DECIMAL / 3600.0) STORED, -- Billable hours based on active time only
    productivity_percentage DECIMAL(5,2), -- Calculated on update, not generated
    activity_count INTEGER DEFAULT 0,
    unique_tenants_accessed INTEGER DEFAULT 0,
    unique_resources_accessed INTEGER DEFAULT 0,
    average_productivity_score DECIMAL(5,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
);

COMMENT ON TABLE system_daily_time_summaries IS 'Daily aggregated time tracking summaries - ONLY ACTIVE TIME COUNTS FOR TIMESHEET';
COMMENT ON COLUMN system_daily_time_summaries.total_active_time_seconds IS 'Active work time - ONLY THIS COUNTS FOR TIMESHEET';
COMMENT ON COLUMN system_daily_time_summaries.total_idle_time_seconds IS 'Idle time - NOT COUNTED FOR TIMESHEET';
COMMENT ON COLUMN system_daily_time_summaries.total_break_time_seconds IS 'Break time - NOT COUNTED FOR TIMESHEET';
COMMENT ON COLUMN system_daily_time_summaries.total_logged_in_time_seconds IS 'Total logged in time - For reference only, NOT for timesheet';
COMMENT ON COLUMN system_daily_time_summaries.billable_hours IS 'Billable hours calculated from active time only (active_time_seconds / 3600)';
COMMENT ON COLUMN system_daily_time_summaries.productivity_percentage IS 'Percentage of logged-in time that was active (for reference only)';

CREATE INDEX IF NOT EXISTS idx_daily_time_summaries_user ON system_daily_time_summaries(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_time_summaries_date ON system_daily_time_summaries(date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_time_summaries_user_date ON system_daily_time_summaries(user_id, date DESC);

-- =====================================================
-- PART 4: ACTIVITY CATEGORIZATION
-- =====================================================

CREATE TABLE IF NOT EXISTS system_activity_categories (
    category_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    activity_type VARCHAR(100) NOT NULL UNIQUE, -- e.g., 'view_tenant', 'create_ticket', 'export_data'
    category_name VARCHAR(255) NOT NULL,
    category_group VARCHAR(100), -- 'support', 'sales', 'admin', 'billing', etc.
    is_productive BOOLEAN DEFAULT TRUE, -- Does this count as productive work?
    productivity_weight DECIMAL(3,2) DEFAULT 1.0, -- Weight for productivity calculation (0-2)
    requires_focus BOOLEAN DEFAULT FALSE, -- Requires focused attention
    estimated_duration_seconds INTEGER, -- Typical duration for this activity
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_activity_categories IS 'Categorization of activities for productivity tracking';
COMMENT ON COLUMN system_activity_categories.productivity_weight IS 'Weight for productivity score (1.0 = normal, >1.0 = high value, <1.0 = low value)';

CREATE INDEX IF NOT EXISTS idx_activity_categories_type ON system_activity_categories(activity_type);
CREATE INDEX IF NOT EXISTS idx_activity_categories_group ON system_activity_categories(category_group);
CREATE INDEX IF NOT EXISTS idx_activity_categories_productive ON system_activity_categories(is_productive) WHERE is_productive = TRUE;

-- =====================================================
-- PART 5: IDLE TIME DETECTION CONFIG
-- =====================================================

CREATE TABLE IF NOT EXISTS system_idle_time_config (
    config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    idle_threshold_seconds INTEGER DEFAULT 300, -- 5 minutes of no activity = idle
    break_threshold_seconds INTEGER DEFAULT 900, -- 15 minutes of no activity = break
    auto_logout_seconds INTEGER DEFAULT 3600, -- 1 hour of no activity = auto logout
    activity_reset_threshold_seconds INTEGER DEFAULT 60, -- Activity within 60s resets idle timer
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_idle_time_config IS 'Configuration for idle time detection';

-- Insert default config
INSERT INTO system_idle_time_config (idle_threshold_seconds, break_threshold_seconds, auto_logout_seconds, activity_reset_threshold_seconds)
VALUES (300, 900, 3600, 60)
ON CONFLICT DO NOTHING;

-- =====================================================
-- PART 6: INSERT DEFAULT ACTIVITY CATEGORIES
-- =====================================================

INSERT INTO system_activity_categories (activity_type, category_name, category_group, is_productive, productivity_weight, requires_focus) VALUES
-- Support Activities
('view_ticket', 'View Ticket', 'support', TRUE, 1.0, FALSE),
('create_ticket', 'Create Ticket', 'support', TRUE, 1.2, TRUE),
('update_ticket', 'Update Ticket', 'support', TRUE, 1.1, TRUE),
('resolve_ticket', 'Resolve Ticket', 'support', TRUE, 1.5, TRUE),
('search_tickets', 'Search Tickets', 'support', TRUE, 0.8, FALSE),
('view_tenant', 'View Tenant', 'support', TRUE, 0.9, FALSE),
('view_contact', 'View Contact', 'support', TRUE, 0.9, FALSE),

-- Sales Activities
('view_lead', 'View Lead', 'sales', TRUE, 1.0, FALSE),
('create_lead', 'Create Lead', 'sales', TRUE, 1.3, TRUE),
('update_lead', 'Update Lead', 'sales', TRUE, 1.2, TRUE),
('qualify_lead', 'Qualify Lead', 'sales', TRUE, 1.5, TRUE),
('create_demo', 'Create Demo', 'sales', TRUE, 1.4, TRUE),
('schedule_meeting', 'Schedule Meeting', 'sales', TRUE, 1.3, TRUE),

-- Admin Activities
('view_dashboard', 'View Dashboard', 'admin', TRUE, 0.7, FALSE),
('export_data', 'Export Data', 'admin', TRUE, 1.1, TRUE),
('bulk_operation', 'Bulk Operation', 'admin', TRUE, 1.2, TRUE),
('system_config', 'System Configuration', 'admin', TRUE, 1.3, TRUE),

-- Billing Activities
('view_billing', 'View Billing', 'billing', TRUE, 1.0, FALSE),
('create_invoice', 'Create Invoice', 'billing', TRUE, 1.4, TRUE),
('process_payment', 'Process Payment', 'billing', TRUE, 1.5, TRUE),

-- Low Productivity Activities
('view_settings', 'View Settings', 'admin', TRUE, 0.5, FALSE),
('idle', 'Idle Time', 'system', FALSE, 0.0, FALSE),
('break', 'Break Time', 'system', FALSE, 0.0, FALSE)
ON CONFLICT (activity_type) DO NOTHING;

-- =====================================================
-- PART 7: FUNCTIONS
-- =====================================================

-- Function to update session activity
CREATE OR REPLACE FUNCTION update_session_activity(
    p_session_id UUID,
    p_user_id UUID,
    p_activity_type VARCHAR(100),
    p_resource_type VARCHAR(100) DEFAULT NULL,
    p_tenant_id VARCHAR(100) DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    v_last_activity TIMESTAMPTZ;
    v_idle_threshold INTEGER;
    v_current_period_id UUID;
    v_period_type VARCHAR(20);
BEGIN
    -- Get idle threshold
    SELECT idle_threshold_seconds INTO v_idle_threshold
    FROM system_idle_time_config
    WHERE is_active = TRUE
    LIMIT 1;

    -- Get last activity time
    SELECT last_activity_at INTO v_last_activity
    FROM system_time_tracking_sessions
    WHERE session_id = p_session_id;

    -- Update last activity time
    UPDATE system_time_tracking_sessions
    SET last_activity_at = NOW(),
        updated_at = NOW()
    WHERE session_id = p_session_id;

    -- Check if we need to start a new period
    IF v_last_activity IS NULL OR EXTRACT(EPOCH FROM (NOW() - v_last_activity)) > v_idle_threshold THEN
        -- End previous period if exists
        UPDATE system_activity_time_periods
        SET end_time = NOW()
        WHERE session_id = p_session_id
        AND end_time IS NULL;

        -- Start new active period
        INSERT INTO system_activity_time_periods (
            session_id, user_id, period_type, start_time, activity_count
        )
        VALUES (p_session_id, p_user_id, 'active', NOW(), 1)
        RETURNING period_id INTO v_current_period_id;
    ELSE
        -- Update current period
        SELECT period_id INTO v_current_period_id
        FROM system_activity_time_periods
        WHERE session_id = p_session_id
        AND end_time IS NULL
        ORDER BY start_time DESC
        LIMIT 1;

        IF v_current_period_id IS NOT NULL THEN
            UPDATE system_activity_time_periods
            SET activity_count = activity_count + 1,
                activity_types = activity_types || jsonb_build_array(p_activity_type),
                resource_types = CASE 
                    WHEN p_resource_type IS NOT NULL AND NOT (resource_types @> jsonb_build_array(p_resource_type))
                    THEN resource_types || jsonb_build_array(p_resource_type)
                    ELSE resource_types
                END,
                tenant_ids = CASE 
                    WHEN p_tenant_id IS NOT NULL AND NOT (tenant_ids @> jsonb_build_array(p_tenant_id))
                    THEN tenant_ids || jsonb_build_array(p_tenant_id)
                    ELSE tenant_ids
                END
            WHERE period_id = v_current_period_id;
        END IF;
    END IF;

    -- Update session active time
    UPDATE system_time_tracking_sessions
    SET total_active_time_seconds = total_active_time_seconds + 1
    WHERE session_id = p_session_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION update_session_activity IS 'Update session activity and track time periods';

-- Function to calculate daily summary
CREATE OR REPLACE FUNCTION calculate_daily_time_summary(
    p_user_id UUID,
    p_date DATE DEFAULT CURRENT_DATE
)
RETURNS VOID AS $$
DECLARE
    v_active_time INTEGER;
    v_idle_time INTEGER;
    v_break_time INTEGER;
    v_logged_in_time INTEGER;
    v_sessions INTEGER;
    v_activity_count INTEGER;
    v_tenants INTEGER;
    v_resources INTEGER;
    v_avg_score DECIMAL;
BEGIN
    -- Calculate from sessions
    SELECT 
        COUNT(DISTINCT session_id),
        SUM(total_active_time_seconds),
        SUM(total_idle_time_seconds),
        SUM(total_session_time_seconds)
    INTO v_sessions, v_active_time, v_idle_time, v_logged_in_time
    FROM system_time_tracking_sessions
    WHERE user_id = p_user_id
    AND DATE(login_at) = p_date;

    -- Calculate from activity logs
    SELECT 
        COUNT(*),
        COUNT(DISTINCT tenant_id),
        COUNT(DISTINCT resource_type)
    INTO v_activity_count, v_tenants, v_resources
    FROM security_user_activity_logs
    WHERE user_id = p_user_id
    AND DATE(created_at) = p_date;

    -- Calculate average productivity score
    SELECT AVG(productivity_score)
    INTO v_avg_score
    FROM system_activity_time_periods
    WHERE user_id = p_user_id
    AND DATE(start_time) = p_date
    AND period_type = 'active';

    -- Calculate break time
    SELECT COALESCE(SUM(duration_seconds), 0)
    INTO v_break_time
    FROM system_activity_time_periods
    WHERE user_id = p_user_id
    AND DATE(start_time) = p_date
    AND period_type = 'break';

    -- Insert or update summary
    INSERT INTO system_daily_time_summaries (
        user_id, date, total_sessions, total_active_time_seconds,
        total_idle_time_seconds, total_break_time_seconds,
        total_logged_in_time_seconds, activity_count,
        unique_tenants_accessed, unique_resources_accessed,
        average_productivity_score
    )
    VALUES (
        p_user_id, p_date, COALESCE(v_sessions, 0),
        COALESCE(v_active_time, 0), COALESCE(v_idle_time, 0),
        COALESCE(v_break_time, 0), COALESCE(v_logged_in_time, 0),
        COALESCE(v_activity_count, 0), COALESCE(v_tenants, 0),
        COALESCE(v_resources, 0), COALESCE(v_avg_score, 0)
    )
    ON CONFLICT (user_id, date) DO UPDATE SET
        total_sessions = EXCLUDED.total_sessions,
        total_active_time_seconds = EXCLUDED.total_active_time_seconds,
        total_idle_time_seconds = EXCLUDED.total_idle_time_seconds,
        total_break_time_seconds = EXCLUDED.total_break_time_seconds,
        total_logged_in_time_seconds = EXCLUDED.total_logged_in_time_seconds,
        activity_count = EXCLUDED.activity_count,
        unique_tenants_accessed = EXCLUDED.unique_tenants_accessed,
        unique_resources_accessed = EXCLUDED.unique_resources_accessed,
        average_productivity_score = EXCLUDED.average_productivity_score,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_daily_time_summary IS 'Calculate and store daily time tracking summary';

-- Triggers
CREATE TRIGGER update_time_tracking_sessions_updated_at
    BEFORE UPDATE ON system_time_tracking_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

CREATE TRIGGER update_activity_categories_updated_at
    BEFORE UPDATE ON system_activity_categories
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

CREATE TRIGGER update_idle_time_config_updated_at
    BEFORE UPDATE ON system_idle_time_config
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

