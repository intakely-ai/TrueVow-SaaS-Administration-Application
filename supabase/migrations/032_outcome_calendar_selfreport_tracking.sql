-- =====================================================
-- Outcome-Based + Calendar + Self-Reported Time Tracking
-- Migration: 032_outcome_calendar_selfreport_tracking
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Simple, unified time tracking system with:
--          1. Outcome-based tracking (with deadlines & progress)
--          2. Calendar integration (for non-system activities)
--          3. Self-reported time (manual entry)
--          Keep it simple and user-friendly

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- PART 1: OUTCOME-BASED TRACKING
-- =====================================================

CREATE TABLE IF NOT EXISTS system_outcome_tracking (
    outcome_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    
    -- Outcome Details
    outcome_type VARCHAR(50) NOT NULL, -- 'ticket_resolved', 'tenant_onboarded', 'issue_fixed', 'call_completed', etc.
    outcome_title VARCHAR(255) NOT NULL,
    outcome_description TEXT,
    
    -- Target & Progress
    target_value INTEGER, -- Target number (e.g., 10 tickets)
    current_value INTEGER DEFAULT 0, -- Current progress
    progress_percentage DECIMAL(5,2) GENERATED ALWAYS AS (
        CASE 
            WHEN target_value > 0 THEN (current_value::DECIMAL / target_value::DECIMAL * 100)
            ELSE 0
        END
    ) STORED,
    
    -- Time Window
    window_start_date DATE NOT NULL,
    window_end_date DATE NOT NULL,
    deadline_at TIMESTAMPTZ, -- Specific deadline if applicable
    
    -- Time Remaining Calculation
    days_remaining INTEGER, -- Calculated: window_end_date - CURRENT_DATE
    hours_remaining DECIMAL(10,2), -- Calculated: (deadline_at - NOW()) / 3600 if deadline_at exists
    
    -- Status
    status VARCHAR(50) DEFAULT 'in_progress' CHECK (status IN ('not_started', 'in_progress', 'at_risk', 'completed', 'overdue', 'cancelled')),
    
    -- Priority
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    
    -- Metadata
    related_tenant_id UUID,
    related_ticket_id UUID,
    related_project_id UUID,
    tags JSONB DEFAULT '[]'::JSONB,
    
    -- Completion
    completed_at TIMESTAMPTZ,
    completed_by UUID,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_outcome_tracking IS 'Outcome-based tracking with deadlines and progress visualization';
COMMENT ON COLUMN system_outcome_tracking.progress_percentage IS 'Auto-calculated progress percentage (0-100)';
COMMENT ON COLUMN system_outcome_tracking.days_remaining IS 'Days remaining until window_end_date';
COMMENT ON COLUMN system_outcome_tracking.status IS 'Status: at_risk if < 50% progress and < 50% time remaining';

CREATE INDEX IF NOT EXISTS idx_outcome_tracking_user ON system_outcome_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_outcome_tracking_status ON system_outcome_tracking(status);
CREATE INDEX IF NOT EXISTS idx_outcome_tracking_deadline ON system_outcome_tracking(deadline_at) WHERE deadline_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_outcome_tracking_window ON system_outcome_tracking(window_start_date, window_end_date);
CREATE INDEX IF NOT EXISTS idx_outcome_tracking_priority ON system_outcome_tracking(priority);

-- =====================================================
-- PART 2: CALENDAR-BASED TIME TRACKING
-- =====================================================

CREATE TABLE IF NOT EXISTS system_calendar_time_entries (
    entry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    
    -- Calendar Event
    event_title VARCHAR(255) NOT NULL,
    event_description TEXT,
    event_type VARCHAR(50) NOT NULL, -- 'sales_call', 'web_research', 'meeting', 'training', 'other'
    
    -- Time Block
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER, -- Calculated: (end_time - start_time) / 60
    
    -- Context
    related_outcome_id UUID REFERENCES system_outcome_tracking(outcome_id) ON DELETE SET NULL,
    related_tenant_id UUID,
    related_contact_id UUID,
    related_lead_id UUID,
    
    -- Calendar Integration
    calendar_event_id VARCHAR(255), -- External calendar event ID (Google, Outlook, etc.)
    calendar_provider VARCHAR(50), -- 'google', 'outlook', 'internal'
    
    -- Status
    status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled', 'no_show')),
    
    -- Notes
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_calendar_time_entries IS 'Calendar-based time tracking for non-system activities (calls, research, meetings)';
COMMENT ON COLUMN system_calendar_time_entries.event_type IS 'Type: sales_call, web_research, meeting, training, other';

CREATE INDEX IF NOT EXISTS idx_calendar_entries_user ON system_calendar_time_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_calendar_entries_time ON system_calendar_time_entries(start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_calendar_entries_type ON system_calendar_time_entries(event_type);
CREATE INDEX IF NOT EXISTS idx_calendar_entries_outcome ON system_calendar_time_entries(related_outcome_id) WHERE related_outcome_id IS NOT NULL;

-- =====================================================
-- PART 3: SELF-REPORTED TIME ENTRIES
-- =====================================================

CREATE TABLE IF NOT EXISTS system_self_reported_time (
    entry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    
    -- Time Entry
    entry_date DATE NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER NOT NULL, -- User-entered duration
    
    -- Activity Details
    activity_type VARCHAR(50) NOT NULL, -- 'research', 'meeting', 'training', 'admin', 'other'
    activity_description VARCHAR(500) NOT NULL,
    
    -- Context
    related_outcome_id UUID REFERENCES system_outcome_tracking(outcome_id) ON DELETE SET NULL,
    related_tenant_id UUID,
    related_project_id UUID,
    
    -- Billable
    is_billable BOOLEAN DEFAULT FALSE,
    billable_rate DECIMAL(10,2),
    
    -- Status
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    
    -- Notes
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_self_reported_time IS 'Self-reported time entries for activities outside the system';
COMMENT ON COLUMN system_self_reported_time.duration_minutes IS 'User-entered duration in minutes';

CREATE INDEX IF NOT EXISTS idx_self_reported_user ON system_self_reported_time(user_id);
CREATE INDEX IF NOT EXISTS idx_self_reported_date ON system_self_reported_time(entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_self_reported_status ON system_self_reported_time(status) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_self_reported_outcome ON system_self_reported_time(related_outcome_id) WHERE related_outcome_id IS NOT NULL;

-- =====================================================
-- PART 4: OUTCOME NOTIFICATIONS & ALERTS
-- =====================================================

CREATE TABLE IF NOT EXISTS system_outcome_notifications (
    notification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    outcome_id UUID NOT NULL REFERENCES system_outcome_tracking(outcome_id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    
    -- Notification Details
    notification_type VARCHAR(50) NOT NULL, -- 'deadline_approaching', 'at_risk', 'overdue', 'milestone_reached', 'completed'
    notification_title VARCHAR(255) NOT NULL,
    notification_message TEXT,
    
    -- Alert Levels
    alert_level VARCHAR(20) DEFAULT 'info' CHECK (alert_level IN ('info', 'warning', 'urgent', 'critical')),
    
    -- Timing
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    read_at TIMESTAMPTZ,
    acknowledged_at TIMESTAMPTZ,
    
    -- Channels
    sent_via_email BOOLEAN DEFAULT FALSE,
    sent_via_in_app BOOLEAN DEFAULT TRUE,
    sent_via_sms BOOLEAN DEFAULT FALSE,
    sent_via_team_chat BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_outcome_notifications IS 'Notifications and alerts for outcome tracking deadlines and progress';

CREATE INDEX IF NOT EXISTS idx_outcome_notifications_user ON system_outcome_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_outcome_notifications_outcome ON system_outcome_notifications(outcome_id);
CREATE INDEX IF NOT EXISTS idx_outcome_notifications_unread ON system_outcome_notifications(user_id, read_at) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_outcome_notifications_alert ON system_outcome_notifications(alert_level) WHERE alert_level IN ('urgent', 'critical');

-- =====================================================
-- PART 5: UNIFIED TIME SUMMARY (All Sources)
-- =====================================================

CREATE TABLE IF NOT EXISTS system_unified_time_summary (
    summary_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_email CITEXT,
    date DATE NOT NULL,
    
    -- Activity-Based Time (from system)
    activity_time_minutes INTEGER DEFAULT 0,
    activity_time_hours DECIMAL(10,2) GENERATED ALWAYS AS (activity_time_minutes::DECIMAL / 60.0) STORED,
    
    -- Calendar-Based Time (from calendar entries)
    calendar_time_minutes INTEGER DEFAULT 0,
    calendar_time_hours DECIMAL(10,2) GENERATED ALWAYS AS (calendar_time_minutes::DECIMAL / 60.0) STORED,
    
    -- Self-Reported Time (manual entry)
    self_reported_time_minutes INTEGER DEFAULT 0,
    self_reported_time_hours DECIMAL(10,2) GENERATED ALWAYS AS (self_reported_time_minutes::DECIMAL / 60.0) STORED,
    
    -- Total Time
    total_time_minutes INTEGER, -- Calculated: activity + calendar + self_reported
    total_time_hours DECIMAL(10,2), -- Calculated: total_time_minutes / 60
    
    -- Breakdown
    activity_breakdown JSONB DEFAULT '{}'::JSONB, -- Breakdown by activity type
    calendar_breakdown JSONB DEFAULT '{}'::JSONB, -- Breakdown by event type
    self_reported_breakdown JSONB DEFAULT '{}'::JSONB, -- Breakdown by activity type
    
    -- Outcomes
    outcomes_completed INTEGER DEFAULT 0,
    outcomes_in_progress INTEGER DEFAULT 0,
    outcomes_at_risk INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
);

COMMENT ON TABLE system_unified_time_summary IS 'Unified daily time summary from all sources (activity + calendar + self-reported)';

CREATE INDEX IF NOT EXISTS idx_unified_summary_user ON system_unified_time_summary(user_id);
CREATE INDEX IF NOT EXISTS idx_unified_summary_date ON system_unified_time_summary(date DESC);

-- =====================================================
-- PART 6: FUNCTIONS
-- =====================================================

-- Function to calculate days/hours remaining for outcomes
CREATE OR REPLACE FUNCTION update_outcome_time_remaining()
RETURNS TRIGGER AS $$
BEGIN
    -- Calculate days remaining
    NEW.days_remaining = (NEW.window_end_date - CURRENT_DATE);
    
    -- Calculate hours remaining if deadline exists
    IF NEW.deadline_at IS NOT NULL THEN
        NEW.hours_remaining = EXTRACT(EPOCH FROM (NEW.deadline_at - NOW())) / 3600.0;
    END IF;
    
    -- Auto-update status based on progress and time
    IF NEW.status NOT IN ('completed', 'cancelled') THEN
        IF NEW.days_remaining < 0 THEN
            NEW.status = 'overdue';
        ELSIF NEW.progress_percentage < 50 AND NEW.days_remaining < (NEW.window_end_date - NEW.window_start_date) * 0.5 THEN
            NEW.status = 'at_risk';
        ELSIF NEW.current_value >= COALESCE(NEW.target_value, 1) THEN
            NEW.status = 'completed';
            NEW.completed_at = NOW();
        ELSIF NEW.current_value > 0 THEN
            NEW.status = 'in_progress';
        ELSE
            NEW.status = 'not_started';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update time remaining and status
CREATE TRIGGER trigger_update_outcome_time_remaining
    BEFORE INSERT OR UPDATE ON system_outcome_tracking
    FOR EACH ROW
    EXECUTE FUNCTION update_outcome_time_remaining();

-- Function to calculate calendar entry duration
CREATE OR REPLACE FUNCTION calculate_calendar_duration()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.end_time IS NOT NULL AND NEW.start_time IS NOT NULL THEN
        NEW.duration_minutes = EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time)) / 60;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-calculate calendar duration
CREATE TRIGGER trigger_calculate_calendar_duration
    BEFORE INSERT OR UPDATE ON system_calendar_time_entries
    FOR EACH ROW
    EXECUTE FUNCTION calculate_calendar_duration();

-- Function to calculate unified time summary
CREATE OR REPLACE FUNCTION calculate_unified_time_summary(
    p_user_id UUID,
    p_date DATE DEFAULT CURRENT_DATE
)
RETURNS VOID AS $$
DECLARE
    v_activity_minutes INTEGER;
    v_calendar_minutes INTEGER;
    v_self_reported_minutes INTEGER;
    v_total_minutes INTEGER;
    v_outcomes_completed INTEGER;
    v_outcomes_in_progress INTEGER;
    v_outcomes_at_risk INTEGER;
BEGIN
    -- Get activity time from system_daily_time_summaries
    SELECT COALESCE(total_active_time_seconds / 60, 0)
    INTO v_activity_minutes
    FROM system_daily_time_summaries
    WHERE user_id = p_user_id AND date = p_date;
    
    -- Get calendar time
    SELECT COALESCE(SUM(duration_minutes), 0)
    INTO v_calendar_minutes
    FROM system_calendar_time_entries
    WHERE user_id = p_user_id
    AND DATE(start_time) = p_date
    AND status = 'completed';
    
    -- Get self-reported time
    SELECT COALESCE(SUM(duration_minutes), 0)
    INTO v_self_reported_minutes
    FROM system_self_reported_time
    WHERE user_id = p_user_id
    AND entry_date = p_date
    AND status = 'approved';
    
    -- Calculate total
    v_total_minutes = COALESCE(v_activity_minutes, 0) + COALESCE(v_calendar_minutes, 0) + COALESCE(v_self_reported_minutes, 0);
    
    -- Get outcome counts
    SELECT 
        COUNT(*) FILTER (WHERE status = 'completed'),
        COUNT(*) FILTER (WHERE status = 'in_progress'),
        COUNT(*) FILTER (WHERE status = 'at_risk')
    INTO v_outcomes_completed, v_outcomes_in_progress, v_outcomes_at_risk
    FROM system_outcome_tracking
    WHERE user_id = p_user_id
    AND window_start_date <= p_date
    AND window_end_date >= p_date;
    
    -- Insert or update unified summary
    INSERT INTO system_unified_time_summary (
        user_id, date,
        activity_time_minutes,
        calendar_time_minutes,
        self_reported_time_minutes,
        total_time_minutes,
        outcomes_completed,
        outcomes_in_progress,
        outcomes_at_risk
    )
    VALUES (
        p_user_id, p_date,
        COALESCE(v_activity_minutes, 0),
        COALESCE(v_calendar_minutes, 0),
        COALESCE(v_self_reported_minutes, 0),
        v_total_minutes,
        COALESCE(v_outcomes_completed, 0),
        COALESCE(v_outcomes_in_progress, 0),
        COALESCE(v_outcomes_at_risk, 0)
    )
    ON CONFLICT (user_id, date) DO UPDATE SET
        activity_time_minutes = EXCLUDED.activity_time_minutes,
        calendar_time_minutes = EXCLUDED.calendar_time_minutes,
        self_reported_time_minutes = EXCLUDED.self_reported_time_minutes,
        total_time_minutes = EXCLUDED.total_time_minutes,
        outcomes_completed = EXCLUDED.outcomes_completed,
        outcomes_in_progress = EXCLUDED.outcomes_in_progress,
        outcomes_at_risk = EXCLUDED.outcomes_at_risk,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_unified_time_summary IS 'Calculate unified time summary from all sources (activity + calendar + self-reported)';

-- =====================================================
-- PART 7: NOTIFICATION RULES (Strong Cadence)
-- =====================================================

CREATE TABLE IF NOT EXISTS system_outcome_notification_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Rule Configuration
    rule_name VARCHAR(255) NOT NULL,
    notification_type VARCHAR(50) NOT NULL,
    
    -- Timing Triggers
    days_before_deadline INTEGER, -- Notify X days before deadline
    hours_before_deadline INTEGER, -- Notify X hours before deadline
    progress_threshold DECIMAL(5,2), -- Notify if progress < X%
    time_remaining_threshold DECIMAL(5,2), -- Notify if < X% time remaining
    
    -- Alert Level
    alert_level VARCHAR(20) DEFAULT 'warning',
    
    -- Frequency (Strong Cadence)
    frequency_hours INTEGER DEFAULT 24, -- Send reminder every X hours if still at risk
    max_notifications INTEGER DEFAULT 5, -- Max notifications per outcome
    
    -- Channels
    send_email BOOLEAN DEFAULT TRUE,
    send_in_app BOOLEAN DEFAULT TRUE,
    send_sms BOOLEAN DEFAULT FALSE,
    send_team_chat BOOLEAN DEFAULT TRUE,
    
    -- Active
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_outcome_notification_rules IS 'Notification rules for outcome tracking with strong cadence';

-- Default notification rules
INSERT INTO system_outcome_notification_rules (rule_name, notification_type, days_before_deadline, alert_level, frequency_hours) VALUES
('Deadline 7 Days', 'deadline_approaching', 7, 'info', 24),
('Deadline 3 Days', 'deadline_approaching', 3, 'warning', 12),
('Deadline 1 Day', 'deadline_approaching', 1, 'urgent', 6),
('At Risk Progress', 'at_risk', NULL, 'warning', 24),
('Overdue', 'overdue', NULL, 'critical', 12),
('Milestone 50%', 'milestone_reached', NULL, 'info', NULL),
('Milestone 100%', 'completed', NULL, 'info', NULL)
ON CONFLICT DO NOTHING;

-- =====================================================
-- PART 8: TRIGGERS
-- =====================================================

CREATE TRIGGER update_outcome_tracking_updated_at
    BEFORE UPDATE ON system_outcome_tracking
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

CREATE TRIGGER update_calendar_entries_updated_at
    BEFORE UPDATE ON system_calendar_time_entries
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

CREATE TRIGGER update_self_reported_updated_at
    BEFORE UPDATE ON system_self_reported_time
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

CREATE TRIGGER update_unified_summary_updated_at
    BEFORE UPDATE ON system_unified_time_summary
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

-- =====================================================
-- PART 9: COMMENTS
-- =====================================================

COMMENT ON TABLE system_outcome_tracking IS 'Outcome-based tracking with deadlines, progress, and visual charts';
COMMENT ON TABLE system_calendar_time_entries IS 'Calendar-based time tracking for sales calls, web research, meetings';
COMMENT ON TABLE system_self_reported_time IS 'Self-reported time entries for activities outside the system';
COMMENT ON TABLE system_unified_time_summary IS 'Unified daily time summary from all sources';

