# 📋 All 11 Pending Migrations - Ready to Run

**Instructions:** Copy each SQL block below and run it in Supabase SQL Editor, one at a time, in order.

---

## ✅ Migration 1: Add Tags to Support Tickets

```sql
-- Migration 011: Add Tags to Support Tickets
-- Run this first

-- Add tags column to support_tickets
ALTER TABLE support_tickets
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Create junction table for many-to-many relationship
CREATE TABLE IF NOT EXISTS support_ticket_tags (
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES system_tags(tag_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (ticket_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_support_ticket_tags_ticket ON support_ticket_tags(ticket_id);
CREATE INDEX IF NOT EXISTS idx_support_ticket_tags_tag ON support_ticket_tags(tag_id);

COMMENT ON TABLE support_ticket_tags IS 'Many-to-many relationship between support tickets and tags';
```

---

## ✅ Migration 2: Central Tag System

```sql
-- Migration 012: Central Tag System
-- Run this second

-- Create system tags table
CREATE TABLE IF NOT EXISTS system_tags (
    tag_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tag_name VARCHAR(100) NOT NULL UNIQUE,
    tag_color VARCHAR(7) DEFAULT '#3B82F6',  -- Hex color
    tag_category VARCHAR(50),  -- 'support', 'billing', 'technical', etc.
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE system_tags IS 'Central tag management system for all entities';

CREATE INDEX IF NOT EXISTS idx_system_tags_name ON system_tags(tag_name);
CREATE INDEX IF NOT EXISTS idx_system_tags_category ON system_tags(tag_category) WHERE is_active = TRUE;

-- Create tenant tags table (tenant-specific tags)
CREATE TABLE IF NOT EXISTS tenant_tags (
    tag_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    tag_name VARCHAR(100) NOT NULL,
    tag_color VARCHAR(7) DEFAULT '#3B82F6',
    tag_category VARCHAR(50),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID,
    UNIQUE(tenant_id, tag_name)
);

COMMENT ON TABLE tenant_tags IS 'Tenant-specific tags';

CREATE INDEX IF NOT EXISTS idx_tenant_tags_tenant ON tenant_tags(tenant_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_tenant_tags_name ON tenant_tags(tag_name);
```

---

## ✅ Migration 3: Knowledge Base Schema

```sql
-- Migration 012: Knowledge Base Schema
-- Run this third

-- Enable pgvector extension if not already enabled
CREATE EXTENSION IF NOT EXISTS vector;

-- Knowledge Base Categories
CREATE TABLE IF NOT EXISTS support_kb_categories (
    category_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_name VARCHAR(255) NOT NULL,
    category_slug VARCHAR(255) UNIQUE NOT NULL,
    parent_category_id UUID REFERENCES support_kb_categories(category_id) ON DELETE SET NULL,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_kb_categories IS 'Knowledge base article categories';

-- Knowledge Base Articles
CREATE TABLE IF NOT EXISTS support_kb_articles (
    article_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID REFERENCES support_kb_categories(category_id) ON DELETE SET NULL,
    title VARCHAR(500) NOT NULL,
    slug VARCHAR(500) UNIQUE NOT NULL,
    content TEXT NOT NULL,
    content_html TEXT,  -- Rich text version
    summary TEXT,
    tags TEXT[],
    is_published BOOLEAN DEFAULT FALSE,
    is_featured BOOLEAN DEFAULT FALSE,
    view_count INTEGER DEFAULT 0,
    helpful_count INTEGER DEFAULT 0,
    not_helpful_count INTEGER DEFAULT 0,
    embedding vector(1536),  -- OpenAI ada-002 embedding dimension
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    published_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE support_kb_articles IS 'Knowledge base articles with vector embeddings for semantic search';

CREATE INDEX IF NOT EXISTS idx_support_kb_articles_category ON support_kb_articles(category_id) WHERE is_published = TRUE;
CREATE INDEX IF NOT EXISTS idx_support_kb_articles_slug ON support_kb_articles(slug);
CREATE INDEX IF NOT EXISTS idx_support_kb_articles_published ON support_kb_articles(is_published, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_kb_articles_embedding ON support_kb_articles USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Article Feedback
CREATE TABLE IF NOT EXISTS support_kb_article_feedback (
    feedback_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    article_id UUID NOT NULL REFERENCES support_kb_articles(article_id) ON DELETE CASCADE,
    user_id UUID,  -- Can be NULL for anonymous feedback
    is_helpful BOOLEAN NOT NULL,
    feedback_text TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_kb_article_feedback IS 'User feedback on knowledge base articles';

-- AI Responses
CREATE TABLE IF NOT EXISTS support_ai_responses (
    response_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    query_text TEXT NOT NULL,
    response_text TEXT NOT NULL,
    confidence_score DECIMAL(3,2),  -- 0.00 to 1.00
    model_used VARCHAR(50),  -- 'gpt-4', 'claude-3', etc.
    kb_articles_used UUID[],  -- Array of article IDs used
    tokens_used INTEGER,
    response_time_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_ai_responses IS 'AI-generated responses for support tickets';

CREATE INDEX IF NOT EXISTS idx_support_ai_responses_ticket ON support_ai_responses(ticket_id);
CREATE INDEX IF NOT EXISTS idx_support_ai_responses_created ON support_ai_responses(created_at DESC);

-- AI Configuration
CREATE TABLE IF NOT EXISTS support_ai_config (
    config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    module_name VARCHAR(50) NOT NULL,  -- 'support', 'sales', 'intake'
    llm_provider VARCHAR(50) NOT NULL,  -- 'openai', 'anthropic', 'kimi'
    model_name VARCHAR(100) NOT NULL,  -- 'gpt-4', 'claude-3-opus', 'kimi-k2'
    api_key_encrypted TEXT,  -- Encrypted API key
    temperature DECIMAL(3,2) DEFAULT 0.7,
    max_tokens INTEGER DEFAULT 2000,
    system_prompt TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(tenant_id, module_name)
);

COMMENT ON TABLE support_ai_config IS 'LLM configuration per tenant and module';
```

