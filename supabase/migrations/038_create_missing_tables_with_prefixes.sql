-- =====================================================
-- Create Missing Tables with Proper Prefixes
-- Migration: 038_create_missing_tables_with_prefixes
-- Created: 2025-01-19
-- =====================================================
-- 
-- Purpose: Create all missing tables from migrations with proper prefix convention

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- SALES TABLES
-- =====================================================

-- leads → sales_leads (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_leads')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'leads') THEN
        CREATE TABLE sales_leads (
            lead_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            firm_name TEXT NOT NULL,
            contact_name TEXT,
            contact_email CITEXT NOT NULL,
            contact_phone VARCHAR(50),
            pipeline_stage VARCHAR(50) NOT NULL DEFAULT 'new',
            source VARCHAR(100),
            estimated_arr DECIMAL(10,2),
            estimated_mrr DECIMAL(10,2),
            notes TEXT,
            owner_id UUID,
            priority VARCHAR(20) DEFAULT 'normal',
            converted_to_tenant_id VARCHAR(100),
            converted_at TIMESTAMPTZ,
            qualified_at TIMESTAMPTZ,
            qualified_by UUID,
            practice_areas TEXT[],
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            deleted_at TIMESTAMPTZ,
            created_by UUID,
            updated_by UUID
        );
        COMMENT ON TABLE sales_leads IS 'Sales pipeline - law firm prospects before tenant conversion';
    END IF;
END $$;

-- =====================================================
-- TENANT TABLES
-- =====================================================

-- appointments → tenant_appointments (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_appointments')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointments') THEN
        CREATE TABLE tenant_appointments (
            appointment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            event_type VARCHAR(50),
            start_time TIMESTAMPTZ NOT NULL,
            end_time TIMESTAMPTZ NOT NULL,
            timezone VARCHAR(50) DEFAULT 'UTC',
            all_day BOOLEAN DEFAULT FALSE,
            client_id UUID REFERENCES core_contacts(contact_id),
            client_name VARCHAR(255),
            client_email VARCHAR(255),
            attorney_id UUID REFERENCES core_users(user_id),
            attorney_name VARCHAR(255),
            location TEXT,
            calendar_event_id VARCHAR(255),
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            deleted_at TIMESTAMPTZ,
            created_by UUID,
            updated_by UUID
        );
        COMMENT ON TABLE tenant_appointments IS 'Appointments for tenants';
    END IF;
END $$;

-- =====================================================
-- SYSTEM TABLES
-- =====================================================

-- staff_availability → system_staff_availability (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_staff_availability')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'staff_availability') THEN
        CREATE TABLE system_staff_availability (
            availability_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            user_id UUID NOT NULL REFERENCES core_users(user_id) ON DELETE CASCADE,
            day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
            start_time TIME NOT NULL,
            end_time TIME NOT NULL,
            is_available BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE system_staff_availability IS 'Staff availability schedules';
    END IF;
END $$;

-- organization_teams → system_organization_teams (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_organization_teams') THEN
        CREATE TABLE IF NOT EXISTS system_organization_teams (
            team_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            team_name VARCHAR(255) NOT NULL,
            team_type VARCHAR(50),
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE system_organization_teams IS 'Internal TrueVow organization teams';
    END IF;
END $$;

-- team_members → system_team_members (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_team_members') THEN
        CREATE TABLE IF NOT EXISTS system_team_members (
            member_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            team_id UUID REFERENCES system_organization_teams(team_id) ON DELETE CASCADE,
            user_id UUID NOT NULL REFERENCES core_users(user_id) ON DELETE CASCADE,
            role VARCHAR(50),
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE system_team_members IS 'Team members for organization teams';
    END IF;
END $$;

-- role_permissions → system_role_permissions (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_role_permissions') THEN
        CREATE TABLE IF NOT EXISTS system_role_permissions (
            permission_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            role_id UUID,
            permission_name VARCHAR(255) NOT NULL,
            resource VARCHAR(255),
            action VARCHAR(50),
            is_granted BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE system_role_permissions IS 'Role-based permissions';
    END IF;
END $$;

-- report_templates → system_report_templates (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_report_templates') THEN
        CREATE TABLE IF NOT EXISTS system_report_templates (
            template_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            template_name VARCHAR(255) NOT NULL,
            report_type VARCHAR(50),
            template_config JSONB,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE system_report_templates IS 'Report templates';
    END IF;
END $$;

-- report_runs → system_report_runs (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_report_runs') THEN
        CREATE TABLE IF NOT EXISTS system_report_runs (
            run_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            template_id UUID REFERENCES system_report_templates(template_id),
            status VARCHAR(50) DEFAULT 'pending',
            started_at TIMESTAMPTZ,
            completed_at TIMESTAMPTZ,
            result_data JSONB,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE system_report_runs IS 'Report execution runs';
    END IF;
END $$;

-- module_llm_config → system_module_llm_config (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_module_llm_config') THEN
        CREATE TABLE IF NOT EXISTS system_module_llm_config (
            config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            module_name VARCHAR(100) NOT NULL,
            llm_provider VARCHAR(50),
            llm_model VARCHAR(100),
            config_json JSONB,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE system_module_llm_config IS 'LLM configuration per module';
    END IF;
END $$;

-- module_llm_responses → system_module_llm_responses (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_module_llm_responses') THEN
        CREATE TABLE IF NOT EXISTS system_module_llm_responses (
            response_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            config_id UUID REFERENCES system_module_llm_config(config_id),
            module_name VARCHAR(100),
            input_text TEXT,
            output_text TEXT,
            tokens_used INTEGER,
            response_time_ms INTEGER,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE system_module_llm_responses IS 'LLM response logs per module';
    END IF;
END $$;

-- communications_log → system_communications_log (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_communications_log') THEN
        CREATE TABLE IF NOT EXISTS system_communications_log (
            log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            tenant_id VARCHAR(100),
            communication_type VARCHAR(50),
            channel VARCHAR(50),
            recipient VARCHAR(255),
            subject TEXT,
            content TEXT,
            status VARCHAR(50),
            sent_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE system_communications_log IS 'Customer-facing communications log';
    END IF;
END $$;

-- =====================================================
-- CONFIG TABLES
-- =====================================================

-- custom_fields → config_custom_fields (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_custom_fields') THEN
        CREATE TABLE IF NOT EXISTS config_custom_fields (
            field_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            field_name VARCHAR(255) NOT NULL,
            field_type VARCHAR(50),
            entity_type VARCHAR(50),
            field_config JSONB,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE config_custom_fields IS 'Custom field definitions';
    END IF;
END $$;

-- custom_field_values → config_custom_field_values (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'config_custom_field_values') THEN
        CREATE TABLE IF NOT EXISTS config_custom_field_values (
            value_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            field_id UUID REFERENCES config_custom_fields(field_id) ON DELETE CASCADE,
            entity_id UUID NOT NULL,
            entity_type VARCHAR(50),
            field_value TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE config_custom_field_values IS 'Custom field values';
    END IF;
END $$;

-- =====================================================
-- SALES/REFERRAL TABLES
-- =====================================================

-- partners → sales_partners (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_partners') THEN
        CREATE TABLE IF NOT EXISTS sales_partners (
            partner_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            partner_name VARCHAR(255) NOT NULL,
            partner_type VARCHAR(50),
            contact_email VARCHAR(255),
            contact_phone VARCHAR(50),
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE sales_partners IS 'Partner law firms and referral networks';
    END IF;
END $$;

-- territories → sales_territories (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_territories') THEN
        CREATE TABLE IF NOT EXISTS sales_territories (
            territory_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            territory_name VARCHAR(255) NOT NULL,
            region VARCHAR(100),
            states TEXT[],
            assigned_team_id UUID,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE sales_territories IS 'Territory-based lead/sales team distribution';
    END IF;
END $$;

-- customer_success_metrics → tenant_customer_success_metrics (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_customer_success_metrics') THEN
        CREATE TABLE IF NOT EXISTS tenant_customer_success_metrics (
            metric_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            tenant_id VARCHAR(100) NOT NULL REFERENCES core_tenants(tenant_id) ON DELETE CASCADE,
            metric_date DATE NOT NULL,
            health_score DECIMAL(5,2),
            onboarding_completion DECIMAL(5,2),
            feature_adoption JSONB,
            churn_risk VARCHAR(20),
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            UNIQUE(tenant_id, metric_date)
        );
        COMMENT ON TABLE tenant_customer_success_metrics IS 'Customer success metrics per tenant';
    END IF;
END $$;

-- =====================================================
-- CORE TABLES
-- =====================================================

-- contact_tags → core_contact_tags (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_contact_tags') THEN
        CREATE TABLE IF NOT EXISTS core_contact_tags (
            tag_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            contact_id UUID NOT NULL REFERENCES core_contacts(contact_id) ON DELETE CASCADE,
            tag_name VARCHAR(100) NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            UNIQUE(contact_id, tag_name)
        );
        COMMENT ON TABLE core_contact_tags IS 'Tags for contacts';
    END IF;
END $$;

-- =====================================================
-- INTEGRATION TABLES
-- =====================================================

-- integration_email_domains (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'integration_email_domains') THEN
        CREATE TABLE IF NOT EXISTS integration_email_domains (
            domain_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            domain_name VARCHAR(255) NOT NULL UNIQUE,
            tenant_id VARCHAR(100),
            is_verified BOOLEAN DEFAULT FALSE,
            verification_token VARCHAR(255),
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        COMMENT ON TABLE integration_email_domains IS 'Email domains for integration';
    END IF;
END $$;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON SCHEMA public IS 'Migration 038: Created missing tables with proper prefix convention';

