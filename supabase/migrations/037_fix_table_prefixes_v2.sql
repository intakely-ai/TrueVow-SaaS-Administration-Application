-- =====================================================
-- Fix Table Prefix Violations (Safe Version)
-- Migration: 037_fix_table_prefixes_v2
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Rename tables to follow prefix taxonomy convention
-- This version checks for existing tables before renaming

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- SECURITY TABLES → system_security_* (System-level security)
-- =====================================================

DO $$
BEGIN
    -- Rename security_llm_* tables to system_security_llm_*
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_audit_trail')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_llm_audit_trail') THEN
        ALTER TABLE security_llm_audit_trail RENAME TO system_security_llm_audit_trail;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_guardrail_rules')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_llm_guardrail_rules') THEN
        ALTER TABLE security_llm_guardrail_rules RENAME TO system_security_llm_guardrail_rules;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_input_logs')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_llm_input_logs') THEN
        ALTER TABLE security_llm_input_logs RENAME TO system_security_llm_input_logs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_output_logs')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_llm_output_logs') THEN
        ALTER TABLE security_llm_output_logs RENAME TO system_security_llm_output_logs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_rate_limit_violations')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_llm_rate_limit_violations') THEN
        ALTER TABLE security_llm_rate_limit_violations RENAME TO system_security_llm_rate_limit_violations;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_rate_limits')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_llm_rate_limits') THEN
        ALTER TABLE security_llm_rate_limits RENAME TO system_security_llm_rate_limits;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_threat_events')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_llm_threat_events') THEN
        ALTER TABLE security_llm_threat_events RENAME TO system_security_llm_threat_events;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_prompt_injection_patterns')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_prompt_injection_patterns') THEN
        ALTER TABLE security_prompt_injection_patterns RENAME TO system_security_prompt_injection_patterns;
    END IF;
    
    -- Other security tables → system_security_*
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_anomaly_events')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_anomaly_events') THEN
        ALTER TABLE security_anomaly_events RENAME TO system_security_anomaly_events;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_approval_requests')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_approval_requests') THEN
        ALTER TABLE security_approval_requests RENAME TO system_security_approval_requests;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_data_access_rules')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_data_access_rules') THEN
        ALTER TABLE security_data_access_rules RENAME TO system_security_data_access_rules;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_data_exports')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_data_exports') THEN
        ALTER TABLE security_data_exports RENAME TO system_security_data_exports;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_data_modifications')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_data_modifications') THEN
        ALTER TABLE security_data_modifications RENAME TO system_security_data_modifications;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_user_activity_logs')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_user_activity_logs') THEN
        ALTER TABLE security_user_activity_logs RENAME TO system_security_user_activity_logs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_user_sessions')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_security_user_sessions') THEN
        ALTER TABLE security_user_sessions RENAME TO system_security_user_sessions;
    END IF;
END $$;

-- =====================================================
-- SUPPORT TABLES (without prefix) → support_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'announcements')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_announcements') THEN
        ALTER TABLE announcements RENAME TO support_announcements;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_logs')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_email_logs') THEN
        ALTER TABLE email_logs RENAME TO support_email_logs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_templates')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_email_templates') THEN
        ALTER TABLE email_templates RENAME TO support_email_templates;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sms_templates')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_sms_templates') THEN
        ALTER TABLE sms_templates RENAME TO support_sms_templates;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_notifications') THEN
        ALTER TABLE notifications RENAME TO support_notifications;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tasks')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_tasks') THEN
        ALTER TABLE tasks RENAME TO system_tasks;
    END IF;
END $$;

-- =====================================================
-- SALES TABLES (without prefix) → sales_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'leads')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_leads') THEN
        ALTER TABLE leads RENAME TO sales_leads;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_referrals') THEN
        ALTER TABLE referrals RENAME TO sales_referrals_legacy;
    END IF;
END $$;

-- =====================================================
-- SYSTEM TABLES (without prefix) → system_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_log')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_audit_log') THEN
        ALTER TABLE audit_log RENAME TO system_audit_log_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'staff_availability')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_staff_availability') THEN
        ALTER TABLE staff_availability RENAME TO system_staff_availability;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'timesheet_entries')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_timesheet_entries') THEN
        ALTER TABLE timesheet_entries RENAME TO system_timesheet_entries_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'organization_teams')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_organization_teams') THEN
        ALTER TABLE organization_teams RENAME TO system_organization_teams;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'team_members')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_team_members') THEN
        ALTER TABLE team_members RENAME TO system_team_members;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_permissions')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_role_permissions') THEN
        ALTER TABLE role_permissions RENAME TO system_role_permissions;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'report_templates')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_report_templates') THEN
        ALTER TABLE report_templates RENAME TO system_report_templates;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'report_runs')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_report_runs') THEN
        ALTER TABLE report_runs RENAME TO system_report_runs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'module_llm_config')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_module_llm_config') THEN
        ALTER TABLE module_llm_config RENAME TO system_module_llm_config;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'module_llm_responses')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_module_llm_responses') THEN
        ALTER TABLE module_llm_responses RENAME TO system_module_llm_responses;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'communications_log')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_communications_log') THEN
        ALTER TABLE communications_log RENAME TO system_communications_log;
    END IF;
