-- Migration: Central Tag Management System
-- Date: 2025-01-19
-- Purpose: Create central tag system for use across entire SaaS Admin app

-- Create system_tags table (if not exists)
CREATE TABLE IF NOT EXISTS system_tags (
    tag_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tag_name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL, -- 'support', 'contact', 'lead', 'tenant', 'general'
    color VARCHAR(7) DEFAULT '#6B7280', -- Hex color code
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb, -- For triggers, forwarders, controllers
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

-- Create indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_system_tags_unique_name_category ON system_tags(tag_name, category) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_system_tags_category ON system_tags(category) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_system_tags_active ON system_tags(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_system_tags_name ON system_tags(tag_name) WHERE deleted_at IS NULL;

-- Add tags column to core_contacts (if not exists)
ALTER TABLE core_contacts
ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_core_contacts_tags ON core_contacts USING GIN (tags) WHERE deleted_at IS NULL;

-- Add tags column to core_tenants (if not exists)
ALTER TABLE core_tenants
ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_core_tenants_tags ON core_tenants USING GIN (tags) WHERE deleted_at IS NULL;

-- Create integration_email_domains table for email domain/IP management
CREATE TABLE IF NOT EXISTS integration_email_domains (
    domain_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain_name VARCHAR(255) NOT NULL UNIQUE,
    sendgrid_domain_id VARCHAR(100), -- SendGrid domain ID
    ip_addresses JSONB DEFAULT '[]'::jsonb, -- Array of IP addresses
    is_verified BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    dns_records JSONB, -- SPF, DKIM, CNAME records
    is_active BOOLEAN DEFAULT TRUE,
    warmup_status VARCHAR(50) DEFAULT 'not_started', -- 'not_started', 'warming', 'complete'
    daily_send_limit INTEGER DEFAULT 0, -- Daily sending limit for this domain
    
    -- Standard Fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    created_by UUID,
    updated_by UUID
);

CREATE INDEX IF NOT EXISTS idx_email_domains_active ON integration_email_domains(is_active) WHERE is_active = TRUE AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_email_domains_verified ON integration_email_domains(is_verified) WHERE is_verified = TRUE AND deleted_at IS NULL;

-- Comments
COMMENT ON TABLE system_tags IS 'Central tag management system - tags can be used across all entities';
COMMENT ON TABLE integration_email_domains IS 'Email domain and IP address management for outreach campaigns';
COMMENT ON COLUMN system_tags.metadata IS 'Stores trigger rules, forwarders, controllers for automation';
COMMENT ON COLUMN integration_email_domains.ip_addresses IS 'Array of IP addresses assigned to this domain for sending';