---

## ✅ Migration 4: KB Vector Search Function

```sql
-- Migration 013: KB Vector Search Function
-- Run this fourth

-- Function for semantic search in knowledge base
CREATE OR REPLACE FUNCTION match_kb_articles(
    query_embedding vector(1536),
    match_threshold float DEFAULT 0.7,
    match_count int DEFAULT 5
)
RETURNS TABLE (
    article_id UUID,
    title VARCHAR,
    content TEXT,
    similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        support_kb_articles.article_id,
        support_kb_articles.title,
        support_kb_articles.content,
        1 - (support_kb_articles.embedding <=> query_embedding) as similarity
    FROM support_kb_articles
    WHERE 
        support_kb_articles.is_published = TRUE
        AND support_kb_articles.embedding IS NOT NULL
        AND 1 - (support_kb_articles.embedding <=> query_embedding) > match_threshold
    ORDER BY support_kb_articles.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

COMMENT ON FUNCTION match_kb_articles IS 'Semantic search function for knowledge base articles using vector similarity';
```

---

## ✅ Migration 5: CRM Timesheet Tables

```sql
-- Migration 013: CRM Timesheet Tables
-- Run this fifth

-- Timesheet Entries
CREATE TABLE IF NOT EXISTS timesheet_entries (
    entry_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    user_id UUID NOT NULL,  -- References tenant_users or system_admin_users
    client_id UUID,  -- References tenant contacts/clients
    matter_id UUID,  -- References tenant matters/cases
    session_id UUID,  -- References intake sessions
    entry_date DATE NOT NULL,
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    duration_minutes INTEGER,
    activity_description TEXT NOT NULL,
    is_billable BOOLEAN DEFAULT TRUE,
    billing_rate DECIMAL(10,2),
    billing_amount DECIMAL(10,2),
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'billed', 'paid')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE timesheet_entries IS 'Time tracking entries for billable and non-billable work';

CREATE INDEX IF NOT EXISTS idx_timesheet_entries_tenant ON timesheet_entries(tenant_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_user ON timesheet_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_date ON timesheet_entries(entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_billable ON timesheet_entries(is_billable, status) WHERE is_billable = TRUE;
```

---

## ✅ Migration 6: CRM Sync Logs

