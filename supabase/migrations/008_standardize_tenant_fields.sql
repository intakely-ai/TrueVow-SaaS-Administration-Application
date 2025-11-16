-- =====================================================
-- Migration: 008_standardize_tenant_fields
-- Created: January 2025
-- Purpose: Standardize field names in Tenant App database
-- Database: TrueVow-Tenant-App-{firm-slug}
-- =====================================================
--
-- CHANGES:
-- 1. Remove is_deleted column (use only deleted_at)
-- 2. Rename modified_by → updated_by
-- 3. Ensure deleted_at exists on all tables
-- =====================================================
--
-- WARNING: This migration modifies the Tenant App database.
-- Make sure to update application code to use:
-- - deleted_at IS NULL (instead of is_deleted = FALSE)
-- - updated_by (instead of modified_by)
-- =====================================================

BEGIN;

-- =====================================================
-- Step 1: Migrate is_deleted to deleted_at
-- =====================================================
-- For tables that have BOTH is_deleted and deleted_at:
-- - Migrate data: Set deleted_at = NOW() where is_deleted = TRUE
-- - Remove is_deleted column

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
                RAISE NOTICE 'Migrated is_deleted to deleted_at and removed is_deleted from table: %', table_record.table_name;
            -- If only has is_deleted, add deleted_at, migrate, then remove is_deleted
            ELSE
                EXECUTE format('ALTER TABLE %I ADD COLUMN deleted_at TIMESTAMPTZ', table_record.table_name);
                EXECUTE format(
                    'UPDATE %I SET deleted_at = NOW() WHERE is_deleted = TRUE',
                    table_record.table_name
                );
                EXECUTE format('ALTER TABLE %I DROP COLUMN IF EXISTS is_deleted', table_record.table_name);
                RAISE NOTICE 'Added deleted_at, migrated is_deleted, and removed is_deleted from table: %', table_record.table_name;
            END IF;
        END IF;
    END LOOP;
END $$;

-- =====================================================
-- Step 2: Rename modified_by to updated_by
-- =====================================================
-- For tables that have modified_by:
-- - If also has updated_by: Migrate data, then remove modified_by
-- - If only has modified_by: Rename to updated_by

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
                RAISE NOTICE 'Migrated modified_by to updated_by and removed modified_by from table: %', table_record.table_name;
            -- If only has modified_by, rename to updated_by
            ELSE
                EXECUTE format('ALTER TABLE %I RENAME COLUMN modified_by TO updated_by', table_record.table_name);
                RAISE NOTICE 'Renamed modified_by to updated_by in table: %', table_record.table_name;
            END IF;
        END IF;
    END LOOP;
END $$;

-- =====================================================
-- Step 3: Add deleted_at to tables missing it
-- =====================================================

DO $$
DECLARE
    table_record RECORD;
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
        -- Check if deleted_at exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'deleted_at'
        ) INTO has_deleted_at;
        
        -- Add deleted_at if it doesn't exist
        IF NOT has_deleted_at THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN deleted_at TIMESTAMPTZ', table_record.table_name);
            RAISE NOTICE 'Added deleted_at to table: %', table_record.table_name;
        END IF;
    END LOOP;
END $$;

-- =====================================================
-- Step 4: Create indexes on deleted_at for performance
-- =====================================================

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
                  AND indexname LIKE format('%%%s%%', 'deleted_at')
            ) INTO index_exists;
            
            -- Add partial index if it doesn't exist
            IF NOT index_exists THEN
                EXECUTE format(
                    'CREATE INDEX IF NOT EXISTS idx_%s_deleted_at ON %I(deleted_at) WHERE deleted_at IS NOT NULL',
                    table_record.table_name,
                    table_record.table_name
                );
                RAISE NOTICE 'Added deleted_at index to table: %', table_record.table_name;
            END IF;
        END IF;
    END LOOP;
END $$;

-- =====================================================
-- Verification
-- =====================================================

DO $$
DECLARE
    tables_with_is_deleted INTEGER;
    tables_with_modified_by INTEGER;
    tables_without_deleted_at INTEGER;
BEGIN
    -- Count tables still with is_deleted
    SELECT COUNT(*) INTO tables_with_is_deleted
    FROM information_schema.tables t
    WHERE t.table_schema = 'public'
      AND t.table_type = 'BASE TABLE'
      AND t.table_name NOT LIKE 'pg_%'
      AND t.table_name NOT LIKE '_prisma%'
      AND EXISTS (
          SELECT 1 
          FROM information_schema.columns c
          WHERE c.table_schema = 'public'
            AND c.table_name = t.table_name
            AND c.column_name = 'is_deleted'
      );
    
    -- Count tables still with modified_by
    SELECT COUNT(*) INTO tables_with_modified_by
    FROM information_schema.tables t
    WHERE t.table_schema = 'public'
      AND t.table_type = 'BASE TABLE'
      AND t.table_name NOT LIKE 'pg_%'
      AND t.table_name NOT LIKE '_prisma%'
      AND EXISTS (
          SELECT 1 
          FROM information_schema.columns c
          WHERE c.table_schema = 'public'
            AND c.table_name = t.table_name
            AND c.column_name = 'modified_by'
      );
    
    -- Count tables missing deleted_at
    SELECT COUNT(*) INTO tables_without_deleted_at
    FROM information_schema.tables t
    WHERE t.table_schema = 'public'
      AND t.table_type = 'BASE TABLE'
      AND t.table_name NOT LIKE 'pg_%'
      AND t.table_name NOT LIKE '_prisma%'
      AND NOT EXISTS (
          SELECT 1 
          FROM information_schema.columns c
          WHERE c.table_schema = 'public'
            AND c.table_name = t.table_name
            AND c.column_name = 'deleted_at'
      );
    
    RAISE NOTICE 'Migration complete!';
    RAISE NOTICE 'Tables still with is_deleted: %', tables_with_is_deleted;
    RAISE NOTICE 'Tables still with modified_by: %', tables_with_modified_by;
    RAISE NOTICE 'Tables missing deleted_at: %', tables_without_deleted_at;
    
    IF tables_with_is_deleted = 0 AND tables_with_modified_by = 0 AND tables_without_deleted_at = 0 THEN
        RAISE NOTICE '✓ All field standardizations complete!';
    ELSE
        RAISE WARNING 'Some standardizations may need manual review';
    END IF;
END $$;

COMMIT;

-- =====================================================
-- Migration Complete
-- =====================================================
-- 
-- Changes Applied:
-- 1. Removed is_deleted column (migrated to deleted_at)
-- 2. Renamed modified_by → updated_by
-- 3. Added deleted_at to tables missing it
-- 4. Created indexes on deleted_at for performance
--
-- Next Steps:
-- 1. Update application code to use deleted_at IS NULL (instead of is_deleted = FALSE)
-- 2. Update application code to use updated_by (instead of modified_by)
-- 3. Test all queries that referenced is_deleted or modified_by
-- =====================================================

