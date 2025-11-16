-- =====================================================
-- Migration: 007_add_missing_columns
-- Created: January 2025
-- Purpose: Add missing standard columns to existing tables
-- =====================================================
--
-- COLUMNS TO ADD:
-- 1. deleted_at - Soft delete support (TIMESTAMPTZ)
-- 2. updated_at - Timestamp tracking (TIMESTAMPTZ with trigger)
-- 3. created_by - Audit trail (UUID)
-- 4. updated_by - Audit trail (UUID)
-- =====================================================

BEGIN;

-- =====================================================
-- Ensure update_timestamp function exists
-- =====================================================

CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- Add deleted_at column to tables missing it
-- =====================================================
-- Note: Only add to tables that don't already have it
-- This uses IF NOT EXISTS pattern via DO block

DO $$
DECLARE
    table_record RECORD;
    column_exists BOOLEAN;
BEGIN
    -- Loop through all tables in public schema
    FOR table_record IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
          AND table_name NOT LIKE 'pg_%'
          AND table_name NOT LIKE '_prisma%'
    LOOP
        -- Check if deleted_at column exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'deleted_at'
        ) INTO column_exists;
        
        -- Add deleted_at if it doesn't exist
        IF NOT column_exists THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN deleted_at TIMESTAMPTZ', table_record.table_name);
            RAISE NOTICE 'Added deleted_at to table: %', table_record.table_name;
        END IF;
    END LOOP;
END $$;

-- =====================================================
-- Add updated_at column to tables missing it
-- =====================================================

DO $$
DECLARE
    table_record RECORD;
    column_exists BOOLEAN;
    trigger_exists BOOLEAN;
BEGIN
    FOR table_record IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
          AND table_name NOT LIKE 'pg_%'
          AND table_name NOT LIKE '_prisma%'
    LOOP
        -- Check if updated_at column exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'updated_at'
        ) INTO column_exists;
        
        -- Add updated_at if it doesn't exist
        IF NOT column_exists THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW()', table_record.table_name);
            RAISE NOTICE 'Added updated_at to table: %', table_record.table_name;
        END IF;
        
        -- Check if trigger exists
        SELECT EXISTS (
            SELECT 1 
            FROM pg_trigger 
            WHERE tgname = format('trg_%s_updated', table_record.table_name)
        ) INTO trigger_exists;
        
        -- Add trigger if it doesn't exist
        IF NOT trigger_exists THEN
            EXECUTE format(
                'CREATE TRIGGER trg_%s_updated BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_timestamp()',
                table_record.table_name,
                table_record.table_name
            );
            RAISE NOTICE 'Added update trigger to table: %', table_record.table_name;
        END IF;
    END LOOP;
END $$;

-- =====================================================
-- Add created_by column to tables missing it
-- =====================================================

DO $$
DECLARE
    table_record RECORD;
    column_exists BOOLEAN;
BEGIN
    FOR table_record IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
          AND table_name NOT LIKE 'pg_%'
          AND table_name NOT LIKE '_prisma%'
    LOOP
        -- Check if created_by column exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'created_by'
        ) INTO column_exists;
        
        -- Add created_by if it doesn't exist
        IF NOT column_exists THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN created_by UUID', table_record.table_name);
            RAISE NOTICE 'Added created_by to table: %', table_record.table_name;
        END IF;
    END LOOP;
END $$;

-- =====================================================
-- Add updated_by column to tables missing it
-- =====================================================

DO $$
DECLARE
    table_record RECORD;
    column_exists BOOLEAN;
BEGIN
    FOR table_record IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
          AND table_name NOT LIKE 'pg_%'
          AND table_name NOT LIKE '_prisma%'
    LOOP
        -- Check if updated_by column exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'updated_by'
        ) INTO column_exists;
        
        -- Add updated_by if it doesn't exist
        IF NOT column_exists THEN
            EXECUTE format('ALTER TABLE %I ADD COLUMN updated_by UUID', table_record.table_name);
            RAISE NOTICE 'Added updated_by to table: %', table_record.table_name;
        END IF;
    END LOOP;
END $$;

-- =====================================================
-- Add indexes for deleted_at where appropriate
-- =====================================================
-- Note: Only add indexes for tables that have deleted_at
-- and don't already have an index on it

DO $$
DECLARE
    table_record RECORD;
    index_exists BOOLEAN;
    column_exists BOOLEAN;
BEGIN
    FOR table_record IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
          AND table_name NOT LIKE 'pg_%'
          AND table_name NOT LIKE '_prisma%'
    LOOP
        -- Check if deleted_at column exists
        SELECT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
              AND table_name = table_record.table_name
              AND column_name = 'deleted_at'
        ) INTO column_exists;
        
        IF column_exists THEN
            -- Check if index exists
            SELECT EXISTS (
                SELECT 1 
                FROM pg_indexes 
                WHERE schemaname = 'public' 
                  AND tablename = table_record.table_name
                  AND indexname LIKE format('%%%s%%', 'deleted_at')
            ) INTO index_exists;
            
            -- Add index if it doesn't exist (partial index for performance)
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
    tables_without_deleted_at INTEGER;
    tables_without_updated_at INTEGER;
    tables_without_created_by INTEGER;
    tables_without_updated_by INTEGER;
BEGIN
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
    
    -- Count tables missing updated_at
    SELECT COUNT(*) INTO tables_without_updated_at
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
            AND c.column_name = 'updated_at'
      );
    
    -- Count tables missing created_by
    SELECT COUNT(*) INTO tables_without_created_by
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
            AND c.column_name = 'created_by'
      );
    
    -- Count tables missing updated_by
    SELECT COUNT(*) INTO tables_without_updated_by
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
            AND c.column_name = 'updated_by'
      );
    
    RAISE NOTICE 'Migration complete!';
    RAISE NOTICE 'Tables without deleted_at: %', tables_without_deleted_at;
    RAISE NOTICE 'Tables without updated_at: %', tables_without_updated_at;
    RAISE NOTICE 'Tables without created_by: %', tables_without_created_by;
    RAISE NOTICE 'Tables without updated_by: %', tables_without_updated_by;
END $$;

COMMIT;

-- =====================================================
-- Migration Complete
-- =====================================================
-- 
-- Added columns:
-- - deleted_at (soft delete support)
-- - updated_at (with automatic update trigger)
-- - created_by (audit trail)
-- - updated_by (audit trail)
--
-- All columns added with IF NOT EXISTS logic to prevent errors
-- if columns already exist.
-- =====================================================

