-- ============================================================================
-- Migration: Escalation & SLA Management System
-- Date: 2025-01-20
-- Description: Implements tiered escalation cadence and SLA tracking
-- ============================================================================

-- ============================================================================
-- TABLE: support_sla_policies
-- Purpose: Define SLA policies for different priority levels
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_sla_policies (
    policy_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Policy Definition
    policy_name VARCHAR(255) NOT NULL,
    priority_level VARCHAR(50) NOT NULL CHECK (priority_level IN ('P1', 'P2', 'P3', 'P4')),
    -- P1 = Critical (30 min), P2 = High (2 hours), P3 = Medium (4 hours), P4 = Low (24 hours)
    
    -- Response Time SLAs (in minutes)
    first_response_sla_minutes INTEGER NOT NULL DEFAULT 30,  -- Time to first response
    resolution_sla_hours INTEGER,  -- Time to resolution (optional)
    
    -- Escalation Tiers
    escalation_tiers JSONB NOT NULL,
    -- Structure:
    -- [
    --   {
    --     "tier": 1,
    --     "time_minutes": 30,
    --     "escalate_to": "team",  -- "team", "cs_rep", "senior_manager", "senior_management"
    --     "notification_channels": ["email", "slack"]
    --   },
    --   {
    --     "tier": 2,
    --     "time_minutes": 60,
    --     "escalate_to": "cs_rep",
    --     "notification_channels": ["email", "slack", "sms"]
    --   }
    -- ]
    
    -- Conditions
    applies_to_categories TEXT[],  -- Which categories this applies to
    applies_to_channels TEXT[],  -- Which channels (email, chat, etc.)
    
    -- Business Hours
    business_hours_enabled BOOLEAN DEFAULT TRUE,
    business_hours_start TIME DEFAULT '09:00:00',
    business_hours_end TIME DEFAULT '17:00:00',
    business_days INTEGER[] DEFAULT ARRAY[1,2,3,4,5],  -- 1=Monday, 5=Friday
    timezone VARCHAR(50) DEFAULT 'UTC',
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES system_admin_users(admin_id)
);

