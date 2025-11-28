-- =============================================================================
-- Table Verification Script
-- Generated: 2025-11-28 02:15:09
-- Purpose: Verify which tables exist in the database
-- =============================================================================
-- 
-- This script checks for table existence and reports missing tables.
-- Run this in Supabase SQL Editor to see which tables are missing.
--
-- Total tables expected: 240
-- =============================================================================


-- Table: addresses
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'addresses'
    ) THEN
        RAISE NOTICE 'MISSING: addresses (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: addresses';
    END IF;
END $$;


-- Table: ai_customer_service_capabilities
-- Defined in: 024_ai_customer_service_empathy.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'ai_customer_service_capabilities'
    ) THEN
        RAISE NOTICE 'MISSING: ai_customer_service_capabilities (from 024_ai_customer_service_empathy.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: ai_customer_service_capabilities';
    END IF;
END $$;


-- Table: ai_customer_service_config
-- Defined in: 024_ai_customer_service_empathy.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'ai_customer_service_config'
    ) THEN
        RAISE NOTICE 'MISSING: ai_customer_service_config (from 024_ai_customer_service_empathy.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: ai_customer_service_config';
    END IF;
END $$;


-- Table: ai_customer_service_conversations
-- Defined in: 024_ai_customer_service_empathy.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'ai_customer_service_conversations'
    ) THEN
        RAISE NOTICE 'MISSING: ai_customer_service_conversations (from 024_ai_customer_service_empathy.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: ai_customer_service_conversations';
    END IF;
END $$;


-- Table: ai_customer_service_responses
-- Defined in: 024_ai_customer_service_empathy.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'ai_customer_service_responses'
    ) THEN
        RAISE NOTICE 'MISSING: ai_customer_service_responses (from 024_ai_customer_service_empathy.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: ai_customer_service_responses';
    END IF;
END $$;


-- Table: ai_escalation_rules
-- Defined in: 024_ai_customer_service_empathy.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'ai_escalation_rules'
    ) THEN
        RAISE NOTICE 'MISSING: ai_escalation_rules (from 024_ai_customer_service_empathy.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: ai_escalation_rules';
    END IF;
END $$;


-- Table: analytics_events
-- Defined in: 025_analytics_events.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'analytics_events'
    ) THEN
        RAISE NOTICE 'MISSING: analytics_events (from 025_analytics_events.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: analytics_events';
    END IF;
END $$;


-- Table: analytics_report_schedules
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'analytics_report_schedules'
    ) THEN
        RAISE NOTICE 'MISSING: analytics_report_schedules (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: analytics_report_schedules';
    END IF;
END $$;


-- Table: analytics_reports
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'analytics_reports'
    ) THEN
        RAISE NOTICE 'MISSING: analytics_reports (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: analytics_reports';
    END IF;
END $$;


-- Table: analytics_snapshots
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'analytics_snapshots'
    ) THEN
        RAISE NOTICE 'MISSING: analytics_snapshots (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: analytics_snapshots';
    END IF;
END $$;


-- Table: appointments
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'appointments'
    ) THEN
        RAISE NOTICE 'MISSING: appointments (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: appointments';
    END IF;
END $$;


-- Table: attorney_calendar_configs
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'attorney_calendar_configs'
    ) THEN
        RAISE NOTICE 'MISSING: attorney_calendar_configs (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: attorney_calendar_configs';
    END IF;
END $$;


-- Table: audit_logs
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'audit_logs'
    ) THEN
        RAISE NOTICE 'MISSING: audit_logs (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: audit_logs';
    END IF;
END $$;


-- Table: auth_2fa_verification_attempts
-- Defined in: 021_sso_2fa_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'auth_2fa_verification_attempts'
    ) THEN
        RAISE NOTICE 'MISSING: auth_2fa_verification_attempts (from 021_sso_2fa_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: auth_2fa_verification_attempts';
    END IF;
END $$;


-- Table: auth_sso_providers
-- Defined in: 021_sso_2fa_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'auth_sso_providers'
    ) THEN
        RAISE NOTICE 'MISSING: auth_sso_providers (from 021_sso_2fa_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: auth_sso_providers';
    END IF;
END $$;


-- Table: auth_sso_sessions
-- Defined in: 021_sso_2fa_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'auth_sso_sessions'
    ) THEN
        RAISE NOTICE 'MISSING: auth_sso_sessions (from 021_sso_2fa_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: auth_sso_sessions';
    END IF;
END $$;


-- Table: auth_sso_user_mappings
-- Defined in: 021_sso_2fa_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'auth_sso_user_mappings'
    ) THEN
        RAISE NOTICE 'MISSING: auth_sso_user_mappings (from 021_sso_2fa_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: auth_sso_user_mappings';
    END IF;
END $$;


-- Table: auth_two_factor
-- Defined in: 021_sso_2fa_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'auth_two_factor'
    ) THEN
        RAISE NOTICE 'MISSING: auth_two_factor (from 021_sso_2fa_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: auth_two_factor';
    END IF;
END $$;


-- Table: billing_discounts
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_discounts'
    ) THEN
        RAISE NOTICE 'MISSING: billing_discounts (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_discounts';
    END IF;
END $$;


-- Table: billing_disputes
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_disputes'
    ) THEN
        RAISE NOTICE 'MISSING: billing_disputes (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_disputes';
    END IF;
END $$;


-- Table: billing_free_allocations
-- Defined in: 023_phase3_outcome_billing_marketing.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_free_allocations'
    ) THEN
        RAISE NOTICE 'MISSING: billing_free_allocations (from 023_phase3_outcome_billing_marketing.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_free_allocations';
    END IF;
END $$;


-- Table: billing_invoice_line_items
-- Defined in: 004_saas_admin_schema_improved.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_invoice_line_items'
    ) THEN
        RAISE NOTICE 'MISSING: billing_invoice_line_items (from 004_saas_admin_schema_improved.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_invoice_line_items';
    END IF;
END $$;


-- Table: billing_invoices
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_invoices'
    ) THEN
        RAISE NOTICE 'MISSING: billing_invoices (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_invoices';
    END IF;
END $$;


-- Table: billing_outcome_invoices
-- Defined in: 023_phase3_outcome_billing_marketing.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_outcome_invoices'
    ) THEN
        RAISE NOTICE 'MISSING: billing_outcome_invoices (from 023_phase3_outcome_billing_marketing.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_outcome_invoices';
    END IF;
END $$;


-- Table: billing_outcome_tracking
-- Defined in: 023_phase3_outcome_billing_marketing.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_outcome_tracking'
    ) THEN
        RAISE NOTICE 'MISSING: billing_outcome_tracking (from 023_phase3_outcome_billing_marketing.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_outcome_tracking';
    END IF;
END $$;


-- Table: billing_payments
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_payments'
    ) THEN
        RAISE NOTICE 'MISSING: billing_payments (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_payments';
    END IF;
END $$;


-- Table: billing_plans
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_plans'
    ) THEN
        RAISE NOTICE 'MISSING: billing_plans (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_plans';
    END IF;
END $$;


-- Table: billing_prepaid_balance
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_prepaid_balance'
    ) THEN
        RAISE NOTICE 'MISSING: billing_prepaid_balance (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_prepaid_balance';
    END IF;
END $$;


-- Table: billing_prepaid_credits
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_prepaid_credits'
    ) THEN
        RAISE NOTICE 'MISSING: billing_prepaid_credits (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_prepaid_credits';
    END IF;
END $$;


-- Table: billing_settlement_contributions
-- Defined in: 023_phase3_outcome_billing_marketing.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_settlement_contributions'
    ) THEN
        RAISE NOTICE 'MISSING: billing_settlement_contributions (from 023_phase3_outcome_billing_marketing.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_settlement_contributions';
    END IF;
END $$;


-- Table: billing_usage_invoice_items
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_usage_invoice_items'
    ) THEN
        RAISE NOTICE 'MISSING: billing_usage_invoice_items (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_usage_invoice_items';
    END IF;
END $$;


-- Table: billing_usage_pricing_rules
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'billing_usage_pricing_rules'
    ) THEN
        RAISE NOTICE 'MISSING: billing_usage_pricing_rules (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: billing_usage_pricing_rules';
    END IF;
