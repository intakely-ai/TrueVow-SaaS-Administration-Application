# 🔍 Gap Analysis: Billing & Sales Automation

**Date:** 2025-01-19  
**Status:** Comprehensive Analysis  
**Priority:** 🔴 **HIGH** - Critical for Operations

---

## 📋 Executive Summary

This document identifies gaps in:
1. **Billing/Subscription System** - Prepaid, postpaid, usage-based, outcome-based billing
2. **Sales & Operations Automation** - End-to-end sales cycle, onboarding, provisioning

**Current State:** Basic subscription billing exists. Advanced billing models and comprehensive sales automation are missing.

---

## 💰 PART 1: BILLING & SUBSCRIPTION GAPS

### **1.1 Current Billing Capabilities**

✅ **What Exists:**
- Basic subscription plans (`pricing_tiers`)
- Active subscriptions (`pricing_subscriptions`)
- Subscription history (`pricing_subscription_history`)
- Invoices (`billing_invoices`)
- Payment transactions (`billing_transactions`)
- Usage metrics tracking (`usage_metrics`)
- Discount codes (`pricing_discount_codes`)

❌ **What's Missing:**

---

### **1.2 Prepaid vs Postpaid Billing**

#### **Gap: No Prepaid Billing Support**

**Current State:**
- Only postpaid billing (invoice after usage)
- No prepaid credits/balance system
- No prepaid subscription plans

**Required Tables:**
```sql
-- MISSING: Prepaid Credits/Balance
CREATE TABLE billing_prepaid_credits (
    credit_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    credit_amount DECIMAL(10,2) NOT NULL,
    credit_type VARCHAR(50), -- 'subscription', 'usage', 'outcome'
    purchased_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    used_amount DECIMAL(10,2) DEFAULT 0,
    remaining_amount DECIMAL(10,2) GENERATED ALWAYS AS (credit_amount - used_amount) STORED,
    status VARCHAR(50) DEFAULT 'active' -- 'active', 'expired', 'depleted'
);

-- MISSING: Prepaid Balance Tracking
CREATE TABLE billing_prepaid_balance (
    balance_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    total_credits DECIMAL(10,2) DEFAULT 0,
    used_credits DECIMAL(10,2) DEFAULT 0,
    available_credits DECIMAL(10,2) GENERATED ALWAYS AS (total_credits - used_credits) STORED,
    last_updated TIMESTAMPTZ DEFAULT NOW()
);
```

**Required Features:**
- [ ] Prepaid credit purchase flow
- [ ] Credit balance tracking
- [ ] Auto-deduction from prepaid balance
- [ ] Credit expiration management
- [ ] Low balance alerts
- [ ] Prepaid subscription plans

---

### **1.3 Usage-Based Billing**

#### **Gap: Limited Usage-Based Billing**

**Current State:**
- Usage metrics are tracked (`usage_metrics`)
- No automatic billing based on usage
- No per-unit pricing
- No tiered usage pricing

**Required Tables:**
```sql
-- MISSING: Usage-Based Pricing Rules
CREATE TABLE billing_usage_pricing_rules (
    rule_id UUID PRIMARY KEY,
    plan_id UUID REFERENCES pricing_tiers(plan_id),
    metric_type VARCHAR(50) NOT NULL, -- 'calls_intake', 'api_requests', 'storage_gb'
    pricing_model VARCHAR(50) NOT NULL, -- 'per_unit', 'tiered', 'volume_discount'
    base_price_per_unit DECIMAL(10,4) NOT NULL,
    included_units INTEGER DEFAULT 0, -- Free tier
    tier_1_max INTEGER, -- 0-1000 units
    tier_1_price DECIMAL(10,4),
    tier_2_max INTEGER, -- 1001-5000 units
    tier_2_price DECIMAL(10,4),
    tier_3_price DECIMAL(10,4), -- 5001+ units
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Usage-Based Invoice Line Items
CREATE TABLE billing_usage_invoice_items (
    item_id UUID PRIMARY KEY,
    invoice_id UUID REFERENCES billing_invoices(invoice_id),
    metric_type VARCHAR(50) NOT NULL,
    usage_period_start DATE NOT NULL,
    usage_period_end DATE NOT NULL,
    units_consumed DECIMAL(12,2) NOT NULL,
    included_units DECIMAL(12,2) DEFAULT 0,
    billable_units DECIMAL(12,2) GENERATED ALWAYS AS (GREATEST(units_consumed - included_units, 0)) STORED,
    unit_price DECIMAL(10,4) NOT NULL,
    line_total DECIMAL(10,2) GENERATED ALWAYS AS (billable_units * unit_price) STORED,
    pricing_rule_id UUID REFERENCES billing_usage_pricing_rules(rule_id)
);
```