CREATE INDEX IF NOT EXISTS idx_sla_policies_tenant ON support_sla_policies(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sla_policies_priority ON support_sla_policies(priority_level);
CREATE INDEX IF NOT EXISTS idx_sla_policies_active ON support_sla_policies(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- TABLE: support_ticket_sla_tracking
-- Purpose: Track SLA status and escalation history for each ticket
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_ticket_sla_tracking (
    tracking_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(ticket_id) ON DELETE CASCADE,
    policy_id UUID REFERENCES support_sla_policies(policy_id) ON DELETE SET NULL,
    
    -- SLA Timestamps
    ticket_created_at TIMESTAMPTZ NOT NULL,
    first_response_due_at TIMESTAMPTZ,  -- When first response is due
    first_response_at TIMESTAMPTZ,  -- When first response was sent
    resolution_due_at TIMESTAMPTZ,  -- When resolution is due
    resolved_at TIMESTAMPTZ,  -- When ticket was resolved
    
    -- Current Status
    current_priority VARCHAR(50) DEFAULT 'P3',  -- Current priority level
    current_escalation_tier INTEGER DEFAULT 0,  -- Current escalation tier (0 = no escalation)
    sla_status VARCHAR(50) DEFAULT 'on_track' CHECK (sla_status IN (
        'on_track',      -- Within SLA
        'at_risk',       -- Approaching deadline
        'breached',      -- SLA breached
        'resolved'       -- Ticket resolved
    )),
    
    -- Escalation History
    escalation_history JSONB DEFAULT '[]',
    -- Structure:
    -- [
    --   {
    --     "tier": 1,
    --     "escalated_at": "2025-01-20T10:00:00Z",
    --     "escalated_to": "team",
    --     "reason": "No response within 30 minutes",
    --     "notified_users": ["user1", "user2"]
    --   }
    -- ]
    
    -- Assignment History
    assignment_history JSONB DEFAULT '[]',
    -- Track who was assigned at each escalation tier
    
    -- Business Hours Calculation
    is_business_hours BOOLEAN DEFAULT TRUE,
    business_hours_adjusted_minutes INTEGER DEFAULT 0,  -- Adjusted time accounting for off-hours
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sla_tracking_ticket ON support_ticket_sla_tracking(ticket_id);
CREATE INDEX IF NOT EXISTS idx_sla_tracking_status ON support_ticket_sla_tracking(sla_status);
CREATE INDEX IF NOT EXISTS idx_sla_tracking_due_at ON support_ticket_sla_tracking(first_response_due_at) WHERE first_response_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sla_tracking_escalation ON support_ticket_sla_tracking(current_escalation_tier) WHERE sla_status != 'resolved';

-- ============================================================================
-- TABLE: support_escalation_rules
-- Purpose: Define escalation rules and routing
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_escalation_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Rule Definition
    rule_name VARCHAR(255) NOT NULL,
    rule_description TEXT,
    
    -- Escalation Tier
    escalation_tier INTEGER NOT NULL,  -- 1, 2, 3, 4, etc.
    
    -- Escalation Target
    escalate_to_type VARCHAR(50) NOT NULL CHECK (escalate_to_type IN (
        'assigned_team',        -- Escalate to assigned team
        'cs_rep_on_duty',      -- Escalate to customer service rep on duty
        'senior_manager',       -- Escalate to senior manager of function
        'senior_management',    -- Escalate to senior management
        'specific_user',        -- Escalate to specific user
        'specific_team'         -- Escalate to specific team
    )),
    
    -- Target Details
    target_user_id UUID REFERENCES system_admin_users(admin_id),
    target_team_id UUID REFERENCES support_teams(team_id),
    target_role VARCHAR(50),  -- e.g., 'customer_success_manager', 'senior_manager'
    
    -- Conditions
    trigger_conditions JSONB DEFAULT '{}',
    -- Example: {
    --   "time_minutes": 30,
    --   "priority": ["P1", "P2"],
    --   "category": ["billing", "technical"],
    --   "business_hours_only": false
    -- }
    
    -- Notifications
    notification_channels TEXT[] DEFAULT ARRAY['email'],
    notification_template TEXT,  -- Custom notification message
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0,  -- Rule evaluation order
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_escalation_rules_tenant ON support_escalation_rules(tenant_id);
CREATE INDEX IF NOT EXISTS idx_escalation_rules_tier ON support_escalation_rules(escalation_tier);
CREATE INDEX IF NOT EXISTS idx_escalation_rules_active ON support_escalation_rules(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- TABLE: support_cs_territory_assignments
-- Purpose: Assign customer success managers to territories/law firms
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_cs_territory_assignments (
    assignment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    
    -- Assignment Details
    cs_manager_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    solutions_engineer_id UUID REFERENCES system_admin_users(admin_id),
    cs_rep_id UUID REFERENCES system_admin_users(admin_id),
    
    -- Territory Definition
    territory_name VARCHAR(255),
    territory_description TEXT,
    region VARCHAR(100),  -- Geographic region if applicable
    
    -- Assignment Rules
    auto_assign_tickets BOOLEAN DEFAULT TRUE,  -- Auto-assign tickets to this team
    assignment_priority INTEGER DEFAULT 0,  -- Priority for auto-assignment
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES system_admin_users(admin_id),
    
    UNIQUE(tenant_id, cs_manager_id)  -- One CS manager per tenant
);

CREATE INDEX IF NOT EXISTS idx_cs_territory_tenant ON support_cs_territory_assignments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_cs_territory_manager ON support_cs_territory_assignments(cs_manager_id);
CREATE INDEX IF NOT EXISTS idx_cs_territory_active ON support_cs_territory_assignments(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- TABLE: support_on_duty_schedule
-- Purpose: Track who is on duty for customer service reps
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_on_duty_schedule (
    schedule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE CASCADE,
    
    -- Schedule Details
    schedule_date DATE NOT NULL,
    shift_start TIME NOT NULL,
    shift_end TIME NOT NULL,
    timezone VARCHAR(50) DEFAULT 'UTC',
    
    -- Status
    is_on_duty BOOLEAN DEFAULT TRUE,
    is_available BOOLEAN DEFAULT TRUE,  -- Available to receive escalations
    
    -- Current Load
    active_tickets_count INTEGER DEFAULT 0,
    max_tickets INTEGER DEFAULT 10,  -- Max tickets before unavailable
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_on_duty_user ON support_on_duty_schedule(user_id);
CREATE INDEX IF NOT EXISTS idx_on_duty_date ON support_on_duty_schedule(schedule_date);
CREATE INDEX IF NOT EXISTS idx_on_duty_available ON support_on_duty_schedule(is_available, schedule_date) WHERE is_available = TRUE;

-- ============================================================================
-- FUNCTION: Calculate business hours adjusted time
-- Purpose: Calculate SLA time accounting for business hours
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_business_hours_adjusted(
    start_time TIMESTAMPTZ,
    target_minutes INTEGER,
    business_start TIME DEFAULT '09:00:00',
    business_end TIME DEFAULT '17:00:00',
    business_days INTEGER[] DEFAULT ARRAY[1,2,3,4,5],
    timezone_name VARCHAR(50) DEFAULT 'UTC'
)
RETURNS TIMESTAMPTZ AS $$
DECLARE
    current_time TIMESTAMPTZ;
    due_time TIMESTAMPTZ;
    minutes_remaining INTEGER;
    current_day_of_week INTEGER;
    is_business_day BOOLEAN;
    is_business_hour BOOLEAN;
    current_time_local TIME;
BEGIN
    current_time := start_time;
    minutes_remaining := target_minutes;
    due_time := start_time;
    
    WHILE minutes_remaining > 0 LOOP
        -- Check if current time is within business hours
        current_day_of_week := EXTRACT(DOW FROM current_time AT TIME ZONE timezone_name)::INTEGER;
        is_business_day := current_day_of_week = ANY(business_days);
        
        current_time_local := (current_time AT TIME ZONE timezone_name)::TIME;
        is_business_hour := current_time_local >= business_start AND current_time_local < business_end;
        
        IF is_business_day AND is_business_hour THEN
            -- Within business hours, count down
            due_time := due_time + (INTERVAL '1 minute' * LEAST(minutes_remaining, 1));
            minutes_remaining := minutes_remaining - 1;
        ELSE
            -- Outside business hours, skip to next business hour
            IF NOT is_business_day THEN
                -- Skip to next Monday
                due_time := due_time + (INTERVAL '1 day' * (8 - current_day_of_week));
                due_time := DATE_TRUNC('day', due_time) + business_start;
            ELSIF current_time_local < business_start THEN
                -- Before business hours, skip to start
                due_time := DATE_TRUNC('day', due_time) + business_start;
            ELSE
                -- After business hours, skip to next day
                due_time := DATE_TRUNC('day', due_time) + INTERVAL '1 day' + business_start;
            END IF;
        END IF;
        
        current_time := due_time;
    END LOOP;
    
    RETURN due_time;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- FUNCTION: Check and escalate tickets
-- Purpose: Check SLA status and escalate if needed (to be called by cron)
-- ============================================================================

CREATE OR REPLACE FUNCTION check_and_escalate_tickets()
RETURNS TABLE (
    ticket_id UUID,
    escalation_tier INTEGER,
    escalate_to_type VARCHAR,
    target_user_id UUID,
    target_team_id UUID
) AS $$
DECLARE
    ticket_record RECORD;
    policy_record RECORD;
    escalation_record RECORD;
    current_tier INTEGER;
    time_elapsed_minutes INTEGER;
    next_tier JSONB;
    due_time TIMESTAMPTZ;
BEGIN
    -- Get all tickets that need escalation check
    FOR ticket_record IN
        SELECT 
            t.ticket_id,
            t.tenant_id,
            t.priority,
            t.status,
            t.created_at,
            t.assigned_to,
            t.assigned_team_id,
            sla.tracking_id,
            sla.current_escalation_tier,
            sla.first_response_due_at,
            sla.first_response_at,
            sla.policy_id
        FROM support_tickets t
        LEFT JOIN support_ticket_sla_tracking sla ON t.ticket_id = sla.ticket_id
        WHERE t.status NOT IN ('resolved', 'closed')
        AND t.deleted_at IS NULL
        AND (sla.first_response_at IS NULL OR sla.sla_status != 'resolved')
    LOOP
        -- Get SLA policy
        SELECT * INTO policy_record
        FROM support_sla_policies
        WHERE tenant_id = ticket_record.tenant_id
        AND priority_level = ticket_record.priority
        AND is_active = TRUE
        LIMIT 1;
        
        IF policy_record IS NULL THEN
            CONTINUE;  -- No policy for this ticket
        END IF;
        
        -- Calculate time elapsed
        IF ticket_record.first_response_at IS NULL THEN
            time_elapsed_minutes := EXTRACT(EPOCH FROM (NOW() - ticket_record.created_at)) / 60;
            due_time := ticket_record.first_response_due_at;
        ELSE
            CONTINUE;  -- Already responded
        END IF;
        
        -- Check escalation tiers
        current_tier := COALESCE(ticket_record.current_escalation_tier, 0);
        
        FOR next_tier IN SELECT * FROM jsonb_array_elements(policy_record.escalation_tiers)
        LOOP
            IF (next_tier->>'tier')::INTEGER > current_tier THEN
                IF time_elapsed_minutes >= (next_tier->>'time_minutes')::INTEGER THEN
                    -- Find escalation rule
                    SELECT * INTO escalation_record
                    FROM support_escalation_rules
                    WHERE tenant_id = ticket_record.tenant_id
                    AND escalation_tier = (next_tier->>'tier')::INTEGER
                    AND is_active = TRUE
                    ORDER BY priority DESC
                    LIMIT 1;
                    
                    IF escalation_record IS NOT NULL THEN
                        -- Return escalation details
                        ticket_id := ticket_record.ticket_id;
                        escalation_tier := (next_tier->>'tier')::INTEGER;
                        escalate_to_type := escalation_record.escalate_to_type;
                        target_user_id := escalation_record.target_user_id;
                        target_team_id := escalation_record.target_team_id;
                        
                        RETURN NEXT;
                    END IF;
                END IF;
            END IF;
        END LOOP;
    END LOOP;
    
    RETURN;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_sla_policies_updated_at
    BEFORE UPDATE ON support_sla_policies
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_sla_tracking_updated_at
    BEFORE UPDATE ON support_ticket_sla_tracking
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_escalation_rules_updated_at
    BEFORE UPDATE ON support_escalation_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_cs_territory_updated_at
    BEFORE UPDATE ON support_cs_territory_assignments
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE support_sla_policies IS 'SLA policies defining response times and escalation tiers';
COMMENT ON TABLE support_ticket_sla_tracking IS 'Tracks SLA status and escalation history for each ticket';
COMMENT ON TABLE support_escalation_rules IS 'Rules for escalating tickets through tiers';
COMMENT ON TABLE support_cs_territory_assignments IS 'Assigns customer success managers to territories/law firms';
COMMENT ON TABLE support_on_duty_schedule IS 'Tracks on-duty schedule for customer service reps';
COMMENT ON FUNCTION calculate_business_hours_adjusted IS 'Calculates SLA time accounting for business hours';
COMMENT ON FUNCTION check_and_escalate_tickets IS 'Checks SLA status and returns tickets needing escalation';

