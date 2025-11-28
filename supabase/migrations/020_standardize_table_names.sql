-- =====================================================
-- Standardize Table Names to Follow Prefix Convention
-- Migration: 020_standardize_table_names
-- Created: 2025-01-19
-- =====================================================
-- 
-- PURPOSE: Rename tables to follow prefix-based naming conventions
-- Standard: prefix_table_name (e.g., system_notifications, pricing_tiers)
-- =====================================================

BEGIN;

-- =====================================================
-- RENAME: notifications → system_notifications
-- =====================================================
-- Reason: Add system_ prefix for system-level notifications
-- This distinguishes it from support_notifications and tenant_notifications

DO $$
BEGIN
    -- Check if notifications table exists and system_notifications doesn't
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'notifications'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_notifications'
    ) THEN
        -- Rename the table
        ALTER TABLE notifications RENAME TO system_notifications;
        
        -- Rename indexes
        DO $$
        DECLARE
            idx_record RECORD;
        BEGIN
            FOR idx_record IN 
                SELECT indexname 
                FROM pg_indexes 
                WHERE tablename = 'system_notifications' 
                AND schemaname = 'public'
            LOOP
                -- Rename index if it contains 'notifications' (not 'system_notifications')
                IF idx_record.indexname LIKE '%notifications%' 
                   AND idx_record.indexname NOT LIKE '%system_notifications%' THEN
                    EXECUTE format(
                        'ALTER INDEX IF EXISTS %I RENAME TO %I',
                        idx_record.indexname,
                        replace(idx_record.indexname, 'notifications', 'system_notifications')
                    );
                END IF;
            END LOOP;
        END;
        $$;
        
        -- Rename constraints
        DO $$
        DECLARE
            con_record RECORD;
        BEGIN
            FOR con_record IN 
                SELECT conname 
                FROM pg_constraint 
                WHERE conrelid = 'system_notifications'::regclass
            LOOP
                -- Rename constraint if it contains 'notifications' (not 'system_notifications')
                IF con_record.conname LIKE '%notifications%' 
                   AND con_record.conname NOT LIKE '%system_notifications%' THEN
                    EXECUTE format(
                        'ALTER TABLE system_notifications RENAME CONSTRAINT %I TO %I',
                        con_record.conname,
                        replace(con_record.conname, 'notifications', 'system_notifications')
                    );
                END IF;
            END LOOP;
        END;
        $$;
        
        -- Update comment
        COMMENT ON TABLE system_notifications IS 'System-wide notifications for admin users and system alerts';
        
        RAISE NOTICE '✓ Renamed notifications → system_notifications';
    ELSE
        IF EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'system_notifications'
        ) THEN
            RAISE NOTICE 'ℹ️  system_notifications already exists - skipping rename';
        ELSE
            RAISE NOTICE 'ℹ️  notifications table does not exist - nothing to rename';
        END IF;
    END IF;
END $$;

-- =====================================================
-- UPDATE FOREIGN KEY REFERENCES (if any)
-- =====================================================
-- Note: If other tables reference 'notifications', they need to be updated
-- This will be handled by checking for foreign keys

DO $$
DECLARE
    fk_record RECORD;
BEGIN
    -- Find all foreign keys that reference the old table name
    FOR fk_record IN
        SELECT 
            tc.table_name,
            tc.constraint_name,
            kcu.column_name,
            ccu.table_name AS foreign_table_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
            ON tc.constraint_name = kcu.constraint_name
            AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
            ON ccu.constraint_name = tc.constraint_name
            AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
            AND ccu.table_name = 'system_notifications'
            AND tc.table_schema = 'public'
    LOOP
        -- Foreign keys are automatically updated when table is renamed
        -- This is just for logging
        RAISE NOTICE '✓ Foreign key % in table % references system_notifications', 
            fk_record.constraint_name, fk_record.table_name;
    END LOOP;
END $$;

-- =====================================================
-- VERIFICATION
-- =====================================================

DO $$
DECLARE
    table_exists BOOLEAN;
    old_table_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'system_notifications'
    ) INTO table_exists;
    
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'notifications'
    ) INTO old_table_exists;
    
    IF table_exists AND NOT old_table_exists THEN
        RAISE NOTICE '✅ SUCCESS: system_notifications exists and notifications does not';
    ELSIF table_exists AND old_table_exists THEN
        RAISE WARNING '⚠️  Both system_notifications and notifications exist - manual review needed';
    ELSIF NOT table_exists AND old_table_exists THEN
        RAISE WARNING '⚠️  Rename may have failed - notifications still exists';
    ELSE
        RAISE NOTICE 'ℹ️  No action needed - tables are in correct state';
    END IF;
END $$;

COMMIT;

-- =====================================================
-- Migration Complete
-- =====================================================
-- 
-- Tables Renamed:
-- 1. notifications → system_notifications
-- 
-- Note: Other tables (pricing_*, billing_*, etc.) already follow conventions
-- =====================================================