END $$;


-- Table: campaign_tracking
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'campaign_tracking'
    ) THEN
        RAISE NOTICE 'MISSING: campaign_tracking (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: campaign_tracking';
    END IF;
END $$;


-- Table: communications_log
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'communications_log'
    ) THEN
        RAISE NOTICE 'MISSING: communications_log (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: communications_log';
    END IF;
END $$;


-- Table: compliance_checks
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'compliance_checks'
    ) THEN
        RAISE NOTICE 'MISSING: compliance_checks (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: compliance_checks';
    END IF;
END $$;


-- Table: contact_tags
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'contact_tags'
    ) THEN
        RAISE NOTICE 'MISSING: contact_tags (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: contact_tags';
    END IF;
END $$;


-- Table: contacts
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'contacts'
    ) THEN
        RAISE NOTICE 'MISSING: contacts (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: contacts';
    END IF;
END $$;


-- Table: core_addresses
-- Defined in: 006_create_missing_tables.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'core_addresses'
    ) THEN
        RAISE NOTICE 'MISSING: core_addresses (from 006_create_missing_tables.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: core_addresses';
    END IF;
END $$;


-- Table: core_bar_associations
-- Defined in: 006_create_missing_tables.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'core_bar_associations'
    ) THEN
        RAISE NOTICE 'MISSING: core_bar_associations (from 006_create_missing_tables.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: core_bar_associations';
    END IF;
END $$;


-- Table: custom_field_values
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'custom_field_values'
    ) THEN
        RAISE NOTICE 'MISSING: custom_field_values (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: custom_field_values';
    END IF;
END $$;


-- Table: custom_fields
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'custom_fields'
    ) THEN
        RAISE NOTICE 'MISSING: custom_fields (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: custom_fields';
    END IF;
END $$;


-- Table: customer_portal_access_tokens
-- Defined in: 021_customer_self_service_portal.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'customer_portal_access_tokens'
    ) THEN
        RAISE NOTICE 'MISSING: customer_portal_access_tokens (from 021_customer_self_service_portal.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: customer_portal_access_tokens';
    END IF;
END $$;


-- Table: customer_portal_preferences
-- Defined in: 021_customer_self_service_portal.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'customer_portal_preferences'
    ) THEN
        RAISE NOTICE 'MISSING: customer_portal_preferences (from 021_customer_self_service_portal.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: customer_portal_preferences';
    END IF;
END $$;


-- Table: customer_portal_sessions
-- Defined in: 021_customer_self_service_portal.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'customer_portal_sessions'
    ) THEN
        RAISE NOTICE 'MISSING: customer_portal_sessions (from 021_customer_self_service_portal.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: customer_portal_sessions';
    END IF;
END $$;


-- Table: customer_success_metrics
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'customer_success_metrics'
    ) THEN
        RAISE NOTICE 'MISSING: customer_success_metrics (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: customer_success_metrics';
    END IF;
END $$;


-- Table: firm_staff
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'firm_staff'
    ) THEN
        RAISE NOTICE 'MISSING: firm_staff (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: firm_staff';
    END IF;
END $$;


-- Table: intake_questions
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'intake_questions'
    ) THEN
        RAISE NOTICE 'MISSING: intake_questions (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: intake_questions';
    END IF;
END $$;


-- Table: intake_responses
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'intake_responses'
    ) THEN
        RAISE NOTICE 'MISSING: intake_responses (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: intake_responses';
    END IF;
END $$;


-- Table: intake_sessions
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'intake_sessions'
    ) THEN
        RAISE NOTICE 'MISSING: intake_sessions (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: intake_sessions';
    END IF;
END $$;


-- Table: integration_crm_sync_logs
-- Defined in: 014_crm_sync_logs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'integration_crm_sync_logs'
    ) THEN
        RAISE NOTICE 'MISSING: integration_crm_sync_logs (from 014_crm_sync_logs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: integration_crm_sync_logs';
    END IF;
END $$;


-- Table: integration_email_domains
-- Defined in: 012_central_tag_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'integration_email_domains'
    ) THEN
        RAISE NOTICE 'MISSING: integration_email_domains (from 012_central_tag_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: integration_email_domains';
    END IF;
END $$;


-- Table: integration_sync_logs
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'integration_sync_logs'
    ) THEN
        RAISE NOTICE 'MISSING: integration_sync_logs (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: integration_sync_logs';
    END IF;
END $$;


-- Table: integration_webhook_events
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'integration_webhook_events'
    ) THEN
        RAISE NOTICE 'MISSING: integration_webhook_events (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: integration_webhook_events';
    END IF;
END $$;


-- Table: invoice_line_items
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'invoice_line_items'
    ) THEN
        RAISE NOTICE 'MISSING: invoice_line_items (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: invoice_line_items';
    END IF;
END $$;


-- Table: invoices
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'invoices'
    ) THEN
        RAISE NOTICE 'MISSING: invoices (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: invoices';
    END IF;
END $$;


-- Table: lead_scoring_rules
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'lead_scoring_rules'
    ) THEN
        RAISE NOTICE 'MISSING: lead_scoring_rules (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: lead_scoring_rules';
    END IF;
END $$;


-- Table: lead_sources
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'lead_sources'
    ) THEN
        RAISE NOTICE 'MISSING: lead_sources (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: lead_sources';
    END IF;
END $$;


-- Table: leads
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'leads'
    ) THEN
        RAISE NOTICE 'MISSING: leads (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: leads';
    END IF;
END $$;


-- Table: marketing_blog_posts
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_blog_posts'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_blog_posts (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_blog_posts';
    END IF;
END $$;


-- Table: marketing_campaigns
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_campaigns'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_campaigns (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_campaigns';
    END IF;
END $$;


-- Table: marketing_channel_automation
-- Defined in: 023_phase3_outcome_billing_marketing.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_channel_automation'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_channel_automation (from 023_phase3_outcome_billing_marketing.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_channel_automation';
    END IF;
END $$;


-- Table: marketing_email_campaigns
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_email_campaigns'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_email_campaigns (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_email_campaigns';
    END IF;
END $$;


-- Table: marketing_gtm_strategies
-- Defined in: 023_phase3_outcome_billing_marketing.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_gtm_strategies'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_gtm_strategies (from 023_phase3_outcome_billing_marketing.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_gtm_strategies';
    END IF;
END $$;


-- Table: marketing_lead_processing
-- Defined in: 023_phase3_outcome_billing_marketing.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_lead_processing'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_lead_processing (from 023_phase3_outcome_billing_marketing.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_lead_processing';
    END IF;
END $$;


-- Table: marketing_sms_campaigns
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_sms_campaigns'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_sms_campaigns (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_sms_campaigns';
    END IF;
END $$;


-- Table: marketing_videos
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_videos'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_videos (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_videos';
    END IF;
END $$;


-- Table: marketing_welcome_sequence_executions
-- Defined in: 035_marketing_automation_phase3a.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_welcome_sequence_executions'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_welcome_sequence_executions (from 035_marketing_automation_phase3a.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_welcome_sequence_executions';
    END IF;
END $$;


-- Table: marketing_welcome_sequences
-- Defined in: 035_marketing_automation_phase3a.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_welcome_sequences'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_welcome_sequences (from 035_marketing_automation_phase3a.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_welcome_sequences';
    END IF;
END $$;


-- Table: marketing_whatsapp_campaigns
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'marketing_whatsapp_campaigns'
    ) THEN
        RAISE NOTICE 'MISSING: marketing_whatsapp_campaigns (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: marketing_whatsapp_campaigns';
    END IF;
END $$;


-- Table: module_llm_config
-- Defined in: 014_multi_llm_module_config.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'module_llm_config'
    ) THEN
        RAISE NOTICE 'MISSING: module_llm_config (from 014_multi_llm_module_config.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: module_llm_config';
    END IF;
END $$;


-- Table: module_llm_responses
-- Defined in: 014_multi_llm_module_config.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'module_llm_responses'
    ) THEN
        RAISE NOTICE 'MISSING: module_llm_responses (from 014_multi_llm_module_config.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: module_llm_responses';
    END IF;
