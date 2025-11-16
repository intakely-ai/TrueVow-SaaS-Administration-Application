#!/usr/bin/env node

/**
 * Analyze Tenant App Field Standardization Needs
 * 
 * Identifies:
 * - Tables with is_deleted column (should use only deleted_at)
 * - Tables with modified_by column (should rename to updated_by)
 * - Tables missing deleted_at column
 */

require('dotenv').config({ path: '.env.local' });
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m'
};

function parseSupabaseUrl(url) {
  const match = url.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) throw new Error('Invalid URL');
  let password = match[2];
  try { password = decodeURIComponent(password); } catch (e) {}
  return {
    user: match[1], password, host: match[3],
    port: parseInt(match[4]), database: match[5]
  };
}

async function analyzeTenantFields() {
  console.log(`\n${colors.cyan}🔍 Analyzing Tenant App Field Standardization...${colors.reset}\n`);

  // Get tenant database connection
  let dbUrl = process.env.TENANT_DATABASE_URL;
  
  if (!dbUrl && process.env.MARKETING_DATABASE_URL) {
    const urls = Array.isArray(process.env.MARKETING_DATABASE_URL) 
      ? process.env.MARKETING_DATABASE_URL 
      : [process.env.MARKETING_DATABASE_URL];
    
    // Look for tenant database (project ID: flhnyyreaxkmwmexchla)
    for (const url of urls) {
      if (url && url.includes('flhnyyreaxkmwmexchla')) {
        dbUrl = url;
        break;
      }
    }
  }
  
  if (!dbUrl) {
    const tenantProjectId = 'flhnyyreaxkmwmexchla';
    const dbPassword = process.env.Database_Password;
    if (dbPassword) {
      dbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${tenantProjectId}.supabase.co:5432/postgres`;
    } else {
      throw new Error('No tenant database connection found. Please set TENANT_DATABASE_URL or Database_Password in .env.local');
    }
  }

  const config = parseSupabaseUrl(dbUrl);
  const client = new Client({ ...config, ssl: { rejectUnauthorized: false } });
  
  try {
    await client.connect();
    console.log(`${colors.green}✓${colors.reset} Connected to Tenant App database\n`);

    // Get all tables
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        AND table_name NOT LIKE 'pg_%'
        AND table_name NOT LIKE '_prisma%'
      ORDER BY table_name
    `);

    const tables = tablesResult.rows.map(r => r.table_name);
    console.log(`${colors.cyan}Found ${tables.length} tables to analyze${colors.reset}\n`);

    const analysis = {
      has_is_deleted: [],
      has_modified_by: [],
      missing_deleted_at: [],
      has_both_is_deleted_and_deleted_at: []
    };

    // Analyze each table
    for (const tableName of tables) {
      const columnsResult = await client.query(`
        SELECT column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = $1
      `, [tableName]);

      const columns = columnsResult.rows.map(r => r.column_name);
      const columnTypes = {};
      columnsResult.rows.forEach(r => {
        columnTypes[r.column_name] = r.data_type;
      });

      const hasIsDeleted = columns.includes('is_deleted');
      const hasDeletedAt = columns.includes('deleted_at');
      const hasModifiedBy = columns.includes('modified_by');
      const hasUpdatedBy = columns.includes('updated_by');

      if (hasIsDeleted) {
        analysis.has_is_deleted.push({
          table: tableName,
          has_deleted_at: hasDeletedAt
        });
      }

      if (hasModifiedBy) {
        analysis.has_modified_by.push({
          table: tableName,
          has_updated_by: hasUpdatedBy,
          column_type: columnTypes['modified_by']
        });
      }

      if (!hasDeletedAt) {
        analysis.missing_deleted_at.push(tableName);
      }

      if (hasIsDeleted && hasDeletedAt) {
        analysis.has_both_is_deleted_and_deleted_at.push(tableName);
      }
    }

    // Report results
    console.log(`${colors.yellow}Field Standardization Analysis:${colors.reset}\n`);

    if (analysis.has_is_deleted.length > 0) {
      console.log(`${colors.yellow}Tables with 'is_deleted' column (${analysis.has_is_deleted.length}):${colors.reset}`);
      analysis.has_is_deleted.forEach(item => {
        const status = item.has_deleted_at 
          ? `${colors.green}✓${colors.reset} (also has deleted_at - can remove is_deleted)`
          : `${colors.red}✗${colors.reset} (missing deleted_at - need to add)`;
        console.log(`  - ${item.table} ${status}`);
      });
      console.log('');
    } else {
      console.log(`${colors.green}✓${colors.reset} No tables have 'is_deleted' column\n`);
    }

    if (analysis.has_modified_by.length > 0) {
      console.log(`${colors.yellow}Tables with 'modified_by' column (${analysis.has_modified_by.length}):${colors.reset}`);
      analysis.has_modified_by.forEach(item => {
        const status = item.has_updated_by 
          ? `${colors.yellow}⚠${colors.reset} (also has updated_by - need to migrate data and remove modified_by)`
          : `${colors.cyan}→${colors.reset} (should rename to updated_by)`;
        console.log(`  - ${item.table} ${status} (type: ${item.column_type})`);
      });
      console.log('');
    } else {
      console.log(`${colors.green}✓${colors.reset} No tables have 'modified_by' column\n`);
    }

    if (analysis.has_both_is_deleted_and_deleted_at.length > 0) {
      console.log(`${colors.yellow}Tables with BOTH 'is_deleted' AND 'deleted_at' (${analysis.has_both_is_deleted_and_deleted_at.length}):${colors.reset}`);
      analysis.has_both_is_deleted_and_deleted_at.forEach(table => {
        console.log(`  - ${table}`);
      });
      console.log('');
    }

    if (analysis.missing_deleted_at.length > 0) {
      console.log(`${colors.yellow}Tables missing 'deleted_at' column (${analysis.missing_deleted_at.length}):${colors.reset}`);
      analysis.missing_deleted_at.slice(0, 10).forEach(table => {
        console.log(`  - ${table}`);
      });
      if (analysis.missing_deleted_at.length > 10) {
        console.log(`  ... and ${analysis.missing_deleted_at.length - 10} more`);
      }
      console.log('');
    } else {
      console.log(`${colors.green}✓${colors.reset} All tables have 'deleted_at' column\n`);
    }

    // Generate migration SQL
    if (analysis.has_is_deleted.length > 0 || analysis.has_modified_by.length > 0 || analysis.missing_deleted_at.length > 0) {
      console.log(`${colors.cyan}Generating migration SQL...${colors.reset}\n`);
      
      const migrationSQL = generateMigrationSQL(analysis);
      
      const migrationPath = path.join(__dirname, '../supabase/migrations/008_standardize_tenant_fields.sql');
      fs.writeFileSync(migrationPath, migrationSQL);
      
      console.log(`${colors.green}✓${colors.reset} Migration file created: ${migrationPath}\n`);
    }

    // Save analysis report
    const reportPath = path.join(__dirname, '../docs/TENANT_FIELD_STANDARDIZATION_ANALYSIS.json');
    fs.writeFileSync(reportPath, JSON.stringify(analysis, null, 2));
    console.log(`${colors.green}✓${colors.reset} Analysis report saved: ${reportPath}\n`);

    await client.end();
    console.log(`${colors.green}✅ Analysis complete!${colors.reset}\n`);

  } catch (error) {
    console.error(`\n${colors.red}✗${colors.reset} Error: ${error.message}\n`);
    await client.end();
    process.exit(1);
  }
}