**Required Features:**
- [ ] Per-unit pricing configuration
- [ ] Tiered usage pricing (volume discounts)
- [ ] Automatic usage-based invoice generation
- [ ] Overage billing
- [ ] Usage-based subscription plans
- [ ] Real-time usage cost calculation

---

### **1.4 Outcome-Based Billing**

#### **Gap: No Outcome-Based Billing**

**Current State:**
- No outcome tracking
- No success-based pricing
- No performance metrics for billing

**Required Tables:**
```sql
-- MISSING: Outcome Definitions
CREATE TABLE billing_outcome_definitions (
    outcome_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    outcome_name VARCHAR(100) NOT NULL, -- 'case_settled', 'client_signed', 'matter_closed'
    outcome_type VARCHAR(50) NOT NULL, -- 'settlement', 'retainer', 'conversion'
    success_criteria JSONB NOT NULL, -- {"min_amount": 10000, "within_days": 90}
    base_price DECIMAL(10,2) NOT NULL,
    success_multiplier DECIMAL(5,2) DEFAULT 1.0, -- 1.0 = 100%, 1.5 = 150%
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Outcome Tracking
CREATE TABLE billing_outcome_events (
    event_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    outcome_id UUID REFERENCES billing_outcome_definitions(outcome_id),
    matter_id UUID, -- References tenant app matter
    outcome_value DECIMAL(10,2), -- Settlement amount, retainer amount, etc.
    outcome_date DATE NOT NULL,
    success_achieved BOOLEAN GENERATED ALWAYS AS (
        CASE WHEN outcome_value >= (success_criteria->>'min_amount')::DECIMAL THEN TRUE ELSE FALSE END
    ) STORED,
    billing_amount DECIMAL(10,2) GENERATED ALWAYS AS (
        CASE WHEN success_achieved THEN base_price * success_multiplier ELSE base_price END
    ) STORED,
    invoiced_at TIMESTAMPTZ,
    invoice_id UUID REFERENCES billing_invoices(invoice_id)
);
```

**Required Features:**
- [ ] Outcome definition management
- [ ] Outcome event tracking
- [ ] Success criteria evaluation
- [ ] Performance-based pricing
- [ ] Outcome-based invoice generation
- [ ] Success metrics dashboard

---

### **1.5 Hybrid Billing Models**

#### **Gap: No Hybrid Billing Support**

**Required Features:**
- [ ] Base subscription + usage overage
- [ ] Prepaid credits + postpaid overage
- [ ] Outcome-based + usage-based hybrid
- [ ] Custom billing model configuration per tenant

**Required Tables:**
```sql
-- MISSING: Billing Model Configuration
CREATE TABLE billing_model_config (
    config_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    billing_model_type VARCHAR(50) NOT NULL, -- 'subscription', 'usage', 'outcome', 'hybrid'
    base_subscription_id UUID REFERENCES pricing_subscriptions(subscription_id),
    usage_rules_enabled BOOLEAN DEFAULT FALSE,
    outcome_rules_enabled BOOLEAN DEFAULT FALSE,
    prepaid_credits_enabled BOOLEAN DEFAULT FALSE,
    hybrid_config JSONB, -- Complex hybrid model configuration
    effective_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);
```

---

## 🚀 PART 2: SALES & OPERATIONS AUTOMATION GAPS

### **2.1 Current Sales Capabilities**

✅ **What Exists:**
- Basic leads table (`leads`)
- Lead conversion to tenant (`/api/v1/leads/[lead_id]/convert-to-tenant`)
- Basic tenant provisioning (`/api/v1/admin/tenant-instances/provision`)
- Marketing campaigns table (`marketing_campaigns`)

❌ **What's Missing:**

---

### **2.2 Onboarding Automation**

#### **Gap: Manual Onboarding Process**

**Current State:**
- Basic `onboarding_step` field in `core_tenants`
- No automated onboarding workflows
- No onboarding task management
- No onboarding progress tracking