END $$;


-- Table: notifications
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'notifications'
    ) THEN
        RAISE NOTICE 'MISSING: notifications (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: notifications';
    END IF;
END $$;


-- Table: organization_teams
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'organization_teams'
    ) THEN
        RAISE NOTICE 'MISSING: organization_teams (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: organization_teams';
    END IF;
END $$;


-- Table: partners
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'partners'
    ) THEN
        RAISE NOTICE 'MISSING: partners (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: partners';
    END IF;
END $$;


-- Table: practice_areas
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'practice_areas'
    ) THEN
        RAISE NOTICE 'MISSING: practice_areas (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: practice_areas';
    END IF;
END $$;


-- Table: pricing_plan_features
-- Defined in: 006_create_missing_tables.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'pricing_plan_features'
    ) THEN
        RAISE NOTICE 'MISSING: pricing_plan_features (from 006_create_missing_tables.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: pricing_plan_features';
    END IF;
END $$;


-- Table: pricing_subscription_history
-- Defined in: 006_create_missing_tables.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'pricing_subscription_history'
    ) THEN
        RAISE NOTICE 'MISSING: pricing_subscription_history (from 006_create_missing_tables.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: pricing_subscription_history';
    END IF;
END $$;


-- Table: report_runs
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'report_runs'
    ) THEN
        RAISE NOTICE 'MISSING: report_runs (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: report_runs';
    END IF;
END $$;


-- Table: report_templates
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'report_templates'
    ) THEN
        RAISE NOTICE 'MISSING: report_templates (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: report_templates';
    END IF;
END $$;


-- Table: role_change_logs
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'role_change_logs'
    ) THEN
        RAISE NOTICE 'MISSING: role_change_logs (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: role_change_logs';
    END IF;
END $$;


-- Table: role_permissions
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'role_permissions'
    ) THEN
        RAISE NOTICE 'MISSING: role_permissions (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: role_permissions';
    END IF;
END $$;


-- Table: sales_assignment_rules
-- Defined in: 035_marketing_automation_phase3a.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_assignment_rules'
    ) THEN
        RAISE NOTICE 'MISSING: sales_assignment_rules (from 035_marketing_automation_phase3a.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_assignment_rules';
    END IF;
END $$;


-- Table: sales_calendar_integrations
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_calendar_integrations'
    ) THEN
        RAISE NOTICE 'MISSING: sales_calendar_integrations (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_calendar_integrations';
    END IF;
END $$;


-- Table: sales_closing_activities
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_closing_activities'
    ) THEN
        RAISE NOTICE 'MISSING: sales_closing_activities (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_closing_activities';
    END IF;
END $$;


-- Table: sales_container_provisioning
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_container_provisioning'
    ) THEN
        RAISE NOTICE 'MISSING: sales_container_provisioning (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_container_provisioning';
    END IF;
END $$;


-- Table: sales_cycle_tracking
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_cycle_tracking'
    ) THEN
        RAISE NOTICE 'MISSING: sales_cycle_tracking (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_cycle_tracking';
    END IF;
END $$;


-- Table: sales_demos
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_demos'
    ) THEN
        RAISE NOTICE 'MISSING: sales_demos (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_demos';
    END IF;
END $$;


-- Table: sales_followups
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_followups'
    ) THEN
        RAISE NOTICE 'MISSING: sales_followups (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_followups';
    END IF;
END $$;


-- Table: sales_founding_members
-- Defined in: 023_phase3_outcome_billing_marketing.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_founding_members'
    ) THEN
        RAISE NOTICE 'MISSING: sales_founding_members (from 023_phase3_outcome_billing_marketing.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_founding_members';
    END IF;
END $$;


-- Table: sales_implementation_tasks
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_implementation_tasks'
    ) THEN
        RAISE NOTICE 'MISSING: sales_implementation_tasks (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_implementation_tasks';
    END IF;
END $$;


-- Table: sales_lead_assignments
-- Defined in: 035_marketing_automation_phase3a.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_lead_assignments'
    ) THEN
        RAISE NOTICE 'MISSING: sales_lead_assignments (from 035_marketing_automation_phase3a.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_lead_assignments';
    END IF;
END $$;


-- Table: sales_lead_duplicate_merges
-- Defined in: 035_marketing_automation_phase3a.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_lead_duplicate_merges'
    ) THEN
        RAISE NOTICE 'MISSING: sales_lead_duplicate_merges (from 035_marketing_automation_phase3a.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_lead_duplicate_merges';
    END IF;
END $$;


-- Table: sales_lead_duplicates
-- Defined in: 035_marketing_automation_phase3a.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_lead_duplicates'
    ) THEN
        RAISE NOTICE 'MISSING: sales_lead_duplicates (from 035_marketing_automation_phase3a.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_lead_duplicates';
    END IF;
END $$;


-- Table: sales_lead_score_history
-- Defined in: 035_marketing_automation_phase3a.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_lead_score_history'
    ) THEN
        RAISE NOTICE 'MISSING: sales_lead_score_history (from 035_marketing_automation_phase3a.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_lead_score_history';
    END IF;
END $$;


-- Table: sales_lead_scores
-- Defined in: 035_marketing_automation_phase3a.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_lead_scores'
    ) THEN
        RAISE NOTICE 'MISSING: sales_lead_scores (from 035_marketing_automation_phase3a.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_lead_scores';
    END IF;
END $$;


-- Table: sales_llm_agents
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_llm_agents'
    ) THEN
        RAISE NOTICE 'MISSING: sales_llm_agents (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_llm_agents';
    END IF;
END $$;


-- Table: sales_llm_conversations
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_llm_conversations'
    ) THEN
        RAISE NOTICE 'MISSING: sales_llm_conversations (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_llm_conversations';
    END IF;
END $$;


-- Table: sales_llm_messages
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_llm_messages'
    ) THEN
        RAISE NOTICE 'MISSING: sales_llm_messages (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_llm_messages';
    END IF;
END $$;


-- Table: sales_llm_performance
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_llm_performance'
    ) THEN
        RAISE NOTICE 'MISSING: sales_llm_performance (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_llm_performance';
    END IF;
END $$;


-- Table: sales_meetings
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_meetings'
    ) THEN
        RAISE NOTICE 'MISSING: sales_meetings (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_meetings';
    END IF;
END $$;


-- Table: sales_nudges
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_nudges'
    ) THEN
        RAISE NOTICE 'MISSING: sales_nudges (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_nudges';
    END IF;
END $$;


-- Table: sales_onboarding_progress
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_onboarding_progress'
    ) THEN
        RAISE NOTICE 'MISSING: sales_onboarding_progress (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_onboarding_progress';
    END IF;
END $$;


-- Table: sales_onboarding_tasks
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_onboarding_tasks'
    ) THEN
        RAISE NOTICE 'MISSING: sales_onboarding_tasks (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_onboarding_tasks';
    END IF;
END $$;


-- Table: sales_onboarding_templates
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_onboarding_templates'
    ) THEN
        RAISE NOTICE 'MISSING: sales_onboarding_templates (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_onboarding_templates';
    END IF;
END $$;


-- Table: sales_outreach_executions
-- Defined in: 036_outreach_sequences.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_outreach_executions'
    ) THEN
        RAISE NOTICE 'MISSING: sales_outreach_executions (from 036_outreach_sequences.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_outreach_executions';
    END IF;
END $$;


-- Table: sales_outreach_sequences
-- Defined in: 036_outreach_sequences.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_outreach_sequences'
    ) THEN
        RAISE NOTICE 'MISSING: sales_outreach_sequences (from 036_outreach_sequences.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_outreach_sequences';
    END IF;
END $$;


-- Table: sales_pipeline_stages
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_pipeline_stages'
    ) THEN
        RAISE NOTICE 'MISSING: sales_pipeline_stages (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_pipeline_stages';
    END IF;
END $$;


-- Table: sales_provisioning_executions
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_provisioning_executions'
    ) THEN
        RAISE NOTICE 'MISSING: sales_provisioning_executions (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_provisioning_executions';
    END IF;
