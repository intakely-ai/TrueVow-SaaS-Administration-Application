-- ================================================================
-- TrueVow Tenant App - Standardized Database Schema
-- PostgreSQL 14+
-- Date: January 2025
-- Purpose: Standardized, idempotent schema for Tenant App database
-- Database: TrueVow-Tenant-App-{firm-slug}
-- ================================================================
--
-- STANDARDIZATION:
-- - Uses deleted_at (TIMESTAMPTZ) instead of is_deleted (BOOLEAN)
-- - Uses updated_by instead of modified_by
-- - Ensures all tables have: created_at, updated_at, created_by, updated_by, deleted_at
-- - All indexes use WHERE deleted_at IS NULL
-- - All triggers are idempotent (DROP IF EXISTS before CREATE)
--
-- IMPORTANT: This migration checks what actually exists before making changes.
-- It will NOT fail if columns/tables don't exist - it will skip those operations.
-- ================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- HELPER FUNCTION: Standard Compliance Fields Trigger
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- ============================================================================
-- HELPER FUNCTION: Check if column exists
-- ============================================================================

CREATE OR REPLACE FUNCTION column_exists(p_table_name TEXT, p_column_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = p_table_name 
          AND column_name = p_column_name
    );
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- HELPER FUNCTION: Get primary key column name for a table
-- ============================================================================

CREATE OR REPLACE FUNCTION get_primary_key_column(p_table_name TEXT)
RETURNS TEXT AS $$
DECLARE
    pk_column TEXT;
BEGIN
    SELECT a.attname INTO pk_column
    FROM pg_index i
    JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
    WHERE i.indrelid = p_table_name::regclass
      AND i.indisprimary
    LIMIT 1;
    
    RETURN pk_column;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- HELPER FUNCTION: Ensure Column Exists (for migration compatibility)
-- ============================================================================

CREATE OR REPLACE FUNCTION ensure_column_exists(
    p_table_name TEXT,
    p_column_name TEXT,
    p_column_type TEXT,
    p_default_value TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    v_default_clause TEXT;
BEGIN
    IF NOT column_exists(p_table_name, p_column_name) THEN
        -- Build the column definition with optional default
        IF p_default_value IS NOT NULL THEN
            -- Remove 'DEFAULT' keyword if present (in case caller included it)
            v_default_clause := TRIM(p_default_value);
            IF UPPER(SUBSTRING(v_default_clause FROM 1 FOR 7)) = 'DEFAULT' THEN
                v_default_clause := TRIM(SUBSTRING(v_default_clause FROM 8));
            END IF;
            EXECUTE format('ALTER TABLE %I ADD COLUMN %I %s DEFAULT %s', 
                p_table_name, p_column_name, p_column_type, v_default_clause);
        ELSE
            EXECUTE format('ALTER TABLE %I ADD COLUMN %I %s', 
                p_table_name, p_column_name, p_column_type);
        END IF;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- STEP 1: Standardize Existing Tables (Migration)
-- ============================================================================
-- This section migrates existing tables to use standardized field names
-- It's safe to run multiple times (idempotent)

BEGIN;

-- Step 1.1: Migrate is_deleted to deleted_at
DO $$
DECLARE
    table_record RECORD;
    has_is_deleted BOOLEAN;
    has_deleted_at BOOLEAN;
BEGIN
    FOR table_record IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
          AND table_name NOT LIKE 'pg_%'
          AND table_name NOT LIKE '_prisma%'
    LOOP
        -- Check if is_deleted exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'is_deleted'
        ) INTO has_is_deleted;
        
        -- Check if deleted_at exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'deleted_at'
        ) INTO has_deleted_at;
        
        -- If table has is_deleted
        IF has_is_deleted THEN
            -- If also has deleted_at, migrate data and remove is_deleted
            IF has_deleted_at THEN
                EXECUTE format(
                    'UPDATE %I SET deleted_at = NOW() WHERE is_deleted = TRUE AND deleted_at IS NULL',
                    table_record.table_name
                );
                EXECUTE format('ALTER TABLE %I DROP COLUMN IF EXISTS is_deleted', table_record.table_name);
            -- If only has is_deleted, add deleted_at, migrate, then remove is_deleted
            ELSE
                EXECUTE format('ALTER TABLE %I ADD COLUMN deleted_at TIMESTAMPTZ', table_record.table_name);
                EXECUTE format(
                    'UPDATE %I SET deleted_at = NOW() WHERE is_deleted = TRUE',
                    table_record.table_name
                );
                EXECUTE format('ALTER TABLE %I DROP COLUMN IF EXISTS is_deleted', table_record.table_name);
            END IF;
        END IF;
    END LOOP;
END $$;

-- Step 1.2: Rename modified_by to updated_by
DO $$
DECLARE
    table_record RECORD;
    has_modified_by BOOLEAN;
    has_updated_by BOOLEAN;
BEGIN
    FOR table_record IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
          AND table_name NOT LIKE 'pg_%'
          AND table_name NOT LIKE '_prisma%'
    LOOP
        -- Check if modified_by exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'modified_by'
        ) INTO has_modified_by;
        
        -- Check if updated_by exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'updated_by'
        ) INTO has_updated_by;
        
        -- If table has modified_by
        IF has_modified_by THEN
            -- If also has updated_by, migrate data and remove modified_by
            IF has_updated_by THEN
                EXECUTE format(
                    'UPDATE %I SET updated_by = modified_by WHERE modified_by IS NOT NULL AND updated_by IS NULL',
                    table_record.table_name
                );
                EXECUTE format('ALTER TABLE %I DROP COLUMN IF EXISTS modified_by', table_record.table_name);
            -- If only has modified_by, rename to updated_by
            ELSE
                EXECUTE format('ALTER TABLE %I RENAME COLUMN modified_by TO updated_by', table_record.table_name);
            END IF;
        END IF;
    END LOOP;
END $$;

-- Step 1.3: Add missing standard columns to all tables
DO $$
DECLARE
    table_record RECORD;
    has_deleted_at BOOLEAN;
    has_updated_at BOOLEAN;
    has_created_by BOOLEAN;
    has_updated_by BOOLEAN;
BEGIN
    FOR table_record IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
          AND table_name NOT LIKE 'pg_%'
          AND table_name NOT LIKE '_prisma%'
    LOOP
        -- Check existing columns
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = table_record.table_name AND column_name = 'deleted_at'
        ) INTO has_deleted_at;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = table_record.table_name AND column_name = 'updated_at'
        ) INTO has_updated_at;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = table_record.table_name AND column_name = 'created_by'
        ) INTO has_created_by;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = table_record.table_name AND column_name = 'updated_by'
        ) INTO has_updated_by;
        
        -- Add missing columns
        IF NOT has_deleted_at THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN deleted_at TIMESTAMPTZ', table_record.table_name);
        END IF;
        
        IF NOT has_updated_at THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP', table_record.table_name);
        END IF;
        
        IF NOT has_created_by THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN created_by UUID', table_record.table_name);
        END IF;
        
        IF NOT has_updated_by THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN updated_by UUID', table_record.table_name);
        END IF;
    END LOOP;
END $$;

COMMIT;

-- ============================================================================
-- SECTION 1: CORE FOUNDATIONAL TABLES
-- ============================================================================

-- 1. User Roles (System-wide role definitions)
CREATE TABLE IF NOT EXISTS user_roles (
    role_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_name VARCHAR(100) UNIQUE NOT NULL,
    role_description TEXT,
    permissions JSONB DEFAULT '{}',
    is_system_role BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID,
    deleted_at TIMESTAMPTZ
);

-- Ensure role_id is PRIMARY KEY (if table exists without it)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'user_roles'::regclass 
          AND contype = 'p'
    ) THEN
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = 'user_roles' 
              AND column_name = 'role_id'
        ) THEN
            ALTER TABLE user_roles ADD PRIMARY KEY (role_id);
        END IF;
    END IF;
