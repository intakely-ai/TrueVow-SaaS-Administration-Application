-- =====================================================
-- Migration: 009_marketing_database_analysis
-- Created: January 2025
-- Purpose: Analyze Marketing Website Database schema
-- Database: TrueVow-Marketing-Website
-- =====================================================
--
-- This is a READ-ONLY analysis script to inspect the Marketing database.
-- It does not modify any data or schema.
-- =====================================================

-- =====================================================
-- Step 1: List All Tables
-- =====================================================

SELECT 
    table_name,
    table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- =====================================================
-- Step 2: Get Table Counts
-- =====================================================

SELECT 
    COUNT(*) as total_tables
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE';

-- =====================================================
-- Step 3: Analyze Tables Related to Customer Applications
-- =====================================================
-- Look for tables that might contain:
-- - Demo requests
-- - Customer applications
-- - Contact forms
-- - Lead generation

SELECT 
    table_name,
    (SELECT COUNT(*) 
     FROM information_schema.columns 
     WHERE table_schema = 'public' 
       AND table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND (
      table_name ILIKE '%demo%'
      OR table_name ILIKE '%application%'
      OR table_name ILIKE '%contact%'
      OR table_name ILIKE '%lead%'
      OR table_name ILIKE '%request%'
      OR table_name ILIKE '%form%'
      OR table_name ILIKE '%inquiry%'
  )
ORDER BY table_name;

-- =====================================================
-- Step 4: Get Column Details for Key Tables
-- =====================================================
-- This will help identify relationships with SaaS Admin

-- Replace 'table_name' with actual table names found in Step 3
-- Example:
/*
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'demo_requests'  -- Replace with actual table name
ORDER BY ordinal_position;
*/

-- =====================================================
-- Step 5: Check for Foreign Key Relationships
-- =====================================================

SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
ORDER BY tc.table_name, kcu.column_name;

-- =====================================================
-- Step 6: Check for Email/Contact Fields
-- =====================================================
-- These tables likely connect to SaaS Admin tenant creation

SELECT DISTINCT
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
      column_name ILIKE '%email%'
      OR column_name ILIKE '%contact%'
      OR column_name ILIKE '%phone%'
      OR column_name ILIKE '%firm%'
      OR column_name ILIKE '%company%'
      OR column_name ILIKE '%organization%'
  )
ORDER BY table_name, column_name;

-- =====================================================
-- Analysis Complete
-- =====================================================
-- 
-- Next Steps:
-- 1. Review table names and identify customer application tables
-- 2. Map relationships between Marketing database and SaaS Admin
-- 3. Create integration tables if needed
-- 4. Document data flow: Marketing → SaaS Admin → Tenant App
-- =====================================================

