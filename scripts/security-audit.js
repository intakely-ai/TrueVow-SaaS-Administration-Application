/**
 * Security Audit Script
 * 
 * Checks for security issues in API routes:
 * - Missing authentication
 * - Missing authorization
 * - Missing input validation
 * - SQL injection risks
 * - XSS risks
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

const issues = {
  missingAuth: [],
  missingValidation: [],
  sqlInjectionRisks: [],
  xssRisks: [],
  missingErrorHandling: [],
};

async function auditFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const relativePath = path.relative(process.cwd(), filePath);

  // Check for missing authentication
  const hasAuth = 
    content.includes('withAuth') ||
    content.includes('getCurrentUser') ||
    content.includes('requireAuth') ||
    content.includes('withPermission') ||
    content.includes('withRole');

  // Check for missing validation
  const hasValidation =
    content.includes('validateQuery') ||
    content.includes('validateBody') ||
    content.includes('validateParams') ||
    content.includes('z.object') ||
    content.includes('z.string') ||
    content.includes('z.number');

  // Check for SQL injection risks
  const sqlRisks = [
    /\.from\(['"]\w+['"]\)\s*\.select\([^)]*\+/g, // String concatenation in queries
    /\.from\(['"]\w+['"]\)\s*\.select\([^)]*\$\{/g, // Template literals in queries
    /query\s*=\s*query\s*\+/g, // Query string concatenation
  ];

  // Check for XSS risks
  const xssRisks = [
    /dangerouslySetInnerHTML/g,
    /innerHTML\s*=/g,
    /eval\(/g,
  ];

  // Check for error handling
  const hasErrorHandling =
    content.includes('withErrorHandler') ||
    content.includes('try {') ||
    content.includes('catch');

  // Skip if it's a webhook or cron job (may not need auth)
  const isWebhook = filePath.includes('webhook') || filePath.includes('cron');
  const isPublic = filePath.includes('public') || filePath.includes('customer-portal');

  if (!isWebhook && !isPublic) {
    if (!hasAuth) {
      issues.missingAuth.push({
        file: relativePath,
        severity: 'high',
        issue: 'Missing authentication check',
      });
    }

    if (!hasValidation && (content.includes('request.json()') || content.includes('searchParams.get'))) {
      issues.missingValidation.push({
        file: relativePath,
        severity: 'medium',
        issue: 'Missing input validation',
      });
    }
  }

  // Check for SQL injection risks
  for (const pattern of sqlRisks) {
    if (pattern.test(content)) {
      issues.sqlInjectionRisks.push({
        file: relativePath,
        severity: 'high',
        issue: 'Potential SQL injection risk - string concatenation in queries',
      });
      break;
    }
  }

  // Check for XSS risks
  for (const pattern of xssRisks) {
    if (pattern.test(content)) {
      issues.xssRisks.push({
        file: relativePath,
        severity: 'high',
        issue: 'Potential XSS risk',
      });
      break;
    }
  }

  // Check for error handling (only for API routes)
  if (filePath.includes('/api/') && !hasErrorHandling && !isWebhook) {
    issues.missingErrorHandling.push({
      file: relativePath,
      severity: 'medium',
      issue: 'Missing error handling wrapper',
    });
  }
}

async function runAudit() {
  console.log('🔍 Running Security Audit...\n');

  const files = await glob('app/api/**/*.ts', {
    ignore: ['**/node_modules/**', '**/.next/**', '**/route.example.ts'],
  });

  console.log(`📁 Scanning ${files.length} API route files...\n`);

  for (const file of files) {
    try {
      await auditFile(file);
    } catch (error) {
      console.error(`❌ Error auditing ${file}:`, error.message);
    }
  }

  // Generate report
  console.log('\n📊 Security Audit Results:\n');
  console.log('════════════════════════════════════════════════════════════\n');

  // Missing Authentication
  if (issues.missingAuth.length > 0) {
    console.log(`🔴 Missing Authentication (${issues.missingAuth.length}):`);
    issues.missingAuth.slice(0, 10).forEach(({ file, severity }) => {
      console.log(`   [${severity.toUpperCase()}] ${file}`);
    });
    if (issues.missingAuth.length > 10) {
      console.log(`   ... and ${issues.missingAuth.length - 10} more`);
    }
    console.log('');
  } else {
    console.log('✅ Authentication: All routes have authentication checks\n');
  }

  // Missing Validation
  if (issues.missingValidation.length > 0) {
    console.log(`🟡 Missing Validation (${issues.missingValidation.length}):`);
    issues.missingValidation.slice(0, 10).forEach(({ file, severity }) => {
      console.log(`   [${severity.toUpperCase()}] ${file}`);
    });
    if (issues.missingValidation.length > 10) {
      console.log(`   ... and ${issues.missingValidation.length - 10} more`);
    }
    console.log('');
  } else {
    console.log('✅ Validation: All routes have input validation\n');
  }

  // SQL Injection Risks
  if (issues.sqlInjectionRisks.length > 0) {
    console.log(`🔴 SQL Injection Risks (${issues.sqlInjectionRisks.length}):`);
    issues.sqlInjectionRisks.forEach(({ file, severity }) => {
      console.log(`   [${severity.toUpperCase()}] ${file}`);
    });
    console.log('');
  } else {
    console.log('✅ SQL Injection: No risks detected\n');
  }

  // XSS Risks
  if (issues.xssRisks.length > 0) {
    console.log(`🔴 XSS Risks (${issues.xssRisks.length}):`);
    issues.xssRisks.forEach(({ file, severity }) => {
      console.log(`   [${severity.toUpperCase()}] ${file}`);
    });
    console.log('');
  } else {
    console.log('✅ XSS: No risks detected\n');
  }

  // Missing Error Handling
  if (issues.missingErrorHandling.length > 0) {
    console.log(`🟡 Missing Error Handling (${issues.missingErrorHandling.length}):`);
    issues.missingErrorHandling.slice(0, 10).forEach(({ file, severity }) => {
      console.log(`   [${severity.toUpperCase()}] ${file}`);
    });
    if (issues.missingErrorHandling.length > 10) {
      console.log(`   ... and ${issues.missingErrorHandling.length - 10} more`);
    }
    console.log('');
  } else {
    console.log('✅ Error Handling: All routes have error handling\n');
  }

  // Summary
  const totalIssues = 
    issues.missingAuth.length +
    issues.missingValidation.length +
    issues.sqlInjectionRisks.length +
    issues.xssRisks.length +
    issues.missingErrorHandling.length;

  console.log('════════════════════════════════════════════════════════════\n');
  console.log(`📊 Summary: ${totalIssues} total issues found`);
  console.log(`   🔴 High: ${issues.missingAuth.length + issues.sqlInjectionRisks.length + issues.xssRisks.length}`);
  console.log(`   🟡 Medium: ${issues.missingValidation.length + issues.missingErrorHandling.length}\n`);

  // Save report
  const report = {
    timestamp: new Date().toISOString(),
    totalFiles: files.length,
    issues,
    summary: {
      total: totalIssues,
      high: issues.missingAuth.length + issues.sqlInjectionRisks.length + issues.xssRisks.length,
      medium: issues.missingValidation.length + issues.missingErrorHandling.length,
    },
  };

  fs.writeFileSync(
    'docs/SECURITY_AUDIT_REPORT.json',
    JSON.stringify(report, null, 2)
  );

  console.log('✅ Report saved to docs/SECURITY_AUDIT_REPORT.json\n');

  return totalIssues;
}

runAudit()
  .then((totalIssues) => {
    process.exit(totalIssues > 0 ? 1 : 0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

