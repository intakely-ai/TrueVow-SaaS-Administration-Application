-- ============================================================================
-- Migration: Advanced Automation Workflows
-- Date: 2025-01-20
-- Description: Enhances automation rules with visual workflow builder support
-- ============================================================================

-- ============================================================================
-- TABLE: support_automation_workflows
-- Purpose: Store visual workflow definitions (enhanced from basic rules)
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_automation_workflows (
    workflow_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Workflow Identification
    workflow_name VARCHAR(255) NOT NULL,
    workflow_description TEXT,
    
    -- Visual Workflow Definition (JSONB for flexibility)
    workflow_definition JSONB NOT NULL,
    -- Structure:
    -- {
    --   "nodes": [
    --     { "id": "trigger1", "type": "trigger", "data": {...} },
    --     { "id": "condition1", "type": "condition", "data": {...} },
    --     { "id": "action1", "type": "action", "data": {...} }
    --   ],
    --   "edges": [
    --     { "source": "trigger1", "target": "condition1" },
    --     { "source": "condition1", "target": "action1" }
    --   ]
    -- }
    
    -- Workflow Metadata
    trigger_type VARCHAR(50) NOT NULL CHECK (trigger_type IN (
        'ticket_created',
        'ticket_updated',
        'message_received',
        'status_changed',
        'priority_changed',
        'sla_breached',
        'customer_replied',
        'agent_replied',
        'tag_added',
        'tag_removed',
        'custom_webhook'
    )),
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_draft BOOLEAN DEFAULT FALSE,
    
    -- Execution Stats
    execution_count INTEGER DEFAULT 0,
    last_executed_at TIMESTAMPTZ,
    success_count INTEGER DEFAULT 0,
    failure_count INTEGER DEFAULT 0,
    
    -- Versioning
    version_number INTEGER DEFAULT 1,
    parent_workflow_id UUID REFERENCES support_automation_workflows(workflow_id) ON DELETE SET NULL,
    
    -- Ownership
    created_by UUID REFERENCES system_admin_users(admin_id),
    updated_by UUID REFERENCES system_admin_users(admin_id),
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_support_automation_workflows_trigger ON support_automation_workflows(trigger_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_automation_workflows_active ON support_automation_workflows(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_support_automation_workflows_definition ON support_automation_workflows USING GIN(workflow_definition) WHERE deleted_at IS NULL;

-- ============================================================================
-- TABLE: support_automation_workflow_executions
-- Purpose: Track workflow execution history for debugging and analytics
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_automation_workflow_executions (
    execution_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_id UUID NOT NULL REFERENCES support_automation_workflows(workflow_id) ON DELETE CASCADE,
    ticket_id UUID REFERENCES support_tickets(ticket_id) ON DELETE SET NULL,
    
    -- Execution Details
    trigger_event VARCHAR(100) NOT NULL,  -- What triggered this execution
    trigger_data JSONB,  -- Event-specific data
    
    -- Execution Status
    status VARCHAR(50) NOT NULL CHECK (status IN ('running', 'completed', 'failed', 'skipped')),
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,  -- Execution duration in milliseconds
    
    -- Results
    nodes_executed TEXT[],  -- List of node IDs that were executed
    actions_taken JSONB,  -- Details of actions that were performed
    error_message TEXT,  -- If failed, error details
    
    -- Context
    executed_by UUID REFERENCES system_admin_users(admin_id),  -- If manually triggered
    execution_context JSONB,  -- Additional context (user, IP, etc.)
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_automation_executions_workflow ON support_automation_workflow_executions(workflow_id);
CREATE INDEX IF NOT EXISTS idx_support_automation_executions_ticket ON support_automation_workflow_executions(ticket_id);
CREATE INDEX IF NOT EXISTS idx_support_automation_executions_status ON support_automation_workflow_executions(status);
CREATE INDEX IF NOT EXISTS idx_support_automation_executions_started ON support_automation_workflow_executions(started_at);

-- ============================================================================
-- TABLE: support_automation_workflow_templates
-- Purpose: Pre-built workflow templates for common use cases
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_automation_workflow_templates (
    template_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_name VARCHAR(255) NOT NULL,
    template_description TEXT,
    template_category VARCHAR(100),  -- 'auto_assign', 'sla', 'escalation', 'notification', etc.
    
    -- Template Definition (same structure as workflow_definition)
    workflow_definition JSONB NOT NULL,
    
    -- Template Metadata
    is_system_template BOOLEAN DEFAULT FALSE,  -- System-provided vs user-created
    usage_count INTEGER DEFAULT 0,
    
    -- Preview
    preview_image_url TEXT,  -- Screenshot or preview of the workflow
    
    -- Audit
    created_by UUID REFERENCES system_admin_users(admin_id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_automation_templates_category ON support_automation_workflow_templates(template_category);
CREATE INDEX IF NOT EXISTS idx_support_automation_templates_system ON support_automation_workflow_templates(is_system_template);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER update_support_automation_workflows_updated_at
    BEFORE UPDATE ON support_automation_workflows
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER update_support_automation_workflow_templates_updated_at
    BEFORE UPDATE ON support_automation_workflow_templates
    FOR EACH ROW
    EXECUTE FUNCTION update_timestamp();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE support_automation_workflows IS 'Visual workflow definitions for advanced automation';
COMMENT ON TABLE support_automation_workflow_executions IS 'Execution history for automation workflows';
COMMENT ON TABLE support_automation_workflow_templates IS 'Pre-built workflow templates for common automation scenarios';
COMMENT ON COLUMN support_automation_workflows.workflow_definition IS 'JSONB structure containing nodes and edges for visual workflow builder';