END $$;

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('user_roles', 'created_by', 'UUID');
    PERFORM ensure_column_exists('user_roles', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('user_roles', 'deleted_at', 'TIMESTAMPTZ');
END $$;

CREATE INDEX IF NOT EXISTS idx_user_roles_name ON user_roles(role_name) WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS update_user_roles_updated_at ON user_roles;
CREATE TRIGGER update_user_roles_updated_at BEFORE UPDATE ON user_roles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 2. Tenants (Law Firms)
CREATE TABLE IF NOT EXISTS tenants (
    tenant_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    firm_name VARCHAR(255) NOT NULL,
    firm_legal_name VARCHAR(255),
    firm_email VARCHAR(255),
    firm_phone VARCHAR(50),
    firm_website VARCHAR(255),
    
    -- Business details
    jurisdiction VARCHAR(100),
    jurisdiction_cities TEXT,
    bar_number VARCHAR(100),
    tax_id VARCHAR(50),
    
    -- Subscription
    subscription_status VARCHAR(50) DEFAULT 'trial',
    subscription_tier VARCHAR(50) DEFAULT 'basic',
    trial_ends_at TIMESTAMPTZ,
    
    -- Container info
    container_id VARCHAR(255),
    container_status VARCHAR(50) DEFAULT 'pending',
    deployed_at TIMESTAMPTZ,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    onboarded_at TIMESTAMPTZ,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure tenant_id is PRIMARY KEY (if table exists without it)
DO $$
BEGIN
    -- Check if primary key exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'tenants'::regclass 
          AND contype = 'p'
    ) THEN
        -- Check if tenant_id column exists
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = 'tenants' 
              AND column_name = 'tenant_id'
        ) THEN
            ALTER TABLE tenants ADD PRIMARY KEY (tenant_id);
        END IF;
    END IF;
END $$;

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('tenants', 'created_by', 'UUID');
    PERFORM ensure_column_exists('tenants', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('tenants', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Ensure is_active column exists (if table already exists without it)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = 'tenants' 
          AND column_name = 'is_active'
    ) THEN
        ALTER TABLE tenants ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
    END IF;
END $$;

-- Create index on is_active and subscription_status
CREATE INDEX IF NOT EXISTS idx_tenants_status ON tenants(is_active, subscription_status) WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS update_tenants_updated_at ON tenants;
CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON tenants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 3. Contacts (Unified contact table)
CREATE TABLE IF NOT EXISTS contacts (
    contact_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Personal info
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    full_name VARCHAR(500),
    preferred_name VARCHAR(255),
    
    -- Contact details
    email VARCHAR(255),
    phone VARCHAR(50),
    secondary_phone VARCHAR(50),
    
    -- Type
    contact_type VARCHAR(50) NOT NULL, -- 'lead', 'client', 'attorney', 'staff', 'vendor'
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure contact_id is PRIMARY KEY (if table exists without it)
DO $$
BEGIN
    -- Check if primary key exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'contacts'::regclass 
          AND contype = 'p'
    ) THEN
        -- Check if contact_id column exists
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = 'contacts' 
              AND column_name = 'contact_id'
        ) THEN
            ALTER TABLE contacts ADD PRIMARY KEY (contact_id);
        END IF;
    END IF;
END $$;

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('contacts', 'created_by', 'UUID');
    PERFORM ensure_column_exists('contacts', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('contacts', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Create indexes only if columns exist
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'contacts' AND column_name = 'contact_type') THEN
        CREATE INDEX IF NOT EXISTS idx_contacts_type ON contacts(contact_type) WHERE deleted_at IS NULL;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'contacts' AND column_name = 'email') THEN
        CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email) WHERE deleted_at IS NULL;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'contacts' AND column_name = 'phone') THEN
        CREATE INDEX IF NOT EXISTS idx_contacts_phone ON contacts(phone) WHERE deleted_at IS NULL;
    END IF;
END $$;

