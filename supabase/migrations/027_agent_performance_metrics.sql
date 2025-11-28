-- Migration: Agent Performance Metrics
-- Date: 2025-01-19
-- Purpose: Track agent performance metrics for team performance dashboard

CREATE TABLE IF NOT EXISTS support_agent_performance_metrics (
    metric_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Agent & Period
    user_id UUID NOT NULL REFERENCES core_users(user_id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    period_type VARCHAR(20) NOT NULL, -- 'daily', 'weekly', 'monthly'
    
    -- Ticket Metrics
    tickets_assigned INT DEFAULT 0,
    tickets_resolved INT DEFAULT 0,
    tickets_closed INT DEFAULT 0,
    tickets_escalated INT DEFAULT 0,
    
    -- Response Time Metrics (in minutes)
    avg_first_response_time DECIMAL(10, 2), -- Average time to first response
    avg_resolution_time DECIMAL(10, 2), -- Average time to resolution
    fastest_response_time DECIMAL(10, 2),
    slowest_response_time DECIMAL(10, 2),
    
    -- Quality Metrics
    csat_score DECIMAL(5, 2), -- Average CSAT rating (1-5)
    csat_count INT DEFAULT 0, -- Number of CSAT responses
    nps_score INT, -- Net Promoter Score (-100 to 100)
    
    -- SLA Metrics
    sla_met_count INT DEFAULT 0, -- Tickets where SLA was met
    sla_breached_count INT DEFAULT 0, -- Tickets where SLA was breached
    sla_met_percentage DECIMAL(5, 2), -- Percentage of tickets meeting SLA
    
    -- Activity Metrics
    messages_sent INT DEFAULT 0,
    internal_notes_added INT DEFAULT 0,
    tickets_reopened INT DEFAULT 0,
    
    -- Time Metrics
    total_time_logged DECIMAL(10, 2), -- Total hours logged on tickets
    avg_time_per_ticket DECIMAL(10, 2), -- Average hours per ticket
    
    -- Timestamps
    calculated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT unique_agent_period UNIQUE (user_id, period_start, period_end, period_type)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_agent_perf_user ON support_agent_performance_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_perf_period ON support_agent_performance_metrics(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_agent_perf_type ON support_agent_performance_metrics(period_type);

-- View for current period metrics (last 30 days)
CREATE OR REPLACE VIEW v_agent_performance_current AS
SELECT 
    m.*,
    u.full_name,
    u.email,
    u.role,
    ROW_NUMBER() OVER (PARTITION BY m.user_id ORDER BY m.period_end DESC) as period_rank
FROM support_agent_performance_metrics m
JOIN core_users u ON m.user_id = u.user_id
WHERE m.period_end >= CURRENT_DATE - INTERVAL '30 days'
ORDER BY m.period_end DESC, m.tickets_resolved DESC;

-- View for top performers
CREATE OR REPLACE VIEW v_agent_performance_top AS
SELECT 
    user_id,
    full_name,
    email,
    SUM(tickets_resolved) as total_resolved,
    AVG(csat_score) as avg_csat,
    AVG(sla_met_percentage) as avg_sla_met,
    AVG(avg_resolution_time) as avg_resolution_time
FROM v_agent_performance_current
WHERE period_rank = 1
GROUP BY user_id, full_name, email
ORDER BY total_resolved DESC, avg_csat DESC
LIMIT 10;

-- Function to calculate agent metrics for a period
CREATE OR REPLACE FUNCTION calculate_agent_performance(
    p_user_id UUID,
    p_period_start DATE,
    p_period_end DATE,
    p_period_type VARCHAR(20)
)
RETURNS UUID AS $$
DECLARE
    v_metric_id UUID;
    v_tickets_assigned INT;
    v_tickets_resolved INT;
    v_tickets_closed INT;
    v_avg_first_response DECIMAL(10, 2);
    v_avg_resolution DECIMAL(10, 2);
    v_csat_score DECIMAL(5, 2);
    v_sla_met_count INT;
    v_sla_breached_count INT;
BEGIN
    -- Get ticket counts
    SELECT 
        COUNT(*) FILTER (WHERE assigned_to = p_user_id),
        COUNT(*) FILTER (WHERE assigned_to = p_user_id AND status = 'resolved'),
        COUNT(*) FILTER (WHERE assigned_to = p_user_id AND status = 'closed')
    INTO v_tickets_assigned, v_tickets_resolved, v_tickets_closed
    FROM support_tickets
    WHERE assigned_to = p_user_id
        AND created_at >= p_period_start
        AND created_at <= p_period_end
        AND deleted_at IS NULL;
    
    -- Get average response times (simplified - would need first_response_at tracking)
    SELECT 
        AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 60)
    INTO v_avg_resolution
    FROM support_tickets
    WHERE assigned_to = p_user_id
        AND resolved_at IS NOT NULL
        AND created_at >= p_period_start
        AND created_at <= p_period_end
        AND deleted_at IS NULL;
    
    -- Get CSAT score
    SELECT AVG(rating)
    INTO v_csat_score
    FROM support_csat_responses csr
    JOIN support_tickets t ON csr.ticket_id = t.ticket_id
    WHERE t.assigned_to = p_user_id
        AND csr.survey_completed_at >= p_period_start
        AND csr.survey_completed_at <= p_period_end;
    
    -- Get SLA metrics
    SELECT 
        COUNT(*) FILTER (WHERE sla_status = 'met'),
        COUNT(*) FILTER (WHERE sla_status = 'breached')
    INTO v_sla_met_count, v_sla_breached_count
    FROM support_ticket_sla_tracking
    WHERE ticket_id IN (
        SELECT ticket_id FROM support_tickets
        WHERE assigned_to = p_user_id
            AND created_at >= p_period_start
            AND created_at <= p_period_end
    );
    
    -- Insert or update metrics
    INSERT INTO support_agent_performance_metrics (
        user_id,
        period_start,
        period_end,
        period_type,
        tickets_assigned,
        tickets_resolved,
        tickets_closed,
        avg_resolution_time,
        csat_score,
        sla_met_count,
        sla_breached_count,
        sla_met_percentage
    ) VALUES (
        p_user_id,
        p_period_start,
        p_period_end,
        p_period_type,
        v_tickets_assigned,
        v_tickets_resolved,
        v_tickets_closed,
        v_avg_resolution,
        v_csat_score,
        v_sla_met_count,
        v_sla_breached_count,
        CASE 
            WHEN (v_sla_met_count + v_sla_breached_count) > 0 
            THEN (v_sla_met_count::DECIMAL / (v_sla_met_count + v_sla_breached_count)) * 100
            ELSE 0
        END
    )
    ON CONFLICT (user_id, period_start, period_end, period_type)
    DO UPDATE SET
        tickets_assigned = EXCLUDED.tickets_assigned,
        tickets_resolved = EXCLUDED.tickets_resolved,
        tickets_closed = EXCLUDED.tickets_closed,
        avg_resolution_time = EXCLUDED.avg_resolution_time,
        csat_score = EXCLUDED.csat_score,
        sla_met_count = EXCLUDED.sla_met_count,
        sla_breached_count = EXCLUDED.sla_breached_count,
        sla_met_percentage = EXCLUDED.sla_met_percentage,
        updated_at = NOW()
    RETURNING metric_id INTO v_metric_id;
    
    RETURN v_metric_id;
END;
$$ LANGUAGE plpgsql;

-- Comments
COMMENT ON TABLE support_agent_performance_metrics IS 'Agent performance metrics for team performance dashboard';
COMMENT ON FUNCTION calculate_agent_performance IS 'Calculate and store agent performance metrics for a given period';

