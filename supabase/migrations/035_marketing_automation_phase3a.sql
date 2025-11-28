-- =====================================================
-- Marketing Automation Phase 3A: Core Automation
-- Migration: 035_marketing_automation_phase3a
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Lead scoring, auto-assignment, welcome sequences, duplicate detection

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- PART 1: LEAD SCORING
-- =====================================================

CREATE TABLE IF NOT EXISTS sales_lead_scores (
    score_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID NOT NULL REFERENCES leads(lead_id) ON DELETE CASCADE,
    
    -- Score Calculation
    total_score DECIMAL(5,2) NOT NULL DEFAULT 0 CHECK (total_score >= 0 AND total_score <= 100),
    score_breakdown JSONB DEFAULT '{}'::JSONB, -- {"firm_size": 20, "practice_area": 15, "engagement": 10, ...}
    
    -- Score Factors
    firm_size_score DECIMAL(5,2) DEFAULT 0,
    practice_area_score DECIMAL(5,2) DEFAULT 0,
    engagement_score DECIMAL(5,2) DEFAULT 0,
    budget_score DECIMAL(5,2) DEFAULT 0,
    urgency_score DECIMAL(5,2) DEFAULT 0,
    referral_score DECIMAL(5,2) DEFAULT 0,
    custom_factors JSONB DEFAULT '{}'::JSONB,
    
    -- Score Metadata
    score_category VARCHAR(20) GENERATED ALWAYS AS (
        CASE
            WHEN total_score >= 80 THEN 'A'
            WHEN total_score >= 60 THEN 'B'
            WHEN total_score >= 40 THEN 'C'
            ELSE 'F'
        END
    ) STORED,
    last_calculated_at TIMESTAMPTZ DEFAULT NOW(),
    calculation_method VARCHAR(50) DEFAULT 'automated', -- 'automated', 'manual', 'hybrid'
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(lead_id)
);

COMMENT ON TABLE sales_lead_scores IS 'Lead scoring records with multi-factor scoring';
COMMENT ON COLUMN sales_lead_scores.total_score IS 'Total lead score (0-100)';
COMMENT ON COLUMN sales_lead_scores.score_category IS 'Lead category: A (80+), B (60-79), C (40-59), F (<40)';