END $$;

-- =====================================================
-- CONFIG TABLES (without prefix) → config_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'feature_flags')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_feature_flags') THEN
        ALTER TABLE feature_flags RENAME TO config_feature_flags_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'onboarding_progress')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_onboarding_progress') THEN
        ALTER TABLE onboarding_progress RENAME TO config_onboarding_progress_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_fields')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_custom_fields') THEN
        ALTER TABLE custom_fields RENAME TO config_custom_fields;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_field_values')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_custom_field_values') THEN
        ALTER TABLE custom_field_values RENAME TO config_custom_field_values;
    END IF;
END $$;

-- =====================================================
-- SALES/REFERRAL TABLES (without prefix) → sales_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_affiliates')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_referral_affiliates') THEN
        ALTER TABLE referral_affiliates RENAME TO sales_referral_affiliates;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_regional_teams')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_referral_regional_teams') THEN
        ALTER TABLE referral_regional_teams RENAME TO sales_referral_regional_teams;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_team_members')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_referral_team_members') THEN
        ALTER TABLE referral_team_members RENAME TO sales_referral_team_members;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_tracking')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_referral_tracking') THEN
        ALTER TABLE referral_tracking RENAME TO sales_referral_tracking;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'regional_teams')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_regional_teams') THEN
        ALTER TABLE regional_teams RENAME TO sales_regional_teams;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'affiliates')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_affiliates') THEN
        ALTER TABLE affiliates RENAME TO sales_affiliates;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'territories')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_territories') THEN
        ALTER TABLE territories RENAME TO sales_territories;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'partners')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_partners') THEN
        ALTER TABLE partners RENAME TO sales_partners;
    END IF;
END $$;

-- =====================================================
-- TENANT TABLES (without prefix) → tenant_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointments')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_appointments') THEN
        ALTER TABLE appointments RENAME TO tenant_appointments;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_success_metrics')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_customer_success_metrics') THEN
        ALTER TABLE customer_success_metrics RENAME TO tenant_customer_success_metrics;
    END IF;
END $$;

-- =====================================================
-- CORE TABLES (without prefix) → core_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'contact_tags')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_contact_tags') THEN
        ALTER TABLE contact_tags RENAME TO core_contact_tags;
    END IF;
END $$;

-- =====================================================
-- INTEGRATION TABLES (without prefix) → integration_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'api_keys')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_api_keys') THEN
        ALTER TABLE api_keys RENAME TO integration_api_keys_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_providers')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_email_providers') THEN
        ALTER TABLE email_providers RENAME TO integration_email_providers_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integrations')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_catalog') THEN
        ALTER TABLE integrations RENAME TO integration_catalog_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhooks')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhooks') THEN
        ALTER TABLE webhooks RENAME TO integration_webhooks_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhook_logs')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhook_logs') THEN
        ALTER TABLE webhook_logs RENAME TO integration_webhook_logs_legacy;
    END IF;
END $$;

-- =====================================================
-- BILLING TABLES (without prefix) → billing_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'invoices')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_invoices') THEN
        ALTER TABLE invoices RENAME TO billing_invoices_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_methods')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_payment_methods') THEN
        ALTER TABLE payment_methods RENAME TO billing_payment_methods_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_transactions')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_transactions') THEN
        ALTER TABLE payment_transactions RENAME TO billing_transactions_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'usage_events')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_usage_events') THEN
        ALTER TABLE usage_events RENAME TO billing_usage_events_legacy;
    END IF;
END $$;

-- =====================================================
-- PRICING TABLES (without prefix) → pricing_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscriptions')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_subscriptions') THEN
        ALTER TABLE subscriptions RENAME TO pricing_subscriptions_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'discount_codes')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_discount_codes') THEN
        ALTER TABLE discount_codes RENAME TO pricing_discount_codes_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'waitlist')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_waitlist') THEN
        ALTER TABLE waitlist RENAME TO pricing_waitlist_legacy;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'county_capacity')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_county_capacity') THEN
        ALTER TABLE county_capacity RENAME TO pricing_county_capacity_legacy;
    END IF;
END $$;

-- =====================================================
-- ANALYTICS TABLES (without prefix) → analytics_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_analytics')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'analytics_platform') THEN
        ALTER TABLE platform_analytics RENAME TO analytics_platform_legacy;
    END IF;
END $$;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON SCHEMA public IS 'Migration 037_v2: Fixed table prefix violations - All tables now follow prefix taxonomy convention';