**Required Tables:**
```sql
-- MISSING: Onboarding Workflow Templates
CREATE TABLE sales_onboarding_templates (
    template_id UUID PRIMARY KEY,
    template_name VARCHAR(100) NOT NULL,
    plan_slug VARCHAR(50), -- Which plan this template applies to
    workflow_steps JSONB NOT NULL, -- Array of step definitions
    estimated_duration_days INTEGER,
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Onboarding Tasks
CREATE TABLE sales_onboarding_tasks (
    task_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    template_id UUID REFERENCES sales_onboarding_templates(template_id),
    step_number INTEGER NOT NULL,
    task_name VARCHAR(200) NOT NULL,
    task_description TEXT,
    task_type VARCHAR(50) NOT NULL, -- 'manual', 'automated', 'approval'
    assigned_to UUID, -- References system_admin_users(admin_id)
    due_date TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    status VARCHAR(50) DEFAULT 'pending' -- 'pending', 'in_progress', 'completed', 'blocked'
);

-- MISSING: Onboarding Progress Tracking
CREATE TABLE sales_onboarding_progress (
    progress_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    template_id UUID REFERENCES sales_onboarding_templates(template_id),
    total_steps INTEGER NOT NULL,
    completed_steps INTEGER DEFAULT 0,
    progress_percentage DECIMAL(5,2) GENERATED ALWAYS AS (
        (completed_steps::DECIMAL / total_steps::DECIMAL) * 100
    ) STORED,
    current_step INTEGER DEFAULT 1,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    estimated_completion_date DATE
);
```

**Required Features:**
- [ ] Automated onboarding workflow engine
- [ ] Task assignment and tracking
- [ ] Onboarding email sequences
- [ ] Progress dashboards
- [ ] Automated step completion triggers
- [ ] Onboarding completion notifications

---

### **2.3 Outbound Marketing (Channel-Wise)**

#### **Gap: No Channel-Specific Outbound Automation**

**Current State:**
- Basic `marketing_campaigns` table exists
- No channel-specific automation
- No channel performance tracking
- No channel attribution

**Required Tables:**
```sql
-- MISSING: Outbound Channel Configuration
CREATE TABLE sales_outbound_channels (
    channel_id UUID PRIMARY KEY,
    channel_name VARCHAR(100) NOT NULL, -- 'linkedin', 'email', 'cold_call', 'direct_mail'
    channel_type VARCHAR(50) NOT NULL, -- 'digital', 'phone', 'mail', 'social'
    is_active BOOLEAN DEFAULT TRUE,
    daily_limit INTEGER, -- Max contacts per day
    rate_limit_per_hour INTEGER,
    cost_per_contact DECIMAL(10,2),
    api_integration_config JSONB -- Channel-specific API config
);

-- MISSING: Outbound Campaign Execution
CREATE TABLE sales_outbound_campaigns (
    campaign_id UUID PRIMARY KEY,
    campaign_name VARCHAR(200) NOT NULL,
    channel_id UUID REFERENCES sales_outbound_channels(channel_id),
    target_segment JSONB, -- Target criteria
    campaign_script TEXT, -- LLM-generated or manual script
    start_date DATE NOT NULL,
    end_date DATE,
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'scheduled', 'active', 'paused', 'completed'
    total_contacts INTEGER DEFAULT 0,
    contacted_count INTEGER DEFAULT 0,
    response_count INTEGER DEFAULT 0,
    conversion_count INTEGER DEFAULT 0
);

-- MISSING: Outbound Contact Attempts
CREATE TABLE sales_outbound_attempts (
    attempt_id UUID PRIMARY KEY,
    campaign_id UUID REFERENCES sales_outbound_campaigns(campaign_id),
    lead_id UUID REFERENCES leads(lead_id),
    channel_id UUID REFERENCES sales_outbound_channels(channel_id),
    attempt_date TIMESTAMPTZ DEFAULT NOW(),
    attempt_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'opened', 'responded', 'failed'
    response_received BOOLEAN DEFAULT FALSE,
    response_data JSONB, -- Channel-specific response data
    next_followup_date TIMESTAMPTZ
);
```

**Required Features:**
- [ ] Multi-channel outbound automation
- [ ] Channel-specific API integrations (LinkedIn, email, phone)
- [ ] Automated sequence execution
- [ ] Response tracking per channel
- [ ] Channel performance analytics
- [ ] A/B testing for channels

---

### **2.4 Inbound Marketing Automation**

#### **Gap: No Inbound Lead Processing Automation**