function generateMigrationSQL(analysis) {
  let sql = `-- =====================================================
-- Migration: 008_standardize_tenant_fields
-- Created: January 2025
-- Purpose: Standardize field names in Tenant App database
-- =====================================================
--
-- CHANGES:
-- 1. Remove is_deleted column (use only deleted_at)
-- 2. Rename modified_by → updated_by
-- 3. Add deleted_at to tables missing it
-- =====================================================

BEGIN;

-- =====================================================
-- Step 1: Migrate is_deleted to deleted_at
-- =====================================================
`;

  // Migrate is_deleted to deleted_at for tables that have both
  analysis.has_both_is_deleted_and_deleted_at.forEach(table => {
    sql += `
-- Migrate is_deleted to deleted_at for ${table}
UPDATE ${table} 
SET deleted_at = NOW() 
WHERE is_deleted = TRUE 
  AND deleted_at IS NULL;

-- Remove is_deleted column
ALTER TABLE ${table} DROP COLUMN IF EXISTS is_deleted;
`;
  });

  // Add deleted_at and migrate is_deleted for tables that only have is_deleted
  analysis.has_is_deleted
    .filter(item => !item.has_deleted_at)
    .forEach(item => {
      sql += `
-- Add deleted_at and migrate is_deleted for ${item.table}
ALTER TABLE ${item.table} ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

UPDATE ${item.table} 
SET deleted_at = NOW() 
WHERE is_deleted = TRUE;

ALTER TABLE ${item.table} DROP COLUMN IF EXISTS is_deleted;
`;
    });

  sql += `
-- =====================================================
-- Step 2: Rename modified_by to updated_by
-- =====================================================
`;

  analysis.has_modified_by
    .filter(item => !item.has_updated_by)
    .forEach(item => {
      sql += `
-- Rename modified_by to updated_by in ${item.table}
ALTER TABLE ${item.table} RENAME COLUMN modified_by TO updated_by;
`;
    });

  // For tables with both, migrate data and remove modified_by
  analysis.has_modified_by
    .filter(item => item.has_updated_by)
    .forEach(item => {
      sql += `
-- Migrate modified_by to updated_by in ${item.table}
UPDATE ${item.table} 
SET updated_by = modified_by 
WHERE modified_by IS NOT NULL 
  AND updated_by IS NULL;

ALTER TABLE ${item.table} DROP COLUMN IF EXISTS modified_by;
`;
    });

  sql += `
-- =====================================================
-- Step 3: Add deleted_at to tables missing it
-- =====================================================
`;

  analysis.missing_deleted_at.forEach(table => {
    sql += `
ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
`;
  });

  sql += `
COMMIT;

-- =====================================================
-- Migration Complete
-- =====================================================
`;

  return sql;
}

analyzeTenantFields();

