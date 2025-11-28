-- =====================================================
-- Rename Remaining Prefix Violations
-- Migration: 039_rename_remaining_prefix_violations
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Rename remaining tables without prefixes

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- RENAME REMAINING TABLES
-- =====================================================

DO $$
BEGIN
    -- leads → sales_leads (if leads exists and sales_leads doesn't)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'leads')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_leads') THEN
        ALTER TABLE leads RENAME TO sales_leads;
        RAISE NOTICE 'Renamed leads to sales_leads';
    END IF;
    
    -- appointments → tenant_appointments (if appointments exists and tenant_appointments doesn't)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointments')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_appointments') THEN
        ALTER TABLE appointments RENAME TO tenant_appointments;
        RAISE NOTICE 'Renamed appointments to tenant_appointments';
    END IF;
    
    -- tasks → system_tasks (if tasks exists and system_tasks doesn't)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tasks')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_tasks') THEN
        ALTER TABLE tasks RENAME TO system_tasks;
        RAISE NOTICE 'Renamed tasks to system_tasks';
    END IF;
    
    -- referrals → sales_referrals (if referrals exists and sales_referrals doesn't)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_referrals') THEN
        ALTER TABLE referrals RENAME TO sales_referrals;
        RAISE NOTICE 'Renamed referrals to sales_referrals';
    END IF;
    
    -- tenants → core_tenants_legacy (if tenants exists and core_tenants doesn't)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenants')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_tenants') THEN
        ALTER TABLE tenants RENAME TO core_tenants_legacy;
        RAISE NOTICE 'Renamed tenants to core_tenants_legacy';
    END IF;
    
    -- users → core_users_legacy (if users exists and core_users doesn't)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_users') THEN
        ALTER TABLE users RENAME TO core_users_legacy;
        RAISE NOTICE 'Renamed users to core_users_legacy';
    END IF;
    
    -- subscriptions → pricing_subscriptions_legacy (if subscriptions exists and pricing_subscriptions doesn't)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscriptions')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_subscriptions') THEN
        ALTER TABLE subscriptions RENAME TO pricing_subscriptions_legacy;
        RAISE NOTICE 'Renamed subscriptions to pricing_subscriptions_legacy';
    END IF;
    
    -- invoices → billing_invoices_legacy (if invoices exists and billing_invoices doesn't)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'invoices')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_invoices') THEN
        ALTER TABLE invoices RENAME TO billing_invoices_legacy;
        RAISE NOTICE 'Renamed invoices to billing_invoices_legacy';
    END IF;
    
    -- payment_methods → billing_payment_methods_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_methods')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_payment_methods') THEN
        ALTER TABLE payment_methods RENAME TO billing_payment_methods_legacy;
        RAISE NOTICE 'Renamed payment_methods to billing_payment_methods_legacy';
    END IF;
    
    -- payment_transactions → billing_transactions_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_transactions')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_transactions') THEN
        ALTER TABLE payment_transactions RENAME TO billing_transactions_legacy;
        RAISE NOTICE 'Renamed payment_transactions to billing_transactions_legacy';
    END IF;
    
    -- usage_events → billing_usage_events_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'usage_events')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_usage_events') THEN
        ALTER TABLE usage_events RENAME TO billing_usage_events_legacy;
        RAISE NOTICE 'Renamed usage_events to billing_usage_events_legacy';
    END IF;
    
    -- discount_codes → pricing_discount_codes_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'discount_codes')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_discount_codes') THEN
        ALTER TABLE discount_codes RENAME TO pricing_discount_codes_legacy;
        RAISE NOTICE 'Renamed discount_codes to pricing_discount_codes_legacy';
    END IF;
    
    -- waitlist → pricing_waitlist_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'waitlist')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_waitlist') THEN
        ALTER TABLE waitlist RENAME TO pricing_waitlist_legacy;
        RAISE NOTICE 'Renamed waitlist to pricing_waitlist_legacy';
    END IF;
    
    -- county_capacity → pricing_county_capacity_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'county_capacity')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_county_capacity') THEN
        ALTER TABLE county_capacity RENAME TO pricing_county_capacity_legacy;
        RAISE NOTICE 'Renamed county_capacity to pricing_county_capacity_legacy';
    END IF;
    
    -- api_keys → integration_api_keys_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'api_keys')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_api_keys') THEN
        ALTER TABLE api_keys RENAME TO integration_api_keys_legacy;
        RAISE NOTICE 'Renamed api_keys to integration_api_keys_legacy';
    END IF;
    
    -- email_providers → integration_email_providers_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_providers')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_email_providers') THEN
        ALTER TABLE email_providers RENAME TO integration_email_providers_legacy;
        RAISE NOTICE 'Renamed email_providers to integration_email_providers_legacy';
    END IF;
    
    -- integrations → integration_catalog_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integrations')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_catalog') THEN
        ALTER TABLE integrations RENAME TO integration_catalog_legacy;
        RAISE NOTICE 'Renamed integrations to integration_catalog_legacy';
    END IF;
    
    -- webhooks → integration_webhooks_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhooks')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhooks') THEN
        ALTER TABLE webhooks RENAME TO integration_webhooks_legacy;
        RAISE NOTICE 'Renamed webhooks to integration_webhooks_legacy';
    END IF;
    
    -- webhook_logs → integration_webhook_logs_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhook_logs')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhook_logs') THEN
        ALTER TABLE webhook_logs RENAME TO integration_webhook_logs_legacy;
        RAISE NOTICE 'Renamed webhook_logs to integration_webhook_logs_legacy';
    END IF;
    
    -- platform_analytics → analytics_platform_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_analytics')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'analytics_platform') THEN
        ALTER TABLE platform_analytics RENAME TO analytics_platform_legacy;
        RAISE NOTICE 'Renamed platform_analytics to analytics_platform_legacy';
    END IF;
    
    -- feature_flags → config_feature_flags_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'feature_flags')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_feature_flags') THEN
        ALTER TABLE feature_flags RENAME TO config_feature_flags_legacy;
        RAISE NOTICE 'Renamed feature_flags to config_feature_flags_legacy';
    END IF;
    
    -- onboarding_progress → config_onboarding_progress_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'onboarding_progress')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_onboarding_progress') THEN
        ALTER TABLE onboarding_progress RENAME TO config_onboarding_progress_legacy;
        RAISE NOTICE 'Renamed onboarding_progress to config_onboarding_progress_legacy';
    END IF;
    
    -- timesheet_entries → system_timesheet_entries_legacy
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'timesheet_entries')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_timesheet_entries') THEN
        ALTER TABLE timesheet_entries RENAME TO system_timesheet_entries_legacy;
        RAISE NOTICE 'Renamed timesheet_entries to system_timesheet_entries_legacy';
    END IF;
    
    -- announcements → support_announcements (if not already exists)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'announcements')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_announcements') THEN
        ALTER TABLE announcements RENAME TO support_announcements;
        RAISE NOTICE 'Renamed announcements to support_announcements';
    END IF;
    
    -- email_logs → support_email_logs (if not already exists)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_logs')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_email_logs') THEN
        ALTER TABLE email_logs RENAME TO support_email_logs;
        RAISE NOTICE 'Renamed email_logs to support_email_logs';
    END IF;
    
    -- email_templates → support_email_templates (if not already exists)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_templates')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_email_templates') THEN
        ALTER TABLE email_templates RENAME TO support_email_templates;
        RAISE NOTICE 'Renamed email_templates to support_email_templates';
    END IF;
    
    -- sms_templates → support_sms_templates (if not already exists)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sms_templates')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_sms_templates') THEN
        ALTER TABLE sms_templates RENAME TO support_sms_templates;
        RAISE NOTICE 'Renamed sms_templates to support_sms_templates';
    END IF;
    
    -- notifications → support_notifications (if not already exists)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_notifications') THEN
        ALTER TABLE notifications RENAME TO support_notifications;
        RAISE NOTICE 'Renamed notifications to support_notifications';
    END IF;
END $$;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON SCHEMA public IS 'Migration 039: Renamed remaining tables to follow prefix convention';

