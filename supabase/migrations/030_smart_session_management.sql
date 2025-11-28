-- =====================================================
-- Smart Session Management
-- Migration: 030_smart_session_management
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Implement smart session management that doesn't log out
--          users during critical notifications or active work

-- =====================================================
-- PART 1: UPDATE IDLE TIME CONFIG WITH ROLE-BASED SETTINGS
-- =====================================================

-- Add role-based timeout configuration
ALTER TABLE system_idle_time_config
ADD COLUMN IF NOT EXISTS role_based_timeouts JSONB DEFAULT '{}'::JSONB;

COMMENT ON COLUMN system_idle_time_config.role_based_timeouts IS 'Role-based timeout settings: {"admin": 14400, "support": 14400, "finance": 7200, "readonly": 3600}';

-- Update default config with role-based timeouts
UPDATE system_idle_time_config
SET role_based_timeouts = '{
  "super_admin": 21600,
  "admin": 14400,
  "support": 14400,
  "finance": 7200,
  "readonly": 3600
}'::JSONB
WHERE is_active = TRUE;

-- =====================================================
-- PART 2: SESSION EXTENSION RULES
-- =====================================================

CREATE TABLE IF NOT EXISTS system_session_extension_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    extension_trigger VARCHAR(50) NOT NULL CHECK (extension_trigger IN (
        'critical_notification',
        'security_alert',
        'customer_escalation',
        'incoming_call',
        'active_ticket',
        'active_conversation',
        'scheduled_meeting',
        'recent_activity',
        'manual_extension'
    )),
    extension_duration_seconds INTEGER NOT NULL DEFAULT 3600, -- Extend by 1 hour
    max_extensions INTEGER DEFAULT 3, -- Max number of extensions per session
    requires_confirmation BOOLEAN DEFAULT FALSE, -- User must confirm extension
    is_active BOOLEAN DEFAULT TRUE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_session_extension_rules IS 'Rules for extending sessions based on events';

-- Insert default extension rules
INSERT INTO system_session_extension_rules (extension_trigger, extension_duration_seconds, max_extensions, requires_confirmation, description) VALUES
('critical_notification', 7200, 5, FALSE, 'Extend session by 2 hours on critical notification'),
('security_alert', 10800, 10, FALSE, 'Extend session by 3 hours on security alert (no limit)'),
('customer_escalation', 7200, 5, FALSE, 'Extend session by 2 hours on customer escalation'),
('incoming_call', 3600, 3, FALSE, 'Extend session by 1 hour on incoming call'),
('active_ticket', 3600, 5, FALSE, 'Extend session by 1 hour if active ticket'),
('active_conversation', 3600, 5, FALSE, 'Extend session by 1 hour if active conversation'),
('scheduled_meeting', 7200, 2, FALSE, 'Extend session by 2 hours if scheduled meeting'),
('recent_activity', 1800, 10, FALSE, 'Extend session by 30 min if activity within last 5 min'),
('manual_extension', 3600, 5, TRUE, 'Manual extension by user (requires confirmation)')
ON CONFLICT DO NOTHING;

-- =====================================================
-- PART 3: SESSION EXTENSIONS LOG
-- =====================================================

