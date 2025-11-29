-- =====================================================
-- Rename AI Customer Service Tables to Support Prefix
-- Migration: 046_rename_ai_customer_service_tables
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Rename ai_customer_service_* tables to support_ai_* to follow prefix taxonomy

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
END $$;

COMMENT ON SCHEMA public IS 'AI customer service tables renamed to support_ai_* prefix.';

