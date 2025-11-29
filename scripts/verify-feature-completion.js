const fs = require('fs');
const path = require('path');

// Features to verify
const featuresToVerify = [
  {
    name: 'Phase 3 Marketing Automation',
    completionDocs: [
      'docs/PHASE3A_CORE_AUTOMATION_COMPLETE.md',
      'docs/PHASE3B_CHANNEL_AUTOMATION_COMPLETE.md',
      'docs/PHASE3C_GTM_OUTREACH_COMPLETE.md',
    ],
    codeFiles: [
      'lib/marketing/automation/leadScoring.ts',
      'lib/marketing/automation/autoAssignment.ts',
      'lib/marketing/automation/welcomeSequences.ts',
      'lib/marketing/channels/emailAutomation.ts',
      'lib/marketing/channels/smsAutomation.ts',
      'lib/marketing/channels/whatsappAutomation.ts',
      'lib/marketing/gtm/strategyExecution.ts',
      'lib/marketing/outreach/sequenceAutomation.ts',
    ],
    apiFiles: [
      'app/api/v1/marketing/lead-processing/route.ts',
      'app/api/v1/marketing/campaigns/[campaign_id]/execute/route.ts',
      'app/api/v1/marketing/gtm/strategies/[strategy_id]/execute/route.ts',
      'app/api/v1/marketing/outreach/sequences/[sequence_id]/start/route.ts',
    ],
  },
  {
    name: 'LLM Guardrails Phase 2',
    completionDocs: [
      'docs/LLM_GUARDRAILS_PHASE2_COMPLETE.md',
    ],
    codeFiles: [
      'lib/security/guardrails/rateLimiting.ts',
      'lib/security/monitoring/threatDetection.ts',
      'lib/security/monitoring/alerting.ts',
    ],
    apiFiles: [
      'app/api/v1/security/threats/route.ts',
      'app/api/v1/security/rate-limit-violations/route.ts',
      'app/api/v1/security/stats/route.ts',
    ],
  },
  {
    name: 'LLM Guardrails Phase 3',
    completionDocs: [
      'docs/LLM_GUARDRAILS_PHASE3_COMPLETE.md',
    ],
    codeFiles: [
      'lib/security/testing/auditReporter.ts',
      'lib/security/testing/complianceChecker.ts',
    ],
    apiFiles: [
      'app/api/v1/security/audit/report/route.ts',
      'app/api/v1/security/compliance/check/route.ts',
    ],
    testFiles: [
      'tests/security/penetration/promptInjection.test.ts',
      'tests/security/penetration/dataLeakage.test.ts',
      'tests/security/penetration/rateLimiting.test.ts',
      'tests/security/penetration/contextIsolation.test.ts',
      'tests/security/compliance/owaspLLMTop10.test.ts',
    ],
  },
];

function checkFileExists(filePath) {
  return fs.existsSync(filePath);
}

function verifyFeature(feature) {
  const results = {
    name: feature.name,
    completionDocs: [],
    codeFiles: [],
    apiFiles: [],
    testFiles: [],
    status: 'unknown',
  };

  // Check completion docs
  for (const doc of feature.completionDocs) {
    const exists = checkFileExists(doc);
    results.completionDocs.push({ file: doc, exists });
  }

  // Check code files
  for (const file of feature.codeFiles || []) {
    const exists = checkFileExists(file);
    results.codeFiles.push({ file, exists });
  }

  // Check API files
  for (const file of feature.apiFiles || []) {
    const exists = checkFileExists(file);
    results.apiFiles.push({ file, exists });
  }

  // Check test files
  for (const file of feature.testFiles || []) {
    const exists = checkFileExists(file);
    results.testFiles.push({ file, exists });
  }

  // Determine status
  const allDocsExist = results.completionDocs.every(d => d.exists);
  const allCodeExist = results.codeFiles.every(f => f.exists);
  const allApiExist = results.apiFiles.every(f => f.exists);

  if (allDocsExist && allCodeExist && allApiExist) {
    results.status = 'complete';
  } else if (allDocsExist && (allCodeExist || allApiExist)) {
    results.status = 'partial';
  } else {
    results.status = 'incomplete';
  }

  return results;
}

console.log('🔍 Verifying Feature Completion Status...\n');

const verificationResults = [];

for (const feature of featuresToVerify) {
  const result = verifyFeature(feature);
  verificationResults.push(result);

  console.log(`\n📋 ${result.name}:`);
  console.log(`   Status: ${result.status.toUpperCase()}`);
  
  console.log(`\n   Completion Docs:`);
  result.completionDocs.forEach(doc => {
    console.log(`     ${doc.exists ? '✅' : '❌'} ${doc.file}`);
  });

  console.log(`\n   Code Files:`);
  result.codeFiles.forEach(file => {
    console.log(`     ${file.exists ? '✅' : '❌'} ${file.file}`);
  });

  console.log(`\n   API Files:`);
  result.apiFiles.forEach(file => {
    console.log(`     ${file.exists ? '✅' : '❌'} ${file.file}`);
  });

  if (result.testFiles.length > 0) {
    console.log(`\n   Test Files:`);
    result.testFiles.forEach(file => {
      console.log(`     ${file.exists ? '✅' : '❌'} ${file.file}`);
    });
  }
}

// Summary
console.log('\n\n📊 Summary:');
console.log('════════════════════════════════════════════════════════════');

for (const result of verificationResults) {
  const statusIcon = result.status === 'complete' ? '✅' : result.status === 'partial' ? '⚠️' : '❌';
  console.log(`${statusIcon} ${result.name}: ${result.status.toUpperCase()}`);
}

// Save report
const report = {
  verifiedAt: new Date().toISOString(),
  results: verificationResults,
};

fs.writeFileSync(
  'docs/FEATURE_COMPLETION_VERIFICATION.json',
  JSON.stringify(report, null, 2)
);

console.log('\n✅ Report saved to docs/FEATURE_COMPLETION_VERIFICATION.json');