END $$;


-- Table: sales_provisioning_workflows
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_provisioning_workflows'
    ) THEN
        RAISE NOTICE 'MISSING: sales_provisioning_workflows (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_provisioning_workflows';
    END IF;
END $$;


-- Table: sales_qualification_criteria
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_qualification_criteria'
    ) THEN
        RAISE NOTICE 'MISSING: sales_qualification_criteria (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_qualification_criteria';
    END IF;
END $$;


-- Table: sales_qualifications
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_qualifications'
    ) THEN
        RAISE NOTICE 'MISSING: sales_qualifications (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_qualifications';
    END IF;
END $$;


-- Table: sales_referrals
-- Defined in: 023_phase3_outcome_billing_marketing.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_referrals'
    ) THEN
        RAISE NOTICE 'MISSING: sales_referrals (from 023_phase3_outcome_billing_marketing.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_referrals';
    END IF;
END $$;


-- Table: sales_reminders
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_reminders'
    ) THEN
        RAISE NOTICE 'MISSING: sales_reminders (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_reminders';
    END IF;
END $$;


-- Table: sales_script_usage
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_script_usage'
    ) THEN
        RAISE NOTICE 'MISSING: sales_script_usage (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_script_usage';
    END IF;
END $$;


-- Table: sales_scripts
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_scripts'
    ) THEN
        RAISE NOTICE 'MISSING: sales_scripts (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_scripts';
    END IF;
END $$;


-- Table: sales_stage_automation
-- Defined in: 022_phase1_phase2_billing_sales_automation.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sales_stage_automation'
    ) THEN
        RAISE NOTICE 'MISSING: sales_stage_automation (from 022_phase1_phase2_billing_sales_automation.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sales_stage_automation';
    END IF;
END $$;


-- Table: security_anomaly_events
-- Defined in: 028_insider_threat_protection_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_anomaly_events'
    ) THEN
        RAISE NOTICE 'MISSING: security_anomaly_events (from 028_insider_threat_protection_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_anomaly_events';
    END IF;
END $$;


-- Table: security_approval_requests
-- Defined in: 028_insider_threat_protection_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_approval_requests'
    ) THEN
        RAISE NOTICE 'MISSING: security_approval_requests (from 028_insider_threat_protection_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_approval_requests';
    END IF;
END $$;


-- Table: security_data_access_rules
-- Defined in: 028_insider_threat_protection_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_data_access_rules'
    ) THEN
        RAISE NOTICE 'MISSING: security_data_access_rules (from 028_insider_threat_protection_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_data_access_rules';
    END IF;
END $$;


-- Table: security_data_exports
-- Defined in: 028_insider_threat_protection_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_data_exports'
    ) THEN
        RAISE NOTICE 'MISSING: security_data_exports (from 028_insider_threat_protection_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_data_exports';
    END IF;
END $$;


-- Table: security_data_modifications
-- Defined in: 028_insider_threat_protection_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_data_modifications'
    ) THEN
        RAISE NOTICE 'MISSING: security_data_modifications (from 028_insider_threat_protection_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_data_modifications';
    END IF;
END $$;


-- Table: security_llm_audit_trail
-- Defined in: 027_security_llm_guardrails_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_llm_audit_trail'
    ) THEN
        RAISE NOTICE 'MISSING: security_llm_audit_trail (from 027_security_llm_guardrails_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_llm_audit_trail';
    END IF;
END $$;


-- Table: security_llm_guardrail_rules
-- Defined in: 027_security_llm_guardrails_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_llm_guardrail_rules'
    ) THEN
        RAISE NOTICE 'MISSING: security_llm_guardrail_rules (from 027_security_llm_guardrails_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_llm_guardrail_rules';
    END IF;
END $$;


-- Table: security_llm_input_logs
-- Defined in: 027_security_llm_guardrails_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_llm_input_logs'
    ) THEN
        RAISE NOTICE 'MISSING: security_llm_input_logs (from 027_security_llm_guardrails_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_llm_input_logs';
    END IF;
END $$;


-- Table: security_llm_output_logs
-- Defined in: 027_security_llm_guardrails_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_llm_output_logs'
    ) THEN
        RAISE NOTICE 'MISSING: security_llm_output_logs (from 027_security_llm_guardrails_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_llm_output_logs';
    END IF;
END $$;


-- Table: security_llm_rate_limit_violations
-- Defined in: 027_security_llm_guardrails_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_llm_rate_limit_violations'
    ) THEN
        RAISE NOTICE 'MISSING: security_llm_rate_limit_violations (from 027_security_llm_guardrails_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_llm_rate_limit_violations';
    END IF;
END $$;


-- Table: security_llm_rate_limits
-- Defined in: 027_security_llm_guardrails_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_llm_rate_limits'
    ) THEN
        RAISE NOTICE 'MISSING: security_llm_rate_limits (from 027_security_llm_guardrails_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_llm_rate_limits';
    END IF;
END $$;


-- Table: security_llm_threat_events
-- Defined in: 027_security_llm_guardrails_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_llm_threat_events'
    ) THEN
        RAISE NOTICE 'MISSING: security_llm_threat_events (from 027_security_llm_guardrails_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_llm_threat_events';
    END IF;
END $$;


-- Table: security_prompt_injection_patterns
-- Defined in: 027_security_llm_guardrails_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_prompt_injection_patterns'
    ) THEN
        RAISE NOTICE 'MISSING: security_prompt_injection_patterns (from 027_security_llm_guardrails_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_prompt_injection_patterns';
    END IF;
END $$;


-- Table: security_user_activity_logs
-- Defined in: 028_insider_threat_protection_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_user_activity_logs'
    ) THEN
        RAISE NOTICE 'MISSING: security_user_activity_logs (from 028_insider_threat_protection_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_user_activity_logs';
    END IF;
END $$;


-- Table: security_user_sessions
-- Defined in: 028_insider_threat_protection_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_user_sessions'
    ) THEN
        RAISE NOTICE 'MISSING: security_user_sessions (from 028_insider_threat_protection_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: security_user_sessions';
    END IF;
END $$;


-- Table: sms_consent
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sms_consent'
    ) THEN
        RAISE NOTICE 'MISSING: sms_consent (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sms_consent';
    END IF;
END $$;


-- Table: sso_configurations
-- Defined in: 023_sso_2fa.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sso_configurations'
    ) THEN
        RAISE NOTICE 'MISSING: sso_configurations (from 023_sso_2fa.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sso_configurations';
    END IF;
END $$;


-- Table: sso_sessions
-- Defined in: 023_sso_2fa.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'sso_sessions'
    ) THEN
        RAISE NOTICE 'MISSING: sso_sessions (from 023_sso_2fa.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: sso_sessions';
    END IF;
END $$;


-- Table: staff_availability
-- Defined in: 021_create_staff_availability.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'staff_availability'
    ) THEN
        RAISE NOTICE 'MISSING: staff_availability (from 021_create_staff_availability.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: staff_availability';
    END IF;
END $$;


-- Table: subscription_history
-- Defined in: 004_saas_admin_schema_improved.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'subscription_history'
    ) THEN
        RAISE NOTICE 'MISSING: subscription_history (from 004_saas_admin_schema_improved.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: subscription_history';
    END IF;
END $$;


-- Table: subscription_plan_features
-- Defined in: 004_saas_admin_schema_improved.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'subscription_plan_features'
    ) THEN
        RAISE NOTICE 'MISSING: subscription_plan_features (from 004_saas_admin_schema_improved.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: subscription_plan_features';
    END IF;
END $$;


-- Table: subscription_plans
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'subscription_plans'
    ) THEN
        RAISE NOTICE 'MISSING: subscription_plans (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: subscription_plans';
    END IF;
END $$;


-- Table: subscription_tenants
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'subscription_tenants'
    ) THEN
        RAISE NOTICE 'MISSING: subscription_tenants (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: subscription_tenants';
    END IF;
END $$;


-- Table: support_agent_performance_metrics
-- Defined in: 027_agent_performance_metrics.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_agent_performance_metrics'
    ) THEN
        RAISE NOTICE 'MISSING: support_agent_performance_metrics (from 027_agent_performance_metrics.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_agent_performance_metrics';
    END IF;
