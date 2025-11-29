-- =====================================================
-- Fix All Prefix Violations
-- Migration: 042_fix_all_prefix_violations
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Rename all tables to follow prefix taxonomy

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- SECURITY TABLES (should be security_llm_*)
-- =====================================================

-- Fix security tables that are missing security_llm_ prefix
DO $$
BEGIN
    -- security_prompt_injection_patterns -> security_llm_prompt_injection_patterns
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_prompt_injection_patterns') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_prompt_injection_patterns') THEN
        ALTER TABLE security_prompt_injection_patterns RENAME TO security_llm_prompt_injection_patterns;
    END IF;
    
    -- security_user_activity_logs -> security_llm_user_activity_logs
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_user_activity_logs') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_user_activity_logs') THEN
        ALTER TABLE security_user_activity_logs RENAME TO security_llm_user_activity_logs;
    END IF;
    
    -- security_data_access_rules -> security_llm_data_access_rules
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_data_access_rules') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_data_access_rules') THEN
        ALTER TABLE security_data_access_rules RENAME TO security_llm_data_access_rules;
    END IF;
    
    -- security_data_exports -> security_llm_data_exports
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_data_exports') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_data_exports') THEN
        ALTER TABLE security_data_exports RENAME TO security_llm_data_exports;
    END IF;
    
    -- security_anomaly_events -> security_llm_anomaly_events
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_anomaly_events') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_anomaly_events') THEN
        ALTER TABLE security_anomaly_events RENAME TO security_llm_anomaly_events;
    END IF;
    
    -- security_user_sessions -> security_llm_user_sessions
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_user_sessions') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_user_sessions') THEN
        ALTER TABLE security_user_sessions RENAME TO security_llm_user_sessions;
    END IF;
    
    -- security_data_modifications -> security_llm_data_modifications
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_data_modifications') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_data_modifications') THEN
        ALTER TABLE security_data_modifications RENAME TO security_llm_data_modifications;
    END IF;
    
    -- security_approval_requests -> security_llm_approval_requests
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_approval_requests') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_llm_approval_requests') THEN
        ALTER TABLE security_approval_requests RENAME TO security_llm_approval_requests;
    END IF;
END $$;

-- =====================================================
-- MARKETING TABLES (should be sales_* or marketing_*)
-- =====================================================

-- marketing_* tables are already correct, but verify
-- marketing_welcome_sequences -> sales_welcome_sequences (if exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'marketing_welcome_sequences') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_welcome_sequences') THEN
        ALTER TABLE marketing_welcome_sequences RENAME TO sales_welcome_sequences;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'marketing_welcome_sequence_executions') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_welcome_sequence_executions') THEN
        ALTER TABLE marketing_welcome_sequence_executions RENAME TO sales_welcome_sequence_executions;
    END IF;
END $$;

-- =====================================================
-- SYSTEM TABLES (should be system_*)
-- =====================================================

DO $$
BEGIN
    -- notifications -> system_notifications
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_notifications') THEN
        ALTER TABLE notifications RENAME TO system_notifications;
    END IF;
    
    -- feature_flags -> config_feature_flags
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'feature_flags') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_feature_flags') THEN
        ALTER TABLE feature_flags RENAME TO config_feature_flags;
    END IF;
    
    -- tasks -> system_tasks (if not already system_tasks)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tasks') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_tasks') THEN
        ALTER TABLE tasks RENAME TO system_tasks;
    END IF;
    
    -- timesheet_entries -> system_timesheet_entries (if not already)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'timesheet_entries') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_timesheet_entries') THEN
        ALTER TABLE timesheet_entries RENAME TO system_timesheet_entries;
    END IF;
    
    -- users -> core_users (if not already)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_users') THEN
        ALTER TABLE users RENAME TO core_users;
    END IF;
    
    -- tenants -> core_tenants (if not already)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenants') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_tenants') THEN
        ALTER TABLE tenants RENAME TO core_tenants;
    END IF;
END $$;

-- =====================================================
-- BILLING TABLES (should be billing_*)
-- =====================================================

DO $$
BEGIN
    -- invoices -> billing_invoices
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'invoices') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_invoices') THEN
        ALTER TABLE invoices RENAME TO billing_invoices;
    END IF;
    
    -- payment_methods -> billing_payment_methods
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_methods') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_payment_methods') THEN
        ALTER TABLE payment_methods RENAME TO billing_payment_methods;
    END IF;
    
    -- payment_transactions -> billing_transactions
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_transactions') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_transactions') THEN
        ALTER TABLE payment_transactions RENAME TO billing_transactions;
    END IF;
    
    -- subscriptions -> pricing_subscriptions
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscriptions') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_subscriptions') THEN
        ALTER TABLE subscriptions RENAME TO pricing_subscriptions;
    END IF;
    
    -- discount_codes -> pricing_discount_codes
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'discount_codes') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_discount_codes') THEN
        ALTER TABLE discount_codes RENAME TO pricing_discount_codes;
    END IF;
    
    -- usage_events -> billing_usage_events
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'usage_events') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_usage_events') THEN
        ALTER TABLE usage_events RENAME TO billing_usage_events;
    END IF;