```sql
-- Migration 014: CRM Sync Logs
-- Run this sixth

-- CRM Sync Logs
CREATE TABLE IF NOT EXISTS integration_crm_sync_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    crm_provider VARCHAR(50) NOT NULL,  -- 'clio', 'mycase', 'casepeer', etc.
    sync_type VARCHAR(50) NOT NULL,  -- 'lead', 'booking', 'contact', 'matter'
    entity_id UUID NOT NULL,  -- ID of the synced entity (lead_id, booking_id, etc.)
    entity_type VARCHAR(50) NOT NULL,
    crm_record_id VARCHAR(255),  -- External CRM record ID
    sync_status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('pending', 'success', 'failed', 'retry')),
    sync_direction VARCHAR(50) NOT NULL CHECK (sync_direction IN ('to_crm', 'from_crm', 'bidirectional')),
    request_payload JSONB,
    response_payload JSONB,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    synced_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE integration_crm_sync_logs IS 'Logs for CRM synchronization operations';

CREATE INDEX IF NOT EXISTS idx_crm_sync_logs_tenant ON integration_crm_sync_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_crm_sync_logs_provider ON integration_crm_sync_logs(crm_provider);
CREATE INDEX IF NOT EXISTS idx_crm_sync_logs_status ON integration_crm_sync_logs(sync_status);
CREATE INDEX IF NOT EXISTS idx_crm_sync_logs_entity ON integration_crm_sync_logs(entity_id, entity_type);
CREATE INDEX IF NOT EXISTS idx_crm_sync_logs_created ON integration_crm_sync_logs(created_at DESC);
```

---

## ✅ Migration 7: Multi-LLM Module Config

```sql
-- Migration 014: Multi-LLM Module Config
-- Run this seventh

-- This migration extends support_ai_config (already created in Migration 3)
-- Add llm_config JSONB column for per-module configuration
ALTER TABLE support_ai_config
ADD COLUMN IF NOT EXISTS llm_config JSONB DEFAULT '{}'::JSONB;

COMMENT ON COLUMN support_ai_config.llm_config IS 'Module-specific LLM configuration (can override tenant-level settings)';

-- Escalation Rules
CREATE TABLE IF NOT EXISTS support_escalation_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    rule_name VARCHAR(255) NOT NULL,
    trigger_conditions JSONB NOT NULL,  -- {"priority": "high", "channel": "phone", "tags": ["urgent"]}
    escalation_action VARCHAR(50) NOT NULL CHECK (escalation_action IN ('assign_team', 'assign_user', 'notify', 'create_task')),
    target_team_id UUID,  -- References support_teams if exists
    target_user_id UUID,  -- References system_admin_users
    notification_channels TEXT[],  -- ['email', 'sms', 'slack']
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0,  -- Lower number = higher priority
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_escalation_rules IS 'Rules for automatically escalating support tickets';

CREATE INDEX IF NOT EXISTS idx_support_escalation_rules_tenant ON support_escalation_rules(tenant_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_support_escalation_rules_priority ON support_escalation_rules(priority) WHERE is_active = TRUE;

-- Escalation History
CREATE TABLE IF NOT EXISTS support_escalation_history (
    history_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    rule_id UUID REFERENCES support_escalation_rules(rule_id) ON DELETE SET NULL,
    escalated_from_user_id UUID,
    escalated_to_user_id UUID,
    escalated_to_team_id UUID,
    escalation_reason TEXT,
    escalated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE support_escalation_history IS 'History of ticket escalations';

CREATE INDEX IF NOT EXISTS idx_support_escalation_history_ticket ON support_escalation_history(ticket_id);
CREATE INDEX IF NOT EXISTS idx_support_escalation_history_created ON support_escalation_history(escalated_at DESC);

-- Conversation Participants (on-the-fly addition)
CREATE TABLE IF NOT EXISTS support_conversation_participants (
    participant_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    added_by UUID REFERENCES system_admin_users(admin_id),
    added_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    UNIQUE(ticket_id, user_id)
);

COMMENT ON TABLE support_conversation_participants IS 'Team members added to support conversations on-the-fly';

CREATE INDEX IF NOT EXISTS idx_support_conversation_participants_ticket ON support_conversation_participants(ticket_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_support_conversation_participants_user ON support_conversation_participants(user_id) WHERE is_active = TRUE;
```

---

## ✅ Migration 8: Calendar Tables