END $$;


-- Table: support_ai_config
-- Defined in: 012_knowledge_base_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_ai_config'
    ) THEN
        RAISE NOTICE 'MISSING: support_ai_config (from 012_knowledge_base_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_ai_config';
    END IF;
END $$;


-- Table: support_ai_responses
-- Defined in: 012_knowledge_base_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_ai_responses'
    ) THEN
        RAISE NOTICE 'MISSING: support_ai_responses (from 012_knowledge_base_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_ai_responses';
    END IF;
END $$;


-- Table: support_analytics_metrics
-- Defined in: 020_email_templates_collision_detection.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_analytics_metrics'
    ) THEN
        RAISE NOTICE 'MISSING: support_analytics_metrics (from 020_email_templates_collision_detection.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_analytics_metrics';
    END IF;
END $$;


-- Table: support_auto_assignment_rules
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_auto_assignment_rules'
    ) THEN
        RAISE NOTICE 'MISSING: support_auto_assignment_rules (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_auto_assignment_rules';
    END IF;
END $$;


-- Table: support_automation_workflow_executions
-- Defined in: 022_advanced_automation_workflows.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_automation_workflow_executions'
    ) THEN
        RAISE NOTICE 'MISSING: support_automation_workflow_executions (from 022_advanced_automation_workflows.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_automation_workflow_executions';
    END IF;
END $$;


-- Table: support_automation_workflow_templates
-- Defined in: 022_advanced_automation_workflows.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_automation_workflow_templates'
    ) THEN
        RAISE NOTICE 'MISSING: support_automation_workflow_templates (from 022_advanced_automation_workflows.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_automation_workflow_templates';
    END IF;
END $$;


-- Table: support_automation_workflows
-- Defined in: 022_advanced_automation_workflows.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_automation_workflows'
    ) THEN
        RAISE NOTICE 'MISSING: support_automation_workflows (from 022_advanced_automation_workflows.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_automation_workflows';
    END IF;
END $$;


-- Table: support_channel_files
-- Defined in: 015_realtime_websocket_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_channel_files'
    ) THEN
        RAISE NOTICE 'MISSING: support_channel_files (from 015_realtime_websocket_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_channel_files';
    END IF;
END $$;


-- Table: support_channel_members
-- Defined in: 015_realtime_websocket_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_channel_members'
    ) THEN
        RAISE NOTICE 'MISSING: support_channel_members (from 015_realtime_websocket_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_channel_members';
    END IF;
END $$;


-- Table: support_channel_messages
-- Defined in: 015_realtime_websocket_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_channel_messages'
    ) THEN
        RAISE NOTICE 'MISSING: support_channel_messages (from 015_realtime_websocket_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_channel_messages';
    END IF;
END $$;


-- Table: support_conversation_participants
-- Defined in: 014_multi_llm_module_config.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_conversation_participants'
    ) THEN
        RAISE NOTICE 'MISSING: support_conversation_participants (from 014_multi_llm_module_config.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_conversation_participants';
    END IF;
END $$;


-- Table: support_cs_territory_assignments
-- Defined in: 025_escalation_sla_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_cs_territory_assignments'
    ) THEN
        RAISE NOTICE 'MISSING: support_cs_territory_assignments (from 025_escalation_sla_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_cs_territory_assignments';
    END IF;
END $$;


-- Table: support_csat_surveys
-- Defined in: 020_email_templates_collision_detection.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_csat_surveys'
    ) THEN
        RAISE NOTICE 'MISSING: support_csat_surveys (from 020_email_templates_collision_detection.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_csat_surveys';
    END IF;
END $$;


-- Table: support_email_templates
-- Defined in: 020_email_templates_collision_detection.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_email_templates'
    ) THEN
        RAISE NOTICE 'MISSING: support_email_templates (from 020_email_templates_collision_detection.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_email_templates';
    END IF;
END $$;


-- Table: support_escalation_history
-- Defined in: 014_multi_llm_module_config.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_escalation_history'
    ) THEN
        RAISE NOTICE 'MISSING: support_escalation_history (from 014_multi_llm_module_config.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_escalation_history';
    END IF;
END $$;


-- Table: support_escalation_rules
-- Defined in: 014_multi_llm_module_config.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_escalation_rules'
    ) THEN
        RAISE NOTICE 'MISSING: support_escalation_rules (from 014_multi_llm_module_config.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_escalation_rules';
    END IF;
END $$;


-- Table: support_interaction_recordings
-- Defined in: 028_truevow_customer_interaction_recording.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_interaction_recordings'
    ) THEN
        RAISE NOTICE 'MISSING: support_interaction_recordings (from 028_truevow_customer_interaction_recording.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_interaction_recordings';
    END IF;
END $$;


-- Table: support_kb_article_feedback
-- Defined in: 012_knowledge_base_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_kb_article_feedback'
    ) THEN
        RAISE NOTICE 'MISSING: support_kb_article_feedback (from 012_knowledge_base_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_kb_article_feedback';
    END IF;
END $$;


-- Table: support_kb_articles
-- Defined in: 012_knowledge_base_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_kb_articles'
    ) THEN
        RAISE NOTICE 'MISSING: support_kb_articles (from 012_knowledge_base_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_kb_articles';
    END IF;
END $$;


-- Table: support_kb_categories
-- Defined in: 012_knowledge_base_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_kb_categories'
    ) THEN
        RAISE NOTICE 'MISSING: support_kb_categories (from 012_knowledge_base_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_kb_categories';
    END IF;
END $$;


-- Table: support_on_duty_schedule
-- Defined in: 025_escalation_sla_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_on_duty_schedule'
    ) THEN
        RAISE NOTICE 'MISSING: support_on_duty_schedule (from 025_escalation_sla_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_on_duty_schedule';
    END IF;
END $$;


-- Table: support_read_receipts
-- Defined in: 015_realtime_websocket_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_read_receipts'
    ) THEN
        RAISE NOTICE 'MISSING: support_read_receipts (from 015_realtime_websocket_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_read_receipts';
    END IF;
END $$;


-- Table: support_recording_exports
-- Defined in: 028_truevow_customer_interaction_recording.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_recording_exports'
    ) THEN
        RAISE NOTICE 'MISSING: support_recording_exports (from 028_truevow_customer_interaction_recording.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_recording_exports';
    END IF;
END $$;


-- Table: support_recording_reminders
-- Defined in: 028_truevow_customer_interaction_recording.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_recording_reminders'
    ) THEN
        RAISE NOTICE 'MISSING: support_recording_reminders (from 028_truevow_customer_interaction_recording.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_recording_reminders';
    END IF;
END $$;


-- Table: support_sla_policies
-- Defined in: 025_escalation_sla_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_sla_policies'
    ) THEN
        RAISE NOTICE 'MISSING: support_sla_policies (from 025_escalation_sla_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_sla_policies';
    END IF;
END $$;


-- Table: support_sla_tracking
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_sla_tracking'
    ) THEN
        RAISE NOTICE 'MISSING: support_sla_tracking (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_sla_tracking';
    END IF;
END $$;


-- Table: support_team_activity_feed
-- Defined in: 026_team_activity_feed.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_team_activity_feed'
    ) THEN
        RAISE NOTICE 'MISSING: support_team_activity_feed (from 026_team_activity_feed.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_team_activity_feed';
    END IF;
END $$;


-- Table: support_team_channels
-- Defined in: 015_realtime_websocket_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_team_channels'
    ) THEN
        RAISE NOTICE 'MISSING: support_team_channels (from 015_realtime_websocket_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_team_channels';
    END IF;
END $$;


-- Table: support_team_members
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_team_members'
    ) THEN
        RAISE NOTICE 'MISSING: support_team_members (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_team_members';
    END IF;
END $$;


-- Table: support_teams
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_teams'
    ) THEN
        RAISE NOTICE 'MISSING: support_teams (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_teams';
    END IF;
END $$;


