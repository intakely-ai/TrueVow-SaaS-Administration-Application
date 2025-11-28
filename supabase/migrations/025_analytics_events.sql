-- Migration: Analytics Events Table
-- Date: 2025-01-19
-- Purpose: Store custom analytics events for conversion tracking

CREATE TABLE IF NOT EXISTS analytics_events (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Event details
    event_type VARCHAR(100) NOT NULL, -- 'page_view', 'click', 'scroll', 'form_submit', 'conversion', etc.
    event_name VARCHAR(255) NOT NULL, -- Specific event name
    page_path TEXT, -- URL path where event occurred
    
    -- User tracking
    user_id UUID, -- Optional: link to user if authenticated
    session_id VARCHAR(255), -- Session identifier
    
    -- Event data
    metadata JSONB DEFAULT '{}', -- Flexible metadata storage
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Indexes for common queries
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES core_users(user_id) ON DELETE SET NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_page ON analytics_events(page_path);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user ON analytics_events(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_analytics_events_session ON analytics_events(session_id) WHERE session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_analytics_events_created ON analytics_events(created_at DESC);

-- Comments
COMMENT ON TABLE analytics_events IS 'Custom analytics events for conversion tracking and user behavior analysis';
COMMENT ON COLUMN analytics_events.event_type IS 'Category of event (page_view, click, scroll, form_submit, conversion)';
COMMENT ON COLUMN analytics_events.event_name IS 'Specific name of the event';
COMMENT ON COLUMN analytics_events.metadata IS 'Flexible JSON storage for event-specific data';