```sql
-- Migration 015: Calendar Tables
-- Run this eighth

-- Calendar Connections
CREATE TABLE IF NOT EXISTS tenant_calendar_connections (
    connection_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    calendar_provider VARCHAR(50) NOT NULL CHECK (calendar_provider IN ('google', 'outlook', 'apple', 'caldav')),
    calendar_name VARCHAR(255) NOT NULL,
    calendar_email VARCHAR(255),
    access_token_encrypted TEXT,  -- Encrypted OAuth token
    refresh_token_encrypted TEXT,  -- Encrypted refresh token
    calendar_id VARCHAR(255),  -- External calendar ID
    is_primary BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    last_synced_at TIMESTAMPTZ,
    sync_frequency_minutes INTEGER DEFAULT 15,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE tenant_calendar_connections IS 'Calendar provider connections for tenants';

CREATE INDEX IF NOT EXISTS idx_tenant_calendar_connections_tenant ON tenant_calendar_connections(tenant_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_tenant_calendar_connections_provider ON tenant_calendar_connections(calendar_provider);

-- Calendar Assignments (which staff members use which calendars)
CREATE TABLE IF NOT EXISTS tenant_calendar_assignments (
    assignment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    connection_id UUID NOT NULL REFERENCES tenant_calendar_connections(connection_id) ON DELETE CASCADE,
    user_id UUID NOT NULL,  -- References tenant_users or system_admin_users
    user_type VARCHAR(50) NOT NULL CHECK (user_type IN ('tenant_user', 'admin_user')),
    role VARCHAR(50) DEFAULT 'viewer' CHECK (role IN ('owner', 'editor', 'viewer')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(connection_id, user_id, user_type)
);

COMMENT ON TABLE tenant_calendar_assignments IS 'Assignments of calendar connections to users';

CREATE INDEX IF NOT EXISTS idx_tenant_calendar_assignments_tenant ON tenant_calendar_assignments(tenant_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_tenant_calendar_assignments_connection ON tenant_calendar_assignments(connection_id);
CREATE INDEX IF NOT EXISTS idx_tenant_calendar_assignments_user ON tenant_calendar_assignments(user_id, user_type);
```

---

## ✅ Migration 9: Real-time WebSocket Schema (MOST IMPORTANT)

```sql
-- Migration 015: Real-time WebSocket Schema
-- Run this ninth
-- THIS IS THE ONE WITH ALL THE WEBSOCKET AND TEAM CHAT TABLES!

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

-- Enable RLS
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
```

---

## ✅ Migration 10: Create Leads Table

```sql
-- Migration 016: Create Leads Table
-- Run this tenth

CREATE TABLE IF NOT EXISTS leads (
    lead_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
    -- Lead Information
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    company_name VARCHAR(255),
    
    -- Lead Source
    source VARCHAR(100),  -- 'website', 'referral', 'ad', etc.
    source_detail TEXT,  -- Specific campaign, ad, etc.
    landing_page_url TEXT,
    utm_source VARCHAR(100),
    utm_medium VARCHAR(100),
    utm_campaign VARCHAR(100),
    
    -- Lead Status
    status VARCHAR(50) DEFAULT 'new' CHECK (status IN (
        'new', 'contacted', 'qualified', 'converted', 'lost', 'nurturing'
    )),
    lead_score INTEGER DEFAULT 0,
    
    -- Notes
    notes TEXT,
    tags TEXT[],
    
    -- Conversion
    converted_to_tenant_id UUID REFERENCES tenant_accounts(tenant_id),
    converted_at TIMESTAMPTZ,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID,
    deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE leads IS 'Marketing leads and prospect tracking';

CREATE INDEX IF NOT EXISTS idx_leads_tenant ON leads(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_leads_source ON leads(source) WHERE deleted_at IS NULL;
```

---

## ✅ Migration 11: Tenant Notifications Table

```sql
-- Migration 017: Create Tenant Notifications Table
-- Run this eleventh (last one!)

CREATE TABLE IF NOT EXISTS tenant_notifications (
    notification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenant_accounts(tenant_id) ON DELETE CASCADE,
    
    -- Notification Details
    notification_type VARCHAR(50) NOT NULL CHECK (notification_type IN (
        'billing', 'usage', 'system', 'feature', 'security', 'support'
    )),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    
    -- Status
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    
    -- Action
    action_url TEXT,  -- Link to relevant page
    action_label VARCHAR(100),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ
);

COMMENT ON TABLE tenant_notifications IS 'In-app notifications for tenants';

CREATE INDEX IF NOT EXISTS idx_tenant_notifications_tenant ON tenant_notifications(tenant_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tenant_notifications_type ON tenant_notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_tenant_notifications_unread ON tenant_notifications(tenant_id, is_read) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_tenant_notifications_expires ON tenant_notifications(expires_at) WHERE expires_at IS NOT NULL;
```

---

## ✅ **Execution Instructions**

1. **Open Supabase Dashboard:**
   - Go to: https://supabase.com/dashboard
   - Select: **TrueVow-Saas-Admin**

2. **Open SQL Editor:**
   - Click **SQL Editor** in left sidebar
   - Click **New Query**

3. **Run Each Migration:**
   - Copy the SQL block for Migration 1
   - Paste into SQL Editor
   - Click **Run** (or Ctrl+Enter)
   - Wait for "Success" message
   - Repeat for Migrations 2-11 in order

4. **Verify:**
   - Go to **Table Editor**
   - Check that all new tables appear

---

**Status:** ✅ All 11 migrations ready to run!