CREATE TABLE IF NOT EXISTS system_session_extensions (
    extension_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES system_time_tracking_sessions(session_id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    extension_trigger VARCHAR(50) NOT NULL,
    extension_duration_seconds INTEGER NOT NULL,
    extended_until TIMESTAMPTZ NOT NULL,
    reason TEXT,
    related_notification_id UUID,
    related_ticket_id UUID,
    related_call_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_session_extensions IS 'Log of all session extensions';

CREATE INDEX IF NOT EXISTS idx_session_extensions_session ON system_session_extensions(session_id);
CREATE INDEX IF NOT EXISTS idx_session_extensions_user ON system_session_extensions(user_id);
CREATE INDEX IF NOT EXISTS idx_session_extensions_trigger ON system_session_extensions(extension_trigger);

-- =====================================================
-- PART 4: NOTIFICATION DELIVERY METHODS
-- =====================================================

CREATE TABLE IF NOT EXISTS system_notification_delivery_methods (
    method_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    notification_type VARCHAR(50) NOT NULL CHECK (notification_type IN (
        'security_alert',
        'customer_escalation',
        'incoming_call',
        'team_message',
        'system_alert',
        'all'
    )),
    delivery_method VARCHAR(50) NOT NULL CHECK (delivery_method IN (
        'in_app',
        'email',
        'sms',
        'push',
        'team_chat', -- Internal team chat (support_team_channels)
        'webhook'
    )),
    team_chat_channel_id UUID REFERENCES support_team_channels(channel_id) ON DELETE SET NULL, -- Which channel to post to (if team_chat method)
    is_enabled BOOLEAN DEFAULT TRUE,
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, notification_type, delivery_method)
);

COMMENT ON TABLE system_notification_delivery_methods IS 'User preferences for notification delivery methods';

CREATE INDEX IF NOT EXISTS idx_notification_delivery_user ON system_notification_delivery_methods(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_delivery_type ON system_notification_delivery_methods(notification_type);

-- Insert default: All users get email for critical notifications even if logged out
-- Note: This will be populated when users are created or can be set via UI
-- For now, we'll create a function to set defaults for a user
CREATE OR REPLACE FUNCTION set_default_notification_delivery(p_user_id UUID, p_user_role VARCHAR(50))
RETURNS VOID AS $$
BEGIN
    -- Security alerts - all users
    INSERT INTO system_notification_delivery_methods (user_id, notification_type, delivery_method, priority, is_enabled)
    VALUES (p_user_id, 'security_alert', 'email', 'critical', TRUE)
    ON CONFLICT (user_id, notification_type, delivery_method) DO NOTHING;

    -- Customer escalations - admin and support only
    IF p_user_role IN ('admin', 'support', 'super_admin') THEN
        INSERT INTO system_notification_delivery_methods (user_id, notification_type, delivery_method, priority, is_enabled)
        VALUES (p_user_id, 'customer_escalation', 'email', 'high', TRUE)
        ON CONFLICT (user_id, notification_type, delivery_method) DO NOTHING;
    END IF;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION set_default_notification_delivery IS 'Set default notification delivery methods for a user';

-- =====================================================
-- PART 5: SESSION WARNINGS
-- =====================================================

CREATE TABLE IF NOT EXISTS system_session_warnings (
    warning_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES system_time_tracking_sessions(session_id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    warning_type VARCHAR(50) NOT NULL CHECK (warning_type IN (
        'idle_warning',
        'logout_warning',
        'extension_available'
    )),
    warning_message TEXT NOT NULL,
    time_until_logout_seconds INTEGER,
    extension_available BOOLEAN DEFAULT FALSE,
    extension_duration_seconds INTEGER,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE system_session_warnings IS 'Warnings sent to users before logout';

CREATE INDEX IF NOT EXISTS idx_session_warnings_session ON system_session_warnings(session_id);
CREATE INDEX IF NOT EXISTS idx_session_warnings_user ON system_session_warnings(user_id);
CREATE INDEX IF NOT EXISTS idx_session_warnings_acknowledged ON system_session_warnings(acknowledged) WHERE acknowledged = FALSE;

-- =====================================================
-- PART 6: FUNCTIONS
-- =====================================================

-- Function to check if session should be extended
CREATE OR REPLACE FUNCTION should_extend_session(
    p_session_id UUID,
    p_user_id UUID,
    p_user_role VARCHAR(50)
)
RETURNS TABLE (
    should_extend BOOLEAN,
    extension_trigger VARCHAR(50),
    extension_duration INTEGER,
    reason TEXT
) AS $$
DECLARE
    v_session RECORD;
    v_idle_seconds INTEGER;
    v_extension_rule RECORD;
    v_active_tickets INTEGER;
    v_active_conversations INTEGER;
    v_recent_activity BOOLEAN;
BEGIN
    -- Get session info
    SELECT * INTO v_session
    FROM system_time_tracking_sessions
    WHERE session_id = p_session_id;

    IF NOT FOUND THEN
        RETURN;
    END IF;

    -- Calculate idle time
    v_idle_seconds := EXTRACT(EPOCH FROM (NOW() - v_session.last_activity_at))::INTEGER;

    -- Check for active tickets (don't log out if working on tickets)
    SELECT COUNT(*) INTO v_active_tickets
    FROM support_tickets
    WHERE assigned_to = p_user_id::TEXT
    AND status IN ('in_progress', 'open', 'pending')
    AND updated_at > NOW() - INTERVAL '1 hour';

    IF v_active_tickets > 0 THEN
        SELECT * INTO v_extension_rule
        FROM system_session_extension_rules
        WHERE extension_trigger = 'active_ticket'
        AND is_active = TRUE;

        IF FOUND THEN
            RETURN QUERY SELECT TRUE, 'active_ticket', v_extension_rule.extension_duration_seconds, 
                format('Active ticket(s) in progress (%s)', v_active_tickets);
        END IF;
    END IF;

    -- Check for recent activity (within last 5 minutes)
    IF v_idle_seconds < 300 THEN
        SELECT * INTO v_extension_rule
        FROM system_session_extension_rules
        WHERE extension_trigger = 'recent_activity'
        AND is_active = TRUE;

        IF FOUND THEN
            RETURN QUERY SELECT TRUE, 'recent_activity', v_extension_rule.extension_duration_seconds,
                format('Recent activity detected (%s seconds ago)', v_idle_seconds);
        END IF;
    END IF;

    -- Check for active conversations
    SELECT COUNT(*) INTO v_active_conversations
    FROM support_channel_messages
    WHERE user_id = p_user_id
    AND created_at > NOW() - INTERVAL '30 minutes';

    IF v_active_conversations > 0 THEN
        SELECT * INTO v_extension_rule
        FROM system_session_extension_rules
        WHERE extension_trigger = 'active_conversation'
        AND is_active = TRUE;

        IF FOUND THEN
            RETURN QUERY SELECT TRUE, 'active_conversation', v_extension_rule.extension_duration_seconds,
                format('Active conversation(s) (%s messages)', v_active_conversations);
        END IF;
    END IF;

    -- No extension needed
    RETURN QUERY SELECT FALSE, NULL::VARCHAR, NULL::INTEGER, NULL::TEXT;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION should_extend_session IS 'Check if session should be extended based on active work';

-- Function to extend session
CREATE OR REPLACE FUNCTION extend_session(
    p_session_id UUID,
    p_user_id UUID,
    p_extension_trigger VARCHAR(50),
    p_extension_duration_seconds INTEGER DEFAULT 3600,
    p_reason TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_extension_id UUID;
    v_extended_until TIMESTAMPTZ;
    v_extension_count INTEGER;
    v_max_extensions INTEGER;
BEGIN
    -- Check extension count
    SELECT COUNT(*), MAX(max_extensions) INTO v_extension_count, v_max_extensions
    FROM system_session_extensions se
    JOIN system_session_extension_rules ser ON se.extension_trigger = ser.extension_trigger
    WHERE se.session_id = p_session_id
    AND se.extension_trigger = p_extension_trigger;

    IF v_extension_count >= COALESCE(v_max_extensions, 3) THEN
        RAISE EXCEPTION 'Maximum extensions reached for this trigger';
    END IF;

    -- Calculate extended until time
    v_extended_until := NOW() + (p_extension_duration_seconds || ' seconds')::INTERVAL;

    -- Create extension record
    INSERT INTO system_session_extensions (
        session_id, user_id, extension_trigger, extension_duration_seconds,
        extended_until, reason
    )
    VALUES (
        p_session_id, p_user_id, p_extension_trigger, p_extension_duration_seconds,
        v_extended_until, p_reason
    )
    RETURNING extension_id INTO v_extension_id;

    -- Update session last activity (effectively extends it)
    UPDATE system_time_tracking_sessions
    SET last_activity_at = NOW(),
        updated_at = NOW()
    WHERE session_id = p_session_id;

    RETURN v_extension_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION extend_session IS 'Extend a session based on trigger';

-- Triggers
CREATE TRIGGER update_session_extension_rules_updated_at
    BEFORE UPDATE ON system_session_extension_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

CREATE TRIGGER update_notification_delivery_updated_at
    BEFORE UPDATE ON system_notification_delivery_methods
    FOR EACH ROW
    EXECUTE FUNCTION update_security_updated_at();

