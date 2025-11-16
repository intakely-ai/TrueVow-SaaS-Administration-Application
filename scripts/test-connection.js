#!/usr/bin/env node

/**
 * TrueVow SaaS Admin - Connection Test Script
 * 
 * Tests connection to Supabase database
 * 
 * Usage:
 *   node scripts/test-connection.js
 */

require('dotenv').config({ path: '.env.local' });

const { Client } = require('pg');
const readline = require('readline');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  gray: '\x1b[90m'
};

// Get user input
function prompt(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

// Extract connection string components
function parseSupabaseUrl(url) {
  // Expected format: postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres
  const match = url.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
  if (!match) {
    throw new Error('Invalid Supabase URL format. Expected: postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres');
  }
  
  return {
    user: match[1],
    password: match[2],
    host: match[3],
    port: parseInt(match[4]),
    database: match[5]
  };
}

// Test connection
async function testConnection() {
  console.log(`\n${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.green}║   🔍  SUPABASE CONNECTION TEST  🔍                        ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}║                                                            ║${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}\n`);

  try {
    // Step 1: Check environment variables
    console.log(`${colors.cyan}Step 1: Checking environment variables...${colors.reset}\n`);

    let dbUrl = process.env.ADMIN_DATABASE_URL || process.env.ADMIN_SUPABASE_URL;

    if (!dbUrl) {
      console.log(`${colors.yellow}⚠${colors.reset} No database URL found in environment variables.\n`);
      console.log(`${colors.gray}Looking for: ADMIN_DATABASE_URL or ADMIN_SUPABASE_URL${colors.reset}\n`);
      console.log(`${colors.gray}You can find this in Supabase Dashboard → Settings → Database${colors.reset}\n`);
      
      dbUrl = await prompt(`${colors.cyan}Enter Database Connection URL:${colors.reset} `);
      
      if (!dbUrl) {
        throw new Error('Database URL is required');
      }
    } else {
      console.log(`${colors.green}✓${colors.reset} Found database URL in environment\n`);
    }

    // Step 2: Parse connection string
    console.log(`${colors.cyan}Step 2: Parsing connection string...${colors.reset}\n`);

    let connectionConfig;
    try {
      connectionConfig = parseSupabaseUrl(dbUrl);
      console.log(`${colors.green}✓${colors.reset} Connection string parsed successfully`);
      console.log(`${colors.gray}  Host: ${connectionConfig.host}${colors.reset}`);
      console.log(`${colors.gray}  Port: ${connectionConfig.port}${colors.reset}`);
      console.log(`${colors.gray}  Database: ${connectionConfig.database}${colors.reset}`);
      console.log(`${colors.gray}  User: ${connectionConfig.user}${colors.reset}\n`);
    } catch (error) {
      console.log(`${colors.red}✗${colors.reset} Failed to parse connection string: ${error.message}\n`);
      console.log(`${colors.yellow}Expected format:${colors.reset}`);
      console.log(`${colors.gray}  postgresql://postgres:[PASSWORD]@db.[PROJECT-ID].supabase.co:5432/postgres${colors.reset}\n`);
      throw error;
    }

    // Step 3: Test connection
    console.log(`${colors.cyan}Step 3: Testing database connection...${colors.reset}\n`);

    const client = new Client({
      ...connectionConfig,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10000  // 10 second timeout
    });

    console.log(`${colors.gray}Attempting to connect...${colors.reset}`);

    try {
      await client.connect();
      console.log(`${colors.green}✓${colors.reset} Successfully connected to database!\n`);
    } catch (error) {
      console.log(`${colors.red}✗${colors.reset} Connection failed: ${error.message}\n`);
      
      // Provide helpful error messages
      if (error.message.includes('password authentication failed')) {
        console.log(`${colors.yellow}💡 Tip:${colors.reset} Check your database password in the connection string\n`);
      } else if (error.message.includes('timeout')) {
        console.log(`${colors.yellow}💡 Tip:${colors.reset} Check your internet connection and firewall settings\n`);
      } else if (error.message.includes('ENOTFOUND') || error.message.includes('getaddrinfo')) {
        console.log(`${colors.yellow}💡 Tip:${colors.reset} Check the hostname in your connection string\n`);
      } else if (error.message.includes('ECONNREFUSED')) {
        console.log(`${colors.yellow}💡 Tip:${colors.reset} Check if the port is correct (5432 for direct, 6543 for pooling)\n`);
      }
      
      throw error;
    }

    // Step 4: Test query
    console.log(`${colors.cyan}Step 4: Testing database query...${colors.reset}\n`);

    try {
      const result = await client.query('SELECT version(), current_database(), current_user');
      console.log(`${colors.green}✓${colors.reset} Query executed successfully\n`);
      console.log(`${colors.gray}Database Info:${colors.reset}`);
      console.log(`${colors.gray}  Version: ${result.rows[0].version.split(' ')[0]} ${result.rows[0].version.split(' ')[1]}${colors.reset}`);
      console.log(`${colors.gray}  Database: ${result.rows[0].current_database}${colors.reset}`);
      console.log(`${colors.gray}  User: ${result.rows[0].current_user}${colors.reset}\n`);
    } catch (error) {
      console.log(`${colors.red}✗${colors.reset} Query failed: ${error.message}\n`);
      throw error;
    }

    // Step 5: Check existing tables
    console.log(`${colors.cyan}Step 5: Checking existing tables...${colors.reset}\n`);

    try {
      const tablesResult = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `);

      const tableCount = tablesResult.rows.length;
      console.log(`${colors.green}✓${colors.reset} Found ${tableCount} existing tables\n`);

      if (tableCount > 0) {
        const saasTables = tablesResult.rows.filter(row => 
          row.table_name.startsWith('tenant_') ||
          row.table_name.startsWith('subscription_') ||
          row.table_name.startsWith('billing_') ||
          row.table_name.startsWith('system_') ||
          row.table_name.startsWith('usage_')
        );

        if (saasTables.length > 0) {
          console.log(`${colors.yellow}⚠${colors.reset} Found ${saasTables.length} SaaS Admin tables:${colors.reset}`);
          saasTables.forEach(table => {
            console.log(`${colors.gray}  - ${table.table_name}${colors.reset}`);
          });
          console.log('');
        } else {
          console.log(`${colors.gray}No SaaS Admin tables found (ready for fresh deployment)${colors.reset}\n`);
        }
      }
    } catch (error) {
      console.log(`${colors.yellow}⚠${colors.reset} Could not check tables: ${error.message}\n`);
    }

    // Success
    await client.end();

    console.log(`${colors.bright}${colors.cyan}═══════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bright}${colors.green}   ✅  CONNECTION TEST SUCCESSFUL  ✅${colors.reset}\n`);
    console.log(`${colors.yellow}Next Steps:${colors.reset}`);
    console.log(`  1. Run deployment script: ${colors.cyan}node scripts/deploy-saas-admin-schema.js${colors.reset}`);
    console.log(`  2. Or deploy manually via Supabase SQL Editor\n`);

  } catch (error) {
    console.error(`\n${colors.red}✗ Connection test failed:${colors.reset} ${error.message}\n`);
    console.log(`${colors.yellow}Troubleshooting:${colors.reset}`);
    console.log(`  1. Check ${colors.cyan}docs/CONNECTION_TROUBLESHOOTING.md${colors.reset} for help`);
    console.log(`  2. Verify your Supabase credentials`);
    console.log(`  3. Try manual deployment via Supabase SQL Editor\n`);
    process.exit(1);
  }
}

// Run test
testConnection();