CREATE INDEX IF NOT EXISTS idx_sales_lead_scores_lead ON sales_lead_scores(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_lead_scores_total ON sales_lead_scores(total_score DESC);
CREATE INDEX IF NOT EXISTS idx_sales_lead_scores_category ON sales_lead_scores(score_category);
CREATE INDEX IF NOT EXISTS idx_sales_lead_scores_calculated ON sales_lead_scores(last_calculated_at DESC);

-- Lead Score History
CREATE TABLE IF NOT EXISTS sales_lead_score_history (
    history_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID NOT NULL REFERENCES leads(lead_id) ON DELETE CASCADE,
    score_id UUID REFERENCES sales_lead_scores(score_id) ON DELETE CASCADE,
    
    -- Score Change
    previous_score DECIMAL(5,2),
    new_score DECIMAL(5,2) NOT NULL,
    score_change DECIMAL(5,2) GENERATED ALWAYS AS (new_score - COALESCE(previous_score, 0)) STORED,
    
    -- Change Reason
    change_reason VARCHAR(255),
    change_factors JSONB DEFAULT '{}'::JSONB, -- Which factors changed
    
    -- Metadata
    calculated_by UUID, -- User who triggered calculation
    calculation_method VARCHAR(50) DEFAULT 'automated',
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_lead_score_history IS 'History of lead score changes for tracking and analytics';

CREATE INDEX IF NOT EXISTS idx_sales_lead_score_history_lead ON sales_lead_score_history(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_lead_score_history_score ON sales_lead_score_history(score_id);
CREATE INDEX IF NOT EXISTS idx_sales_lead_score_history_created ON sales_lead_score_history(created_at DESC);

-- =====================================================
-- PART 2: AUTO-ASSIGNMENT
-- =====================================================

CREATE TABLE IF NOT EXISTS sales_lead_assignments (
    assignment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID NOT NULL REFERENCES leads(lead_id) ON DELETE CASCADE,
    
    -- Assignment Details
    assigned_to UUID NOT NULL REFERENCES system_admin_users(admin_id) ON DELETE RESTRICT,
    assignment_method VARCHAR(50) NOT NULL CHECK (assignment_method IN (
        'round_robin', 'territory', 'expertise', 'workload', 'manual', 'auto'
    )),
    assignment_rule_id UUID, -- Reference to assignment rule if applicable
    
    -- Assignment Status
    assignment_status VARCHAR(50) DEFAULT 'active' CHECK (assignment_status IN (
        'active', 'reassigned', 'unassigned', 'rejected'
    )),
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    unassigned_at TIMESTAMPTZ,
    
    -- Reassignment
    previous_assignment_id UUID REFERENCES sales_lead_assignments(assignment_id) ON DELETE SET NULL,
    reassignment_reason VARCHAR(255),
    
    -- Workload Tracking
    rep_current_workload INTEGER DEFAULT 0, -- Number of active leads at time of assignment
    rep_capacity INTEGER, -- Rep's capacity if known
    
    -- Metadata
    assignment_notes TEXT,
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(lead_id, assignment_status) DEFERRABLE INITIALLY DEFERRED
);

COMMENT ON TABLE sales_lead_assignments IS 'Lead assignment records with assignment method tracking';
COMMENT ON COLUMN sales_lead_assignments.assignment_method IS 'Method used to assign lead: round_robin, territory, expertise, workload, manual, auto';

CREATE INDEX IF NOT EXISTS idx_sales_lead_assignments_lead ON sales_lead_assignments(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_lead_assignments_assigned_to ON sales_lead_assignments(assigned_to);
CREATE INDEX IF NOT EXISTS idx_sales_lead_assignments_status ON sales_lead_assignments(assignment_status) WHERE assignment_status = 'active';
CREATE INDEX IF NOT EXISTS idx_sales_lead_assignments_method ON sales_lead_assignments(assignment_method);
CREATE INDEX IF NOT EXISTS idx_sales_lead_assignments_assigned_at ON sales_lead_assignments(assigned_at DESC);

-- Assignment Rules
CREATE TABLE IF NOT EXISTS sales_assignment_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_name VARCHAR(255) NOT NULL,
    rule_type VARCHAR(50) NOT NULL CHECK (rule_type IN (
        'round_robin', 'territory', 'expertise', 'workload', 'hybrid'
    )),
    
    -- Rule Configuration
    rule_config JSONB NOT NULL DEFAULT '{}'::JSONB, -- Rule-specific configuration
    priority INTEGER DEFAULT 100, -- Lower = higher priority
    
    -- Conditions
    applies_to_practice_areas TEXT[], -- Practice areas this rule applies to
    applies_to_firm_sizes TEXT[], -- Firm sizes this rule applies to
    applies_to_regions TEXT[], -- Geographic regions
    applies_to_score_categories TEXT[], -- Lead score categories (A, B, C, F)
    
    -- Assignment Pool
    assignment_pool JSONB DEFAULT '[]'::JSONB, -- Array of user IDs or criteria
    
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

COMMENT ON TABLE sales_assignment_rules IS 'Rules for automatic lead assignment';

CREATE INDEX IF NOT EXISTS idx_sales_assignment_rules_type ON sales_assignment_rules(rule_type);
CREATE INDEX IF NOT EXISTS idx_sales_assignment_rules_active ON sales_assignment_rules(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_sales_assignment_rules_priority ON sales_assignment_rules(priority);

-- =====================================================
-- PART 3: WELCOME SEQUENCES
-- =====================================================

CREATE TABLE IF NOT EXISTS marketing_welcome_sequences (
    sequence_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sequence_name VARCHAR(255) NOT NULL,
    
    -- Sequence Configuration
    sequence_type VARCHAR(50) NOT NULL CHECK (sequence_type IN (
        'new_lead', 'qualified_lead', 'demo_request', 'trial_start', 'founding_member'
    )),
    trigger_event VARCHAR(50) NOT NULL, -- What triggers this sequence
    
    -- Sequence Steps
    sequence_steps JSONB NOT NULL DEFAULT '[]'::JSONB, -- Array of step configurations
    total_duration_days INTEGER, -- Total sequence duration
    
    -- Channels
    channels TEXT[] DEFAULT ARRAY[]::TEXT[], -- ['email', 'sms', 'chat']
    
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

COMMENT ON TABLE marketing_welcome_sequences IS 'Welcome sequence templates for automated lead nurturing';

CREATE INDEX IF NOT EXISTS idx_marketing_welcome_sequences_type ON marketing_welcome_sequences(sequence_type);
CREATE INDEX IF NOT EXISTS idx_marketing_welcome_sequences_trigger ON marketing_welcome_sequences(trigger_event);
CREATE INDEX IF NOT EXISTS idx_marketing_welcome_sequences_active ON marketing_welcome_sequences(is_active) WHERE is_active = TRUE;

-- Welcome Sequence Executions
CREATE TABLE IF NOT EXISTS marketing_welcome_sequence_executions (
    execution_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sequence_id UUID NOT NULL REFERENCES marketing_welcome_sequences(sequence_id) ON DELETE CASCADE,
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
    unsubscribed_at TIMESTAMPTZ,
    
    -- Metadata
    execution_log JSONB DEFAULT '[]'::JSONB, -- Log of all steps executed
    metadata JSONB DEFAULT '{}'::JSONB,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE marketing_welcome_sequence_executions IS 'Active and completed welcome sequence executions';

CREATE INDEX IF NOT EXISTS idx_marketing_welcome_executions_sequence ON marketing_welcome_sequence_executions(sequence_id);
CREATE INDEX IF NOT EXISTS idx_marketing_welcome_executions_lead ON marketing_welcome_sequence_executions(lead_id);
CREATE INDEX IF NOT EXISTS idx_marketing_welcome_executions_status ON marketing_welcome_sequence_executions(execution_status) WHERE execution_status = 'active';
CREATE INDEX IF NOT EXISTS idx_marketing_welcome_executions_next_action ON marketing_welcome_sequence_executions(next_action_at) WHERE next_action_at IS NOT NULL;

-- =====================================================
-- PART 4: DUPLICATE DETECTION
-- =====================================================

CREATE TABLE IF NOT EXISTS sales_lead_duplicates (
    duplicate_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Duplicate Group
    duplicate_group_id UUID NOT NULL, -- Groups related duplicates together
    lead_id UUID NOT NULL REFERENCES leads(lead_id) ON DELETE CASCADE,
    
    -- Duplicate Detection
    match_confidence DECIMAL(5,2) NOT NULL CHECK (match_confidence >= 0 AND match_confidence <= 100),
    match_factors JSONB DEFAULT '{}'::JSONB, -- {"email": 100, "phone": 95, "name": 80, ...}
    match_score DECIMAL(5,2) GENERATED ALWAYS AS (
        (COALESCE((match_factors->>'email')::DECIMAL, 0) * 0.4) +
        (COALESCE((match_factors->>'phone')::DECIMAL, 0) * 0.3) +
        (COALESCE((match_factors->>'name')::DECIMAL, 0) * 0.2) +
        (COALESCE((match_factors->>'firm')::DECIMAL, 0) * 0.1)
    ) STORED,
    
    -- Resolution
    resolution_status VARCHAR(50) DEFAULT 'pending' CHECK (resolution_status IN (
        'pending', 'merged', 'not_duplicate', 'ignored'
    )),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID,
    resolution_notes TEXT,
    
    -- Master Lead
    master_lead_id UUID REFERENCES leads(lead_id) ON DELETE SET NULL, -- The lead to keep
    
    -- Metadata
    detected_at TIMESTAMPTZ DEFAULT NOW(),
    detection_method VARCHAR(50) DEFAULT 'automated', -- 'automated', 'manual', 'import'
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_lead_duplicates IS 'Duplicate lead detection and resolution tracking';
COMMENT ON COLUMN sales_lead_duplicates.duplicate_group_id IS 'Groups related duplicate leads together';
COMMENT ON COLUMN sales_lead_duplicates.master_lead_id IS 'The lead record to keep after merging';

CREATE INDEX IF NOT EXISTS idx_sales_lead_duplicates_group ON sales_lead_duplicates(duplicate_group_id);
CREATE INDEX IF NOT EXISTS idx_sales_lead_duplicates_lead ON sales_lead_duplicates(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_lead_duplicates_master ON sales_lead_duplicates(master_lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_lead_duplicates_status ON sales_lead_duplicates(resolution_status) WHERE resolution_status = 'pending';
CREATE INDEX IF NOT EXISTS idx_sales_lead_duplicates_confidence ON sales_lead_duplicates(match_confidence DESC);

-- Duplicate Merge History
CREATE TABLE IF NOT EXISTS sales_lead_duplicate_merges (
    merge_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    duplicate_group_id UUID NOT NULL,
    
    -- Merge Details
    master_lead_id UUID NOT NULL REFERENCES leads(lead_id) ON DELETE CASCADE,
    merged_lead_ids UUID[] NOT NULL, -- Array of lead IDs that were merged
    
    -- Merge Data
    merged_data JSONB DEFAULT '{}'::JSONB, -- Data from merged leads that was preserved
    merge_strategy VARCHAR(50) DEFAULT 'master_wins', -- 'master_wins', 'merge_all', 'custom'
    
    -- Execution
    merged_by UUID NOT NULL,
    merged_at TIMESTAMPTZ DEFAULT NOW(),
    merge_notes TEXT,
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_lead_duplicate_merges IS 'History of duplicate lead merges';

CREATE INDEX IF NOT EXISTS idx_sales_lead_duplicate_merges_group ON sales_lead_duplicate_merges(duplicate_group_id);
CREATE INDEX IF NOT EXISTS idx_sales_lead_duplicate_merges_master ON sales_lead_duplicate_merges(master_lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_lead_duplicate_merges_merged ON sales_lead_duplicate_merges USING GIN(merged_lead_ids);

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
CREATE TRIGGER update_sales_lead_scores_updated_at
    BEFORE UPDATE ON sales_lead_scores
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sales_lead_assignments_updated_at
    BEFORE UPDATE ON sales_lead_assignments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sales_assignment_rules_updated_at
    BEFORE UPDATE ON sales_assignment_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketing_welcome_sequences_updated_at
    BEFORE UPDATE ON marketing_welcome_sequences
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketing_welcome_sequence_executions_updated_at
    BEFORE UPDATE ON marketing_welcome_sequence_executions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sales_lead_duplicates_updated_at
    BEFORE UPDATE ON sales_lead_duplicates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON SCHEMA public IS 'Phase 3A: Marketing Automation Core - Lead Scoring, Auto-Assignment, Welcome Sequences, Duplicate Detection';

