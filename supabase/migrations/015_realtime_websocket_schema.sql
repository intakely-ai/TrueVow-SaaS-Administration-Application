-- =====================================================
-- Real-time Communication Schema
-- Migration: 015_realtime_websocket_schema
-- Created: 2025-01-19
-- =====================================================
-- 
-- PURPOSE: Support WebSocket-based real-time communication
-- - Connection management
-- - Typing indicators
-- - Read receipts
-- - Presence status
-- =====================================================

-- =====================================================
-- SECTION 1: WEBSOCKET CONNECTION MANAGEMENT
-- =====================================================

-- 1.1 WEBSOCKET CONNECTIONS
CREATE TABLE support_websocket_connections (
    connection_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    socket_id VARCHAR(255) NOT NULL,  -- Socket.io socket ID
    room_id VARCHAR(255),  -- Room/channel ID (e.g., 'ticket:uuid', 'channel:uuid')
    connection_type VARCHAR(50) NOT NULL CHECK (connection_type IN (
        'support_ticket', 'team_channel', 'direct_message'
    )),
    ip_address INET,
    user_agent TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    connected_at TIMESTAMPTZ DEFAULT NOW(),
    disconnected_at TIMESTAMPTZ,
    last_heartbeat TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_websocket_connections IS 'Active WebSocket connections for real-time communication';

CREATE INDEX idx_support_websocket_connections_user ON support_websocket_connections(user_id) WHERE is_active = TRUE;
CREATE INDEX idx_support_websocket_connections_room ON support_websocket_connections(room_id) WHERE is_active = TRUE;
CREATE INDEX idx_support_websocket_connections_socket ON support_websocket_connections(socket_id) WHERE is_active = TRUE;

-- 1.2 TYPING INDICATORS
CREATE TABLE support_typing_indicators (
    indicator_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    context_id UUID NOT NULL,  -- ticket_id or channel_id
    context_type VARCHAR(50) NOT NULL CHECK (context_type IN (
        'support_ticket', 'team_channel', 'direct_message'
    )),
    is_typing BOOLEAN DEFAULT TRUE,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '10 seconds'),  -- Auto-expire after 10s
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_typing_indicators IS 'Real-time typing indicators for conversations';

CREATE INDEX idx_support_typing_indicators_context ON support_typing_indicators(context_id, context_type) WHERE is_typing = TRUE;
CREATE INDEX idx_support_typing_indicators_expires ON support_typing_indicators(expires_at) WHERE is_typing = TRUE;

-- Auto-cleanup expired typing indicators
CREATE OR REPLACE FUNCTION cleanup_expired_typing_indicators()
RETURNS void AS $$
BEGIN
    DELETE FROM support_typing_indicators
    WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- 1.3 READ RECEIPTS
CREATE TABLE support_read_receipts (
    receipt_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID NOT NULL,  -- References support_messages or channel_messages
    message_type VARCHAR(50) NOT NULL CHECK (message_type IN (
        'support_message', 'channel_message', 'direct_message'
    )),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    read_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(message_id, user_id)
);

COMMENT ON TABLE support_read_receipts IS 'Read receipts for message tracking';

CREATE INDEX idx_support_read_receipts_message ON support_read_receipts(message_id, message_type);
CREATE INDEX idx_support_read_receipts_user ON support_read_receipts(user_id);

-- 1.4 USER PRESENCE
CREATE TABLE system_user_presence (
    presence_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'online' CHECK (status IN (
        'online', 'away', 'busy', 'offline'
    )),
    status_message TEXT,
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

COMMENT ON TABLE system_user_presence IS 'User online/offline presence status';

CREATE INDEX idx_system_user_presence_status ON system_user_presence(status);
CREATE INDEX idx_system_user_presence_last_seen ON system_user_presence(last_seen_at);

-- =====================================================
-- SECTION 2: TEAM CHAT CHANNELS
-- =====================================================

-- 2.1 TEAM CHANNELS
CREATE TABLE support_team_channels (
    channel_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel_name VARCHAR(255) NOT NULL,
    channel_slug VARCHAR(255) UNIQUE NOT NULL,
    channel_description TEXT,
    channel_type VARCHAR(50) NOT NULL DEFAULT 'public' CHECK (channel_type IN (
        'public',      -- All team members can join
        'private',     -- Invite-only
        'topic',       -- Topic-based discussion
        'customer'      -- Customer-specific channel
    )),
    category VARCHAR(100),  -- 'general', 'support', 'engineering', etc.
    workspace_id UUID,  -- For future multi-workspace support
    created_by UUID NOT NULL REFERENCES system_admin_users(admin_id),
    is_archived BOOLEAN DEFAULT FALSE,
    member_count INTEGER DEFAULT 0,
    message_count INTEGER DEFAULT 0,
    last_message_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    archived_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE support_team_channels IS 'Team chat channels (like Slack channels)';

CREATE INDEX idx_support_team_channels_type ON support_team_channels(channel_type) WHERE is_archived = FALSE AND deleted_at IS NULL;
CREATE INDEX idx_support_team_channels_category ON support_team_channels(category) WHERE is_archived = FALSE AND deleted_at IS NULL;
CREATE INDEX idx_support_team_channels_last_message ON support_team_channels(last_message_at DESC) WHERE is_archived = FALSE AND deleted_at IS NULL;

-- 2.2 CHANNEL MEMBERS
CREATE TABLE support_channel_members (
    member_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel_id UUID NOT NULL REFERENCES support_team_channels(channel_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'member' CHECK (role IN (
        'admin',    -- Channel admin
        'moderator', -- Can moderate messages
        'member'     -- Regular member
    )),
    notification_preferences JSONB DEFAULT '{"mentions": true, "all_messages": false}'::JSONB,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    last_read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(channel_id, user_id)
);

COMMENT ON TABLE support_channel_members IS 'Channel membership and permissions';

CREATE INDEX idx_support_channel_members_channel ON support_channel_members(channel_id);
CREATE INDEX idx_support_channel_members_user ON support_channel_members(user_id);

-- 2.3 CHANNEL MESSAGES
CREATE TABLE support_channel_messages (
    message_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel_id UUID NOT NULL REFERENCES support_team_channels(channel_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    message_text TEXT NOT NULL,
    message_type VARCHAR(50) DEFAULT 'message' CHECK (message_type IN (
        'message', 'file', 'system', 'thread_reply'
    )),
    parent_message_id UUID REFERENCES support_channel_messages(message_id) ON DELETE CASCADE,  -- For threads
    thread_id UUID REFERENCES support_channel_messages(message_id) ON DELETE CASCADE,  -- Thread root
    is_edited BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMPTZ,
    is_pinned BOOLEAN DEFAULT FALSE,
    pinned_by UUID REFERENCES system_admin_users(admin_id),
    pinned_at TIMESTAMPTZ,
    attachments JSONB DEFAULT '[]'::JSONB,
    mentions UUID[],  -- Array of mentioned user IDs
    reactions JSONB DEFAULT '{}'::JSONB,  -- {"👍": ["user1", "user2"], "❤️": ["user3"]}
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE support_channel_messages IS 'Messages in team chat channels';

CREATE INDEX idx_support_channel_messages_channel ON support_channel_messages(channel_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_support_channel_messages_thread ON support_channel_messages(thread_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_support_channel_messages_user ON support_channel_messages(user_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_support_channel_messages_mentions ON support_channel_messages USING GIN(mentions) WHERE deleted_at IS NULL;
CREATE INDEX idx_support_channel_messages_pinned ON support_channel_messages(channel_id) WHERE is_pinned = TRUE AND deleted_at IS NULL;

-- 2.4 CHANNEL FILES
CREATE TABLE support_channel_files (
    file_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel_id UUID NOT NULL REFERENCES support_team_channels(channel_id) ON DELETE CASCADE,
    message_id UUID REFERENCES support_channel_messages(message_id) ON DELETE CASCADE,
    uploaded_by UUID NOT NULL REFERENCES system_admin_users(admin_id),
    file_name VARCHAR(500) NOT NULL,
    file_path TEXT NOT NULL,  -- Supabase Storage path
    file_size BIGINT,
    file_type VARCHAR(100),
    mime_type VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_channel_files IS 'Files shared in team channels';

CREATE INDEX idx_support_channel_files_channel ON support_channel_files(channel_id);
CREATE INDEX idx_support_channel_files_message ON support_channel_files(message_id);

-- =====================================================
-- SECTION 3: HELPER FUNCTIONS
-- =====================================================

-- Function to update channel message count
CREATE OR REPLACE FUNCTION update_channel_message_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.deleted_at IS NULL THEN
        UPDATE support_team_channels
        SET message_count = message_count + 1,
            last_message_at = NEW.created_at
        WHERE channel_id = NEW.channel_id;
    ELSIF TG_OP = 'UPDATE' AND OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
        UPDATE support_team_channels
        SET message_count = GREATEST(0, message_count - 1)
        WHERE channel_id = NEW.channel_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_channel_message_count
    AFTER INSERT OR UPDATE ON support_channel_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_channel_message_count();

-- Function to update channel member count
CREATE OR REPLACE FUNCTION update_channel_member_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE support_team_channels
        SET member_count = member_count + 1
        WHERE channel_id = NEW.channel_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE support_team_channels
        SET member_count = GREATEST(0, member_count - 1)
        WHERE channel_id = OLD.channel_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_channel_member_count
    AFTER INSERT OR DELETE ON support_channel_members
    FOR EACH ROW
    EXECUTE FUNCTION update_channel_member_count();

-- =====================================================
-- SECTION 4: ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE support_websocket_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_typing_indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_read_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_user_presence ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_team_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_channel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_channel_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_channel_files ENABLE ROW LEVEL SECURITY;

-- Policies: System admins can access everything
CREATE POLICY "System admins can manage connections"
    ON support_websocket_connections FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM system_admin_users
            WHERE admin_id = auth.uid()::UUID
        )
    );

CREATE POLICY "System admins can view channels"
    ON support_team_channels FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM system_admin_users
            WHERE admin_id = auth.uid()::UUID
        )
    );

CREATE POLICY "Channel members can view messages"
    ON support_channel_messages FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM support_channel_members
            WHERE channel_id = support_channel_messages.channel_id
            AND user_id = auth.uid()::UUID
        )
    );

-- =====================================================
-- SECTION 5: COMMENTS
-- =====================================================

COMMENT ON TABLE support_websocket_connections IS 'Active WebSocket connections for real-time features';
COMMENT ON TABLE support_typing_indicators IS 'Real-time typing indicators';
COMMENT ON TABLE support_read_receipts IS 'Message read receipts';
COMMENT ON TABLE system_user_presence IS 'User online/offline status';
COMMENT ON TABLE support_team_channels IS 'Team chat channels (Slack-style)';
COMMENT ON TABLE support_channel_members IS 'Channel membership and permissions';
COMMENT ON TABLE support_channel_messages IS 'Messages in team channels with threading and reactions';
COMMENT ON TABLE support_channel_files IS 'Files shared in channels';

