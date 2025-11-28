-- Migration: Add tags column to support_tickets table
-- Date: 2025-01-19
-- Purpose: Enable tagging system for support tickets (like Front)

-- Add tags column (JSONB array of tag IDs)
ALTER TABLE support_tickets
ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]'::jsonb;

-- Create index for tag queries
CREATE INDEX IF NOT EXISTS idx_support_tickets_tags ON support_tickets USING GIN (tags);

-- Add channel column if it doesn't exist
ALTER TABLE support_tickets
ADD COLUMN IF NOT EXISTS channel VARCHAR(50) DEFAULT 'email';

-- Create index for channel queries
CREATE INDEX IF NOT EXISTS idx_support_tickets_channel ON support_tickets(channel) WHERE deleted_at IS NULL;

-- Comment
COMMENT ON COLUMN support_tickets.tags IS 'Array of tag IDs for quick categorization (like Front)';
COMMENT ON COLUMN support_tickets.channel IS 'Communication channel: email, sms, call, chat, facebook, form';