END $$;

-- =====================================================
-- INTEGRATION TABLES (should be integration_*)
-- =====================================================

DO $$
BEGIN
    -- integrations -> integration_catalog
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integrations') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_catalog') THEN
        ALTER TABLE integrations RENAME TO integration_catalog;
    END IF;
    
    -- webhooks -> integration_webhooks
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhooks') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhooks') THEN
        ALTER TABLE webhooks RENAME TO integration_webhooks;
    END IF;
    
    -- webhook_logs -> integration_webhook_logs
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhook_logs') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhook_logs') THEN
        ALTER TABLE webhook_logs RENAME TO integration_webhook_logs;
    END IF;
    
    -- api_keys -> integration_api_keys
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'api_keys') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_api_keys') THEN
        ALTER TABLE api_keys RENAME TO integration_api_keys;
    END IF;
END $$;

-- =====================================================
-- ANALYTICS TABLES (should be analytics_*)
-- =====================================================

DO $$
BEGIN
    -- platform_analytics -> analytics_platform
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_analytics') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'analytics_platform') THEN
        ALTER TABLE platform_analytics RENAME TO analytics_platform;
    END IF;
END $$;

-- =====================================================
-- MARKETING TABLES (should be marketing_* or sales_*)
-- =====================================================

-- marketing_* tables are mostly correct, but some might need sales_* prefix
-- Leave marketing_* as is for now (they're valid)

-- =====================================================
-- EMAIL/TEMPLATE TABLES (should be config_* or system_*)
-- =====================================================

DO $$
BEGIN
    -- email_templates -> config_email_templates
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_templates') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_email_templates') THEN
        ALTER TABLE email_templates RENAME TO config_email_templates;
    END IF;
    
    -- sms_templates -> config_sms_templates
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sms_templates') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_sms_templates') THEN
        ALTER TABLE sms_templates RENAME TO config_sms_templates;
    END IF;
    
    -- email_logs -> system_email_logs
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_logs') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_email_logs') THEN
        ALTER TABLE email_logs RENAME TO system_email_logs;
    END IF;
    
    -- email_providers -> integration_email_providers
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_providers') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_email_providers') THEN
        ALTER TABLE email_providers RENAME TO integration_email_providers;
    END IF;
END $$;

-- =====================================================
-- CHANNEL TABLES (should be integration_* or sales_*)
-- =====================================================

DO $$
BEGIN
    -- channel_catalog -> integration_channel_catalog
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'channel_catalog') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_channel_catalog') THEN
        ALTER TABLE channel_catalog RENAME TO integration_channel_catalog;
    END IF;
    
    -- channel_tenant_connections -> integration_channel_connections
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'channel_tenant_connections') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_channel_connections') THEN
        ALTER TABLE channel_tenant_connections RENAME TO integration_channel_connections;
    END IF;
    
    -- channel_lead_attribution -> sales_channel_attribution
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'channel_lead_attribution') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_channel_attribution') THEN
        ALTER TABLE channel_lead_attribution RENAME TO sales_channel_attribution;
    END IF;
END $$;

-- =====================================================
-- TENANT TABLES (should be tenant_*)
-- =====================================================

DO $$
BEGIN
    -- announcements -> tenant_announcements
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'announcements') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_announcements') THEN
        ALTER TABLE announcements RENAME TO tenant_announcements;
    END IF;
    
    -- onboarding_progress -> tenant_onboarding_progress
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'onboarding_progress') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_onboarding_progress') THEN
        ALTER TABLE onboarding_progress RENAME TO tenant_onboarding_progress;
    END IF;
    
    -- referrals -> tenant_referrals
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_referrals') THEN
        ALTER TABLE referrals RENAME TO tenant_referrals;
    END IF;
    
    -- waitlist -> tenant_waitlist
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'waitlist') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_waitlist') THEN
        ALTER TABLE waitlist RENAME TO tenant_waitlist;
    END IF;
    
    -- county_capacity -> tenant_county_capacity
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'county_capacity') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_county_capacity') THEN
        ALTER TABLE county_capacity RENAME TO tenant_county_capacity;
    END IF;
END $$;

-- Note: Views (v_*) are typically left as-is, but can be prefixed if needed
-- For now, we'll leave views unchanged as they're not "tables" in the strict sense

COMMENT ON SCHEMA public IS 'All tables now follow prefix taxonomy: security_llm_*, core_*, support_*, pricing_*, billing_*, system_*, integration_*, analytics_*, tenant_*, sales_*, config_*';