**Required Tables:**
```sql
-- MISSING: Inbound Lead Sources
CREATE TABLE sales_inbound_sources (
    source_id UUID PRIMARY KEY,
    source_name VARCHAR(100) NOT NULL, -- 'website_form', 'chatbot', 'landing_page', 'referral'
    source_url TEXT,
    utm_campaign VARCHAR(100),
    utm_source VARCHAR(100),
    utm_medium VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Inbound Lead Processing Rules
CREATE TABLE sales_inbound_rules (
    rule_id UUID PRIMARY KEY,
    source_id UUID REFERENCES sales_inbound_sources(source_id),
    trigger_condition JSONB NOT NULL, -- {"firm_size": ">10", "practice_area": "personal_injury"}
    action_type VARCHAR(50) NOT NULL, -- 'auto_qualify', 'assign_rep', 'send_email', 'create_task'
    action_config JSONB NOT NULL, -- Action-specific configuration
    priority INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Inbound Lead Processing Log
CREATE TABLE sales_inbound_processing_log (
    log_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES leads(lead_id),
    source_id UUID REFERENCES sales_inbound_sources(source_id),
    rule_id UUID REFERENCES sales_inbound_rules(rule_id),
    processing_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    actions_taken JSONB, -- Array of actions executed
    processing_time_ms INTEGER,
    error_message TEXT,
    processed_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Required Features:**
- [ ] Automated lead capture from multiple sources
- [ ] Lead qualification rules engine
- [ ] Auto-assignment to sales reps
- [ ] Automated welcome sequences
- [ ] Lead scoring automation
- [ ] Duplicate detection

---

### **2.5 Go-to-Market & Outreach Automation**

#### **Gap: No GTM Strategy Automation**

**Required Tables:**
```sql
-- MISSING: GTM Strategy Templates
CREATE TABLE sales_gtm_strategies (
    strategy_id UUID PRIMARY KEY,
    strategy_name VARCHAR(200) NOT NULL,
    target_market JSONB NOT NULL, -- {"practice_areas": ["PI"], "firm_size": "5-20", "regions": ["CA"]}
    outreach_channels TEXT[] NOT NULL, -- ['linkedin', 'email', 'webinar']
    messaging_theme VARCHAR(200),
    success_metrics JSONB, -- {"target_leads": 100, "target_conversions": 10}
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Outreach Sequences
CREATE TABLE sales_outreach_sequences (
    sequence_id UUID PRIMARY KEY,
    strategy_id UUID REFERENCES sales_gtm_strategies(strategy_id),
    sequence_name VARCHAR(200) NOT NULL,
    sequence_steps JSONB NOT NULL, -- Array of touchpoints
    total_duration_days INTEGER,
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Outreach Execution
CREATE TABLE sales_outreach_executions (
    execution_id UUID PRIMARY KEY,
    sequence_id UUID REFERENCES sales_outreach_sequences(sequence_id),
    lead_id UUID REFERENCES leads(lead_id),
    current_step INTEGER DEFAULT 1,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    next_action_date TIMESTAMPTZ,
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'paused', 'completed', 'unsubscribed'
    completion_rate DECIMAL(5,2)
);
```

**Required Features:**
- [ ] GTM strategy templates
- [ ] Multi-touchpoint sequences
- [ ] Automated sequence execution
- [ ] Response-based sequence branching
- [ ] Sequence performance analytics

---

### **2.6 LLM-Based BDRs and SDRs**

#### **Gap: No AI-Powered Sales Automation**

**Required Tables:**
```sql
-- MISSING: LLM BDR/SDR Configuration
CREATE TABLE sales_llm_agents (
    agent_id UUID PRIMARY KEY,
    agent_name VARCHAR(100) NOT NULL, -- 'BDR_Agent_1', 'SDR_Agent_2'
    agent_type VARCHAR(50) NOT NULL, -- 'bdr', 'sdr', 'qualifier', 'closer'
    llm_provider VARCHAR(50) NOT NULL, -- 'openai', 'anthropic', 'custom'
    llm_model VARCHAR(100) NOT NULL, -- 'gpt-4', 'claude-3-opus'
    system_prompt TEXT NOT NULL,
    agent_persona JSONB, -- Personality, tone, style
    capabilities JSONB, -- What the agent can do
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: LLM Agent Conversations
CREATE TABLE sales_llm_conversations (
    conversation_id UUID PRIMARY KEY,
    agent_id UUID REFERENCES sales_llm_agents(agent_id),
    lead_id UUID REFERENCES leads(lead_id),
    channel VARCHAR(50) NOT NULL, -- 'email', 'chat', 'sms', 'phone'
    conversation_started_at TIMESTAMPTZ DEFAULT NOW(),
    conversation_ended_at TIMESTAMPTZ,
    message_count INTEGER DEFAULT 0,
    qualification_score DECIMAL(5,2), -- 0-100
    next_action_suggested VARCHAR(200),
    status VARCHAR(50) DEFAULT 'active' -- 'active', 'completed', 'escalated'
);

-- MISSING: LLM Agent Messages
CREATE TABLE sales_llm_messages (
    message_id UUID PRIMARY KEY,
    conversation_id UUID REFERENCES sales_llm_conversations(conversation_id),
    sender_type VARCHAR(50) NOT NULL, -- 'agent', 'lead', 'human_rep'
    message_content TEXT NOT NULL,
    llm_metadata JSONB, -- Tokens used, model version, etc.
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    is_approved BOOLEAN DEFAULT TRUE -- Human approval for sensitive messages
);

-- MISSING: LLM Agent Performance
CREATE TABLE sales_llm_performance (
    performance_id UUID PRIMARY KEY,
    agent_id UUID REFERENCES sales_llm_agents(agent_id),
    date DATE NOT NULL,
    conversations_started INTEGER DEFAULT 0,
    conversations_completed INTEGER DEFAULT 0,
    qualifications_achieved INTEGER DEFAULT 0,
    conversions_achieved INTEGER DEFAULT 0,
    avg_qualification_score DECIMAL(5,2),
    total_tokens_used INTEGER DEFAULT 0,
    cost_per_conversation DECIMAL(10,4)
);
```

**Required Features:**
- [ ] LLM agent configuration and management
- [ ] Multi-channel LLM conversations (email, chat, SMS)
- [ ] Automated lead qualification
- [ ] Conversation quality scoring
- [ ] Human-in-the-loop approval
- [ ] Agent performance analytics
- [ ] Cost tracking per agent

---

### **2.7 Sales Cycle Management**

#### **Gap: Basic Pipeline, No Advanced Cycle Management**

**Current State:**
- Basic `pipeline_stage` in `leads` table
- No stage transition automation
- No cycle time tracking
- No stage-specific actions

**Required Tables:**
```sql
-- MISSING: Sales Pipeline Stages Configuration
CREATE TABLE sales_pipeline_stages (
    stage_id UUID PRIMARY KEY,
    stage_name VARCHAR(100) NOT NULL,
    stage_code VARCHAR(50) NOT NULL UNIQUE, -- 'new', 'contacted', 'qualified', etc.
    display_order INTEGER NOT NULL,
    is_terminal BOOLEAN DEFAULT FALSE, -- 'won', 'lost' are terminal
    expected_duration_days INTEGER, -- How long leads should stay in this stage
    auto_advance_rules JSONB, -- Conditions for auto-advancing
    required_actions JSONB, -- Actions required before advancing
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Sales Cycle Tracking
CREATE TABLE sales_cycle_tracking (
    cycle_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES leads(lead_id),
    current_stage_id UUID REFERENCES sales_pipeline_stages(stage_id),
    entered_stage_at TIMESTAMPTZ DEFAULT NOW(),
    stage_duration_days INTEGER GENERATED ALWAYS AS (
        EXTRACT(EPOCH FROM (NOW() - entered_stage_at)) / 86400
    ) STORED,
    total_cycle_days INTEGER,
    stage_transitions JSONB, -- History of stage changes
    next_stage_id UUID REFERENCES sales_pipeline_stages(stage_id),
    is_stuck BOOLEAN GENERATED ALWAYS AS (
        CASE WHEN stage_duration_days > expected_duration_days THEN TRUE ELSE FALSE END
    ) STORED
);

-- MISSING: Stage Transition Automation
CREATE TABLE sales_stage_automation (
    automation_id UUID PRIMARY KEY,
    from_stage_id UUID REFERENCES sales_pipeline_stages(stage_id),
    to_stage_id UUID REFERENCES sales_pipeline_stages(stage_id),
    trigger_condition JSONB NOT NULL, -- Conditions for transition
    action_type VARCHAR(50) NOT NULL, -- 'auto_advance', 'notify_rep', 'create_task'
    action_config JSONB NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);
```

**Required Features:**
- [ ] Configurable pipeline stages
- [ ] Automated stage transitions
- [ ] Cycle time tracking
- [ ] Stuck lead detection
- [ ] Stage-specific automation rules
- [ ] Pipeline analytics

---

### **2.8 Reminders, Nudges, and Scripts**

#### **Gap: No Automated Reminder System**

**Required Tables:**
```sql
-- MISSING: Sales Reminders
CREATE TABLE sales_reminders (
    reminder_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES leads(lead_id),
    reminder_type VARCHAR(50) NOT NULL, -- 'follow_up', 'demo_scheduled', 'proposal_due', 'contract_review'
    reminder_message TEXT NOT NULL,
    due_date TIMESTAMPTZ NOT NULL,
    assigned_to UUID, -- References system_admin_users(admin_id)
    reminder_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'acknowledged', 'completed', 'snoozed'
    sent_at TIMESTAMPTZ,
    acknowledged_at TIMESTAMPTZ,
    snooze_until TIMESTAMPTZ,
    completion_notes TEXT
);

-- MISSING: Sales Nudges
CREATE TABLE sales_nudges (
    nudge_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES leads(lead_id),
    nudge_type VARCHAR(50) NOT NULL, -- 'engagement', 'urgency', 'social_proof', 'personalization'
    nudge_content TEXT NOT NULL,
    nudge_channel VARCHAR(50) NOT NULL, -- 'email', 'sms', 'in_app', 'push'
    trigger_condition JSONB NOT NULL, -- When to send nudge
    sent_at TIMESTAMPTZ,
    response_received BOOLEAN DEFAULT FALSE,
    response_data JSONB
);

-- MISSING: Sales Scripts Library
CREATE TABLE sales_scripts (
    script_id UUID PRIMARY KEY,
    script_name VARCHAR(200) NOT NULL,
    script_type VARCHAR(50) NOT NULL, -- 'cold_call', 'demo', 'qualification', 'objection_handling'
    script_content TEXT NOT NULL,
    use_case TEXT,
    target_audience JSONB, -- Who this script is for
    success_metrics JSONB, -- Expected outcomes
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- MISSING: Script Usage Tracking
CREATE TABLE sales_script_usage (
    usage_id UUID PRIMARY KEY,
    script_id UUID REFERENCES sales_scripts(script_id),
    lead_id UUID REFERENCES leads(lead_id),
    used_by UUID, -- References system_admin_users(admin_id)
    used_at TIMESTAMPTZ DEFAULT NOW(),
    outcome VARCHAR(50), -- 'positive', 'neutral', 'negative', 'converted'
    feedback TEXT
);
```

**Required Features:**
- [ ] Automated reminder system
- [ ] Smart nudge engine
- [ ] Script library management
- [ ] Script performance tracking
- [ ] LLM-generated personalized scripts
- [ ] Multi-channel reminder delivery

---

### **2.9 Calendars, Demos, and Meetings**

#### **Gap: No Integrated Calendar & Demo System**

**Required Tables:**
```sql
-- MISSING: Demo Scheduling
CREATE TABLE sales_demos (
    demo_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES leads(lead_id),
    demo_type VARCHAR(50) NOT NULL, -- 'product_demo', 'custom_demo', 'webinar', 'recorded'
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    demo_url TEXT, -- Zoom, Google Meet, etc.
    demo_script_id UUID REFERENCES sales_scripts(script_id),
    presenter_id UUID, -- References system_admin_users(admin_id)
    attendee_count INTEGER DEFAULT 0,
    demo_status VARCHAR(50) DEFAULT 'scheduled', -- 'scheduled', 'completed', 'cancelled', 'no_show'
    completed_at TIMESTAMPTZ,
    feedback_score INTEGER, -- 1-5
    feedback_notes TEXT,
    recording_url TEXT
);

-- MISSING: Meeting Management
CREATE TABLE sales_meetings (
    meeting_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES leads(lead_id),
    meeting_type VARCHAR(50) NOT NULL, -- 'discovery', 'proposal', 'negotiation', 'onboarding'
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER DEFAULT 60,
    meeting_url TEXT,
    agenda TEXT,
    attendees JSONB, -- Array of attendee info
    meeting_status VARCHAR(50) DEFAULT 'scheduled', -- 'scheduled', 'completed', 'cancelled'
    completed_at TIMESTAMPTZ,
    meeting_notes TEXT,
    action_items JSONB,
    next_meeting_scheduled_at TIMESTAMPTZ
);

-- MISSING: Calendar Integration
CREATE TABLE sales_calendar_integrations (
    integration_id UUID PRIMARY KEY,
    user_id UUID, -- References system_admin_users(admin_id)
    calendar_provider VARCHAR(50) NOT NULL, -- 'google', 'outlook', 'calendly'
    calendar_id TEXT NOT NULL,
    access_token_encrypted TEXT, -- Encrypted OAuth token
    refresh_token_encrypted TEXT,
    sync_enabled BOOLEAN DEFAULT TRUE,
    last_synced_at TIMESTAMPTZ,
    sync_status VARCHAR(50) DEFAULT 'active' -- 'active', 'error', 'expired'
);
```

**Required Features:**
- [ ] Integrated calendar system
- [ ] Automated demo scheduling
- [ ] Meeting management
- [ ] Calendar sync (Google, Outlook)
- [ ] Automated meeting reminders
- [ ] Demo performance tracking
- [ ] Meeting notes automation

---

### **2.10 Qualification, Follow-ups, and Closing**

#### **Gap: No Automated Qualification & Closing**

**Required Tables:**
```sql
-- MISSING: Qualification Framework
CREATE TABLE sales_qualification_criteria (
    criteria_id UUID PRIMARY KEY,
    criteria_name VARCHAR(100) NOT NULL, -- 'BANT', 'MEDDIC', 'custom'
    qualification_questions JSONB NOT NULL, -- Array of questions
    scoring_rules JSONB NOT NULL, -- How to score answers
    minimum_score DECIMAL(5,2), -- Minimum to be considered qualified
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Lead Qualification Records
CREATE TABLE sales_qualifications (
    qualification_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES leads(lead_id),
    criteria_id UUID REFERENCES sales_qualification_criteria(criteria_id),
    qualified_by UUID, -- References system_admin_users(admin_id)
    qualification_date TIMESTAMPTZ DEFAULT NOW(),
    qualification_score DECIMAL(5,2) NOT NULL, -- 0-100
    is_qualified BOOLEAN GENERATED ALWAYS AS (
        CASE WHEN qualification_score >= minimum_score THEN TRUE ELSE FALSE END
    ) STORED,
    qualification_answers JSONB, -- Answers to qualification questions
    qualification_notes TEXT
);

-- MISSING: Follow-up Automation
CREATE TABLE sales_followups (
    followup_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES leads(lead_id),
    followup_type VARCHAR(50) NOT NULL, -- 'email', 'call', 'meeting', 'proposal'
    scheduled_at TIMESTAMPTZ NOT NULL,
    followup_content TEXT,
    assigned_to UUID, -- References system_admin_users(admin_id)
    followup_status VARCHAR(50) DEFAULT 'scheduled', -- 'scheduled', 'completed', 'skipped'
    completed_at TIMESTAMPTZ,
    response_received BOOLEAN DEFAULT FALSE,
    next_followup_scheduled_at TIMESTAMPTZ
);

-- MISSING: Closing Automation
CREATE TABLE sales_closing_activities (
    activity_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES leads(lead_id),
    activity_type VARCHAR(50) NOT NULL, -- 'proposal_sent', 'contract_sent', 'negotiation', 'signature_request'
    scheduled_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    activity_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed', 'rejected'
    outcome VARCHAR(50), -- 'won', 'lost', 'pending'
    closing_value DECIMAL(10,2), -- Deal value
    notes TEXT
);
```

**Required Features:**
- [ ] Automated qualification framework
- [ ] Qualification scoring
- [ ] Follow-up automation
- [ ] Closing activity tracking
- [ ] Automated proposal generation
- [ ] Contract management
- [ ] Signature tracking

---

### **2.11 Approval Process**

#### **Gap: No Approval Workflow System**

**Required Tables:**
```sql
-- MISSING: Approval Workflows
CREATE TABLE sales_approval_workflows (
    workflow_id UUID PRIMARY KEY,
    workflow_name VARCHAR(200) NOT NULL,
    workflow_type VARCHAR(50) NOT NULL, -- 'pricing', 'discount', 'custom_plan', 'contract'
    approval_steps JSONB NOT NULL, -- Array of approval steps
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Approval Requests
CREATE TABLE sales_approval_requests (
    request_id UUID PRIMARY KEY,
    workflow_id UUID REFERENCES sales_approval_workflows(workflow_id),
    lead_id UUID REFERENCES leads(lead_id),
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    request_type VARCHAR(50) NOT NULL,
    request_data JSONB NOT NULL, -- Request details
    requested_by UUID, -- References system_admin_users(admin_id)
    requested_at TIMESTAMPTZ DEFAULT NOW(),
    current_step INTEGER DEFAULT 1,
    approval_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'cancelled'
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    approval_notes TEXT
);

-- MISSING: Approval History
CREATE TABLE sales_approval_history (
    history_id UUID PRIMARY KEY,
    request_id UUID REFERENCES sales_approval_requests(request_id),
    step_number INTEGER NOT NULL,
    approver_id UUID, -- References system_admin_users(admin_id)
    action VARCHAR(50) NOT NULL, -- 'approved', 'rejected', 'delegated'
    action_date TIMESTAMPTZ DEFAULT NOW(),
    comments TEXT
);
```

**Required Features:**
- [ ] Configurable approval workflows
- [ ] Multi-level approvals
- [ ] Approval notifications
- [ ] Approval history tracking
- [ ] Escalation rules
- [ ] Delegation support

---

### **2.12 Provisioning & Implementation**

#### **Gap: Basic Provisioning, No Full Implementation**

**Current State:**
- Basic provisioning endpoint exists
- No automated provisioning workflow
- No implementation tracking
- No container orchestration

**Required Tables:**
```sql
-- MISSING: Provisioning Workflows
CREATE TABLE sales_provisioning_workflows (
    workflow_id UUID PRIMARY KEY,
    workflow_name VARCHAR(200) NOT NULL,
    workflow_type VARCHAR(50) NOT NULL, -- 'standard', 'enterprise', 'custom'
    provisioning_steps JSONB NOT NULL, -- Array of provisioning steps
    estimated_duration_minutes INTEGER,
    is_active BOOLEAN DEFAULT TRUE
);

-- MISSING: Provisioning Execution
CREATE TABLE sales_provisioning_executions (
    execution_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    workflow_id UUID REFERENCES sales_provisioning_workflows(workflow_id),
    execution_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'running', 'completed', 'failed'
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    current_step INTEGER DEFAULT 1,
    execution_log JSONB, -- Step-by-step execution log
    error_message TEXT,
    retry_count INTEGER DEFAULT 0
);

-- MISSING: Container Provisioning
CREATE TABLE sales_container_provisioning (
    container_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    container_type VARCHAR(50) NOT NULL, -- 'database', 'app_server', 'storage', 'cdn'
    container_provider VARCHAR(50) NOT NULL, -- 'supabase', 'aws', 'azure', 'gcp'
    container_config JSONB NOT NULL, -- Container configuration
    provisioning_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'provisioning', 'active', 'failed'
    provisioned_at TIMESTAMPTZ,
    container_url TEXT,
    container_credentials_encrypted TEXT, -- Encrypted credentials
    health_check_status VARCHAR(50) DEFAULT 'unknown', -- 'healthy', 'unhealthy', 'unknown'
    last_health_check_at TIMESTAMPTZ
);

-- MISSING: Implementation Tasks
CREATE TABLE sales_implementation_tasks (
    task_id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) REFERENCES core_tenants(tenant_id),
    task_name VARCHAR(200) NOT NULL,
    task_description TEXT,
    task_type VARCHAR(50) NOT NULL, -- 'data_migration', 'integration_setup', 'training', 'customization'
    assigned_to UUID, -- References system_admin_users(admin_id)
    due_date TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    task_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'blocked'
    completion_notes TEXT
);
```

**Required Features:**
- [ ] Automated provisioning workflows
- [ ] Container orchestration (Docker, Kubernetes)
- [ ] Database provisioning automation
- [ ] Implementation task management
- [ ] Health monitoring
- [ ] Automated rollback on failure
- [ ] Provisioning status dashboards

---

## 📊 SUMMARY: Priority Matrix

### **🔴 CRITICAL (Build First):**
1. **Usage-Based Billing** - Core revenue model
2. **Onboarding Automation** - Customer success
3. **Sales Cycle Management** - Sales efficiency
4. **Provisioning Automation** - Operational efficiency

### **🟡 HIGH (Build Next):**
5. **Prepaid Billing** - Revenue flexibility
6. **LLM BDR/SDR** - Sales automation
7. **Reminders & Nudges** - Engagement
8. **Calendar & Demo System** - Sales enablement

### **🟢 MEDIUM (Build Later):**
9. **Outcome-Based Billing** - Advanced pricing
10. **Outbound Marketing Automation** - Scale
11. **Inbound Marketing Automation** - Lead processing
12. **GTM Automation** - Strategy execution

### **⚪ LOW (Nice to Have):**
13. **Hybrid Billing Models** - Advanced use cases
14. **Approval Workflows** - Enterprise features

---

## 🎯 Next Steps

1. **Create Migration Scripts** for all missing tables
2. **Build API Endpoints** for each automation feature
3. **Implement Workflow Engines** for automation
4. **Create Admin UI** for configuration
5. **Build Analytics Dashboards** for monitoring

---

**Last Updated:** 2025-01-19

