#!/usr/bin/env python3
"""
Extract all CREATE TABLE statements from migration files
and create a verification script
"""

import os
import re
from pathlib import Path
from collections import defaultdict

# Paths
migrations_dir = Path("supabase/migrations")
output_dir = Path("scripts")

# Find all migration files
migration_files = sorted(migrations_dir.glob("*.sql"))

print(f"Analyzing {len(migration_files)} migration files...")

# Extract all tables
all_tables = set()
tables_by_file = defaultdict(list)

for migration_file in migration_files:
    print(f"  Reading: {migration_file.name}")
    content = migration_file.read_text(encoding='utf-8')
    
    # Find all CREATE TABLE statements
    # Pattern: CREATE TABLE [IF NOT EXISTS] table_name (
    pattern = r'CREATE TABLE (?:IF NOT EXISTS )?(\w+)\s*\('
    matches = re.finditer(pattern, content, re.IGNORECASE | re.MULTILINE)
    
    for match in matches:
        table_name = match.group(1)
        if table_name not in all_tables:
            all_tables.add(table_name)
            tables_by_file[migration_file.name].append(table_name)

print(f"\nFound {len(all_tables)} unique tables")

# Create verification SQL script
verification_sql = f"""-- =============================================================================
-- Table Verification Script
-- Generated: {__import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
-- Purpose: Verify which tables exist in the database
-- =============================================================================
-- 
-- This script checks for table existence and reports missing tables.
-- Run this in Supabase SQL Editor to see which tables are missing.
--
-- Total tables expected: {len(all_tables)}
-- =============================================================================

"""

# Add individual checks
for table in sorted(all_tables):
    files = [f for f, tables in tables_by_file.items() if table in tables]
    file_list = ", ".join(files)
    verification_sql += f"""
-- Table: {table}
-- Defined in: {file_list}
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = '{table}'
    ) THEN
        RAISE NOTICE 'MISSING: {table} (from {file_list})';
    ELSE
        RAISE NOTICE 'EXISTS: {table}';
    END IF;
END $$;

"""

# Add summary query
verification_sql += """
-- =============================================================================
-- Summary Query - Shows all tables and their status
-- =============================================================================

SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = table_name_check
        )
        THEN 'EXISTS'
        ELSE 'MISSING'
    END AS status,
    table_name_check AS table_name
FROM (
    VALUES
"""

# Add all table names as VALUES
table_values = ",\n    ".join([f"('{table}')" for table in sorted(all_tables)])
verification_sql += f"    {table_values}\n"
verification_sql += """) AS t(table_name_check)
ORDER BY status, table_name_check;

"""

# Write verification script
verification_file = output_dir / "verify_tables_exist.sql"
verification_file.write_text(verification_sql, encoding='utf-8')
print(f"\nCreated verification script: {verification_file}")

# Create summary markdown
summary_md = f"""# Table Analysis Summary

**Generated:** {__import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
**Total Tables Found:** {len(all_tables)}

## Tables by Migration File

"""

for file_name in sorted(tables_by_file.keys()):
    summary_md += f"\n### {file_name}\n\n"
    for table in sorted(tables_by_file[file_name]):
        summary_md += f"- `{table}`\n"

summary_md += "\n## All Tables (Alphabetical)\n\n"
for table in sorted(all_tables):
    files = [f for f, tables in tables_by_file.items() if table in tables]
    file_list = ", ".join(files)
    summary_md += f"- `{table}` (from {file_list})\n"

summary_file = output_dir / "table_analysis_summary.md"
summary_file.write_text(summary_md, encoding='utf-8')
print(f"Created summary report: {summary_file}")

print(f"\nDone! Found {len(all_tables)} unique tables across {len(migration_files)} migration files.")

