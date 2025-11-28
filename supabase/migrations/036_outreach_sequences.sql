-- =====================================================
-- Outreach Sequences for Phase 3C
-- Migration: 036_outreach_sequences
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Outreach sequence automation tables

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- OUTREACH SEQUENCES
-- =====================================================

CREATE TABLE IF NOT EXISTS sales_outreach_sequences (
    sequence_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Sequence Details
    sequence_name VARCHAR(255) NOT NULL,
    sequence_type VARCHAR(50) NOT NULL CHECK (sequence_type IN (
        'cold_outreach', 'warm_outreach', 'follow_up', 'nurture', 're_engagement'
    )),
    
    -- Sequence Steps
    sequence_steps JSONB NOT NULL DEFAULT '[]'::JSONB, -- Array of step configurations
    total_duration_days INTEGER, -- Total sequence duration
    
    -- Targeting
    target_practice_areas TEXT[],
    target_firm_sizes TEXT[],
    target_regions TEXT[],
    target_score_categories TEXT[], -- A, B, C, F
    
    -- Channels
    channels TEXT[] DEFAULT ARRAY[]::TEXT[], -- ['email', 'sms', 'linkedin', 'phone']
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Metadata
    description TEXT,
    created_by UUID,
    updated_by UUID,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_outreach_sequences IS 'Outreach sequence templates for multi-touchpoint campaigns';

CREATE INDEX IF NOT EXISTS idx_sales_outreach_sequences_type ON sales_outreach_sequences(sequence_type);
CREATE INDEX IF NOT EXISTS idx_sales_outreach_sequences_active ON sales_outreach_sequences(is_active) WHERE is_active = TRUE;

-- =====================================================
-- OUTREACH EXECUTIONS
-- =====================================================

CREATE TABLE IF NOT EXISTS sales_outreach_executions (
    execution_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sequence_id UUID NOT NULL REFERENCES sales_outreach_sequences(sequence_id) ON DELETE CASCADE,
    lead_id UUID NOT NULL REFERENCES leads(lead_id) ON DELETE CASCADE,
    
    -- Execution Status
    execution_status VARCHAR(50) DEFAULT 'active' CHECK (execution_status IN (
        'active', 'paused', 'completed', 'cancelled', 'unsubscribed'
    )),
    current_step INTEGER DEFAULT 0,
    total_steps INTEGER NOT NULL,
    
    -- Timing
    started_at TIMESTAMPTZ DEFAULT NOW(),
    next_action_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    -- Progress
    steps_completed INTEGER DEFAULT 0,
    steps_skipped INTEGER DEFAULT 0,
    steps_failed INTEGER DEFAULT 0,
    
    -- Response Tracking
    responses_received INTEGER DEFAULT 0,
    last_response_at TIMESTAMPTZ,
    last_response_type VARCHAR(50), -- 'email_replied', 'sms_replied', 'phone_answered', etc.
    unsubscribed_at TIMESTAMPTZ,
    
    -- Performance
    open_rate DECIMAL(5,2),
    click_rate DECIMAL(5,2),
    reply_rate DECIMAL(5,2),
    conversion_rate DECIMAL(5,2),
    
    -- Metadata
    execution_log JSONB DEFAULT '[]'::JSONB, -- Log of all steps executed
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_outreach_executions IS 'Active and completed outreach sequence executions';

CREATE INDEX IF NOT EXISTS idx_sales_outreach_executions_sequence ON sales_outreach_executions(sequence_id);
CREATE INDEX IF NOT EXISTS idx_sales_outreach_executions_lead ON sales_outreach_executions(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_outreach_executions_status ON sales_outreach_executions(execution_status) WHERE execution_status = 'active';
CREATE INDEX IF NOT EXISTS idx_sales_outreach_executions_next_action ON sales_outreach_executions(next_action_at) WHERE next_action_at IS NOT NULL;

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_sales_outreach_sequences_updated_at
    BEFORE UPDATE ON sales_outreach_sequences
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sales_outreach_executions_updated_at
    BEFORE UPDATE ON sales_outreach_executions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON SCHEMA public IS 'Phase 3C: Outreach Sequences and GTM Strategy Execution';