-- Table: support_ticket_collisions
-- Defined in: 020_email_templates_collision_detection.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_ticket_collisions'
    ) THEN
        RAISE NOTICE 'MISSING: support_ticket_collisions (from 020_email_templates_collision_detection.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_ticket_collisions';
    END IF;
END $$;


-- Table: support_ticket_sla_tracking
-- Defined in: 025_escalation_sla_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_ticket_sla_tracking'
    ) THEN
        RAISE NOTICE 'MISSING: support_ticket_sla_tracking (from 025_escalation_sla_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_ticket_sla_tracking';
    END IF;
END $$;


-- Table: support_typing_indicators
-- Defined in: 015_realtime_websocket_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_typing_indicators'
    ) THEN
        RAISE NOTICE 'MISSING: support_typing_indicators (from 015_realtime_websocket_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_typing_indicators';
    END IF;
END $$;


-- Table: support_websocket_connections
-- Defined in: 015_realtime_websocket_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_websocket_connections'
    ) THEN
        RAISE NOTICE 'MISSING: support_websocket_connections (from 015_realtime_websocket_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_websocket_connections';
    END IF;
END $$;


-- Table: support_workflow_rules
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'support_workflow_rules'
    ) THEN
        RAISE NOTICE 'MISSING: support_workflow_rules (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: support_workflow_rules';
    END IF;
END $$;


-- Table: system_activity_categories
-- Defined in: 029_employee_time_tracking_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_activity_categories'
    ) THEN
        RAISE NOTICE 'MISSING: system_activity_categories (from 029_employee_time_tracking_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_activity_categories';
    END IF;
END $$;


-- Table: system_activity_time_periods
-- Defined in: 029_employee_time_tracking_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_activity_time_periods'
    ) THEN
        RAISE NOTICE 'MISSING: system_activity_time_periods (from 029_employee_time_tracking_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_activity_time_periods';
    END IF;
END $$;


-- Table: system_admin_permissions
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_admin_permissions'
    ) THEN
        RAISE NOTICE 'MISSING: system_admin_permissions (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_admin_permissions';
    END IF;
END $$;


-- Table: system_admin_roles
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_admin_roles'
    ) THEN
        RAISE NOTICE 'MISSING: system_admin_roles (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_admin_roles';
    END IF;
END $$;


-- Table: system_admin_users
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_admin_users'
    ) THEN
        RAISE NOTICE 'MISSING: system_admin_users (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_admin_users';
    END IF;
END $$;


-- Table: system_audit_log
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_audit_log'
    ) THEN
        RAISE NOTICE 'MISSING: system_audit_log (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_audit_log';
    END IF;
END $$;


-- Table: system_calendar_time_entries
-- Defined in: 032_outcome_calendar_selfreport_tracking.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_calendar_time_entries'
    ) THEN
        RAISE NOTICE 'MISSING: system_calendar_time_entries (from 032_outcome_calendar_selfreport_tracking.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_calendar_time_entries';
    END IF;
END $$;


-- Table: system_daily_time_summaries
-- Defined in: 029_employee_time_tracking_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_daily_time_summaries'
    ) THEN
        RAISE NOTICE 'MISSING: system_daily_time_summaries (from 029_employee_time_tracking_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_daily_time_summaries';
    END IF;
END $$;


-- Table: system_feature_flags
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_feature_flags'
    ) THEN
        RAISE NOTICE 'MISSING: system_feature_flags (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_feature_flags';
    END IF;
END $$;


-- Table: system_health_checks
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_health_checks'
    ) THEN
        RAISE NOTICE 'MISSING: system_health_checks (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_health_checks';
    END IF;
END $$;


-- Table: system_idle_time_config
-- Defined in: 029_employee_time_tracking_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_idle_time_config'
    ) THEN
        RAISE NOTICE 'MISSING: system_idle_time_config (from 029_employee_time_tracking_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_idle_time_config';
    END IF;
END $$;


-- Table: system_marketing_integrations
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_marketing_integrations'
    ) THEN
        RAISE NOTICE 'MISSING: system_marketing_integrations (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_marketing_integrations';
    END IF;
END $$;


-- Table: system_notification_delivery_methods
-- Defined in: 030_smart_session_management.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_notification_delivery_methods'
    ) THEN
        RAISE NOTICE 'MISSING: system_notification_delivery_methods (from 030_smart_session_management.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_notification_delivery_methods';
    END IF;
END $$;


-- Table: system_notifications
-- Defined in: 004_saas_admin_schema_improved.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_notifications'
    ) THEN
        RAISE NOTICE 'MISSING: system_notifications (from 004_saas_admin_schema_improved.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_notifications';
    END IF;
END $$;


-- Table: system_outcome_notification_rules
-- Defined in: 032_outcome_calendar_selfreport_tracking.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_outcome_notification_rules'
    ) THEN
        RAISE NOTICE 'MISSING: system_outcome_notification_rules (from 032_outcome_calendar_selfreport_tracking.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_outcome_notification_rules';
    END IF;
END $$;


-- Table: system_outcome_notifications
-- Defined in: 032_outcome_calendar_selfreport_tracking.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_outcome_notifications'
    ) THEN
        RAISE NOTICE 'MISSING: system_outcome_notifications (from 032_outcome_calendar_selfreport_tracking.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_outcome_notifications';
    END IF;
END $$;


-- Table: system_outcome_tracking
-- Defined in: 032_outcome_calendar_selfreport_tracking.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_outcome_tracking'
    ) THEN
        RAISE NOTICE 'MISSING: system_outcome_tracking (from 032_outcome_calendar_selfreport_tracking.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_outcome_tracking';
    END IF;
END $$;


-- Table: system_self_reported_time
-- Defined in: 032_outcome_calendar_selfreport_tracking.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_self_reported_time'
    ) THEN
        RAISE NOTICE 'MISSING: system_self_reported_time (from 032_outcome_calendar_selfreport_tracking.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_self_reported_time';
    END IF;
END $$;


-- Table: system_session_extension_rules
-- Defined in: 030_smart_session_management.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_session_extension_rules'
    ) THEN
        RAISE NOTICE 'MISSING: system_session_extension_rules (from 030_smart_session_management.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_session_extension_rules';
    END IF;
END $$;


-- Table: system_session_extensions
-- Defined in: 030_smart_session_management.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_session_extensions'
    ) THEN
        RAISE NOTICE 'MISSING: system_session_extensions (from 030_smart_session_management.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_session_extensions';
    END IF;
END $$;


-- Table: system_session_warnings
-- Defined in: 030_smart_session_management.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_session_warnings'
    ) THEN
        RAISE NOTICE 'MISSING: system_session_warnings (from 030_smart_session_management.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_session_warnings';
    END IF;
END $$;


-- Table: system_tags
-- Defined in: 012_central_tag_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_tags'
    ) THEN
        RAISE NOTICE 'MISSING: system_tags (from 012_central_tag_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_tags';
    END IF;
END $$;


-- Table: system_task_collaborators
-- Defined in: 033_task_management_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_task_collaborators'
    ) THEN
        RAISE NOTICE 'MISSING: system_task_collaborators (from 033_task_management_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_task_collaborators';
    END IF;
END $$;


-- Table: system_task_comments
-- Defined in: 033_task_management_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_task_comments'
    ) THEN
        RAISE NOTICE 'MISSING: system_task_comments (from 033_task_management_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_task_comments';
    END IF;
END $$;


-- Table: system_task_escalations
-- Defined in: 033_task_management_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_task_escalations'
    ) THEN
        RAISE NOTICE 'MISSING: system_task_escalations (from 033_task_management_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_task_escalations';
    END IF;
END $$;


-- Table: system_task_monitoring_rules
-- Defined in: 033_task_management_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_task_monitoring_rules'
    ) THEN
        RAISE NOTICE 'MISSING: system_task_monitoring_rules (from 033_task_management_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_task_monitoring_rules';
    END IF;
END $$;


-- Table: system_task_reminders
-- Defined in: 033_task_management_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_task_reminders'
    ) THEN
        RAISE NOTICE 'MISSING: system_task_reminders (from 033_task_management_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_task_reminders';
    END IF;
END $$;


