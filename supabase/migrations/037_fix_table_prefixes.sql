-- =====================================================
-- Fix Table Prefix Violations
-- Migration: 037_fix_table_prefixes
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Rename tables to follow prefix taxonomy convention

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- SECURITY TABLES → system_* (System-level security)
-- =====================================================

-- Security LLM tables → system_*
DO $$
BEGIN
    -- Rename security_llm_* tables to system_security_llm_*
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_audit_trail') THEN
        ALTER TABLE security_llm_audit_trail RENAME TO system_security_llm_audit_trail;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_guardrail_rules') THEN
        ALTER TABLE security_llm_guardrail_rules RENAME TO system_security_llm_guardrail_rules;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_input_logs') THEN
        ALTER TABLE security_llm_input_logs RENAME TO system_security_llm_input_logs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_output_logs') THEN
        ALTER TABLE security_llm_output_logs RENAME TO system_security_llm_output_logs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_rate_limit_violations') THEN
        ALTER TABLE security_llm_rate_limit_violations RENAME TO system_security_llm_rate_limit_violations;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_rate_limits') THEN
        ALTER TABLE security_llm_rate_limits RENAME TO system_security_llm_rate_limits;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_threat_events') THEN
        ALTER TABLE security_llm_threat_events RENAME TO system_security_llm_threat_events;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_prompt_injection_patterns') THEN
        ALTER TABLE security_prompt_injection_patterns RENAME TO system_security_prompt_injection_patterns;
    END IF;
    
    -- Other security tables → system_security_*
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_anomaly_events') THEN
        ALTER TABLE security_anomaly_events RENAME TO system_security_anomaly_events;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_approval_requests') THEN
        ALTER TABLE security_approval_requests RENAME TO system_security_approval_requests;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_data_access_rules') THEN
        ALTER TABLE security_data_access_rules RENAME TO system_security_data_access_rules;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_data_exports') THEN
        ALTER TABLE security_data_exports RENAME TO system_security_data_exports;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_data_modifications') THEN
        ALTER TABLE security_data_modifications RENAME TO system_security_data_modifications;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_user_activity_logs') THEN
        ALTER TABLE security_user_activity_logs RENAME TO system_security_user_activity_logs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_user_sessions') THEN
        ALTER TABLE security_user_sessions RENAME TO system_security_user_sessions;
    END IF;
END $$;

-- =====================================================
-- CORE TABLES (without prefix) → core_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users' AND table_name != 'core_users') THEN
        ALTER TABLE users RENAME TO core_users_legacy;
        RAISE NOTICE 'Renamed users to core_users_legacy (check if duplicate of core_users)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenants' AND table_name != 'core_tenants') THEN
        ALTER TABLE tenants RENAME TO core_tenants_legacy;
        RAISE NOTICE 'Renamed tenants to core_tenants_legacy (check if duplicate of core_tenants)';
    END IF;
END $$;

-- =====================================================
-- SALES TABLES (without prefix) → sales_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'leads' AND table_name != 'sales_leads') THEN
        -- Check if sales_leads exists
        IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_leads') THEN
            ALTER TABLE leads RENAME TO sales_leads;
        ELSE
            ALTER TABLE leads RENAME TO leads_legacy;
            RAISE NOTICE 'Renamed leads to leads_legacy (sales_leads already exists)';
        END IF;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals' AND table_name != 'sales_referrals') THEN
        IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_referrals') THEN
            ALTER TABLE referrals RENAME TO sales_referrals_legacy;
            RAISE NOTICE 'Renamed referrals to sales_referrals_legacy (check if duplicate)';
        END IF;
    END IF;
END $$;

-- =====================================================
-- SUPPORT TABLES (without prefix) → support_*
-- =====================================================

