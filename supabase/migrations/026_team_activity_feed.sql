-- Migration: Team Activity Feed
-- Date: 2025-01-19
-- Purpose: Track team activity timeline for shared inbox

CREATE TABLE IF NOT EXISTS support_team_activity_feed (
    activity_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Activity details
    activity_type VARCHAR(100) NOT NULL, -- 'ticket_created', 'ticket_assigned', 'ticket_resolved', 'message_sent', 'status_changed', 'note_added', 'sla_breached', etc.
    activity_description TEXT NOT NULL,
    
    -- Related entities
    ticket_id UUID REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    user_id UUID REFERENCES core_users(user_id) ON DELETE SET NULL,
    related_entity_type VARCHAR(50), -- 'ticket', 'message', 'note', 'sla', etc.
    related_entity_id UUID,
    
    -- Activity metadata
    metadata JSONB DEFAULT '{}', -- Flexible storage for activity-specific data
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Indexes for performance
    CONSTRAINT fk_ticket FOREIGN KEY (ticket_id) REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES core_users(user_id) ON DELETE SET NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_activity_feed_type ON support_team_activity_feed(activity_type);
CREATE INDEX IF NOT EXISTS idx_activity_feed_ticket ON support_team_activity_feed(ticket_id) WHERE ticket_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_activity_feed_user ON support_team_activity_feed(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_activity_feed_created ON support_team_activity_feed(created_at DESC);

-- Function to automatically log ticket activities
CREATE OR REPLACE FUNCTION log_ticket_activity()
RETURNS TRIGGER AS $$
BEGIN
    -- Log ticket creation
    IF TG_OP = 'INSERT' THEN
        INSERT INTO support_team_activity_feed (
            activity_type,
            activity_description,
            ticket_id,
            user_id,
            related_entity_type,
            related_entity_id,
            metadata
        ) VALUES (
            'ticket_created',
            'Ticket #' || NEW.ticket_id || ' created',
            NEW.ticket_id,
            NEW.created_by,
            'ticket',
            NEW.ticket_id,
            jsonb_build_object(
                'status', NEW.status,
                'priority', NEW.priority,
                'channel', NEW.channel
            )
        );
        RETURN NEW;
    END IF;
    
    -- Log status changes
    IF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            INSERT INTO support_team_activity_feed (
                activity_type,
                activity_description,
                ticket_id,
                user_id,
                related_entity_type,
                related_entity_id,
                metadata
            ) VALUES (
                'status_changed',
                'Ticket #' || NEW.ticket_id || ' status changed from ' || OLD.status || ' to ' || NEW.status,
                NEW.ticket_id,
                NEW.updated_by,
                'ticket',
                NEW.ticket_id,
                jsonb_build_object(
                    'old_status', OLD.status,
                    'new_status', NEW.status
                )
            );
        END IF;
        
        -- Log assignment changes
        IF OLD.assigned_to IS DISTINCT FROM NEW.assigned_to THEN
            INSERT INTO support_team_activity_feed (
                activity_type,
                activity_description,
                ticket_id,
                user_id,
                related_entity_type,
                related_entity_id,
                metadata
            ) VALUES (
                'ticket_assigned',
                'Ticket #' || NEW.ticket_id || ' assigned to ' || COALESCE(NEW.assigned_to::text, 'unassigned'),
                NEW.ticket_id,
                NEW.updated_by,
                'ticket',
                NEW.ticket_id,
                jsonb_build_object(
                    'old_assignee', OLD.assigned_to,
                    'new_assignee', NEW.assigned_to
                )
            );
        END IF;
        
        RETURN NEW;
    END IF;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger for ticket activities
DROP TRIGGER IF EXISTS trigger_log_ticket_activity ON support_tickets;
CREATE TRIGGER trigger_log_ticket_activity
    AFTER INSERT OR UPDATE ON support_tickets
    FOR EACH ROW
    EXECUTE FUNCTION log_ticket_activity();

-- Function to log message activities
CREATE OR REPLACE FUNCTION log_message_activity()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO support_team_activity_feed (
            activity_type,
            activity_description,
            ticket_id,
            user_id,
            related_entity_type,
            related_entity_id,
            metadata
        ) VALUES (
            'message_sent',
            'Message sent on ticket #' || NEW.ticket_id,
            NEW.ticket_id,
            NEW.created_by,
            'message',
            NEW.message_id,
            jsonb_build_object(
                'is_internal', NEW.is_internal,
                'message_type', NEW.message_type
            )
        );
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger for message activities
DROP TRIGGER IF EXISTS trigger_log_message_activity ON support_messages;
CREATE TRIGGER trigger_log_message_activity
    AFTER INSERT ON support_messages
    FOR EACH ROW
    EXECUTE FUNCTION log_message_activity();

-- Comments
COMMENT ON TABLE support_team_activity_feed IS 'Team activity timeline for shared inbox - tracks all team actions';
COMMENT ON COLUMN support_team_activity_feed.activity_type IS 'Type of activity (ticket_created, ticket_assigned, message_sent, status_changed, etc.)';
COMMENT ON COLUMN support_team_activity_feed.metadata IS 'Flexible JSON storage for activity-specific data';

