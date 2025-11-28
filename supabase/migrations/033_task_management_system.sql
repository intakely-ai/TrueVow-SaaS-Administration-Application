-- =====================================================
-- Task Management System
-- Migration: 033_task_management_system
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Comprehensive task management with:
--          1. Role-based task assignment
--          2. Time allocation per task
--          3. Task sharing/collaboration
--          4. Reminders and notifications
--          5. Integration with support/onboarding modules
--          6. Monitoring agent for escalations

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- PART 1: TASK DEFINITIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS system_tasks (
    task_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Task Details
    task_title VARCHAR(255) NOT NULL,
    task_description TEXT,
    task_type VARCHAR(50) NOT NULL, -- 'support_ticket', 'onboarding', 'sales', 'admin', 'maintenance', 'custom'
    
    -- Assignment
    assigned_to UUID NOT NULL, -- Primary assignee
    assigned_by UUID, -- Who assigned it
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Job Responsibilities (Role-Based)
    required_role VARCHAR(50), -- 'admin', 'support', 'sales', 'onboarding', 'manager'
    required_skills JSONB DEFAULT '[]'::JSONB, -- Required skills/qualifications
    
    -- Time Allocation
    estimated_hours DECIMAL(10,2), -- Estimated time to complete
    allocated_hours DECIMAL(10,2), -- Time allocated for this task
    actual_hours DECIMAL(10,2) DEFAULT 0, -- Actual time spent
    time_remaining DECIMAL(10,2), -- Calculated: allocated_hours - actual_hours
    
    -- Priority & Status
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent', 'critical')),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'in_progress', 'blocked', 'review', 'completed', 'cancelled', 'escalated')),
    
    -- Deadlines
    due_date DATE,
    due_datetime TIMESTAMPTZ,
    start_date DATE,
    completion_date DATE,
    
    -- Time Tracking
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    last_activity_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Task Sharing & Collaboration
    is_shared BOOLEAN DEFAULT FALSE,
    shared_with JSONB DEFAULT '[]'::JSONB, -- Array of user IDs who can view/edit
    
    -- Module Integration
    related_module VARCHAR(50), -- 'customer_support', 'onboarding', 'sales', 'billing', etc.
    related_record_id UUID, -- ID of related record (ticket_id, tenant_id, etc.)
    related_record_type VARCHAR(50), -- 'ticket', 'tenant', 'lead', etc.
    
    -- Dependencies
    depends_on_task_id UUID REFERENCES system_tasks(task_id) ON DELETE SET NULL,
    blocks_task_id UUID REFERENCES system_tasks(task_id) ON DELETE SET NULL,
    
    -- Tags & Categories
    tags JSONB DEFAULT '[]'::JSONB,
    category VARCHAR(100),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_tasks IS 'Task management with role-based assignment, time allocation, and collaboration';
COMMENT ON COLUMN system_tasks.required_role IS 'Role required to complete this task (for auto-assignment)';
COMMENT ON COLUMN system_tasks.allocated_hours IS 'Time allocated for this task';
COMMENT ON COLUMN system_tasks.is_shared IS 'Whether task is shared with other team members';
COMMENT ON COLUMN system_tasks.related_module IS 'Module this task is related to (customer_support, onboarding, etc.)';

CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON system_tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON system_tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON system_tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON system_tasks(due_date) WHERE due_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_module ON system_tasks(related_module, related_record_id) WHERE related_module IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_required_role ON system_tasks(required_role) WHERE required_role IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_shared ON system_tasks(is_shared) WHERE is_shared = TRUE;

-- =====================================================
-- PART 2: TASK COLLABORATION & SHARING
-- =====================================================

CREATE TABLE IF NOT EXISTS system_task_collaborators (
    collaboration_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES system_tasks(task_id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    user_email CITEXT,
    user_role VARCHAR(50),
    
    -- Collaboration Type
    collaboration_type VARCHAR(50) NOT NULL CHECK (collaboration_type IN ('viewer', 'contributor', 'assignee', 'reviewer')),
    
    -- Permissions
    can_view BOOLEAN DEFAULT TRUE,
    can_edit BOOLEAN DEFAULT FALSE,
    can_comment BOOLEAN DEFAULT TRUE,
    can_complete BOOLEAN DEFAULT FALSE,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    left_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(task_id, user_id)
);

COMMENT ON TABLE system_task_collaborators IS 'Task collaboration and sharing with team members';

CREATE INDEX IF NOT EXISTS idx_task_collaborators_task ON system_task_collaborators(task_id);
CREATE INDEX IF NOT EXISTS idx_task_collaborators_user ON system_task_collaborators(user_id);
CREATE INDEX IF NOT EXISTS idx_task_collaborators_active ON system_task_collaborators(is_active) WHERE is_active = TRUE;

-- =====================================================
-- PART 3: TASK REMINDERS
-- =====================================================

CREATE TABLE IF NOT EXISTS system_task_reminders (
    reminder_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES system_tasks(task_id) ON DELETE CASCADE,
    user_id UUID NOT NULL, -- Who should be reminded
    
    -- Reminder Details
    reminder_type VARCHAR(50) NOT NULL, -- 'due_date', 'start_date', 'custom', 'escalation'
    reminder_message TEXT,
    
    -- Timing
    reminder_at TIMESTAMPTZ NOT NULL,
    sent_at TIMESTAMPTZ,
    acknowledged_at TIMESTAMPTZ,
    
    -- Frequency
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_pattern VARCHAR(100), -- 'daily', 'weekly', 'custom'
    
    -- Status
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'acknowledged', 'cancelled')),
    
    -- Channels
    send_email BOOLEAN DEFAULT TRUE,
    send_in_app BOOLEAN DEFAULT TRUE,
    send_sms BOOLEAN DEFAULT FALSE,
    send_team_chat BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_task_reminders IS 'Task reminders and notifications';

CREATE INDEX IF NOT EXISTS idx_task_reminders_task ON system_task_reminders(task_id);
CREATE INDEX IF NOT EXISTS idx_task_reminders_user ON system_task_reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_task_reminders_pending ON system_task_reminders(reminder_at, status) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_task_reminders_sent ON system_task_reminders(sent_at) WHERE sent_at IS NOT NULL;

-- =====================================================
-- PART 4: TASK TIME TRACKING
-- =====================================================

CREATE TABLE IF NOT EXISTS system_task_time_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES system_tasks(task_id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    
    -- Time Entry
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ,
    duration_minutes INTEGER, -- Calculated: (end_time - start_time) / 60
    
    -- Activity
    activity_description TEXT,
    activity_type VARCHAR(50), -- 'work', 'research', 'meeting', 'review', etc.
    
    -- Billable
    is_billable BOOLEAN DEFAULT FALSE,
    billable_rate DECIMAL(10,2),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_task_time_logs IS 'Time tracking for individual tasks';

CREATE INDEX IF NOT EXISTS idx_task_time_logs_task ON system_task_time_logs(task_id);
CREATE INDEX IF NOT EXISTS idx_task_time_logs_user ON system_task_time_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_task_time_logs_date ON system_task_time_logs(start_time DESC);

-- =====================================================
-- PART 5: TASK COMMENTS & ACTIVITY LOG
-- =====================================================

CREATE TABLE IF NOT EXISTS system_task_comments (
    comment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES system_tasks(task_id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    user_email CITEXT,
    
    -- Comment
    comment_text TEXT NOT NULL,
    comment_type VARCHAR(50) DEFAULT 'comment' CHECK (comment_type IN ('comment', 'update', 'status_change', 'assignment', 'escalation')),
    
    -- Attachments
    attachments JSONB DEFAULT '[]'::JSONB,
    
    -- Mentions
    mentioned_users JSONB DEFAULT '[]'::JSONB, -- Array of user IDs mentioned
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_task_comments IS 'Task comments and activity log';

CREATE INDEX IF NOT EXISTS idx_task_comments_task ON system_task_comments(task_id);
CREATE INDEX IF NOT EXISTS idx_task_comments_user ON system_task_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_task_comments_date ON system_task_comments(created_at DESC);

-- =====================================================
-- PART 6: TASK ESCALATION & MONITORING
-- =====================================================

CREATE TABLE IF NOT EXISTS system_task_escalations (
    escalation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES system_tasks(task_id) ON DELETE CASCADE,
    
    -- Escalation Details
    escalation_reason VARCHAR(255) NOT NULL, -- 'overdue', 'at_risk', 'blocked', 'no_activity', 'manual'
    escalation_level INTEGER DEFAULT 1, -- 1 = first escalation, 2 = second, etc.
    
    -- From/To
    escalated_from UUID, -- Previous assignee
    escalated_to UUID, -- New assignee (manager, team lead, etc.)
    escalated_by UUID, -- Who escalated (system agent or user)
    escalated_by_type VARCHAR(50) DEFAULT 'system' CHECK (escalated_by_type IN ('system', 'user', 'manager')),
    
    -- Timing
    escalated_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    
    -- Status
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'acknowledged', 'resolved', 'cancelled')),
    
    -- Notes
    escalation_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_task_escalations IS 'Task escalations tracked by monitoring agent';

CREATE INDEX IF NOT EXISTS idx_task_escalations_task ON system_task_escalations(task_id);
CREATE INDEX IF NOT EXISTS idx_task_escalations_active ON system_task_escalations(status) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_task_escalations_date ON system_task_escalations(escalated_at DESC);

-- =====================================================
-- PART 7: MONITORING AGENT RULES
-- =====================================================

CREATE TABLE IF NOT EXISTS system_task_monitoring_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Rule Configuration
    rule_name VARCHAR(255) NOT NULL,
    rule_type VARCHAR(50) NOT NULL, -- 'overdue', 'at_risk', 'no_activity', 'time_exceeded', 'blocked'
    
    -- Conditions
    condition_json JSONB NOT NULL, -- Flexible condition structure
    
    -- Actions
    action_type VARCHAR(50) NOT NULL, -- 'escalate', 'notify', 'reassign', 'remind'
    action_params JSONB DEFAULT '{}'::JSONB, -- Action-specific parameters
    
    -- Escalation
    escalation_level INTEGER DEFAULT 1,
    escalate_to_role VARCHAR(50), -- Role to escalate to
    escalate_to_user_id UUID, -- Specific user to escalate to
    
    -- Timing
    check_interval_minutes INTEGER DEFAULT 60, -- How often to check
    grace_period_minutes INTEGER DEFAULT 0, -- Grace period before action
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0, -- Rule priority (higher = checked first)
    
    -- Module Integration
    applies_to_modules JSONB DEFAULT '[]'::JSONB, -- Which modules this applies to
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_task_monitoring_rules IS 'Monitoring agent rules for task escalation and alerts';

-- Default monitoring rules
INSERT INTO system_task_monitoring_rules (rule_name, rule_type, condition_json, action_type, escalation_level, escalate_to_role, check_interval_minutes, grace_period_minutes) VALUES
('Overdue Tasks', 'overdue', '{"days_overdue": 1}', 'escalate', 1, 'manager', 60, 0),
('At Risk Tasks', 'at_risk', '{"days_until_due": 1, "progress_percentage": 0}', 'notify', 1, NULL, 60, 0),
('No Activity 24h', 'no_activity', '{"hours_no_activity": 24}', 'remind', 1, NULL, 60, 0),
('Time Exceeded', 'time_exceeded', '{"time_exceeded_percentage": 20}', 'notify', 1, NULL, 60, 0),
('Blocked Tasks', 'blocked', '{"status": "blocked", "hours_blocked": 4}', 'escalate', 1, 'manager', 60, 0)
ON CONFLICT DO NOTHING;

-- =====================================================
-- PART 8: FUNCTIONS
-- =====================================================

-- Function to calculate time remaining
CREATE OR REPLACE FUNCTION calculate_task_time_remaining()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.allocated_hours IS NOT NULL AND NEW.actual_hours IS NOT NULL THEN
        NEW.time_remaining = NEW.allocated_hours - NEW.actual_hours;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-calculate time remaining
CREATE TRIGGER trigger_calculate_task_time_remaining
    BEFORE INSERT OR UPDATE ON system_tasks
    FOR EACH ROW
    EXECUTE FUNCTION calculate_task_time_remaining();

-- Function to update task status based on conditions
CREATE OR REPLACE FUNCTION update_task_status()
RETURNS TRIGGER AS $$
BEGIN
    -- Auto-update status based on dates
    IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
        NEW.status = 'completed';
        NEW.completion_date = CURRENT_DATE;
    ELSIF NEW.started_at IS NOT NULL AND OLD.started_at IS NULL THEN
        NEW.status = 'in_progress';
    ELSIF NEW.due_date IS NOT NULL AND NEW.due_date < CURRENT_DATE AND NEW.status NOT IN ('completed', 'cancelled') THEN
        IF NEW.status != 'escalated' THEN
            NEW.status = 'escalated';
        END IF;
    END IF;
    
    -- Update last activity
    NEW.last_activity_at = NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update task status
CREATE TRIGGER trigger_update_task_status
    BEFORE UPDATE ON system_tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_task_status();

-- Function to calculate task time from logs
CREATE OR REPLACE FUNCTION calculate_task_actual_hours(p_task_id UUID)
RETURNS DECIMAL AS $$
DECLARE
    v_total_minutes INTEGER;
BEGIN
    SELECT COALESCE(SUM(duration_minutes), 0)
    INTO v_total_minutes
    FROM system_task_time_logs
    WHERE task_id = p_task_id
    AND end_time IS NOT NULL;
    
    RETURN v_total_minutes::DECIMAL / 60.0;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_task_actual_hours IS 'Calculate actual hours spent on a task from time logs';

-- =====================================================
-- PART 9: TRIGGERS
-- =====================================================

CREATE TRIGGER update_tasks_updated_at
    BEFORE UPDATE ON system_tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

CREATE TRIGGER update_task_comments_updated_at
    BEFORE UPDATE ON system_task_comments
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

CREATE TRIGGER update_task_monitoring_rules_updated_at
    BEFORE UPDATE ON system_task_monitoring_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

-- =====================================================
-- PART 10: INDEXES FOR PERFORMANCE
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_tasks_last_activity ON system_tasks(last_activity_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_created ON system_tasks(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_completed ON system_tasks(completed_at DESC) WHERE completed_at IS NOT NULL;

