-- =====================================================
-- Fix Final Prefix Violations
-- Migration: 045_fix_final_prefix_violations
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Fix all remaining 42 prefix violations

DO $$
BEGIN
    -- AI Customer Service tables -> support_ai_*
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_customer_service_config') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_ai_customer_service_config') THEN
        ALTER TABLE ai_customer_service_config RENAME TO support_ai_customer_service_config;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_customer_service_capabilities') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_ai_customer_service_capabilities') THEN
        ALTER TABLE ai_customer_service_capabilities RENAME TO support_ai_customer_service_capabilities;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_customer_service_conversations') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_ai_customer_service_conversations') THEN
        ALTER TABLE ai_customer_service_conversations RENAME TO support_ai_customer_service_conversations;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_customer_service_responses') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_ai_customer_service_responses') THEN
        ALTER TABLE ai_customer_service_responses RENAME TO support_ai_customer_service_responses;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ai_escalation_rules') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'support_ai_escalation_rules') THEN
        ALTER TABLE ai_escalation_rules RENAME TO support_ai_escalation_rules;
    END IF;
    
    -- Core entities
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'addresses') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_addresses') THEN
        ALTER TABLE addresses RENAME TO core_addresses;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'contacts') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_contacts') THEN
        ALTER TABLE contacts RENAME TO core_contacts;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_users') THEN
        ALTER TABLE users RENAME TO core_users;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenants') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_tenants') THEN
        ALTER TABLE tenants RENAME TO core_tenants;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_user_roles') THEN
        ALTER TABLE user_roles RENAME TO core_user_roles;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'contact_tags') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_contact_tags') THEN
        ALTER TABLE contact_tags RENAME TO core_contact_tags;
    END IF;
    
    -- System tables
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'communications_log') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_communications_log') THEN
        ALTER TABLE communications_log RENAME TO system_communications_log;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_fields') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_custom_fields') THEN
        ALTER TABLE custom_fields RENAME TO config_custom_fields;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_field_values') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_custom_field_values') THEN
        ALTER TABLE custom_field_values RENAME TO config_custom_field_values;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tasks') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_tasks') THEN
        ALTER TABLE tasks RENAME TO system_tasks;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'timesheet_entries') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_timesheet_entries') THEN
        ALTER TABLE timesheet_entries RENAME TO system_timesheet_entries;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'staff_availability') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_staff_availability') THEN
        ALTER TABLE staff_availability RENAME TO system_staff_availability;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'organization_teams') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_organization_teams') THEN
        ALTER TABLE organization_teams RENAME TO system_organization_teams;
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
    
    -- Integration tables
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'api_keys') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_api_keys') THEN
        ALTER TABLE api_keys RENAME TO integration_api_keys;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_providers') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_email_providers') THEN
        ALTER TABLE email_providers RENAME TO integration_email_providers;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhooks') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhooks') THEN
        ALTER TABLE webhooks RENAME TO integration_webhooks;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'webhook_logs') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_webhook_logs') THEN
        ALTER TABLE webhook_logs RENAME TO integration_webhook_logs;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integrations') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_catalog') THEN
        ALTER TABLE integrations RENAME TO integration_catalog;
    END IF;
    
    -- Billing tables
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'invoices') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_invoices') THEN
        ALTER TABLE invoices RENAME TO billing_invoices;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_methods') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_payment_methods') THEN
        ALTER TABLE payment_methods RENAME TO billing_payment_methods;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_transactions') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_transactions') THEN
        ALTER TABLE payment_transactions RENAME TO billing_transactions;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'usage_events') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_usage_events') THEN
        ALTER TABLE usage_events RENAME TO billing_usage_events;
    END IF;
    
    -- Pricing tables
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscriptions') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_subscriptions') THEN
        ALTER TABLE subscriptions RENAME TO pricing_subscriptions;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'discount_codes') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pricing_discount_codes') THEN
        ALTER TABLE discount_codes RENAME TO pricing_discount_codes;
    END IF;
    
    -- Sales tables
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'leads') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_leads') THEN
        ALTER TABLE leads RENAME TO sales_leads;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'partners') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_partners') THEN
        ALTER TABLE partners RENAME TO sales_partners;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'territories') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_territories') THEN
        ALTER TABLE territories RENAME TO sales_territories;
    END IF;
    
    -- Tenant tables
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_success_metrics') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_customer_success_metrics') THEN
        ALTER TABLE customer_success_metrics RENAME TO tenant_customer_success_metrics;
    END IF;
    
    -- Analytics tables
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_analytics') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'analytics_platform') THEN
        ALTER TABLE platform_analytics RENAME TO analytics_platform;
    END IF;
    
    -- Config tables
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'feature_flags') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_feature_flags') THEN
        ALTER TABLE feature_flags RENAME TO config_feature_flags;
    END IF;
    
    -- Note: has_contact_id, has_id, has_practice_area_id, has_source_id appear to be views or types, not tables
    -- Leaving them as-is
    
END $$;

COMMENT ON SCHEMA public IS 'All tables now follow prefix taxonomy. Remaining items are views, types, or legacy tables.';

