-- =====================================================
-- Phase 1 & Phase 2: Billing & Sales Automation
-- Migration: 022_phase1_phase2_billing_sales_automation
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Implement critical billing and sales automation features
-- Phase 1: Usage-Based Billing, Onboarding, Sales Cycle, Provisioning
-- Phase 2: Prepaid Billing, LLM Agents, Reminders, Calendar, Qualification

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";

-- =====================================================
-- PART 1: USAGE-BASED BILLING (Phase 1 - Critical)
-- =====================================================

-- 1.1 Usage-Based Pricing Rules
CREATE TABLE IF NOT EXISTS billing_usage_pricing_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plan_id UUID REFERENCES pricing_tiers(tier_id) ON DELETE CASCADE,
    metric_type VARCHAR(50) NOT NULL CHECK (metric_type IN (
        'calls_intake', 'calls_outbound', 'api_requests', 
        'storage_gb', 'users_active', 'documents_generated',
        'sms_sent', 'emails_sent'
    )),
    pricing_model VARCHAR(50) NOT NULL CHECK (pricing_model IN (
        'per_unit', 'tiered', 'volume_discount'
    )),
    base_price_per_unit DECIMAL(10,4) NOT NULL,
    included_units INTEGER DEFAULT 0, -- Free tier included in plan
    tier_1_max INTEGER, -- 0 to tier_1_max units
    tier_1_price DECIMAL(10,4),
    tier_2_max INTEGER, -- tier_1_max+1 to tier_2_max units
    tier_2_price DECIMAL(10,4),
    tier_3_price DECIMAL(10,4), -- tier_2_max+1+ units
    is_active BOOLEAN DEFAULT TRUE,
    effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expires_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE billing_usage_pricing_rules IS 'Pricing rules for usage-based billing per metric type';
COMMENT ON COLUMN billing_usage_pricing_rules.included_units IS 'Units included in base subscription (free tier)';
COMMENT ON COLUMN billing_usage_pricing_rules.tier_1_max IS 'Maximum units for tier 1 pricing (0 to this value)';

CREATE INDEX IF NOT EXISTS idx_billing_usage_pricing_rules_plan ON billing_usage_pricing_rules(plan_id) WHERE is_active = TRUE;
COMMENT ON COLUMN billing_usage_pricing_rules.plan_id IS 'References pricing_tiers(tier_id) - kept as plan_id for clarity';
CREATE INDEX IF NOT EXISTS idx_billing_usage_pricing_rules_metric ON billing_usage_pricing_rules(metric_type) WHERE is_active = TRUE;

