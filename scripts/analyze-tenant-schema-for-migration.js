/**
 * Analyze Tenant App Database Schema for Migration
 * 
 * This script inspects the actual Tenant App database schema
 * and identifies what columns actually exist vs what we're trying to create.
 * This helps create a migration that works with the existing schema.
 */

require('dotenv').config({ path: '.env.local' });
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

// Colors for console output
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    red: '\x1b[31m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

async function analyzeTenantSchema() {
    let client;
    
    try {
        // Get Tenant App database URL
        let tenantDbUrl = process.env.TENANT_DATABASE_URL ||
                         process.env.TENANT_DB_URL ||
                         process.env.TENANT_SUPABASE_URL;

        if (!tenantDbUrl && process.env.MARKETING_DATABASE_URL) {
            const marketingUrl = process.env.MARKETING_DATABASE_URL;
            // Tenant App project ID: flhnyyreaxkmwmexchla
            if (marketingUrl.includes('flhnyyreaxkmwmexchla')) {
                tenantDbUrl = marketingUrl;
                console.log(`${colors.green}✓${colors.reset} Using tenant database from MARKETING_DATABASE_URL\n`);
            }
        }

        if (!tenantDbUrl) {
            const tenantProjectId = 'flhnyyreaxkmwmexchla';
            const dbPassword = process.env.Database_Password || 'Intakely%40786';
            tenantDbUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${tenantProjectId}.supabase.co:5432/postgres`;
            console.log(`${colors.yellow}⚠${colors.reset} Constructed tenant database URL\n`);
        }

        // Parse connection string
        const url = new URL(tenantDbUrl);
        const config = {
            host: url.hostname,
            port: parseInt(url.port) || 5432,
            database: url.pathname.slice(1) || 'postgres',
            user: url.username || 'postgres',
            password: decodeURIComponent(url.password || ''),
            ssl: { rejectUnauthorized: false }
        };

        console.log(`${colors.cyan}Connecting to Tenant App database...${colors.reset}`);
        client = new Client(config);
        await client.connect();
        console.log(`${colors.green}✓${colors.reset} Connected!\n`);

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
        console.log(`${colors.blue}Found ${tables.length} tables${colors.reset}\n`);

        // Analyze each table
        const schemaAnalysis = {
            tables: {},
            foreignKeys: [],
            missingColumns: [],
            missingPrimaryKeys: [],
            issues: []
        };

        for (const tableName of tables) {
            console.log(`${colors.cyan}Analyzing table: ${tableName}${colors.reset}`);
            
            // Get columns
            const columnsResult = await client.query(`
                SELECT 
                    column_name,
                    data_type,
                    is_nullable,
                    column_default,
                    character_maximum_length
                FROM information_schema.columns
                WHERE table_schema = 'public' 
                  AND table_name = $1
                ORDER BY ordinal_position
            `, [tableName]);

            const columns = columnsResult.rows.map(r => ({
                name: r.column_name,
                type: r.data_type,
                nullable: r.is_nullable === 'YES',
                default: r.column_default,
                maxLength: r.character_maximum_length
            }));

            // Get primary key
            const pkResult = await client.query(`
                SELECT a.attname
                FROM pg_index i
                JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
                WHERE i.indrelid = $1::regclass
                  AND i.indisprimary
            `, [tableName]);

            const primaryKey = pkResult.rows.length > 0 ? pkResult.rows[0].attname : null;

            // Get foreign keys
            const fkResult = await client.query(`
                SELECT
                    tc.constraint_name,
                    kcu.column_name,
                    ccu.table_name AS foreign_table_name,
                    ccu.column_name AS foreign_column_name
                FROM information_schema.table_constraints AS tc
                JOIN information_schema.key_column_usage AS kcu
                  ON tc.constraint_name = kcu.constraint_name
                JOIN information_schema.constraint_column_usage AS ccu
                  ON ccu.constraint_name = tc.constraint_name
                WHERE tc.constraint_type = 'FOREIGN KEY'
                  AND tc.table_name = $1
            `, [tableName]);

            const foreignKeys = fkResult.rows.map(r => ({
                constraintName: r.constraint_name,
                columnName: r.column_name,
                referencedTable: r.foreign_table_name,
                referencedColumn: r.foreign_column_name
            }));

            schemaAnalysis.tables[tableName] = {
                columns: columns,
                primaryKey: primaryKey,
                foreignKeys: foreignKeys,
                columnNames: columns.map(c => c.name)
            };

            // Check for missing primary key
            if (!primaryKey) {
                schemaAnalysis.missingPrimaryKeys.push({
                    table: tableName,
                    suggestedKey: `${tableName.slice(0, -1)}_id` // e.g., leads -> lead_id
                });
            }
        }

        // Check for common issues
        console.log(`\n${colors.yellow}Checking for common issues...${colors.reset}\n`);

        // Check if leads table has lead_id
        if (schemaAnalysis.tables.leads) {
            const hasLeadId = schemaAnalysis.tables.leads.columnNames.includes('lead_id');
            if (!hasLeadId) {
                schemaAnalysis.issues.push({
                    table: 'sales_leads',
                    issue: 'Missing lead_id column',
                    severity: 'high',
                    suggestion: 'Table might use different primary key column name'
                });
            }
        }

        // Check for is_deleted vs deleted_at
        for (const [tableName, tableInfo] of Object.entries(schemaAnalysis.tables)) {
            const hasIsDeleted = tableInfo.columnNames.includes('is_deleted');
            const hasDeletedAt = tableInfo.columnNames.includes('deleted_at');
            const hasModifiedBy = tableInfo.columnNames.includes('modified_by');
            const hasUpdatedBy = tableInfo.columnNames.includes('updated_by');

            if (hasIsDeleted && !hasDeletedAt) {
                schemaAnalysis.issues.push({
                    table: tableName,
                    issue: 'Has is_deleted but missing deleted_at',
                    severity: 'medium',
                    suggestion: 'Need to migrate is_deleted to deleted_at'
                });
            }

            if (hasModifiedBy && !hasUpdatedBy) {
                schemaAnalysis.issues.push({
                    table: tableName,
                    issue: 'Has modified_by but missing updated_by',
                    severity: 'medium',
                    suggestion: 'Need to rename modified_by to updated_by'
                });
            }
        }

        // Save analysis
        const outputPath = path.join(__dirname, '..', 'docs', 'TENANT_SCHEMA_ANALYSIS_FOR_MIGRATION.json');
        fs.writeFileSync(outputPath, JSON.stringify(schemaAnalysis, null, 2));
        console.log(`${colors.green}✓${colors.reset} Analysis saved to: ${outputPath}\n`);

        // Print summary
        console.log(`${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}`);
        console.log(`${colors.blue}SCHEMA ANALYSIS SUMMARY${colors.reset}`);
        console.log(`${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}\n`);

        console.log(`${colors.cyan}Tables analyzed: ${tables.length}${colors.reset}`);
        console.log(`${colors.yellow}Missing primary keys: ${schemaAnalysis.missingPrimaryKeys.length}${colors.reset}`);
        console.log(`${colors.yellow}Issues found: ${schemaAnalysis.issues.length}${colors.reset}\n`);

        if (schemaAnalysis.issues.length > 0) {
            console.log(`${colors.red}Issues:${colors.reset}`);
            schemaAnalysis.issues.forEach(issue => {
                console.log(`  ${colors.red}•${colors.reset} ${issue.table}: ${issue.issue}`);
                console.log(`    ${colors.yellow}→${colors.reset} ${issue.suggestion}`);
            });
            console.log();
        }

        if (schemaAnalysis.missingPrimaryKeys.length > 0) {
            console.log(`${colors.yellow}Tables missing primary keys:${colors.reset}`);
            schemaAnalysis.missingPrimaryKeys.forEach(pk => {
                console.log(`  ${colors.yellow}•${colors.reset} ${pk.table} (suggested: ${pk.suggestedKey})`);
            });
            console.log();
        }

        // Print table structure for key tables
        console.log(`${colors.cyan}Key tables structure:${colors.reset}\n`);
        const keyTables = ['sales_leads', 'core_contacts', 'core_tenants', 'core_user_roles', 'practice_areas', 'lead_sources'];
        for (const tableName of keyTables) {
            if (schemaAnalysis.tables[tableName]) {
                const table = schemaAnalysis.tables[tableName];
                console.log(`${colors.blue}${tableName}:${colors.reset}`);
                console.log(`  Primary Key: ${table.primaryKey || 'NONE'}`);
                console.log(`  Columns (${table.columns.length}): ${table.columnNames.slice(0, 10).join(', ')}${table.columnNames.length > 10 ? '...' : ''}`);
                console.log(`  Foreign Keys: ${table.foreignKeys.length}`);
                console.log();
            }
        }

        console.log(`${colors.green}✓${colors.reset} Analysis complete!\n`);
        console.log(`${colors.yellow}Next steps:${colors.reset}`);
        console.log(`  1. Review TENANT_SCHEMA_ANALYSIS_FOR_MIGRATION.json`);
        console.log(`  2. Update migration file based on actual schema`);
        console.log(`  3. Fix column name mismatches (e.g., lead_id vs id)`);

    } catch (error) {
        console.error(`${colors.red}✗${colors.reset} Error:`, error.message);
        if (error.code === '28P01') {
            console.error(`${colors.red}Authentication failed. Check your database password.${colors.reset}`);
        }
        process.exit(1);
    } finally {
        if (client) {
            await client.end();
        }
    }
}

analyzeTenantSchema();