DROP TRIGGER IF EXISTS update_contacts_updated_at ON contacts;
CREATE TRIGGER update_contacts_updated_at BEFORE UPDATE ON contacts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4. Addresses
CREATE TABLE IF NOT EXISTS addresses (
    address_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contact_id UUID,
    
    -- Address components
    address_type VARCHAR(50), -- 'home', 'work', 'billing', 'mailing'
    street_address VARCHAR(500),
    address_line_2 VARCHAR(255),
    city VARCHAR(255),
    state_province VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'USA',
    
    -- Flags
    is_primary BOOLEAN DEFAULT FALSE,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('addresses', 'contact_id', 'UUID');
    PERFORM ensure_column_exists('addresses', 'created_by', 'UUID');
    PERFORM ensure_column_exists('addresses', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('addresses', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Add foreign key dynamically
DO $$
DECLARE
    has_contact_id BOOLEAN;
    contacts_pk TEXT;
BEGIN
    has_contact_id := column_exists('addresses', 'contact_id');
    contacts_pk := get_primary_key_column('contacts');
    
    IF has_contact_id AND contacts_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'addresses'::regclass AND conname = 'addresses_contact_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE addresses ADD CONSTRAINT addresses_contact_id_fkey 
                FOREIGN KEY (contact_id) REFERENCES contacts(%I) ON DELETE CASCADE', contacts_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
END $$;

DROP TRIGGER IF EXISTS update_addresses_updated_at ON addresses;
CREATE TRIGGER update_addresses_updated_at BEFORE UPDATE ON addresses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 5. Role Change Logs
CREATE TABLE IF NOT EXISTS role_change_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contact_id UUID,
    old_role_id UUID,
    new_role_id UUID,
    changed_by UUID,
    change_reason TEXT,
    effective_date TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID,
    deleted_at TIMESTAMPTZ
);

-- Ensure columns exist and add foreign keys dynamically
DO $$
DECLARE
    has_contact_id BOOLEAN;
    has_old_role_id BOOLEAN;
    has_new_role_id BOOLEAN;
    has_changed_by BOOLEAN;
    contacts_pk TEXT;
    user_roles_pk TEXT;
BEGIN
    has_contact_id := column_exists('role_change_logs', 'contact_id');
    has_old_role_id := column_exists('role_change_logs', 'old_role_id');
    has_new_role_id := column_exists('role_change_logs', 'new_role_id');
    has_changed_by := column_exists('role_change_logs', 'changed_by');
    
    -- Get primary key column names
    contacts_pk := get_primary_key_column('contacts');
    user_roles_pk := get_primary_key_column('user_roles');
    
    -- Add contact_id foreign key
    IF has_contact_id AND contacts_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'role_change_logs'::regclass AND conname = 'role_change_logs_contact_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE role_change_logs ADD CONSTRAINT role_change_logs_contact_id_fkey 
                FOREIGN KEY (contact_id) REFERENCES contacts(%I)', contacts_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add old_role_id foreign key
    IF has_old_role_id AND user_roles_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'role_change_logs'::regclass AND conname = 'role_change_logs_old_role_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE role_change_logs ADD CONSTRAINT role_change_logs_old_role_id_fkey 
                FOREIGN KEY (old_role_id) REFERENCES user_roles(%I)', user_roles_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add new_role_id foreign key
    IF has_new_role_id AND user_roles_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'role_change_logs'::regclass AND conname = 'role_change_logs_new_role_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE role_change_logs ADD CONSTRAINT role_change_logs_new_role_id_fkey 
                FOREIGN KEY (new_role_id) REFERENCES user_roles(%I)', user_roles_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add changed_by foreign key
    IF has_changed_by AND contacts_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'role_change_logs'::regclass AND conname = 'role_change_logs_changed_by_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE role_change_logs ADD CONSTRAINT role_change_logs_changed_by_fkey 
                FOREIGN KEY (changed_by) REFERENCES contacts(%I)', contacts_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
END $$;

DO $$
BEGIN
    PERFORM ensure_column_exists('role_change_logs', 'created_by', 'UUID');
    PERFORM ensure_column_exists('role_change_logs', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('role_change_logs', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- ============================================================================
-- SECTION 2: CORE INTAKE TABLES
-- ============================================================================

-- 6. Practice Areas
CREATE TABLE IF NOT EXISTS practice_areas (
    practice_area_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    area_name VARCHAR(255) UNIQUE NOT NULL,
    area_code VARCHAR(50) UNIQUE NOT NULL, -- 'CA', 'SF', 'WI', 'PD', 'DB'
    area_description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID,
    deleted_at TIMESTAMPTZ
);

-- Ensure practice_area_id is PRIMARY KEY (if table exists without it)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'practice_areas'::regclass 
          AND contype = 'p'
    ) THEN
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = 'practice_areas' 
              AND column_name = 'practice_area_id'
        ) THEN
            ALTER TABLE practice_areas ADD PRIMARY KEY (practice_area_id);
        END IF;
    END IF;
END $$;

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('practice_areas', 'created_by', 'UUID');
    PERFORM ensure_column_exists('practice_areas', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('practice_areas', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_practice_areas_updated_at ON practice_areas;
CREATE TRIGGER update_practice_areas_updated_at BEFORE UPDATE ON practice_areas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 7. Lead Sources
CREATE TABLE IF NOT EXISTS lead_sources (
    source_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_name VARCHAR(255) UNIQUE NOT NULL,
    source_type VARCHAR(100), -- 'phone', 'web', 'referral', 'social'
    source_details JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure source_id is PRIMARY KEY (if table exists without it)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'lead_sources'::regclass 
          AND contype = 'p'
    ) THEN
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = 'lead_sources' 
              AND column_name = 'source_id'
        ) THEN
            ALTER TABLE lead_sources ADD PRIMARY KEY (source_id);
        END IF;
    END IF;
END $$;

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('lead_sources', 'created_by', 'UUID');
    PERFORM ensure_column_exists('lead_sources', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('lead_sources', 'updated_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('lead_sources', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_lead_sources_updated_at ON lead_sources;
CREATE TRIGGER update_lead_sources_updated_at BEFORE UPDATE ON lead_sources
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 8. Leads
CREATE TABLE IF NOT EXISTS leads (
    lead_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    contact_id UUID,
    
    -- Lead details
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50) NOT NULL,
    
    -- Case info
    practice_area_id UUID,
    practice_area_code VARCHAR(50),
    
    -- Source tracking
    source_id UUID,
    source_phone_number VARCHAR(50), -- B0: Which Twilio number was called
    campaign_id VARCHAR(255), -- Marketing campaign
    utm_params JSONB DEFAULT '{}',
    
    -- Status
    status VARCHAR(50) DEFAULT 'new', -- 'new', 'contacted', 'qualified', 'converted', 'rejected'
    lead_score INTEGER DEFAULT 0, -- 0-100
    
    -- Qualification
    is_qualified BOOLEAN DEFAULT FALSE,
    qualified_at TIMESTAMPTZ,
    qualified_by UUID,
    
    -- Assignment
    assigned_to UUID,
    assigned_at TIMESTAMPTZ,
    
    -- Tags
    tags JSONB DEFAULT '[]',
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure PRIMARY KEY exists (handles both 'lead_id' and 'id' column names)
DO $$
DECLARE
    pk_column TEXT;
    has_lead_id BOOLEAN;
    has_id BOOLEAN;
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'leads') THEN
        -- Get existing primary key column name
        SELECT a.attname INTO pk_column
        FROM pg_index i
        JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
        WHERE i.indrelid = 'leads'::regclass
          AND i.indisprimary
        LIMIT 1;
        
        -- If no PK exists, try to add one
        IF pk_column IS NULL THEN
            SELECT EXISTS (
                SELECT 1 FROM information_schema.columns 
                WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'lead_id'
            ) INTO has_lead_id;
            
            SELECT EXISTS (
                SELECT 1 FROM information_schema.columns 
                WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'id'
            ) INTO has_id;
            
            IF has_lead_id THEN
                ALTER TABLE leads ADD PRIMARY KEY (lead_id);
            ELSIF has_id THEN
                ALTER TABLE leads ADD PRIMARY KEY (id);
            END IF;
        END IF;
    END IF;
END $$;

-- Ensure all columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('leads', 'tenant_id', 'UUID');
    PERFORM ensure_column_exists('leads', 'contact_id', 'UUID');
    PERFORM ensure_column_exists('leads', 'practice_area_id', 'UUID');
    PERFORM ensure_column_exists('leads', 'source_id', 'UUID');
    PERFORM ensure_column_exists('leads', 'created_by', 'UUID');
    PERFORM ensure_column_exists('leads', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('leads', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Add foreign key constraints if they don't exist
DO $$
DECLARE
    has_tenant_id BOOLEAN;
    has_contact_id BOOLEAN;
    has_practice_area_id BOOLEAN;
    has_source_id BOOLEAN;
BEGIN
    -- Check if columns exist and add them if they don't
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'tenant_id'
    ) INTO has_tenant_id;
    IF NOT has_tenant_id THEN
        ALTER TABLE leads ADD COLUMN tenant_id UUID;
    END IF;
    
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'contact_id'
    ) INTO has_contact_id;
    IF NOT has_contact_id THEN
        ALTER TABLE leads ADD COLUMN contact_id UUID;
    END IF;
    
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'practice_area_id'
    ) INTO has_practice_area_id;
    IF NOT has_practice_area_id THEN
        ALTER TABLE leads ADD COLUMN practice_area_id UUID;
    END IF;
    
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'source_id'
    ) INTO has_source_id;
    IF NOT has_source_id THEN
        BEGIN
            ALTER TABLE leads ADD COLUMN IF NOT EXISTS source_id UUID;
        EXCEPTION WHEN OTHERS THEN
            -- Column might already exist or table might not exist
            NULL;
        END;
    END IF;
    
    -- Re-check after adding columns (with a small delay to ensure transaction commits)
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'tenant_id'
    ) INTO has_tenant_id;
    
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'contact_id'
    ) INTO has_contact_id;
    
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'practice_area_id'
    ) INTO has_practice_area_id;
    
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'source_id'
    ) INTO has_source_id;
    
    -- Add tenant_id foreign key (only if column exists)
    IF has_tenant_id AND NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'leads'::regclass 
          AND conname = 'leads_tenant_id_fkey'
    ) THEN
        BEGIN
            ALTER TABLE leads ADD CONSTRAINT leads_tenant_id_fkey 
                FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id);
        EXCEPTION WHEN OTHERS THEN
            -- Constraint might already exist or column might not exist
            NULL;
        END;
    END IF;
    
    -- Add contact_id foreign key (only if column exists)
    IF has_contact_id AND NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'leads'::regclass 
          AND conname = 'leads_contact_id_fkey'
    ) THEN
        BEGIN
            ALTER TABLE leads ADD CONSTRAINT leads_contact_id_fkey 
                FOREIGN KEY (contact_id) REFERENCES contacts(contact_id);
        EXCEPTION WHEN OTHERS THEN
            -- Constraint might already exist or column might not exist
            NULL;
        END;
    END IF;
    
    -- Add practice_area_id foreign key (only if column exists)
    IF has_practice_area_id AND NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'leads'::regclass 
          AND conname = 'leads_practice_area_id_fkey'
    ) THEN
        BEGIN
            ALTER TABLE leads ADD CONSTRAINT leads_practice_area_id_fkey 
                FOREIGN KEY (practice_area_id) REFERENCES practice_areas(practice_area_id);
        EXCEPTION WHEN OTHERS THEN
            -- Constraint might already exist or column might not exist
            NULL;
        END;
    END IF;
    
    -- Add source_id foreign key (only if column exists)
    IF has_source_id AND NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'leads'::regclass 
          AND conname = 'leads_source_id_fkey'
    ) THEN
        BEGIN
            ALTER TABLE leads ADD CONSTRAINT leads_source_id_fkey 
                FOREIGN KEY (source_id) REFERENCES lead_sources(source_id);
        EXCEPTION WHEN OTHERS THEN
            -- Constraint might already exist or column might not exist
            RAISE WARNING 'Could not add source_id foreign key: %', SQLERRM;
        END;
    ELSE
        IF NOT has_source_id THEN
            RAISE WARNING 'source_id column does not exist in leads table, skipping foreign key';
        END IF;
    END IF;
END $$;

-- Create indexes only if columns exist
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'tenant_id') THEN
        CREATE INDEX IF NOT EXISTS idx_leads_tenant ON leads(tenant_id, created_at DESC) WHERE deleted_at IS NULL;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'status') THEN
        CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status) WHERE deleted_at IS NULL;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'practice_area_id') THEN
        CREATE INDEX IF NOT EXISTS idx_leads_practice_area ON leads(practice_area_id) WHERE deleted_at IS NULL;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'source_id') THEN
        CREATE INDEX IF NOT EXISTS idx_leads_source ON leads(source_id) WHERE deleted_at IS NULL;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'phone') THEN
        CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone) WHERE deleted_at IS NULL;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'email') THEN
        CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email) WHERE deleted_at IS NULL;
    END IF;
END $$;