-- Table: system_task_time_logs
-- Defined in: 033_task_management_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_task_time_logs'
    ) THEN
        RAISE NOTICE 'MISSING: system_task_time_logs (from 033_task_management_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_task_time_logs';
    END IF;
END $$;


-- Table: system_tasks
-- Defined in: 033_task_management_system.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_tasks'
    ) THEN
        RAISE NOTICE 'MISSING: system_tasks (from 033_task_management_system.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_tasks';
    END IF;
END $$;


-- Table: system_time_tracking_sessions
-- Defined in: 029_employee_time_tracking_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_time_tracking_sessions'
    ) THEN
        RAISE NOTICE 'MISSING: system_time_tracking_sessions (from 029_employee_time_tracking_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_time_tracking_sessions';
    END IF;
END $$;


-- Table: system_timesheet_entries
-- Defined in: 031_timesheet_based_on_activity.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_timesheet_entries'
    ) THEN
        RAISE NOTICE 'MISSING: system_timesheet_entries (from 031_timesheet_based_on_activity.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_timesheet_entries';
    END IF;
END $$;


-- Table: system_timesheet_summaries
-- Defined in: 031_timesheet_based_on_activity.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_timesheet_summaries'
    ) THEN
        RAISE NOTICE 'MISSING: system_timesheet_summaries (from 031_timesheet_based_on_activity.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_timesheet_summaries';
    END IF;
END $$;


-- Table: system_unified_time_summary
-- Defined in: 032_outcome_calendar_selfreport_tracking.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_unified_time_summary'
    ) THEN
        RAISE NOTICE 'MISSING: system_unified_time_summary (from 032_outcome_calendar_selfreport_tracking.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_unified_time_summary';
    END IF;
END $$;


-- Table: system_user_presence
-- Defined in: 015_realtime_websocket_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_user_presence'
    ) THEN
        RAISE NOTICE 'MISSING: system_user_presence (from 015_realtime_websocket_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: system_user_presence';
    END IF;
END $$;


-- Table: tasks
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tasks'
    ) THEN
        RAISE NOTICE 'MISSING: tasks (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tasks';
    END IF;
END $$;


-- Table: tenant_accounts
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_accounts'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_accounts (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_accounts';
    END IF;
END $$;


-- Table: tenant_addresses
-- Defined in: 004_saas_admin_schema_improved.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_addresses'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_addresses (from 004_saas_admin_schema_improved.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_addresses';
    END IF;
END $$;


-- Table: tenant_api_keys
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_api_keys'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_api_keys (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_api_keys';
    END IF;
END $$;


-- Table: tenant_assignments
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_assignments'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_assignments (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_assignments';
    END IF;
END $$;


-- Table: tenant_bar_associations
-- Defined in: 004_saas_admin_schema_improved.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_bar_associations'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_bar_associations (from 004_saas_admin_schema_improved.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_bar_associations';
    END IF;
END $$;


-- Table: tenant_calendar_assignments
-- Defined in: 015_calendar_tables.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_calendar_assignments'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_calendar_assignments (from 015_calendar_tables.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_calendar_assignments';
    END IF;
END $$;


-- Table: tenant_calendar_connections
-- Defined in: 015_calendar_tables.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_calendar_connections'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_calendar_connections (from 015_calendar_tables.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_calendar_connections';
    END IF;
END $$;


-- Table: tenant_calendar_sync_settings
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_calendar_sync_settings'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_calendar_sync_settings (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_calendar_sync_settings';
    END IF;
END $$;


-- Table: tenant_configuration
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_configuration'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_configuration (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_configuration';
    END IF;
END $$;


-- Table: tenant_contacts
-- Defined in: 004_saas_admin_schema_improved.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_contacts'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_contacts (from 004_saas_admin_schema_improved.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_contacts';
    END IF;
END $$;


-- Table: tenant_custom_blocklist
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_custom_blocklist'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_custom_blocklist (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_custom_blocklist';
    END IF;
END $$;


-- Table: tenant_fsm_config
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_fsm_config'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_fsm_config (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_fsm_config';
    END IF;
END $$;


-- Table: tenant_integrations
-- Defined in: 004_saas_admin_schema_improved.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_integrations'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_integrations (from 004_saas_admin_schema_improved.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_integrations';
    END IF;
END $$;


-- Table: tenant_message_templates
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_message_templates'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_message_templates (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_message_templates';
    END IF;
END $$;


-- Table: tenant_notifications
-- Defined in: 017_create_tenant_notifications_table.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_notifications'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_notifications (from 017_create_tenant_notifications_table.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_notifications';
    END IF;
END $$;


-- Table: tenant_recording_config
-- Defined in: 028_truevow_customer_interaction_recording.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_recording_config'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_recording_config (from 028_truevow_customer_interaction_recording.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_recording_config';
    END IF;
END $$;


-- Table: tenant_settings
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_settings'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_settings (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_settings';
    END IF;
END $$;


-- Table: tenant_subscriptions
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_subscriptions'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_subscriptions (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_subscriptions';
    END IF;
END $$;


-- Table: tenant_user_permissions
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_user_permissions'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_user_permissions (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_user_permissions';
    END IF;
END $$;


-- Table: tenant_user_roles
-- Defined in: 019_additional_missing_tables_round2.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_user_roles'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_user_roles (from 019_additional_missing_tables_round2.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_user_roles';
    END IF;
END $$;


-- Table: tenant_users
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenant_users'
    ) THEN
        RAISE NOTICE 'MISSING: tenant_users (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenant_users';
    END IF;
END $$;


-- Table: tenants
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenants'
    ) THEN
        RAISE NOTICE 'MISSING: tenants (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: tenants';
    END IF;
END $$;


-- Table: territories
-- Defined in: 018_missing_tables_from_docs.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'territories'
    ) THEN
        RAISE NOTICE 'MISSING: territories (from 018_missing_tables_from_docs.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: territories';
    END IF;
END $$;


-- Table: timesheet_entries
-- Defined in: 013_crm_timesheet_tables.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'timesheet_entries'
    ) THEN
        RAISE NOTICE 'MISSING: timesheet_entries (from 013_crm_timesheet_tables.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: timesheet_entries';
    END IF;
END $$;


-- Table: truevow_team
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'truevow_team'
    ) THEN
        RAISE NOTICE 'MISSING: truevow_team (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: truevow_team';
    END IF;
END $$;


-- Table: usage_events
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'usage_events'
    ) THEN
        RAISE NOTICE 'MISSING: usage_events (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: usage_events';
    END IF;
END $$;


-- Table: usage_metrics
-- Defined in: 003_saas_admin_schema.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'usage_metrics'
    ) THEN
        RAISE NOTICE 'MISSING: usage_metrics (from 003_saas_admin_schema.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: usage_metrics';
    END IF;
END $$;


-- Table: user_2fa_settings
-- Defined in: 023_sso_2fa.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'user_2fa_settings'
    ) THEN
        RAISE NOTICE 'MISSING: user_2fa_settings (from 023_sso_2fa.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: user_2fa_settings';
    END IF;
END $$;


-- Table: user_2fa_verification_attempts
-- Defined in: 023_sso_2fa.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'user_2fa_verification_attempts'
    ) THEN
        RAISE NOTICE 'MISSING: user_2fa_verification_attempts (from 023_sso_2fa.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: user_2fa_verification_attempts';
    END IF;
END $$;


-- Table: user_roles
-- Defined in: 010_tenant_app_schema_standardized.sql
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'user_roles'
    ) THEN
        RAISE NOTICE 'MISSING: user_roles (from 010_tenant_app_schema_standardized.sql)';
    ELSE
        RAISE NOTICE 'EXISTS: user_roles';
    END IF;
END $$;


-- =============================================================================
-- Summary Query - Shows all tables and their status
-- =============================================================================

SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = table_name_check
        )
        THEN 'EXISTS'
        ELSE 'MISSING'
    END AS status,
    table_name_check AS table_name
