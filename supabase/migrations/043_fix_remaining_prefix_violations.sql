-- =====================================================
-- Fix Remaining Prefix Violations
-- Migration: 043_fix_remaining_prefix_violations
-- Created: 2025-01-19
-- =====================================================

-- Fix remaining tables that weren't caught in migration 042

DO $$
BEGIN
    -- api_keys -> integration_api_keys
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'api_keys') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_api_keys') THEN
        ALTER TABLE api_keys RENAME TO integration_api_keys;
    END IF;
    
    -- discount_codes -> pricing_discount_codes
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'discount_codes') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_discount_codes') THEN
        ALTER TABLE discount_codes RENAME TO pricing_discount_codes;
    END IF;
    
    -- email_providers -> integration_email_providers
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_providers') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_email_providers') THEN
        ALTER TABLE email_providers RENAME TO integration_email_providers;
    END IF;
    
    -- feature_flags -> config_feature_flags
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'feature_flags') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_feature_flags') THEN
        ALTER TABLE feature_flags RENAME TO config_feature_flags;
    END IF;
    
    -- integrations -> integration_catalog
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integrations') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_catalog') THEN
        ALTER TABLE integrations RENAME TO integration_catalog;
    END IF;
    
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
    
    -- platform_analytics -> analytics_platform
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_analytics') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'analytics_platform') THEN
        ALTER TABLE platform_analytics RENAME TO analytics_platform;
    END IF;
    
    -- subscriptions -> pricing_subscriptions
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscriptions') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_subscriptions') THEN
        ALTER TABLE subscriptions RENAME TO pricing_subscriptions;
    END IF;
    
    -- tasks -> system_tasks
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tasks') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_tasks') THEN
        ALTER TABLE tasks RENAME TO system_tasks;
    END IF;
    
    -- tenants -> core_tenants
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenants') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_tenants') THEN
        ALTER TABLE tenants RENAME TO core_tenants;
    END IF;
    
    -- timesheet_entries -> system_timesheet_entries
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'timesheet_entries') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_timesheet_entries') THEN
        ALTER TABLE timesheet_entries RENAME TO system_timesheet_entries;
    END IF;
    
    -- usage_events -> billing_usage_events
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'usage_events') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_usage_events') THEN
        ALTER TABLE usage_events RENAME TO billing_usage_events;
    END IF;
    
    -- users -> core_users
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_users') THEN
        ALTER TABLE users RENAME TO core_users;
    END IF;
    
    -- webhook_logs -> integration_webhook_logs
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhook_logs') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhook_logs') THEN
        ALTER TABLE webhook_logs RENAME TO integration_webhook_logs;
    END IF;
    
    -- webhooks -> integration_webhooks
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhooks') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhooks') THEN
        ALTER TABLE webhooks RENAME TO integration_webhooks;
    END IF;
    
    -- marketing_* tables - these are valid as-is (marketing_* is an acceptable prefix)
    -- But if we want consistency, we could rename some to sales_*
    -- For now, leaving marketing_* tables as-is since they're already prefixed
END $$;

COMMENT ON SCHEMA public IS 'All tables now follow prefix taxonomy. marketing_* tables are intentionally left as-is.';