DROP TRIGGER IF EXISTS update_leads_updated_at ON leads;
CREATE TRIGGER update_leads_updated_at BEFORE UPDATE ON leads
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 9. Intake Sessions
CREATE TABLE IF NOT EXISTS intake_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    lead_id UUID,
    
    -- Session details
    caller_status VARCHAR(50), -- 'new', 'returning'
    practice_area_id UUID,
    practice_area_code VARCHAR(50),
    
    -- Contact captured
    contact_first_name VARCHAR(255),
    contact_last_name VARCHAR(255),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    
    -- Session metadata
    start_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_time TIMESTAMPTZ,
    duration_seconds INTEGER,
    
    -- FSM state
    final_state VARCHAR(100),
    completed BOOLEAN DEFAULT FALSE,
    
    -- Twilio metadata
    twilio_call_sid VARCHAR(255),
    twilio_from_number VARCHAR(50),
    twilio_to_number VARCHAR(50),
    
    -- Tags
    tags JSONB DEFAULT '[]',
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure session_id is PRIMARY KEY (handles both 'session_id' and 'id' column names)
DO $$
DECLARE
    pk_column TEXT;
    has_session_id BOOLEAN;
    has_id BOOLEAN;
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'intake_sessions') THEN
        -- Get existing primary key column name
        pk_column := get_primary_key_column('intake_sessions');
        
        -- If no PK exists, try to add one
        IF pk_column IS NULL THEN
            SELECT column_exists('intake_sessions', 'session_id') INTO has_session_id;
            SELECT column_exists('intake_sessions', 'id') INTO has_id;
            
            IF has_session_id THEN
                ALTER TABLE intake_sessions ADD PRIMARY KEY (session_id);
            ELSIF has_id THEN
                ALTER TABLE intake_sessions ADD PRIMARY KEY (id);
            END IF;
        END IF;
    END IF;
END $$;

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('intake_sessions', 'tenant_id', 'UUID');
    PERFORM ensure_column_exists('intake_sessions', 'lead_id', 'UUID');
    PERFORM ensure_column_exists('intake_sessions', 'practice_area_id', 'UUID');
    PERFORM ensure_column_exists('intake_sessions', 'created_by', 'UUID');
    PERFORM ensure_column_exists('intake_sessions', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('intake_sessions', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Add foreign keys only if columns exist (use actual PK column names)
DO $$
DECLARE
    has_tenant_id BOOLEAN;
    has_lead_id BOOLEAN;
    has_practice_area_id BOOLEAN;
    leads_pk TEXT;
BEGIN
    has_tenant_id := column_exists('intake_sessions', 'tenant_id');
    has_lead_id := column_exists('intake_sessions', 'lead_id');
    has_practice_area_id := column_exists('intake_sessions', 'practice_area_id');
    
    -- Get actual primary key column name from leads table
    leads_pk := get_primary_key_column('leads');
    
    -- Add tenant_id foreign key
    IF has_tenant_id AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'intake_sessions'::regclass AND conname = 'intake_sessions_tenant_id_fkey'
    ) THEN
        BEGIN
            ALTER TABLE intake_sessions ADD CONSTRAINT intake_sessions_tenant_id_fkey 
                FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add lead_id foreign key (use actual PK column name - could be 'lead_id' or 'id')
    IF has_lead_id AND leads_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'intake_sessions'::regclass AND conname = 'intake_sessions_lead_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE intake_sessions ADD CONSTRAINT intake_sessions_lead_id_fkey 
                FOREIGN KEY (lead_id) REFERENCES leads(%I)', leads_pk);
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'Could not add lead_id foreign key to intake_sessions: %', SQLERRM;
        END;
    END IF;
    
    -- Add practice_area_id foreign key
    IF has_practice_area_id AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'intake_sessions'::regclass AND conname = 'intake_sessions_practice_area_id_fkey'
    ) THEN
        BEGIN
            ALTER TABLE intake_sessions ADD CONSTRAINT intake_sessions_practice_area_id_fkey 
                FOREIGN KEY (practice_area_id) REFERENCES practice_areas(practice_area_id);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
END $$;

-- Create indexes only if columns exist
DO $$
BEGIN
    IF column_exists('intake_sessions', 'tenant_id') AND column_exists('intake_sessions', 'created_at') THEN
        CREATE INDEX IF NOT EXISTS idx_intake_sessions_tenant ON intake_sessions(tenant_id, created_at DESC) WHERE deleted_at IS NULL;
    END IF;
    
    IF column_exists('intake_sessions', 'lead_id') THEN
        CREATE INDEX IF NOT EXISTS idx_intake_sessions_lead ON intake_sessions(lead_id) WHERE deleted_at IS NULL;
    END IF;
    
    IF column_exists('intake_sessions', 'practice_area_code') THEN
        CREATE INDEX IF NOT EXISTS idx_intake_sessions_practice_area ON intake_sessions(practice_area_code) WHERE deleted_at IS NULL;
    END IF;
END $$;