FROM (
    VALUES
    ('addresses'),
    ('ai_customer_service_capabilities'),
    ('ai_customer_service_config'),
    ('ai_customer_service_conversations'),
    ('ai_customer_service_responses'),
    ('ai_escalation_rules'),
    ('analytics_events'),
    ('analytics_report_schedules'),
    ('analytics_reports'),
    ('analytics_snapshots'),
    ('appointments'),
    ('attorney_calendar_configs'),
    ('audit_logs'),
    ('auth_2fa_verification_attempts'),
    ('auth_sso_providers'),
    ('auth_sso_sessions'),
    ('auth_sso_user_mappings'),
    ('auth_two_factor'),
    ('billing_discounts'),
    ('billing_disputes'),
    ('billing_free_allocations'),
    ('billing_invoice_line_items'),
    ('billing_invoices'),
    ('billing_outcome_invoices'),
    ('billing_outcome_tracking'),
    ('billing_payments'),
    ('billing_plans'),
    ('billing_prepaid_balance'),
    ('billing_prepaid_credits'),
    ('billing_settlement_contributions'),
    ('billing_usage_invoice_items'),
    ('billing_usage_pricing_rules'),
    ('campaign_tracking'),
    ('communications_log'),
    ('compliance_checks'),
    ('contact_tags'),
    ('contacts'),
    ('core_addresses'),
    ('core_bar_associations'),
    ('custom_field_values'),
    ('custom_fields'),
    ('customer_portal_access_tokens'),
    ('customer_portal_preferences'),
    ('customer_portal_sessions'),
    ('customer_success_metrics'),
    ('firm_staff'),
    ('intake_questions'),
    ('intake_responses'),
    ('intake_sessions'),
    ('integration_crm_sync_logs'),
    ('integration_email_domains'),
    ('integration_sync_logs'),
    ('integration_webhook_events'),
    ('invoice_line_items'),
    ('invoices'),
    ('lead_scoring_rules'),
    ('lead_sources'),
    ('leads'),
    ('marketing_blog_posts'),
    ('marketing_campaigns'),
    ('marketing_channel_automation'),
    ('marketing_email_campaigns'),
    ('marketing_gtm_strategies'),
    ('marketing_lead_processing'),
    ('marketing_sms_campaigns'),
    ('marketing_videos'),
    ('marketing_welcome_sequence_executions'),
    ('marketing_welcome_sequences'),
    ('marketing_whatsapp_campaigns'),
    ('module_llm_config'),
    ('module_llm_responses'),
    ('notifications'),
    ('organization_teams'),
    ('partners'),
    ('practice_areas'),
    ('pricing_plan_features'),
    ('pricing_subscription_history'),
    ('report_runs'),
    ('report_templates'),
    ('role_change_logs'),
    ('role_permissions'),
    ('sales_assignment_rules'),
    ('sales_calendar_integrations'),
    ('sales_closing_activities'),
    ('sales_container_provisioning'),
    ('sales_cycle_tracking'),
    ('sales_demos'),
    ('sales_followups'),
    ('sales_founding_members'),
    ('sales_implementation_tasks'),
    ('sales_lead_assignments'),
    ('sales_lead_duplicate_merges'),
    ('sales_lead_duplicates'),
    ('sales_lead_score_history'),
    ('sales_lead_scores'),
    ('sales_llm_agents'),
    ('sales_llm_conversations'),
    ('sales_llm_messages'),
    ('sales_llm_performance'),
    ('sales_meetings'),
    ('sales_nudges'),
    ('sales_onboarding_progress'),
    ('sales_onboarding_tasks'),
    ('sales_onboarding_templates'),
    ('sales_outreach_executions'),
    ('sales_outreach_sequences'),
    ('sales_pipeline_stages'),
    ('sales_provisioning_executions'),
    ('sales_provisioning_workflows'),
    ('sales_qualification_criteria'),
    ('sales_qualifications'),
    ('sales_referrals'),
    ('sales_reminders'),
    ('sales_script_usage'),
    ('sales_scripts'),
    ('sales_stage_automation'),
    ('security_anomaly_events'),
    ('security_approval_requests'),
    ('security_data_access_rules'),
    ('security_data_exports'),
    ('security_data_modifications'),
    ('security_llm_audit_trail'),
    ('security_llm_guardrail_rules'),
    ('security_llm_input_logs'),
    ('security_llm_output_logs'),
    ('security_llm_rate_limit_violations'),
    ('security_llm_rate_limits'),
    ('security_llm_threat_events'),
    ('security_prompt_injection_patterns'),
    ('security_user_activity_logs'),
    ('security_user_sessions'),
    ('sms_consent'),
    ('sso_configurations'),
    ('sso_sessions'),
    ('staff_availability'),
    ('subscription_history'),
    ('subscription_plan_features'),
    ('subscription_plans'),
    ('subscription_tenants'),
    ('support_agent_performance_metrics'),
    ('support_ai_config'),
    ('support_ai_responses'),
    ('support_analytics_metrics'),
    ('support_auto_assignment_rules'),
    ('support_automation_workflow_executions'),
    ('support_automation_workflow_templates'),
    ('support_automation_workflows'),
    ('support_channel_files'),
    ('support_channel_members'),
    ('support_channel_messages'),
    ('support_conversation_participants'),
    ('support_cs_territory_assignments'),
    ('support_csat_surveys'),
    ('support_email_templates'),
    ('support_escalation_history'),
    ('support_escalation_rules'),
    ('support_interaction_recordings'),
    ('support_kb_article_feedback'),
    ('support_kb_articles'),
    ('support_kb_categories'),
    ('support_on_duty_schedule'),
    ('support_read_receipts'),
    ('support_recording_exports'),
    ('support_recording_reminders'),
    ('support_sla_policies'),
    ('support_sla_tracking'),
    ('support_team_activity_feed'),
    ('support_team_channels'),
    ('support_team_members'),
    ('support_teams'),
    ('support_ticket_collisions'),
    ('support_ticket_sla_tracking'),
    ('support_typing_indicators'),
    ('support_websocket_connections'),
    ('support_workflow_rules'),
    ('system_activity_categories'),
    ('system_activity_time_periods'),
    ('system_admin_permissions'),
    ('system_admin_roles'),
    ('system_admin_users'),
    ('system_audit_log'),
    ('system_calendar_time_entries'),
    ('system_daily_time_summaries'),
    ('system_feature_flags'),
    ('system_health_checks'),
    ('system_idle_time_config'),
    ('system_marketing_integrations'),
    ('system_notification_delivery_methods'),
    ('system_notifications'),
    ('system_outcome_notification_rules'),
    ('system_outcome_notifications'),
    ('system_outcome_tracking'),
    ('system_self_reported_time'),
    ('system_session_extension_rules'),
    ('system_session_extensions'),
    ('system_session_warnings'),
    ('system_tags'),
    ('system_task_collaborators'),
    ('system_task_comments'),
    ('system_task_escalations'),
    ('system_task_monitoring_rules'),
    ('system_task_reminders'),
    ('system_task_time_logs'),
    ('system_tasks'),
    ('system_time_tracking_sessions'),
    ('system_timesheet_entries'),
    ('system_timesheet_summaries'),
    ('system_unified_time_summary'),
    ('system_user_presence'),
    ('tasks'),
    ('tenant_accounts'),
    ('tenant_addresses'),
    ('tenant_api_keys'),
    ('tenant_assignments'),
    ('tenant_bar_associations'),
    ('tenant_calendar_assignments'),
    ('tenant_calendar_connections'),
    ('tenant_calendar_sync_settings'),
    ('tenant_configuration'),
    ('tenant_contacts'),
    ('tenant_custom_blocklist'),
    ('tenant_fsm_config'),
    ('tenant_integrations'),
    ('tenant_message_templates'),
    ('tenant_notifications'),
    ('tenant_recording_config'),
    ('tenant_settings'),
    ('tenant_subscriptions'),
    ('tenant_user_permissions'),
    ('tenant_user_roles'),
    ('tenant_users'),
    ('tenants'),
    ('territories'),
    ('timesheet_entries'),
    ('truevow_team'),
    ('usage_events'),
    ('usage_metrics'),
    ('user_2fa_settings'),
    ('user_2fa_verification_attempts'),
    ('user_roles')
) AS t(table_name_check)
ORDER BY status, table_name_check;

