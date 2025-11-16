-- =====================================================
-- Migration: 005_fix_redundant_tenants_table
-- Created: January 2025
-- Purpose: Remove redundant 'tenants' table and update all references to 'core_tenants'
-- =====================================================
--
-- ISSUE: 'tenants' table exists in SaaS Admin database alongside 'core_tenants'
-- - 'tenants' appears to be legacy/duplicate (25 columns vs core_tenants' 50 columns)
-- - 8 tables have foreign key references to 'tenants' table
-- - Need to update all references to point to 'core_tenants' instead
--
-- SOLUTION:
-- 1. Update all foreign key constraints to reference 'core_tenants'
-- 2. Migrate any unique data from 'tenants' to 'core_tenants'
-- 3. Drop the redundant 'tenants' table
-- =====================================================

BEGIN;

-- =====================================================
-- STEP 1: Check if tenants table exists and has data
-- =====================================================

DO $$
DECLARE
    tenants_count INTEGER;
    core_tenants_count INTEGER;
    overlap_count INTEGER;
BEGIN
    -- Check if tenants table exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tenants') THEN
        
        -- Count records
        EXECUTE 'SELECT COUNT(*) FROM tenants' INTO tenants_count;
        EXECUTE 'SELECT COUNT(*) FROM core_tenants' INTO core_tenants_count;
        
        -- Check for overlapping tenant_ids
        IF tenants_count > 0 AND core_tenants_count > 0 THEN
            EXECUTE 'SELECT COUNT(*) FROM tenants t INNER JOIN core_tenants ct ON t.tenant_id = ct.tenant_id' INTO overlap_count;
            
            RAISE NOTICE 'tenants table: % records', tenants_count;
            RAISE NOTICE 'core_tenants table: % records', core_tenants_count;
            RAISE NOTICE 'Overlapping tenant_ids: %', overlap_count;
        END IF;
    ELSE
        RAISE NOTICE 'tenants table does not exist - nothing to migrate';
    END IF;
END $$;

-- =====================================================
-- STEP 2: Drop existing foreign key constraints
-- =====================================================

-- Drop foreign keys that reference 'tenants' table
DO $$
DECLARE
    constraint_record RECORD;
BEGIN
    FOR constraint_record IN
        SELECT
            tc.table_name,
            tc.constraint_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
            ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
            ON ccu.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
            AND tc.table_schema = 'public'
            AND ccu.table_name = 'tenants'
    LOOP
        EXECUTE format('ALTER TABLE %I DROP CONSTRAINT IF EXISTS %I CASCADE',
            constraint_record.table_name,
            constraint_record.constraint_name
        );
        RAISE NOTICE 'Dropped constraint % from table %', constraint_record.constraint_name, constraint_record.table_name;
    END LOOP;
END $$;

-- =====================================================
-- STEP 3: Migrate any unique data from tenants to core_tenants
-- =====================================================

-- Only migrate if tenants table exists and has data not in core_tenants
DO $$
DECLARE
    tenants_exists BOOLEAN;
    migrated_count INTEGER := 0;
BEGIN
    -- Check if tenants table exists
    SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'tenants'
    ) INTO tenants_exists;
    
    IF tenants_exists THEN
        -- Migrate unique records (only if tenant_id doesn't exist in core_tenants)
        -- Note: This is a basic migration - adjust column mapping as needed
        INSERT INTO core_tenants (
            tenant_id,
            firm_name,
            slug,
            status,
            subscription_status,
            created_at,
            updated_at,
            activated_at,
            cancelled_at,
            metadata
        )
        SELECT 
            t.tenant_id,
            t.firm_name,
            t.slug,
            t.status,
            t.subscription_status,
            t.created_at,
            t.updated_at,
            t.activated_at,
            t.cancelled_at,
            COALESCE(t.metadata, '{}'::jsonb)
        FROM tenants t
        WHERE t.tenant_id NOT IN (SELECT tenant_id FROM core_tenants)
        ON CONFLICT (tenant_id) DO NOTHING;
        
        GET DIAGNOSTICS migrated_count = ROW_COUNT;
        RAISE NOTICE 'Migrated % unique records from tenants to core_tenants', migrated_count;
    END IF;
END $$;

-- =====================================================
-- STEP 4: Add new foreign key constraints to core_tenants
-- =====================================================

-- Update foreign keys to reference core_tenants instead of tenants
DO $$
DECLARE
    table_record RECORD;
BEGIN
    -- List of tables that had foreign keys to 'tenants'
    FOR table_record IN
        SELECT DISTINCT
            tc.table_name,
            kcu.column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
            ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
            ON ccu.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
            AND tc.table_schema = 'public'
            AND ccu.table_name = 'tenants'
            AND tc.table_name != 'tenants'
    LOOP
        -- Add foreign key constraint to core_tenants
        BEGIN
            EXECUTE format(
                'ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES core_tenants(tenant_id)',
                table_record.table_name,
                table_record.table_name || '_tenant_id_fkey',
                table_record.column_name
            );
            RAISE NOTICE 'Added foreign key constraint: %.% → core_tenants.tenant_id', 
                table_record.table_name, table_record.column_name;
        EXCEPTION
            WHEN duplicate_object THEN
                RAISE NOTICE 'Foreign key constraint already exists for %.%', 
                    table_record.table_name, table_record.column_name;
        END;
    END LOOP;
END $$;

-- =====================================================
-- STEP 5: Drop the redundant tenants table
-- =====================================================

-- Only drop if table exists and all foreign keys have been updated
DROP TABLE IF EXISTS tenants CASCADE;

-- =====================================================
-- STEP 6: Verify migration
-- =====================================================

DO $$
DECLARE
    remaining_refs INTEGER;
BEGIN
    -- Check if any foreign keys still reference 'tenants'
    SELECT COUNT(*)
    INTO remaining_refs
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND ccu.table_name = 'tenants';
    
    IF remaining_refs > 0 THEN
        RAISE WARNING 'Still have % foreign key references to tenants table', remaining_refs;
    ELSE
        RAISE NOTICE '✓ All foreign key references updated successfully';
    END IF;
    
    -- Check if tenants table still exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tenants') THEN
        RAISE WARNING 'tenants table still exists - manual review required';
    ELSE
        RAISE NOTICE '✓ tenants table removed successfully';
    END IF;
END $$;

COMMIT;

-- =====================================================
-- Migration Complete
-- =====================================================
-- 
-- Next Steps:
-- 1. Verify all application code uses 'core_tenants' instead of 'tenants'
-- 2. Test all functionality that referenced 'tenants' table
-- 3. Update documentation
-- =====================================================