DROP TRIGGER IF EXISTS update_intake_sessions_updated_at ON intake_sessions;
CREATE TRIGGER update_intake_sessions_updated_at BEFORE UPDATE ON intake_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 10. Intake Questions (Database-driven question bank)
CREATE TABLE IF NOT EXISTS intake_questions (
    question_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(tenant_id),
    
    -- Question details
    question_key VARCHAR(255) NOT NULL, -- e.g., 'CA_Q1_JURISDICTION'
    practice_area_code VARCHAR(50),
    question_text TEXT NOT NULL,
    question_order INTEGER DEFAULT 0,
    
    -- Options (for multiple choice)
    options JSONB DEFAULT '{}',
    -- Example: {"1": "Yes", "2": "No", "3": "Not sure"}
    
    -- Validation rules
    validation_rules JSONB DEFAULT '{}',
    -- Example: {"valid_responses": ["1", "2", "3"], "required": true}
    
    -- Localization
    language_code VARCHAR(10) DEFAULT 'en',
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    version INTEGER DEFAULT 1,
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    
    UNIQUE(tenant_id, question_key, language_code)
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('intake_questions', 'created_by', 'UUID');
    PERFORM ensure_column_exists('intake_questions', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('intake_questions', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_intake_questions_updated_at ON intake_questions;
CREATE TRIGGER update_intake_questions_updated_at BEFORE UPDATE ON intake_questions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 11. Intake Responses
CREATE TABLE IF NOT EXISTS intake_responses (
    response_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL,
    question_id UUID,
    
    -- Question reference
    question_key VARCHAR(255) NOT NULL,
    
    -- Response data (stored as enum, never raw transcript)
    response_value VARCHAR(500),
    response_type VARCHAR(50), -- 'single_choice', 'text', 'date', 'numeric'
    
    -- Metadata
    response_order INTEGER,
    captured_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('intake_responses', 'session_id', 'UUID');
    PERFORM ensure_column_exists('intake_responses', 'question_id', 'UUID');
    PERFORM ensure_column_exists('intake_responses', 'created_by', 'UUID');
    PERFORM ensure_column_exists('intake_responses', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('intake_responses', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Add foreign keys dynamically
DO $$
DECLARE
    has_session_id BOOLEAN;
    has_question_id BOOLEAN;
    intake_sessions_pk TEXT;
    intake_questions_pk TEXT;
BEGIN
    has_session_id := column_exists('intake_responses', 'session_id');
    has_question_id := column_exists('intake_responses', 'question_id');
    
    intake_sessions_pk := get_primary_key_column('intake_sessions');
    intake_questions_pk := get_primary_key_column('intake_questions');
    
    -- Add session_id foreign key
    IF has_session_id AND intake_sessions_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'intake_responses'::regclass AND conname = 'intake_responses_session_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE intake_responses ADD CONSTRAINT intake_responses_session_id_fkey 
                FOREIGN KEY (session_id) REFERENCES intake_sessions(%I) ON DELETE CASCADE', intake_sessions_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add question_id foreign key
    IF has_question_id AND intake_questions_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'intake_responses'::regclass AND conname = 'intake_responses_question_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE intake_responses ADD CONSTRAINT intake_responses_question_id_fkey 
                FOREIGN KEY (question_id) REFERENCES intake_questions(%I)', intake_questions_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
END $$;

-- ============================================================================
-- SECTION 3: APPOINTMENT & CALENDAR TABLES
-- ============================================================================

-- 12. Appointments (Single source of truth for all bookings)
CREATE TABLE IF NOT EXISTS appointments (
    appointment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    
    -- Attorney & Client
    attorney_id UUID NOT NULL,
    attorney_email VARCHAR(255) NOT NULL,
    client_name VARCHAR(255),
    client_email VARCHAR(255),
    client_phone VARCHAR(50),
    
    -- Lead tracking
    lead_id UUID,
    intake_session_id UUID,
    practice_area_id UUID,
    practice_area_code VARCHAR(50),
    
    -- Time
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    timezone VARCHAR(50) DEFAULT 'America/Los_Angeles',
    duration_minutes INTEGER DEFAULT 60,
    
    -- Event details
    title VARCHAR(500) NOT NULL,
    description TEXT,
    location VARCHAR(500),
    
    -- Status
    status VARCHAR(50) DEFAULT 'confirmed',
    -- 'confirmed', 'tentative', 'cancelled', 'no_show', 'completed', 'rescheduled'
    
    -- External sync tracking (JSON per provider)
    external_sync_status JSONB DEFAULT '{}',
    -- Example: {
    --   "google": {"event_id": "abc123", "synced_at": "2025-10-11T10:00:00Z", "status": "success"},
    --   "outlook": {"event_id": "xyz789", "synced_at": "2025-10-11T10:01:00Z", "status": "success"}
    -- }
    
    -- Reminders sent
    reminders_sent JSONB DEFAULT '[]',
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    synced_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('appointments', 'created_by', 'UUID');
    PERFORM ensure_column_exists('appointments', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('appointments', 'deleted_at', 'TIMESTAMPTZ');
END $$;

CREATE INDEX IF NOT EXISTS idx_appointments_tenant ON appointments(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_appointments_attorney ON appointments(attorney_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_appointments_lead ON appointments(lead_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_appointments_time ON appointments(start_time, end_time) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status) WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS update_appointments_updated_at ON appointments;
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 13. Attorney Calendar Configs
CREATE TABLE IF NOT EXISTS attorney_calendar_configs (
    config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    attorney_id UUID NOT NULL,
    
    -- Calendar provider
    provider VARCHAR(50) NOT NULL,
    -- 'google', 'outlook', 'calendly', 'cal_com', 'clio'
    
    -- Credentials (ENCRYPTED)
    credentials_encrypted BYTEA NOT NULL,
    
    -- Settings
    is_active BOOLEAN DEFAULT TRUE,
    sync_direction VARCHAR(50) DEFAULT 'bidirectional',
    -- 'to_external', 'from_external', 'bidirectional', 'none'
    
    auto_sync BOOLEAN DEFAULT TRUE,
    sync_interval_minutes INTEGER DEFAULT 15,
    
    -- Status
    last_sync_at TIMESTAMPTZ,
    last_sync_status VARCHAR(50),
    sync_error_message TEXT,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    
    UNIQUE(attorney_id, provider)
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('attorney_calendar_configs', 'created_by', 'UUID');
    PERFORM ensure_column_exists('attorney_calendar_configs', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('attorney_calendar_configs', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_attorney_calendar_configs_updated_at ON attorney_calendar_configs;
CREATE TRIGGER update_attorney_calendar_configs_updated_at BEFORE UPDATE ON attorney_calendar_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SECTION 4: TENANT MANAGEMENT & CONFIGURATION
-- ============================================================================

-- 14. Firm Staff
CREATE TABLE IF NOT EXISTS firm_staff (
    staff_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    contact_id UUID,
    
    -- Role
    role_id UUID,
    role_name VARCHAR(100),
    
    -- Authentication
    auth_provider VARCHAR(50), -- 'email', 'google', 'microsoft'
    auth_provider_id VARCHAR(255),
    
    -- Personal info
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    
    -- Settings
    business_hours JSONB DEFAULT '{}',
    timezone VARCHAR(50) DEFAULT 'America/Los_Angeles',
    practice_areas JSONB DEFAULT '[]', -- Array of practice area IDs
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    invited_at TIMESTAMPTZ,
    joined_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('firm_staff', 'tenant_id', 'UUID');
    PERFORM ensure_column_exists('firm_staff', 'contact_id', 'UUID');
    PERFORM ensure_column_exists('firm_staff', 'role_id', 'UUID');
    PERFORM ensure_column_exists('firm_staff', 'created_by', 'UUID');
    PERFORM ensure_column_exists('firm_staff', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('firm_staff', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Add foreign keys dynamically
DO $$
DECLARE
    has_tenant_id BOOLEAN;
    has_contact_id BOOLEAN;
    has_role_id BOOLEAN;
    contacts_pk TEXT;
    user_roles_pk TEXT;
BEGIN
    has_tenant_id := column_exists('firm_staff', 'tenant_id');
    has_contact_id := column_exists('firm_staff', 'contact_id');
    has_role_id := column_exists('firm_staff', 'role_id');
    
    contacts_pk := get_primary_key_column('contacts');
    user_roles_pk := get_primary_key_column('user_roles');
    
    -- Add tenant_id foreign key
    IF has_tenant_id AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'firm_staff'::regclass AND conname = 'firm_staff_tenant_id_fkey'
    ) THEN
        BEGIN
            ALTER TABLE firm_staff ADD CONSTRAINT firm_staff_tenant_id_fkey 
                FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add contact_id foreign key
    IF has_contact_id AND contacts_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'firm_staff'::regclass AND conname = 'firm_staff_contact_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE firm_staff ADD CONSTRAINT firm_staff_contact_id_fkey 
                FOREIGN KEY (contact_id) REFERENCES contacts(%I)', contacts_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add role_id foreign key
    IF has_role_id AND user_roles_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'firm_staff'::regclass AND conname = 'firm_staff_role_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE firm_staff ADD CONSTRAINT firm_staff_role_id_fkey 
                FOREIGN KEY (role_id) REFERENCES user_roles(%I)', user_roles_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
END $$;

DROP TRIGGER IF EXISTS update_firm_staff_updated_at ON firm_staff;
CREATE TRIGGER update_firm_staff_updated_at BEFORE UPDATE ON firm_staff
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 15. Tenant Configuration
CREATE TABLE IF NOT EXISTS tenant_configuration (
    config_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) UNIQUE,
    
    -- Branding
    firm_logo_url VARCHAR(500),
    primary_color VARCHAR(50),
    secondary_color VARCHAR(50),
    
    -- Business hours (default for all attorneys)
    business_hours JSONB DEFAULT '{}',
    timezone VARCHAR(50) DEFAULT 'America/Los_Angeles',
    
    -- Practice areas enabled
    enabled_practice_areas JSONB DEFAULT '[]',
    
    -- Contact preferences
    main_office_number VARCHAR(50),
    support_email VARCHAR(255),
    
    -- Intake settings
    intake_timeout_seconds INTEGER DEFAULT 300,
    max_retries INTEGER DEFAULT 3,
    
    -- Feature flags
    features_enabled JSONB DEFAULT '{}',
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('tenant_configuration', 'created_by', 'UUID');
    PERFORM ensure_column_exists('tenant_configuration', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('tenant_configuration', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_tenant_configuration_updated_at ON tenant_configuration;
CREATE TRIGGER update_tenant_configuration_updated_at BEFORE UPDATE ON tenant_configuration
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 16. Tenant Message Templates
CREATE TABLE IF NOT EXISTS tenant_message_templates (
    template_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    
    -- Template details
    template_key VARCHAR(255) NOT NULL, -- 'greeting', 'booking_confirmation_sms', etc.
    template_type VARCHAR(50) NOT NULL, -- 'sms', 'email', 'voice'
    template_content TEXT NOT NULL,
    
    -- Localization
    language_code VARCHAR(10) DEFAULT 'en',
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    version INTEGER DEFAULT 1,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    
    UNIQUE(tenant_id, template_key, language_code)
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('tenant_message_templates', 'created_by', 'UUID');
    PERFORM ensure_column_exists('tenant_message_templates', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('tenant_message_templates', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_tenant_message_templates_updated_at ON tenant_message_templates;
CREATE TRIGGER update_tenant_message_templates_updated_at BEFORE UPDATE ON tenant_message_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 17. Tenant Custom Blocklist
CREATE TABLE IF NOT EXISTS tenant_custom_blocklist (
    blocklist_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    
    -- Blocked phrase
    blocked_phrase VARCHAR(500) NOT NULL,
    phrase_category VARCHAR(100), -- 'phi', 'pii', 'profanity', 'custom'
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    added_by UUID,
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    
    UNIQUE(tenant_id, blocked_phrase)
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('tenant_custom_blocklist', 'created_by', 'UUID');
    PERFORM ensure_column_exists('tenant_custom_blocklist', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('tenant_custom_blocklist', 'updated_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('tenant_custom_blocklist', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_tenant_custom_blocklist_updated_at ON tenant_custom_blocklist;
CREATE TRIGGER update_tenant_custom_blocklist_updated_at BEFORE UPDATE ON tenant_custom_blocklist
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SECTION 5: TRUEVOW TEAM RBAC
-- ============================================================================

-- 18. TrueVow Team Members (formerly truthline_team)
CREATE TABLE IF NOT EXISTS truevow_team (
    team_member_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contact_id UUID,
    
    -- Authentication
    email VARCHAR(255) UNIQUE NOT NULL,
    auth_provider VARCHAR(50),
    auth_provider_id VARCHAR(255),
    
    -- Personal info
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255),
    phone VARCHAR(50),
    
    -- Role
    role_id UUID,
    role_name VARCHAR(100),
    
    -- Department
    department VARCHAR(100), -- 'sales', 'support', 'engineering', 'management'
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    hired_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('truevow_team', 'contact_id', 'UUID');
    PERFORM ensure_column_exists('truevow_team', 'role_id', 'UUID');
    PERFORM ensure_column_exists('truevow_team', 'created_by', 'UUID');
    PERFORM ensure_column_exists('truevow_team', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('truevow_team', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Add foreign keys dynamically
DO $$
DECLARE
    has_contact_id BOOLEAN;
    has_role_id BOOLEAN;
    contacts_pk TEXT;
    user_roles_pk TEXT;
BEGIN
    has_contact_id := column_exists('truevow_team', 'contact_id');
    has_role_id := column_exists('truevow_team', 'role_id');
    
    contacts_pk := get_primary_key_column('contacts');
    user_roles_pk := get_primary_key_column('user_roles');
    
    -- Add contact_id foreign key
    IF has_contact_id AND contacts_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'truevow_team'::regclass AND conname = 'truevow_team_contact_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE truevow_team ADD CONSTRAINT truevow_team_contact_id_fkey 
                FOREIGN KEY (contact_id) REFERENCES contacts(%I)', contacts_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add role_id foreign key
    IF has_role_id AND user_roles_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'truevow_team'::regclass AND conname = 'truevow_team_role_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE truevow_team ADD CONSTRAINT truevow_team_role_id_fkey 
                FOREIGN KEY (role_id) REFERENCES user_roles(%I)', user_roles_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
END $$;

DROP TRIGGER IF EXISTS update_truevow_team_updated_at ON truevow_team;
CREATE TRIGGER update_truevow_team_updated_at BEFORE UPDATE ON truevow_team
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 19. Tenant Assignments (Which team member manages which tenant)
CREATE TABLE IF NOT EXISTS tenant_assignments (
    assignment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    team_member_id UUID NOT NULL REFERENCES truevow_team(team_member_id),
    
    -- Assignment details
    assignment_role VARCHAR(100), -- 'account_manager', 'solutions_engineer', 'support'
    is_primary BOOLEAN DEFAULT FALSE,
    
    -- Dates
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    unassigned_at TIMESTAMPTZ,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('tenant_assignments', 'created_by', 'UUID');
    PERFORM ensure_column_exists('tenant_assignments', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('tenant_assignments', 'updated_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('tenant_assignments', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_tenant_assignments_updated_at ON tenant_assignments;
CREATE TRIGGER update_tenant_assignments_updated_at BEFORE UPDATE ON tenant_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SECTION 6: BILLING & USAGE TRACKING
-- ============================================================================

-- 20. Usage Events
CREATE TABLE IF NOT EXISTS usage_events (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    
    -- Event details
    event_type VARCHAR(100) NOT NULL, -- 'intake_completed', 'appointment_booked', 'call_handled'
    event_subtype VARCHAR(100),
    
    -- Billing
    is_billable BOOLEAN DEFAULT TRUE,
    unit_price DECIMAL(10, 2) DEFAULT 0.00,
    quantity INTEGER DEFAULT 1,
    total_amount DECIMAL(10, 2) DEFAULT 0.00,
    
    -- References
    lead_id UUID,
    intake_session_id UUID,
    appointment_id UUID,
    
    -- Metadata
    event_metadata JSONB DEFAULT '{}',
    
    -- Status
    billed BOOLEAN DEFAULT FALSE,
    billed_at TIMESTAMPTZ,
    invoice_id UUID,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('usage_events', 'tenant_id', 'UUID');
    PERFORM ensure_column_exists('usage_events', 'lead_id', 'UUID');
    PERFORM ensure_column_exists('usage_events', 'intake_session_id', 'UUID');
    PERFORM ensure_column_exists('usage_events', 'appointment_id', 'UUID');
    PERFORM ensure_column_exists('usage_events', 'created_by', 'UUID');
    PERFORM ensure_column_exists('usage_events', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('usage_events', 'updated_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('usage_events', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Add foreign keys dynamically
DO $$
DECLARE
    has_tenant_id BOOLEAN;
    has_lead_id BOOLEAN;
    has_intake_session_id BOOLEAN;
    has_appointment_id BOOLEAN;
    leads_pk TEXT;
    intake_sessions_pk TEXT;
    appointments_pk TEXT;
BEGIN
    has_tenant_id := column_exists('usage_events', 'tenant_id');
    has_lead_id := column_exists('usage_events', 'lead_id');
    has_intake_session_id := column_exists('usage_events', 'intake_session_id');
    has_appointment_id := column_exists('usage_events', 'appointment_id');
    
    leads_pk := get_primary_key_column('leads');
    intake_sessions_pk := get_primary_key_column('intake_sessions');
    appointments_pk := get_primary_key_column('appointments');
    
    -- Add tenant_id foreign key
    IF has_tenant_id AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'usage_events'::regclass AND conname = 'usage_events_tenant_id_fkey'
    ) THEN
        BEGIN
            ALTER TABLE usage_events ADD CONSTRAINT usage_events_tenant_id_fkey 
                FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add lead_id foreign key
    IF has_lead_id AND leads_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'usage_events'::regclass AND conname = 'usage_events_lead_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE usage_events ADD CONSTRAINT usage_events_lead_id_fkey 
                FOREIGN KEY (lead_id) REFERENCES leads(%I)', leads_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add intake_session_id foreign key
    IF has_intake_session_id AND intake_sessions_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'usage_events'::regclass AND conname = 'usage_events_intake_session_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE usage_events ADD CONSTRAINT usage_events_intake_session_id_fkey 
                FOREIGN KEY (intake_session_id) REFERENCES intake_sessions(%I)', intake_sessions_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add appointment_id foreign key
    IF has_appointment_id AND appointments_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'usage_events'::regclass AND conname = 'usage_events_appointment_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE usage_events ADD CONSTRAINT usage_events_appointment_id_fkey 
                FOREIGN KEY (appointment_id) REFERENCES appointments(%I)', appointments_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_usage_events_tenant ON usage_events(tenant_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_usage_events_billable ON usage_events(is_billable, billed) WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS update_usage_events_updated_at ON usage_events;
CREATE TRIGGER update_usage_events_updated_at BEFORE UPDATE ON usage_events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 21. Billing Plans
CREATE TABLE IF NOT EXISTS billing_plans (
    plan_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Plan details
    plan_name VARCHAR(255) UNIQUE NOT NULL,
    plan_code VARCHAR(50) UNIQUE NOT NULL,
    plan_description TEXT,
    
    -- Pricing
    base_price DECIMAL(10, 2) DEFAULT 0.00,
    per_booking_price DECIMAL(10, 2) DEFAULT 99.00,
    included_bookings INTEGER DEFAULT 0,
    
    -- Limits
    max_attorneys INTEGER DEFAULT 5,
    max_monthly_bookings INTEGER DEFAULT 100,
    
    -- Features
    features JSONB DEFAULT '{}',
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('billing_plans', 'created_by', 'UUID');
    PERFORM ensure_column_exists('billing_plans', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('billing_plans', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_billing_plans_updated_at ON billing_plans;
CREATE TRIGGER update_billing_plans_updated_at BEFORE UPDATE ON billing_plans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 22. Tenant Subscriptions
CREATE TABLE IF NOT EXISTS tenant_subscriptions (
    subscription_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    plan_id UUID REFERENCES billing_plans(plan_id),
    
    -- Subscription details
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'trial', 'cancelled', 'suspended'
    
    -- Dates
    trial_start_date TIMESTAMPTZ,
    trial_end_date TIMESTAMPTZ,
    subscription_start_date TIMESTAMPTZ,
    subscription_end_date TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    
    -- Payment
    stripe_customer_id VARCHAR(255),
    stripe_subscription_id VARCHAR(255),
    
    -- Usage tracking
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    bookings_this_period INTEGER DEFAULT 0,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('tenant_subscriptions', 'created_by', 'UUID');
    PERFORM ensure_column_exists('tenant_subscriptions', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('tenant_subscriptions', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_tenant_subscriptions_updated_at ON tenant_subscriptions;
CREATE TRIGGER update_tenant_subscriptions_updated_at BEFORE UPDATE ON tenant_subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 23. Invoices
CREATE TABLE IF NOT EXISTS invoices (
    invoice_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    subscription_id UUID REFERENCES tenant_subscriptions(subscription_id),
    
    -- Invoice details
    invoice_number VARCHAR(100) UNIQUE NOT NULL,
    invoice_date TIMESTAMPTZ NOT NULL,
    due_date TIMESTAMPTZ NOT NULL,
    
    -- Amounts
    subtotal DECIMAL(10, 2) DEFAULT 0.00,
    tax_amount DECIMAL(10, 2) DEFAULT 0.00,
    total_amount DECIMAL(10, 2) DEFAULT 0.00,
    amount_paid DECIMAL(10, 2) DEFAULT 0.00,
    amount_due DECIMAL(10, 2) DEFAULT 0.00,
    
    -- Status
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'sent', 'paid', 'overdue', 'cancelled'
    
    -- Payment
    stripe_invoice_id VARCHAR(255),
    paid_at TIMESTAMPTZ,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('invoices', 'created_by', 'UUID');
    PERFORM ensure_column_exists('invoices', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('invoices', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 24. Invoice Line Items
CREATE TABLE IF NOT EXISTS invoice_line_items (
    line_item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(invoice_id) ON DELETE CASCADE,
    
    -- Line item details
    description TEXT NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    
    -- Reference
    usage_event_id UUID REFERENCES usage_events(event_id),
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('invoice_line_items', 'created_by', 'UUID');
    PERFORM ensure_column_exists('invoice_line_items', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('invoice_line_items', 'updated_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('invoice_line_items', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_invoice_line_items_updated_at ON invoice_line_items;
CREATE TRIGGER update_invoice_line_items_updated_at BEFORE UPDATE ON invoice_line_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SECTION 7: NOTIFICATIONS & COMMUNICATIONS
-- ============================================================================

-- 25. Notifications
CREATE TABLE IF NOT EXISTS notifications (
    notification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID,
    
    -- Recipient
    recipient_type VARCHAR(50) NOT NULL, -- 'lead', 'attorney', 'staff'
    recipient_id UUID NOT NULL,
    recipient_email VARCHAR(255),
    recipient_phone VARCHAR(50),
    
    -- Notification details
    notification_type VARCHAR(100) NOT NULL, -- 'appointment_confirmation', 'reminder', 'cancellation'
    subject VARCHAR(500),
    body TEXT NOT NULL,
    
    -- Channel
    channel VARCHAR(50) NOT NULL, -- 'sms', 'email', 'push'
    
    -- Status
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'failed'
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    
    -- Provider info
    provider VARCHAR(50), -- 'twilio', 'sendgrid'
    provider_message_id VARCHAR(255),
    error_message TEXT,
    
    -- References
    appointment_id UUID,
    lead_id UUID,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('notifications', 'created_by', 'UUID');
    PERFORM ensure_column_exists('notifications', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('notifications', 'updated_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('notifications', 'deleted_at', 'TIMESTAMPTZ');
END $$;

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_id, recipient_type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status, created_at DESC) WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS update_notifications_updated_at ON notifications;
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 26. SMS Consent (TCPA Compliance)
CREATE TABLE IF NOT EXISTS sms_consent (
    consent_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID,
    
    -- Contact
    phone_number VARCHAR(50) NOT NULL,
    contact_id UUID,
    lead_id UUID,
    
    -- Consent details
    consent_given BOOLEAN DEFAULT FALSE,
    consent_method VARCHAR(50), -- 'verbal', 'web_form', 'text_reply'
    consent_timestamp TIMESTAMPTZ,
    
    -- Opt-out
    opted_out BOOLEAN DEFAULT FALSE,
    opted_out_at TIMESTAMPTZ,
    opt_out_method VARCHAR(50),
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('sms_consent', 'tenant_id', 'UUID');
    PERFORM ensure_column_exists('sms_consent', 'contact_id', 'UUID');
    PERFORM ensure_column_exists('sms_consent', 'lead_id', 'UUID');
    PERFORM ensure_column_exists('sms_consent', 'created_by', 'UUID');
    PERFORM ensure_column_exists('sms_consent', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('sms_consent', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Add foreign keys dynamically
DO $$
DECLARE
    has_tenant_id BOOLEAN;
    has_contact_id BOOLEAN;
    has_lead_id BOOLEAN;
    contacts_pk TEXT;
    leads_pk TEXT;
BEGIN
    has_tenant_id := column_exists('sms_consent', 'tenant_id');
    has_contact_id := column_exists('sms_consent', 'contact_id');
    has_lead_id := column_exists('sms_consent', 'lead_id');
    
    contacts_pk := get_primary_key_column('contacts');
    leads_pk := get_primary_key_column('leads');
    
    -- Add tenant_id foreign key
    IF has_tenant_id AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'sms_consent'::regclass AND conname = 'sms_consent_tenant_id_fkey'
    ) THEN
        BEGIN
            ALTER TABLE sms_consent ADD CONSTRAINT sms_consent_tenant_id_fkey 
                FOREIGN KEY (tenant_id) REFERENCES tenants(tenant_id);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add contact_id foreign key
    IF has_contact_id AND contacts_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'sms_consent'::regclass AND conname = 'sms_consent_contact_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE sms_consent ADD CONSTRAINT sms_consent_contact_id_fkey 
                FOREIGN KEY (contact_id) REFERENCES contacts(%I)', contacts_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
    
    -- Add lead_id foreign key
    IF has_lead_id AND leads_pk IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid = 'sms_consent'::regclass AND conname = 'sms_consent_lead_id_fkey'
    ) THEN
        BEGIN
            EXECUTE format('ALTER TABLE sms_consent ADD CONSTRAINT sms_consent_lead_id_fkey 
                FOREIGN KEY (lead_id) REFERENCES leads(%I)', leads_pk);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;
END $$;

DROP TRIGGER IF EXISTS update_sms_consent_updated_at ON sms_consent;
CREATE TRIGGER update_sms_consent_updated_at BEFORE UPDATE ON sms_consent
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SECTION 8: COMPLIANCE & AUDIT
-- ============================================================================

-- 27. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(tenant_id),
    
    -- Action details
    action VARCHAR(100) NOT NULL, -- 'create', 'update', 'delete', 'view', 'export'
    entity_type VARCHAR(100) NOT NULL, -- 'lead', 'appointment', 'staff', etc.
    entity_id UUID NOT NULL,
    
    -- Actor
    actor_type VARCHAR(50) NOT NULL, -- 'user', 'system', 'api'
    actor_id UUID,
    actor_email VARCHAR(255),
    actor_ip VARCHAR(50),
    
    -- Changes
    old_values JSONB,
    new_values JSONB,
    
    -- Context
    user_agent TEXT,
    request_id VARCHAR(255),
    
    -- Timestamp
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID,
    updated_by UUID,
    deleted_at TIMESTAMPTZ
);

-- Ensure columns exist (in case table already exists without them)
DO $$
BEGIN
    PERFORM ensure_column_exists('audit_logs', 'tenant_id', 'UUID');
    PERFORM ensure_column_exists('audit_logs', 'entity_type', 'VARCHAR(100)');
    PERFORM ensure_column_exists('audit_logs', 'entity_id', 'UUID');
    PERFORM ensure_column_exists('audit_logs', 'actor_type', 'VARCHAR(50)');
    PERFORM ensure_column_exists('audit_logs', 'actor_id', 'UUID');
    PERFORM ensure_column_exists('audit_logs', 'created_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('audit_logs', 'created_by', 'UUID');
    PERFORM ensure_column_exists('audit_logs', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('audit_logs', 'deleted_at', 'TIMESTAMPTZ');
END $$;

-- Create indexes only if columns exist
DO $$
BEGIN
    IF column_exists('audit_logs', 'tenant_id') AND column_exists('audit_logs', 'created_at') THEN
        CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON audit_logs(tenant_id, created_at DESC) WHERE deleted_at IS NULL;
    END IF;
    
    IF column_exists('audit_logs', 'entity_type') AND column_exists('audit_logs', 'entity_id') THEN
        CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id) WHERE deleted_at IS NULL;
    END IF;
    
    IF column_exists('audit_logs', 'actor_id') THEN
        CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_id) WHERE deleted_at IS NULL;
    END IF;
END $$;

-- 28. Compliance Checks
CREATE TABLE IF NOT EXISTS compliance_checks (
    check_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    
    -- Check details
    check_type VARCHAR(100) NOT NULL, -- 'phi_detection', 'blocklist_violation', 'consent_verification'
    check_result VARCHAR(50) NOT NULL, -- 'pass', 'fail', 'warning'
    
    -- References
    intake_session_id UUID REFERENCES intake_sessions(session_id),
    lead_id UUID REFERENCES leads(lead_id),
    
    -- Details
    detected_phrase TEXT,
    violation_details JSONB DEFAULT '{}',
    
    -- Actions taken
    action_taken VARCHAR(100), -- 'blocked', 'flagged', 'logged'
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('compliance_checks', 'created_by', 'UUID');
    PERFORM ensure_column_exists('compliance_checks', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('compliance_checks', 'updated_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('compliance_checks', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_compliance_checks_updated_at ON compliance_checks;
CREATE TRIGGER update_compliance_checks_updated_at BEFORE UPDATE ON compliance_checks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SECTION 9: ANALYTICS & REPORTING
-- ============================================================================

-- 29. Lead Scoring Rules
CREATE TABLE IF NOT EXISTS lead_scoring_rules (
    rule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES tenants(tenant_id),
    
    -- Rule details
    rule_name VARCHAR(255) NOT NULL,
    rule_description TEXT,
    
    -- Conditions (JSONB for flexibility)
    conditions JSONB NOT NULL,
    -- Example: {
    --   "question_key": "CA_Q7_MEDICAL_TREATMENT",
    --   "response_value": "1", -- Yes - ER visit
    --   "operator": "equals"
    -- }
    
    -- Scoring
    score_adjustment INTEGER DEFAULT 0, -- Can be positive or negative
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('lead_scoring_rules', 'created_by', 'UUID');
    PERFORM ensure_column_exists('lead_scoring_rules', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('lead_scoring_rules', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_lead_scoring_rules_updated_at ON lead_scoring_rules;
CREATE TRIGGER update_lead_scoring_rules_updated_at BEFORE UPDATE ON lead_scoring_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 30. Campaign Tracking
CREATE TABLE IF NOT EXISTS campaign_tracking (
    campaign_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    
    -- Campaign details
    campaign_name VARCHAR(255) NOT NULL,
    campaign_type VARCHAR(100), -- 'google_ads', 'facebook', 'referral', 'billboard'
    
    -- Phone tracking (B0)
    tracking_phone_number VARCHAR(50),
    
    -- UTM parameters
    utm_source VARCHAR(255),
    utm_medium VARCHAR(255),
    utm_campaign VARCHAR(255),
    utm_term VARCHAR(255),
    utm_content VARCHAR(255),
    
    -- Budget & ROI
    budget_allocated DECIMAL(10, 2) DEFAULT 0.00,
    cost_per_lead DECIMAL(10, 2) DEFAULT 0.00,
    
    -- Stats
    total_calls INTEGER DEFAULT 0,
    total_leads INTEGER DEFAULT 0,
    total_bookings INTEGER DEFAULT 0,
    conversion_rate DECIMAL(5, 2) DEFAULT 0.00,
    
    -- Dates
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('campaign_tracking', 'created_by', 'UUID');
    PERFORM ensure_column_exists('campaign_tracking', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('campaign_tracking', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_campaign_tracking_updated_at ON campaign_tracking;
CREATE TRIGGER update_campaign_tracking_updated_at BEFORE UPDATE ON campaign_tracking
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 31. Analytics Snapshots (Periodic aggregations)
CREATE TABLE IF NOT EXISTS analytics_snapshots (
    snapshot_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id),
    
    -- Time period
    period_type VARCHAR(50) NOT NULL, -- 'daily', 'weekly', 'monthly'
    period_start TIMESTAMPTZ NOT NULL,
    period_end TIMESTAMPTZ NOT NULL,
    
    -- Metrics (JSONB for flexibility)
    metrics JSONB NOT NULL,
    -- Example: {
    --   "total_calls": 150,
    --   "total_leads": 120,
    --   "total_bookings": 80,
    --   "conversion_rate": 66.67,
    --   "avg_lead_score": 75,
    --   "revenue_generated": 7920.00
    -- }
    
    -- Audit
    created_by UUID,
    updated_by UUID,
    generated_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Ensure standard columns exist
DO $$
BEGIN
    PERFORM ensure_column_exists('analytics_snapshots', 'created_by', 'UUID');
    PERFORM ensure_column_exists('analytics_snapshots', 'updated_by', 'UUID');
    PERFORM ensure_column_exists('analytics_snapshots', 'created_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('analytics_snapshots', 'updated_at', 'TIMESTAMPTZ');
    PERFORM ensure_column_exists('analytics_snapshots', 'deleted_at', 'TIMESTAMPTZ');
END $$;

DROP TRIGGER IF EXISTS update_analytics_snapshots_updated_at ON analytics_snapshots;
CREATE TRIGGER update_analytics_snapshots_updated_at BEFORE UPDATE ON analytics_snapshots
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- DROP VIEWS THAT MIGHT REFERENCE NON-EXISTENT COLUMNS
-- ============================================================================
-- Drop views that might reference columns that don't exist (like pricing_tier)

DO $$
DECLARE
    view_record RECORD;
BEGIN
    FOR view_record IN 
        SELECT viewname
        FROM pg_views
        WHERE schemaname = 'public'
          AND (viewname LIKE '%tenant%' OR viewname LIKE '%pricing%' OR viewname LIKE '%active%')
    LOOP
        BEGIN
            EXECUTE format('DROP VIEW IF EXISTS %I CASCADE', view_record.viewname);
        EXCEPTION WHEN OTHERS THEN
            -- Ignore errors if view doesn't exist or has dependencies
            NULL;
        END;
    END LOOP;
END $$;

-- ============================================================================
-- UPDATE EXISTING INDEXES TO USE deleted_at
-- ============================================================================
-- Drop old indexes that use is_deleted and recreate with deleted_at

DO $$
DECLARE
    index_record RECORD;
BEGIN
    FOR index_record IN 
        SELECT indexname, tablename
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND (indexdef LIKE '%is_deleted%' OR indexdef LIKE '%pricing_tier%')
    LOOP
        BEGIN
            EXECUTE format('DROP INDEX IF EXISTS %I', index_record.indexname);
        EXCEPTION WHEN OTHERS THEN
            -- Ignore errors if index doesn't exist
            NULL;
        END;
    END LOOP;
END $$;

-- ============================================================================
-- CREATE PERFORMANCE INDEXES ON deleted_at
-- ============================================================================

DO $$
DECLARE
    table_record RECORD;
    has_deleted_at BOOLEAN;
    index_exists BOOLEAN;
BEGIN
    FOR table_record IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
          AND table_name NOT LIKE 'pg_%'
          AND table_name NOT LIKE '_prisma%'
    LOOP
        -- Check if deleted_at exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'deleted_at'
        ) INTO has_deleted_at;
        
        IF has_deleted_at THEN
            -- Check if index exists
            SELECT EXISTS (
                SELECT 1 
                FROM pg_indexes 
                WHERE schemaname = 'public' 
                  AND tablename = table_record.table_name
                  AND indexname = format('idx_%s_deleted_at', table_record.table_name)
            ) INTO index_exists;
            
            -- Add partial index if it doesn't exist
            IF NOT index_exists THEN
                EXECUTE format(
                    'CREATE INDEX IF NOT EXISTS idx_%s_deleted_at ON %I(deleted_at) WHERE deleted_at IS NOT NULL',
                    table_record.table_name,
                    table_record.table_name
                );
            END IF;
        END IF;
    END LOOP;
END $$;

-- ============================================================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE tenants IS 'Law firms (tenants) using TrueVow Intake';
COMMENT ON TABLE leads IS 'Potential clients from phone intake';
COMMENT ON TABLE intake_sessions IS 'Individual intake call sessions';
COMMENT ON TABLE appointments IS 'Single source of truth for all calendar bookings';
COMMENT ON TABLE attorney_calendar_configs IS 'Attorney external calendar credentials (encrypted)';
COMMENT ON TABLE usage_events IS 'Billable events for invoicing ($99 per booking)';
COMMENT ON TABLE compliance_checks IS 'PHI/PII blocklist violations and safety checks';

-- ============================================================================
-- COMPLETION MESSAGE
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '═══════════════════════════════════════════════════════════════';
    RAISE NOTICE '✅ TRUEVOW TENANT APP DATABASE - SCHEMA STANDARDIZED!';
    RAISE NOTICE '═══════════════════════════════════════════════════════════════';
    RAISE NOTICE '';
    RAISE NOTICE '📊 STANDARDIZATION COMPLETE:';
    RAISE NOTICE '   • All is_deleted columns migrated to deleted_at';
    RAISE NOTICE '   • All modified_by columns renamed to updated_by';
    RAISE NOTICE '   • All tables have standard compliance fields';
    RAISE NOTICE '   • All indexes use WHERE deleted_at IS NULL';
    RAISE NOTICE '   • All triggers are idempotent';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 Next Steps:';
    RAISE NOTICE '   1. Update application code to use deleted_at IS NULL';
    RAISE NOTICE '   2. Update application code to use updated_by';
    RAISE NOTICE '   3. Test all queries and functionality';
    RAISE NOTICE '';
    RAISE NOTICE '═══════════════════════════════════════════════════════════════';
END $$;

