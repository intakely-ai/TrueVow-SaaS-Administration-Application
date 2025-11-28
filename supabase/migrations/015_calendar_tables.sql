-- =====================================================
-- Calendar Integration Tables
-- =====================================================
-- Date: 2025-01-19
-- Purpose: Support calendar connections and appointments

-- Calendar Connections (Google Calendar, Office365, etc.)
CREATE TABLE IF NOT EXISTS tenant_calendar_connections (
    connection_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Calendar Provider
    provider VARCHAR(50) NOT NULL CHECK (provider IN (
        'google_calendar', 'office365', 'outlook', 'apple_ical', 'caldav', 'other'
    )),
    calendar_id VARCHAR(255) NOT NULL, -- External calendar ID
    calendar_name VARCHAR(255), -- Display name
    
    -- Sync Configuration
    sync_enabled BOOLEAN DEFAULT TRUE,
    sync_direction VARCHAR(20) DEFAULT 'bidirectional' CHECK (sync_direction IN (
        'bidirectional', 'saas_to_calendar', 'calendar_to_saas', 'none'
    )),
    sync_frequency_minutes INTEGER DEFAULT 15, -- How often to sync
    
    -- Credentials (encrypted)
    credentials JSONB, -- Encrypted OAuth tokens or API keys
    refresh_token_encrypted TEXT, -- For OAuth refresh
    
    -- Status
    last_sync_at TIMESTAMPTZ,
    sync_status VARCHAR(50) DEFAULT 'idle' CHECK (sync_status IN (
        'idle', 'syncing', 'success', 'failed', 'paused'
    )),
    sync_error TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE tenant_calendar_connections IS 'Calendar provider connections (Google Calendar, Office365, etc.)';

CREATE INDEX idx_calendar_connections_tenant ON tenant_calendar_connections(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_calendar_connections_provider ON tenant_calendar_connections(provider) WHERE deleted_at IS NULL;
CREATE INDEX idx_calendar_connections_sync_enabled ON tenant_calendar_connections(tenant_id, sync_enabled) WHERE sync_enabled = TRUE AND deleted_at IS NULL;

-- Calendar Assignments (Link users to calendars)
CREATE TABLE IF NOT EXISTS tenant_calendar_assignments (
    assignment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES core_users(user_id) ON DELETE CASCADE,
    calendar_connection_id UUID NOT NULL REFERENCES tenant_calendar_connections(connection_id) ON DELETE CASCADE,
    
    -- Assignment Details
    is_primary BOOLEAN DEFAULT FALSE, -- Primary calendar for this user
    sync_enabled BOOLEAN DEFAULT TRUE,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE tenant_calendar_assignments IS 'Assign calendar connections to users/staff';

CREATE INDEX idx_calendar_assignments_tenant ON tenant_calendar_assignments(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_calendar_assignments_user ON tenant_calendar_assignments(user_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_calendar_assignments_connection ON tenant_calendar_assignments(calendar_connection_id) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX idx_calendar_assignments_unique ON tenant_calendar_assignments(tenant_id, user_id, calendar_connection_id) WHERE deleted_at IS NULL;

-- Appointments (Centralized appointment tracking)
CREATE TABLE IF NOT EXISTS appointments (
    appointment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Appointment Details
    title VARCHAR(255) NOT NULL,
    description TEXT,
    event_type VARCHAR(50) CHECK (event_type IN (
        'initial_consultation', 'follow_up', 'deposition', 'court_hearing', 'meeting', 'other'
    )),
    
    -- Scheduling
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    timezone VARCHAR(50) DEFAULT 'UTC',
    all_day BOOLEAN DEFAULT FALSE,
    
    -- Participants
    client_id UUID REFERENCES core_contacts(contact_id), -- Client/contact
    client_name VARCHAR(255), -- Denormalized for quick access
    client_email VARCHAR(255),
    attorney_id UUID REFERENCES core_users(user_id), -- Assigned attorney/staff
    attorney_name VARCHAR(255), -- Denormalized
    attendees JSONB, -- Array of attendee objects
    
    -- Location
    location_type VARCHAR(50) CHECK (location_type IN ('office', 'virtual', 'court', 'other')),
    location VARCHAR(255), -- Physical location or meeting link
    meeting_url TEXT, -- Zoom, Teams, etc.
    
    -- Status
    status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN (
        'scheduled', 'confirmed', 'pending', 'completed', 'cancelled', 'no_show'
    )),
    
    -- Reminders
    reminder_minutes INTEGER[], -- Array of minutes before (e.g., [60, 15])
    reminder_sent BOOLEAN DEFAULT FALSE,
    
    -- External Calendar Sync
    external_calendar_id VARCHAR(255), -- ID in external calendar
    external_event_id VARCHAR(255), -- Event ID in external calendar
    calendar_provider VARCHAR(50), -- 'google_calendar', 'office365', etc.
    sync_status VARCHAR(50) DEFAULT 'pending' CHECK (sync_status IN (
        'pending', 'synced', 'failed', 'conflict'
    )),
    
    -- Notes
    notes TEXT,
    internal_notes TEXT, -- Staff-only notes
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE appointments IS 'Centralized appointment tracking across all tenants';

CREATE INDEX idx_appointments_tenant ON appointments(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_attorney ON appointments(attorney_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_client ON appointments(client_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_start_time ON appointments(start_time) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_status ON appointments(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_date_range ON appointments(tenant_id, start_time, end_time) WHERE deleted_at IS NULL;