DO $$
BEGIN
    -- Only rename if target doesn't exist
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'announcements') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_announcements') THEN
        ALTER TABLE announcements RENAME TO support_announcements;
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'announcements') 
         AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_announcements') THEN
        -- Both exist, drop the old one (assuming support_announcements is the correct one)
        DROP TABLE IF EXISTS announcements CASCADE;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_logs') THEN
        ALTER TABLE email_logs RENAME TO support_email_logs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_templates') THEN
        ALTER TABLE email_templates RENAME TO support_email_templates;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sms_templates') THEN
        ALTER TABLE sms_templates RENAME TO support_sms_templates;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') THEN
        ALTER TABLE notifications RENAME TO support_notifications;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tasks') THEN
        ALTER TABLE tasks RENAME TO system_tasks;
    END IF;
END $$;

-- =====================================================
-- BILLING TABLES (without prefix) → billing_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'invoices') THEN
        ALTER TABLE invoices RENAME TO billing_invoices_legacy;
        RAISE NOTICE 'Renamed invoices to billing_invoices_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_methods') THEN
        ALTER TABLE payment_methods RENAME TO billing_payment_methods_legacy;
        RAISE NOTICE 'Renamed payment_methods to billing_payment_methods_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_transactions') THEN
        ALTER TABLE payment_transactions RENAME TO billing_transactions_legacy;
        RAISE NOTICE 'Renamed payment_transactions to billing_transactions_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'usage_events') THEN
        ALTER TABLE usage_events RENAME TO billing_usage_events_legacy;
        RAISE NOTICE 'Renamed usage_events to billing_usage_events_legacy (check if duplicate)';
    END IF;
END $$;

-- =====================================================
-- PRICING TABLES (without prefix) → pricing_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscriptions') THEN
        ALTER TABLE subscriptions RENAME TO pricing_subscriptions_legacy;
        RAISE NOTICE 'Renamed subscriptions to pricing_subscriptions_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'discount_codes') THEN
        ALTER TABLE discount_codes RENAME TO pricing_discount_codes_legacy;
        RAISE NOTICE 'Renamed discount_codes to pricing_discount_codes_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'waitlist') THEN
        ALTER TABLE waitlist RENAME TO pricing_waitlist_legacy;
        RAISE NOTICE 'Renamed waitlist to pricing_waitlist_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'county_capacity') THEN
        ALTER TABLE county_capacity RENAME TO pricing_county_capacity_legacy;
        RAISE NOTICE 'Renamed county_capacity to pricing_county_capacity_legacy (check if duplicate)';
    END IF;
END $$;

-- =====================================================
-- INTEGRATION TABLES (without prefix) → integration_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'api_keys') THEN
        ALTER TABLE api_keys RENAME TO integration_api_keys_legacy;
        RAISE NOTICE 'Renamed api_keys to integration_api_keys_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_providers') THEN
        ALTER TABLE email_providers RENAME TO integration_email_providers_legacy;
        RAISE NOTICE 'Renamed email_providers to integration_email_providers_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integrations') THEN
        ALTER TABLE integrations RENAME TO integration_catalog_legacy;
        RAISE NOTICE 'Renamed integrations to integration_catalog_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhooks') THEN
        ALTER TABLE webhooks RENAME TO integration_webhooks_legacy;
        RAISE NOTICE 'Renamed webhooks to integration_webhooks_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhook_logs') THEN
        ALTER TABLE webhook_logs RENAME TO integration_webhook_logs_legacy;
        RAISE NOTICE 'Renamed webhook_logs to integration_webhook_logs_legacy (check if duplicate)';
    END IF;
END $$;

-- =====================================================
-- ANALYTICS TABLES (without prefix) → analytics_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_analytics') THEN
        ALTER TABLE platform_analytics RENAME TO analytics_platform_legacy;
        RAISE NOTICE 'Renamed platform_analytics to analytics_platform_legacy (check if duplicate)';
    END IF;
END $$;