-- 1.2 Usage-Based Invoice Line Items
CREATE TABLE IF NOT EXISTS billing_usage_invoice_items (
    item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID REFERENCES billing_invoices(invoice_id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES pricing_subscriptions(subscription_id),
    metric_type VARCHAR(50) NOT NULL,
    usage_period_start DATE NOT NULL,
    usage_period_end DATE NOT NULL,
    units_consumed DECIMAL(12,2) NOT NULL,
    included_units DECIMAL(12,2) DEFAULT 0,
    billable_units DECIMAL(12,2) GENERATED ALWAYS AS (
        GREATEST(units_consumed - included_units, 0)
    ) STORED,
    unit_price DECIMAL(10,4) NOT NULL,
    line_total DECIMAL(10,2) GENERATED ALWAYS AS (
        GREATEST(units_consumed - included_units, 0) * unit_price
    ) STORED,
    pricing_rule_id UUID REFERENCES billing_usage_pricing_rules(rule_id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE billing_usage_invoice_items IS 'Usage-based charges added to invoices';
COMMENT ON COLUMN billing_usage_invoice_items.billable_units IS 'Units above included tier that are billable';

CREATE INDEX IF NOT EXISTS idx_billing_usage_invoice_items_invoice ON billing_usage_invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_billing_usage_invoice_items_subscription ON billing_usage_invoice_items(subscription_id);
CREATE INDEX IF NOT EXISTS idx_billing_usage_invoice_items_period ON billing_usage_invoice_items(usage_period_start, usage_period_end);

-- =====================================================
-- PART 2: PREPAID BILLING (Phase 2 - High Priority)
-- =====================================================

-- 2.1 Prepaid Credits
CREATE TABLE IF NOT EXISTS billing_prepaid_credits (
    credit_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    credit_amount DECIMAL(10,2) NOT NULL,
    credit_type VARCHAR(50) NOT NULL CHECK (credit_type IN (
        'subscription', 'usage', 'outcome', 'general'
    )),
    purchased_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    used_amount DECIMAL(10,2) DEFAULT 0,
    remaining_amount DECIMAL(10,2) GENERATED ALWAYS AS (
        credit_amount - used_amount
    ) STORED,
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN (
        'active', 'expired', 'depleted', 'cancelled'
    )),
    purchase_invoice_id UUID REFERENCES billing_invoices(invoice_id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE billing_prepaid_credits IS 'Prepaid credit purchases per tenant';
COMMENT ON COLUMN billing_prepaid_credits.credit_type IS 'Type of credit: subscription, usage-based, outcome-based, or general';

CREATE INDEX IF NOT EXISTS idx_billing_prepaid_credits_tenant ON billing_prepaid_credits(tenant_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_billing_prepaid_credits_expires ON billing_prepaid_credits(expires_at) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_billing_prepaid_credits_type ON billing_prepaid_credits(credit_type) WHERE status = 'active';

-- 2.2 Prepaid Balance Tracking
CREATE TABLE IF NOT EXISTS billing_prepaid_balance (
    balance_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE CASCADE UNIQUE,
    total_credits DECIMAL(10,2) DEFAULT 0,
    used_credits DECIMAL(10,2) DEFAULT 0,
    available_credits DECIMAL(10,2) GENERATED ALWAYS AS (
        GREATEST(total_credits - used_credits, 0)
    ) STORED,
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE billing_prepaid_balance IS 'Current prepaid balance summary per tenant';

CREATE INDEX IF NOT EXISTS idx_billing_prepaid_balance_tenant ON billing_prepaid_balance(tenant_id);
CREATE INDEX IF NOT EXISTS idx_billing_prepaid_balance_low ON billing_prepaid_balance(available_credits) WHERE available_credits < 100;

-- =====================================================
-- PART 3: ONBOARDING AUTOMATION (Phase 1 - Critical)
-- =====================================================

-- 3.1 Onboarding Workflow Templates
CREATE TABLE IF NOT EXISTS sales_onboarding_templates (
    template_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_name VARCHAR(100) NOT NULL,
    plan_slug VARCHAR(50), -- Which plan this template applies to
    workflow_steps JSONB NOT NULL, -- Array of step definitions
    estimated_duration_days INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE sales_onboarding_templates IS 'Reusable onboarding workflow templates';
COMMENT ON COLUMN sales_onboarding_templates.workflow_steps IS 'JSON array: [{"step": 1, "name": "Account Setup", "type": "automated", "duration_days": 1}, ...]';

CREATE INDEX IF NOT EXISTS idx_sales_onboarding_templates_plan ON sales_onboarding_templates(plan_slug) WHERE is_active = TRUE;

-- 3.2 Onboarding Tasks
CREATE TABLE IF NOT EXISTS sales_onboarding_tasks (
    task_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    template_id UUID REFERENCES sales_onboarding_templates(template_id),
    step_number INTEGER NOT NULL,
    task_name VARCHAR(200) NOT NULL,
    task_description TEXT,
    task_type VARCHAR(50) NOT NULL CHECK (task_type IN (
        'manual', 'automated', 'approval', 'data_collection'
    )),
    assigned_to UUID, -- References system_admin_users(admin_id)
    due_date TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN (
        'pending', 'in_progress', 'completed', 'blocked', 'skipped'
    )),
    completion_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_onboarding_tasks IS 'Individual onboarding tasks for each tenant';

CREATE INDEX IF NOT EXISTS idx_sales_onboarding_tasks_tenant ON sales_onboarding_tasks(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_onboarding_tasks_status ON sales_onboarding_tasks(status) WHERE status IN ('pending', 'in_progress');
CREATE INDEX IF NOT EXISTS idx_sales_onboarding_tasks_due ON sales_onboarding_tasks(due_date) WHERE status IN ('pending', 'in_progress');
CREATE INDEX IF NOT EXISTS idx_sales_onboarding_tasks_assigned ON sales_onboarding_tasks(assigned_to) WHERE status IN ('pending', 'in_progress');

-- 3.3 Onboarding Progress Tracking
CREATE TABLE IF NOT EXISTS sales_onboarding_progress (
    progress_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE CASCADE UNIQUE,
    template_id UUID REFERENCES sales_onboarding_templates(template_id),
    total_steps INTEGER NOT NULL,
    completed_steps INTEGER DEFAULT 0,
    progress_percentage DECIMAL(5,2) GENERATED ALWAYS AS (
        CASE 
            WHEN total_steps > 0 AND total_steps > 0 THEN 
                ROUND((completed_steps::DECIMAL / NULLIF(total_steps, 0)::DECIMAL) * 100, 2)
            ELSE 0
        END
    ) STORED,
    current_step INTEGER DEFAULT 1,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    estimated_completion_date DATE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_onboarding_progress IS 'Overall onboarding progress per tenant';

CREATE INDEX IF NOT EXISTS idx_sales_onboarding_progress_tenant ON sales_onboarding_progress(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_onboarding_progress_incomplete ON sales_onboarding_progress(progress_percentage) WHERE completed_at IS NULL;

-- =====================================================
-- PART 4: SALES CYCLE MANAGEMENT (Phase 1 - Critical)
-- =====================================================

-- 4.1 Sales Pipeline Stages Configuration
CREATE TABLE IF NOT EXISTS sales_pipeline_stages (
    stage_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stage_name VARCHAR(100) NOT NULL,
    stage_code VARCHAR(50) NOT NULL UNIQUE, -- 'new', 'contacted', 'qualified', etc.
    display_order INTEGER NOT NULL,
    is_terminal BOOLEAN DEFAULT FALSE, -- 'won', 'lost' are terminal
    expected_duration_days INTEGER, -- How long leads should stay in this stage
    auto_advance_rules JSONB, -- Conditions for auto-advancing
    required_actions JSONB, -- Actions required before advancing
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_pipeline_stages IS 'Configurable sales pipeline stages';
COMMENT ON COLUMN sales_pipeline_stages.auto_advance_rules IS 'JSON: {"condition": "qualification_score >= 70", "action": "auto_advance"}';
COMMENT ON COLUMN sales_pipeline_stages.required_actions IS 'JSON: ["send_demo", "collect_budget", "get_approval"]';

CREATE INDEX IF NOT EXISTS idx_sales_pipeline_stages_code ON sales_pipeline_stages(stage_code) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_sales_pipeline_stages_order ON sales_pipeline_stages(display_order) WHERE is_active = TRUE;

-- Insert default pipeline stages
INSERT INTO sales_pipeline_stages (stage_name, stage_code, display_order, is_terminal, expected_duration_days) VALUES
    ('New', 'new', 1, FALSE, 1),
    ('Contacted', 'contacted', 2, FALSE, 3),
    ('Qualified', 'qualified', 3, FALSE, 7),
    ('Negotiation', 'negotiation', 4, FALSE, 14),
    ('Won', 'won', 5, TRUE, NULL),
    ('Lost', 'lost', 6, TRUE, NULL)
ON CONFLICT (stage_code) DO NOTHING;

-- 4.2 Sales Cycle Tracking
CREATE TABLE IF NOT EXISTS sales_cycle_tracking (
    cycle_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    current_stage_id UUID REFERENCES sales_pipeline_stages(stage_id),
    entered_stage_at TIMESTAMPTZ DEFAULT NOW(),
    stage_duration_days INTEGER, -- Calculated via trigger or application logic
    total_cycle_days INTEGER,
    stage_transitions JSONB DEFAULT '[]'::JSONB, -- History of stage changes
    next_stage_id UUID REFERENCES sales_pipeline_stages(stage_id),
    is_stuck BOOLEAN DEFAULT FALSE, -- Calculated via trigger or application logic
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_cycle_tracking IS 'Track lead progression through sales pipeline';
COMMENT ON COLUMN sales_cycle_tracking.stage_transitions IS 'JSON array: [{"from": "new", "to": "contacted", "at": "2025-01-19T10:00:00Z"}, ...]';

CREATE INDEX IF NOT EXISTS idx_sales_cycle_tracking_lead ON sales_cycle_tracking(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_cycle_tracking_stage ON sales_cycle_tracking(current_stage_id);
CREATE INDEX IF NOT EXISTS idx_sales_cycle_tracking_stuck ON sales_cycle_tracking(is_stuck) WHERE is_stuck = TRUE;

-- 4.3 Stage Transition Automation
CREATE TABLE IF NOT EXISTS sales_stage_automation (
    automation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    from_stage_id UUID REFERENCES sales_pipeline_stages(stage_id),
    to_stage_id UUID REFERENCES sales_pipeline_stages(stage_id),
    trigger_condition JSONB NOT NULL, -- Conditions for transition
    action_type VARCHAR(50) NOT NULL CHECK (action_type IN (
        'auto_advance', 'notify_rep', 'create_task', 'send_email', 'assign_rep'
    )),
    action_config JSONB NOT NULL, -- Action-specific configuration
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_stage_automation IS 'Automated rules for stage transitions';
COMMENT ON COLUMN sales_stage_automation.trigger_condition IS 'JSON: {"field": "qualification_score", "operator": ">=", "value": 70}';
COMMENT ON COLUMN sales_stage_automation.action_config IS 'JSON: {"email_template": "welcome", "task_name": "Schedule demo"}';

CREATE INDEX IF NOT EXISTS idx_sales_stage_automation_from ON sales_stage_automation(from_stage_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_sales_stage_automation_to ON sales_stage_automation(to_stage_id) WHERE is_active = TRUE;

-- =====================================================
-- PART 5: PROVISIONING AUTOMATION (Phase 1 - Critical)
-- =====================================================

-- 5.1 Provisioning Workflows
CREATE TABLE IF NOT EXISTS sales_provisioning_workflows (
    workflow_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workflow_name VARCHAR(200) NOT NULL,
    workflow_type VARCHAR(50) NOT NULL CHECK (workflow_type IN (
        'standard', 'enterprise', 'custom'
    )),
    provisioning_steps JSONB NOT NULL, -- Array of provisioning steps
    estimated_duration_minutes INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_provisioning_workflows IS 'Reusable provisioning workflow templates';
COMMENT ON COLUMN sales_provisioning_workflows.provisioning_steps IS 'JSON array: [{"step": 1, "name": "Create Database", "type": "automated", "duration_min": 5}, ...]';

CREATE INDEX IF NOT EXISTS idx_sales_provisioning_workflows_type ON sales_provisioning_workflows(workflow_type) WHERE is_active = TRUE;

-- 5.2 Provisioning Execution
CREATE TABLE IF NOT EXISTS sales_provisioning_executions (
    execution_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    workflow_id UUID REFERENCES sales_provisioning_workflows(workflow_id),
    execution_status VARCHAR(50) DEFAULT 'pending' CHECK (execution_status IN (
        'pending', 'running', 'completed', 'failed', 'cancelled'
    )),
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    current_step INTEGER DEFAULT 1,
    execution_log JSONB DEFAULT '[]'::JSONB, -- Step-by-step execution log
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_provisioning_executions IS 'Track provisioning execution for each tenant';
COMMENT ON COLUMN sales_provisioning_executions.execution_log IS 'JSON array: [{"step": 1, "status": "completed", "duration_ms": 5000, "timestamp": "2025-01-19T10:00:00Z"}, ...]';

CREATE INDEX IF NOT EXISTS idx_sales_provisioning_executions_tenant ON sales_provisioning_executions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_provisioning_executions_status ON sales_provisioning_executions(execution_status) WHERE execution_status IN ('pending', 'running', 'failed');

-- 5.3 Container Provisioning
CREATE TABLE IF NOT EXISTS sales_container_provisioning (
    container_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    container_type VARCHAR(50) NOT NULL CHECK (container_type IN (
        'database', 'app_server', 'storage', 'cdn', 'cache', 'queue'
    )),
    container_provider VARCHAR(50) NOT NULL CHECK (container_provider IN (
        'supabase', 'aws', 'azure', 'gcp', 'docker', 'kubernetes'
    )),
    container_config JSONB NOT NULL, -- Container configuration
    provisioning_status VARCHAR(50) DEFAULT 'pending' CHECK (provisioning_status IN (
        'pending', 'provisioning', 'active', 'failed', 'deprecated'
    )),
    provisioned_at TIMESTAMPTZ,
    container_url TEXT,
    container_credentials_encrypted TEXT, -- Encrypted credentials
    health_check_status VARCHAR(50) DEFAULT 'unknown' CHECK (health_check_status IN (
        'healthy', 'unhealthy', 'unknown', 'degraded'
    )),
    last_health_check_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_container_provisioning IS 'Track container provisioning for each tenant';
COMMENT ON COLUMN sales_container_provisioning.container_config IS 'JSON: {"size": "small", "region": "us-east-1", "replicas": 1}';

CREATE INDEX IF NOT EXISTS idx_sales_container_provisioning_tenant ON sales_container_provisioning(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_container_provisioning_status ON sales_container_provisioning(provisioning_status) WHERE provisioning_status IN ('pending', 'provisioning', 'failed');
CREATE INDEX IF NOT EXISTS idx_sales_container_provisioning_health ON sales_container_provisioning(health_check_status) WHERE health_check_status IN ('unhealthy', 'degraded');

-- 5.4 Implementation Tasks
CREATE TABLE IF NOT EXISTS sales_implementation_tasks (
    task_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
    task_name VARCHAR(200) NOT NULL,
    task_description TEXT,
    task_type VARCHAR(50) NOT NULL CHECK (task_type IN (
        'data_migration', 'integration_setup', 'training', 'customization', 'testing'
    )),
    assigned_to UUID, -- References system_admin_users(admin_id)
    due_date TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    task_status VARCHAR(50) DEFAULT 'pending' CHECK (task_status IN (
        'pending', 'in_progress', 'completed', 'blocked', 'cancelled'
    )),
    completion_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_implementation_tasks IS 'Post-provisioning implementation tasks';

CREATE INDEX IF NOT EXISTS idx_sales_implementation_tasks_tenant ON sales_implementation_tasks(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_implementation_tasks_status ON sales_implementation_tasks(task_status) WHERE task_status IN ('pending', 'in_progress');
CREATE INDEX IF NOT EXISTS idx_sales_implementation_tasks_due ON sales_implementation_tasks(due_date) WHERE task_status IN ('pending', 'in_progress');

-- =====================================================
-- PART 6: LLM BDR/SDR (Phase 2 - High Priority)
-- =====================================================

-- 6.1 LLM BDR/SDR Configuration
CREATE TABLE IF NOT EXISTS sales_llm_agents (
    agent_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_name VARCHAR(100) NOT NULL, -- 'BDR_Agent_1', 'SDR_Agent_2'
    agent_type VARCHAR(50) NOT NULL CHECK (agent_type IN (
        'bdr', 'sdr', 'qualifier', 'closer', 'nurture'
    )),
    llm_provider VARCHAR(50) NOT NULL CHECK (llm_provider IN (
        'openai', 'anthropic', 'custom', 'multi'
    )),
    llm_model VARCHAR(100) NOT NULL, -- 'gpt-4', 'claude-3-opus'
    system_prompt TEXT NOT NULL,
    agent_persona JSONB, -- Personality, tone, style
    capabilities JSONB, -- What the agent can do
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

COMMENT ON TABLE sales_llm_agents IS 'LLM-powered sales agent configurations';
COMMENT ON COLUMN sales_llm_agents.agent_persona IS 'JSON: {"tone": "professional", "style": "consultative", "personality": "helpful"}';
COMMENT ON COLUMN sales_llm_agents.capabilities IS 'JSON: ["qualify_leads", "schedule_demos", "answer_questions", "handle_objections"]';

CREATE INDEX IF NOT EXISTS idx_sales_llm_agents_type ON sales_llm_agents(agent_type) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_sales_llm_agents_provider ON sales_llm_agents(llm_provider) WHERE is_active = TRUE;

-- 6.2 LLM Agent Conversations
CREATE TABLE IF NOT EXISTS sales_llm_conversations (
    conversation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_id UUID REFERENCES sales_llm_agents(agent_id),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    channel VARCHAR(50) NOT NULL CHECK (channel IN (
        'email', 'chat', 'sms', 'phone', 'linkedin', 'whatsapp'
    )),
    conversation_started_at TIMESTAMPTZ DEFAULT NOW(),
    conversation_ended_at TIMESTAMPTZ,
    message_count INTEGER DEFAULT 0,
    qualification_score DECIMAL(5,2), -- 0-100
    next_action_suggested VARCHAR(200),
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN (
        'active', 'completed', 'escalated', 'abandoned'
    )),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_llm_conversations IS 'Track LLM agent conversations with leads';

CREATE INDEX IF NOT EXISTS idx_sales_llm_conversations_agent ON sales_llm_conversations(agent_id);
CREATE INDEX IF NOT EXISTS idx_sales_llm_conversations_lead ON sales_llm_conversations(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_llm_conversations_status ON sales_llm_conversations(status) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_sales_llm_conversations_qualification ON sales_llm_conversations(qualification_score) WHERE qualification_score IS NOT NULL;

-- 6.3 LLM Agent Messages
CREATE TABLE IF NOT EXISTS sales_llm_messages (
    message_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID REFERENCES sales_llm_conversations(conversation_id) ON DELETE CASCADE,
    sender_type VARCHAR(50) NOT NULL CHECK (sender_type IN (
        'agent', 'lead', 'human_rep'
    )),
    message_content TEXT NOT NULL,
    llm_metadata JSONB, -- Tokens used, model version, etc.
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    is_approved BOOLEAN DEFAULT TRUE, -- Human approval for sensitive messages
    approved_by UUID, -- References system_admin_users(admin_id)
    approved_at TIMESTAMPTZ
);

COMMENT ON TABLE sales_llm_messages IS 'Individual messages in LLM agent conversations';
COMMENT ON COLUMN sales_llm_messages.llm_metadata IS 'JSON: {"tokens_used": 150, "model": "gpt-4", "cost": 0.002}';

CREATE INDEX IF NOT EXISTS idx_sales_llm_messages_conversation ON sales_llm_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_sales_llm_messages_sent ON sales_llm_messages(sent_at DESC);

-- 6.4 LLM Agent Performance
CREATE TABLE IF NOT EXISTS sales_llm_performance (
    performance_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_id UUID REFERENCES sales_llm_agents(agent_id),
    date DATE NOT NULL,
    conversations_started INTEGER DEFAULT 0,
    conversations_completed INTEGER DEFAULT 0,
    qualifications_achieved INTEGER DEFAULT 0,
    conversions_achieved INTEGER DEFAULT 0,
    avg_qualification_score DECIMAL(5,2),
    total_tokens_used INTEGER DEFAULT 0,
    cost_per_conversation DECIMAL(10,4),
    total_cost DECIMAL(10,2) GENERATED ALWAYS AS (
        COALESCE(conversations_completed, 0) * COALESCE(cost_per_conversation, 0)
    ) STORED,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(agent_id, date)
);

COMMENT ON TABLE sales_llm_performance IS 'Daily performance metrics for LLM agents';

CREATE INDEX IF NOT EXISTS idx_sales_llm_performance_agent ON sales_llm_performance(agent_id);
CREATE INDEX IF NOT EXISTS idx_sales_llm_performance_date ON sales_llm_performance(date DESC);

-- =====================================================
-- PART 7: REMINDERS, NUDGES, SCRIPTS (Phase 2 - High Priority)
-- =====================================================

-- 7.1 Sales Reminders
CREATE TABLE IF NOT EXISTS sales_reminders (
    reminder_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    reminder_type VARCHAR(50) NOT NULL CHECK (reminder_type IN (
        'follow_up', 'demo_scheduled', 'proposal_due', 'contract_review', 
        'payment_due', 'renewal_approaching', 'custom'
    )),
    reminder_message TEXT NOT NULL,
    due_date TIMESTAMPTZ NOT NULL,
    assigned_to UUID, -- References system_admin_users(admin_id)
    reminder_status VARCHAR(50) DEFAULT 'pending' CHECK (reminder_status IN (
        'pending', 'sent', 'acknowledged', 'completed', 'snoozed', 'cancelled'
    )),
    sent_at TIMESTAMPTZ,
    acknowledged_at TIMESTAMPTZ,
    snooze_until TIMESTAMPTZ,
    completion_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_reminders IS 'Automated reminders for sales activities';

CREATE INDEX IF NOT EXISTS idx_sales_reminders_lead ON sales_reminders(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_reminders_due ON sales_reminders(due_date) WHERE reminder_status = 'pending';
CREATE INDEX IF NOT EXISTS idx_sales_reminders_assigned ON sales_reminders(assigned_to) WHERE reminder_status IN ('pending', 'sent');

-- 7.2 Sales Nudges
CREATE TABLE IF NOT EXISTS sales_nudges (
    nudge_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    nudge_type VARCHAR(50) NOT NULL CHECK (nudge_type IN (
        'engagement', 'urgency', 'social_proof', 'personalization', 'value_prop'
    )),
    nudge_content TEXT NOT NULL,
    nudge_channel VARCHAR(50) NOT NULL CHECK (nudge_channel IN (
        'email', 'sms', 'in_app', 'push', 'linkedin'
    )),
    trigger_condition JSONB NOT NULL, -- When to send nudge
    sent_at TIMESTAMPTZ,
    response_received BOOLEAN DEFAULT FALSE,
    response_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_nudges IS 'Automated engagement nudges to leads';
COMMENT ON COLUMN sales_nudges.trigger_condition IS 'JSON: {"inactivity_days": 3, "stage": "qualified", "action": "send_nudge"}';

CREATE INDEX IF NOT EXISTS idx_sales_nudges_lead ON sales_nudges(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_nudges_sent ON sales_nudges(sent_at DESC);

-- 7.3 Sales Scripts Library
CREATE TABLE IF NOT EXISTS sales_scripts (
    script_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    script_name VARCHAR(200) NOT NULL,
    script_type VARCHAR(50) NOT NULL CHECK (script_type IN (
        'cold_call', 'demo', 'qualification', 'objection_handling', 
        'closing', 'follow_up', 'custom'
    )),
    script_content TEXT NOT NULL,
    use_case TEXT,
    target_audience JSONB, -- Who this script is for
    success_metrics JSONB, -- Expected outcomes
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_scripts IS 'Library of sales scripts for different scenarios';
COMMENT ON COLUMN sales_scripts.target_audience IS 'JSON: {"practice_areas": ["PI"], "firm_size": "5-20"}';
COMMENT ON COLUMN sales_scripts.success_metrics IS 'JSON: {"expected_response_rate": 0.15, "expected_qualification_rate": 0.30}';

CREATE INDEX IF NOT EXISTS idx_sales_scripts_type ON sales_scripts(script_type) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_sales_scripts_active ON sales_scripts(is_active) WHERE is_active = TRUE;

-- 7.4 Script Usage Tracking
CREATE TABLE IF NOT EXISTS sales_script_usage (
    usage_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    script_id UUID REFERENCES sales_scripts(script_id),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    used_by UUID, -- References system_admin_users(admin_id)
    used_at TIMESTAMPTZ DEFAULT NOW(),
    outcome VARCHAR(50) CHECK (outcome IN (
        'positive', 'neutral', 'negative', 'converted', 'qualified'
    )),
    feedback TEXT
);

COMMENT ON TABLE sales_script_usage IS 'Track usage and performance of sales scripts';

CREATE INDEX IF NOT EXISTS idx_sales_script_usage_script ON sales_script_usage(script_id);
CREATE INDEX IF NOT EXISTS idx_sales_script_usage_lead ON sales_script_usage(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_script_usage_outcome ON sales_script_usage(outcome);

-- =====================================================
-- PART 8: CALENDAR, DEMOS, MEETINGS (Phase 2 - High Priority)
-- =====================================================

-- 8.1 Demo Scheduling
CREATE TABLE IF NOT EXISTS sales_demos (
    demo_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    demo_type VARCHAR(50) NOT NULL CHECK (demo_type IN (
        'product_demo', 'custom_demo', 'webinar', 'recorded', 'interactive'
    )),
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    demo_url TEXT, -- Zoom, Google Meet, etc.
    demo_script_id UUID REFERENCES sales_scripts(script_id),
    presenter_id UUID, -- References system_admin_users(admin_id)
    attendee_count INTEGER DEFAULT 0,
    demo_status VARCHAR(50) DEFAULT 'scheduled' CHECK (demo_status IN (
        'scheduled', 'completed', 'cancelled', 'no_show', 'rescheduled'
    )),
    completed_at TIMESTAMPTZ,
    feedback_score INTEGER CHECK (feedback_score >= 1 AND feedback_score <= 5),
    feedback_notes TEXT,
    recording_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_demos IS 'Schedule and track product demos';

CREATE INDEX IF NOT EXISTS idx_sales_demos_lead ON sales_demos(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_demos_scheduled ON sales_demos(scheduled_at) WHERE demo_status = 'scheduled';
CREATE INDEX IF NOT EXISTS idx_sales_demos_presenter ON sales_demos(presenter_id) WHERE demo_status = 'scheduled';

-- 8.2 Meeting Management
CREATE TABLE IF NOT EXISTS sales_meetings (
    meeting_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    meeting_type VARCHAR(50) NOT NULL CHECK (meeting_type IN (
        'discovery', 'proposal', 'negotiation', 'onboarding', 'check_in', 'custom'
    )),
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER DEFAULT 60,
    meeting_url TEXT,
    agenda TEXT,
    attendees JSONB, -- Array of attendee info
    meeting_status VARCHAR(50) DEFAULT 'scheduled' CHECK (meeting_status IN (
        'scheduled', 'completed', 'cancelled', 'rescheduled'
    )),
    completed_at TIMESTAMPTZ,
    meeting_notes TEXT,
    action_items JSONB,
    next_meeting_scheduled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_meetings IS 'Manage sales meetings with leads';
COMMENT ON COLUMN sales_meetings.attendees IS 'JSON array: [{"name": "John Doe", "email": "john@firm.com", "role": "decision_maker"}, ...]';
COMMENT ON COLUMN sales_meetings.action_items IS 'JSON array: [{"item": "Send proposal", "assigned_to": "rep_id", "due_date": "2025-01-20"}, ...]';

CREATE INDEX IF NOT EXISTS idx_sales_meetings_lead ON sales_meetings(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_meetings_scheduled ON sales_meetings(scheduled_at) WHERE meeting_status = 'scheduled';

-- 8.3 Calendar Integration
CREATE TABLE IF NOT EXISTS sales_calendar_integrations (
    integration_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID, -- References system_admin_users(admin_id)
    calendar_provider VARCHAR(50) NOT NULL CHECK (calendar_provider IN (
        'google', 'outlook', 'calendly', 'apple', 'custom'
    )),
    calendar_id TEXT NOT NULL,
    access_token_encrypted TEXT, -- Encrypted OAuth token
    refresh_token_encrypted TEXT,
    sync_enabled BOOLEAN DEFAULT TRUE,
    last_synced_at TIMESTAMPTZ,
    sync_status VARCHAR(50) DEFAULT 'active' CHECK (sync_status IN (
        'active', 'error', 'expired', 'disconnected'
    )),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, calendar_provider)
);

COMMENT ON TABLE sales_calendar_integrations IS 'Calendar integrations for sales reps';

CREATE INDEX IF NOT EXISTS idx_sales_calendar_integrations_user ON sales_calendar_integrations(user_id);
CREATE INDEX IF NOT EXISTS idx_sales_calendar_integrations_status ON sales_calendar_integrations(sync_status) WHERE sync_status = 'active';

-- =====================================================
-- PART 9: QUALIFICATION & CLOSING (Phase 2 - High Priority)
-- =====================================================

-- 9.1 Qualification Framework
CREATE TABLE IF NOT EXISTS sales_qualification_criteria (
    criteria_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    criteria_name VARCHAR(100) NOT NULL, -- 'BANT', 'MEDDIC', 'custom'
    qualification_questions JSONB NOT NULL, -- Array of questions
    scoring_rules JSONB NOT NULL, -- How to score answers
    minimum_score DECIMAL(5,2), -- Minimum to be considered qualified
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_qualification_criteria IS 'Qualification frameworks (BANT, MEDDIC, etc.)';
COMMENT ON COLUMN sales_qualification_criteria.qualification_questions IS 'JSON array: [{"question": "What is your budget?", "weight": 25, "type": "number"}, ...]';
COMMENT ON COLUMN sales_qualification_criteria.scoring_rules IS 'JSON: {"budget": {">10000": 25, "5000-10000": 15, "<5000": 5}, ...}';

CREATE INDEX IF NOT EXISTS idx_sales_qualification_criteria_active ON sales_qualification_criteria(is_active) WHERE is_active = TRUE;

-- 9.2 Lead Qualification Records
CREATE TABLE IF NOT EXISTS sales_qualifications (
    qualification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    criteria_id UUID REFERENCES sales_qualification_criteria(criteria_id),
    qualified_by UUID, -- References system_admin_users(admin_id)
    qualification_date TIMESTAMPTZ DEFAULT NOW(),
    qualification_score DECIMAL(5,2) NOT NULL, -- 0-100
    is_qualified BOOLEAN DEFAULT FALSE, -- Calculated via trigger or application logic
    qualification_answers JSONB, -- Answers to qualification questions
    qualification_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_qualifications IS 'Qualification assessments for leads';
COMMENT ON COLUMN sales_qualifications.qualification_answers IS 'JSON: {"budget": 15000, "authority": "yes", "need": "high", "timeline": "30_days"}';

CREATE INDEX IF NOT EXISTS idx_sales_qualifications_lead ON sales_qualifications(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_qualifications_qualified ON sales_qualifications(is_qualified) WHERE is_qualified = TRUE;
CREATE INDEX IF NOT EXISTS idx_sales_qualifications_score ON sales_qualifications(qualification_score DESC);

-- 9.3 Follow-up Automation
CREATE TABLE IF NOT EXISTS sales_followups (
    followup_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    followup_type VARCHAR(50) NOT NULL CHECK (followup_type IN (
        'email', 'call', 'meeting', 'proposal', 'contract', 'custom'
    )),
    scheduled_at TIMESTAMPTZ NOT NULL,
    followup_content TEXT,
    assigned_to UUID, -- References system_admin_users(admin_id)
    followup_status VARCHAR(50) DEFAULT 'scheduled' CHECK (followup_status IN (
        'scheduled', 'completed', 'skipped', 'cancelled'
    )),
    completed_at TIMESTAMPTZ,
    response_received BOOLEAN DEFAULT FALSE,
    next_followup_scheduled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_followups IS 'Automated follow-up scheduling and tracking';

CREATE INDEX IF NOT EXISTS idx_sales_followups_lead ON sales_followups(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_followups_scheduled ON sales_followups(scheduled_at) WHERE followup_status = 'scheduled';
CREATE INDEX IF NOT EXISTS idx_sales_followups_assigned ON sales_followups(assigned_to) WHERE followup_status = 'scheduled';

-- 9.4 Closing Activities
CREATE TABLE IF NOT EXISTS sales_closing_activities (
    activity_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES leads(lead_id) ON DELETE CASCADE,
    activity_type VARCHAR(50) NOT NULL CHECK (activity_type IN (
        'proposal_sent', 'contract_sent', 'negotiation', 'signature_request', 
        'payment_collected', 'onboarding_scheduled', 'custom'
    )),
    scheduled_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    activity_status VARCHAR(50) DEFAULT 'pending' CHECK (activity_status IN (
        'pending', 'completed', 'rejected', 'cancelled'
    )),
    outcome VARCHAR(50) CHECK (outcome IN (
        'won', 'lost', 'pending', 'negotiating'
    )),
    closing_value DECIMAL(10,2), -- Deal value
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_closing_activities IS 'Track closing activities and deal progression';

CREATE INDEX IF NOT EXISTS idx_sales_closing_activities_lead ON sales_closing_activities(lead_id);
CREATE INDEX IF NOT EXISTS idx_sales_closing_activities_status ON sales_closing_activities(activity_status) WHERE activity_status = 'pending';
CREATE INDEX IF NOT EXISTS idx_sales_closing_activities_outcome ON sales_closing_activities(outcome) WHERE outcome = 'won';

-- =====================================================
-- TRIGGERS & FUNCTIONS
-- =====================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply update_timestamp trigger to all tables with updated_at
DO $$
DECLARE
    table_name TEXT;
    tables_to_update TEXT[] := ARRAY[
        'billing_usage_pricing_rules',
        'billing_prepaid_credits',
        'billing_prepaid_balance',
        'sales_onboarding_templates',
        'sales_onboarding_tasks',
        'sales_onboarding_progress',
        'sales_pipeline_stages',
        'sales_cycle_tracking',
        'sales_stage_automation',
        'sales_provisioning_workflows',
        'sales_provisioning_executions',
        'sales_container_provisioning',
        'sales_implementation_tasks',
        'sales_llm_agents',
        'sales_llm_conversations',
        'sales_scripts',
        'sales_reminders',
        'sales_demos',
        'sales_meetings',
        'sales_calendar_integrations',
        'sales_qualification_criteria',
        'sales_followups',
        'sales_closing_activities'
    ];
BEGIN
    FOREACH table_name IN ARRAY tables_to_update
    LOOP
        EXECUTE format('
            DROP TRIGGER IF EXISTS trg_%s_updated ON %I;
            CREATE TRIGGER trg_%s_updated
            BEFORE UPDATE ON %I
            FOR EACH ROW
            EXECUTE FUNCTION update_timestamp();
        ', table_name, table_name, table_name, table_name);
    END LOOP;
END $$;

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
DO $$
DECLARE
    table_name TEXT;
    tables_to_secure TEXT[] := ARRAY[
        'billing_usage_pricing_rules',
        'billing_usage_invoice_items',
        'billing_prepaid_credits',
        'billing_prepaid_balance',
        'sales_onboarding_templates',
        'sales_onboarding_tasks',
        'sales_onboarding_progress',
        'sales_pipeline_stages',
        'sales_cycle_tracking',
        'sales_stage_automation',
        'sales_provisioning_workflows',
        'sales_provisioning_executions',
        'sales_container_provisioning',
        'sales_implementation_tasks',
        'sales_llm_agents',
        'sales_llm_conversations',
        'sales_llm_messages',
        'sales_llm_performance',
        'sales_reminders',
        'sales_nudges',
        'sales_scripts',
        'sales_script_usage',
        'sales_demos',
        'sales_meetings',
        'sales_calendar_integrations',
        'sales_qualification_criteria',
        'sales_qualifications',
        'sales_followups',
        'sales_closing_activities'
    ];
BEGIN
    FOREACH table_name IN ARRAY tables_to_secure
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', table_name);
        -- Admin access policy (simplified - adjust based on your auth system)
        EXECUTE format('
            DROP POLICY IF EXISTS admin_all_access ON %I;
            CREATE POLICY admin_all_access ON %I FOR ALL USING (TRUE);
        ', table_name, table_name);
    END LOOP;
END $$;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON SCHEMA public IS 'Phase 1 & Phase 2: Billing and Sales Automation - Migration 022';