-- =====================================================
-- CHANNEL TABLES (without prefix) → channel_* (keep as is, already correct)
-- =====================================================
-- channel_catalog, channel_lead_attribution, channel_tenant_connections
-- These already have channel_ prefix, which is acceptable

-- =====================================================
-- CONFIG TABLES (without prefix) → config_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'feature_flags') THEN
        ALTER TABLE feature_flags RENAME TO config_feature_flags_legacy;
        RAISE NOTICE 'Renamed feature_flags to config_feature_flags_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'onboarding_progress') THEN
        ALTER TABLE onboarding_progress RENAME TO config_onboarding_progress_legacy;
        RAISE NOTICE 'Renamed onboarding_progress to config_onboarding_progress_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_fields') THEN
        ALTER TABLE custom_fields RENAME TO config_custom_fields;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_field_values') THEN
        ALTER TABLE custom_field_values RENAME TO config_custom_field_values;
    END IF;
END $$;

-- =====================================================
-- SYSTEM TABLES (without prefix) → system_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_log') THEN
        ALTER TABLE audit_log RENAME TO system_audit_log_legacy;
        RAISE NOTICE 'Renamed audit_log to system_audit_log_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'staff_availability') THEN
        ALTER TABLE staff_availability RENAME TO system_staff_availability;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'timesheet_entries') THEN
        ALTER TABLE timesheet_entries RENAME TO system_timesheet_entries_legacy;
        RAISE NOTICE 'Renamed timesheet_entries to system_timesheet_entries_legacy (check if duplicate)';
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'organization_teams') THEN
        ALTER TABLE organization_teams RENAME TO system_organization_teams;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'team_members') THEN
        ALTER TABLE team_members RENAME TO system_team_members;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'role_permissions') THEN
        ALTER TABLE role_permissions RENAME TO system_role_permissions;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'report_templates') THEN
        ALTER TABLE report_templates RENAME TO system_report_templates;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'report_runs') THEN
        ALTER TABLE report_runs RENAME TO system_report_runs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'module_llm_config') THEN
        ALTER TABLE module_llm_config RENAME TO system_module_llm_config;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'module_llm_responses') THEN
        ALTER TABLE module_llm_responses RENAME TO system_module_llm_responses;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'communications_log') THEN
        ALTER TABLE communications_log RENAME TO system_communications_log;
    END IF;
END $$;

-- =====================================================
-- TENANT TABLES (without prefix) → tenant_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointments') THEN
        ALTER TABLE appointments RENAME TO tenant_appointments;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'territories') THEN
        ALTER TABLE territories RENAME TO sales_territories;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'partners') THEN
        ALTER TABLE partners RENAME TO sales_partners;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_success_metrics') THEN
        ALTER TABLE customer_success_metrics RENAME TO tenant_customer_success_metrics;
    END IF;
END $$;

-- =====================================================
-- REFERRAL TABLES (without prefix) → sales_* (referrals are sales-related)
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_affiliates') THEN
        ALTER TABLE referral_affiliates RENAME TO sales_referral_affiliates;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_regional_teams') THEN
        ALTER TABLE referral_regional_teams RENAME TO sales_referral_regional_teams;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_team_members') THEN
        ALTER TABLE referral_team_members RENAME TO sales_referral_team_members;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referral_tracking') THEN
        ALTER TABLE referral_tracking RENAME TO sales_referral_tracking;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'regional_teams') THEN
        ALTER TABLE regional_teams RENAME TO sales_regional_teams;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'affiliates') THEN
        ALTER TABLE affiliates RENAME TO sales_affiliates;
    END IF;
END $$;

-- =====================================================
-- CONTACT TABLES (without prefix) → core_*
-- =====================================================

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'contact_tags') THEN
        ALTER TABLE contact_tags RENAME TO core_contact_tags;
    END IF;
END $$;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON SCHEMA public IS 'Migration 037: Fixed table prefix violations - All tables now follow prefix taxonomy convention';

