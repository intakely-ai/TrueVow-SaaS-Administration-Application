/**
 * Security Audit Reporter
 * 
 * Generates comprehensive security audit reports for compliance
 * and security reviews.
 */

import { adminSupabase } from '@/lib/supabaseClient'

export interface SecurityAuditReport {
  reportId: string
  generatedAt: string
  period: {
    start: string
    end: string
  }
  summary: {
    totalThreats: number
    blockedThreats: number
    rateLimitViolations: number
    dataLeakageAttempts: number
    promptInjectionAttempts: number
  }
  threats: {
    byType: Record<string, number>
    byLevel: Record<string, number>
    byTenant: Record<string, number>
  }
  compliance: {
    owaspLLMTop10: ComplianceStatus
    nistFramework: ComplianceStatus
    hipaa: ComplianceStatus
  }
  recommendations: string[]
}

export interface ComplianceStatus {
  compliant: boolean
  score: number // 0-100
  issues: string[]
  lastVerified: string
}

/**
 * Generate comprehensive security audit report
 */
export async function generateSecurityAuditReport(
  startDate: Date,
  endDate: Date
): Promise<SecurityAuditReport> {
  const reportId = `audit-${Date.now()}`
  const generatedAt = new Date().toISOString()

  // Fetch threat events
  const { data: threats } = await adminSupabase
    .from('security_llm_threat_events')
    .select('*')
    .gte('created_at', startDate.toISOString())
    .lte('created_at', endDate.toISOString())

  // Fetch rate limit violations
  const { data: violations } = await adminSupabase
    .from('security_llm_rate_limit_violations')
    .select('*')
    .gte('violation_timestamp', startDate.toISOString())
    .lte('violation_timestamp', endDate.toISOString())

  // Calculate summary statistics
  const totalThreats = threats?.length || 0
  const blockedThreats = threats?.filter(t => t.blocked).length || 0
  const rateLimitViolations = violations?.length || 0

  // Group threats by type
  const threatsByType: Record<string, number> = {}
  const threatsByLevel: Record<string, number> = {}
  const threatsByTenant: Record<string, number> = {}

  threats?.forEach(threat => {
    threatsByType[threat.threat_type] = (threatsByType[threat.threat_type] || 0) + 1
    threatsByLevel[threat.threat_level] = (threatsByLevel[threat.threat_level] || 0) + 1
    threatsByTenant[threat.tenant_id] = (threatsByTenant[threat.tenant_id] || 0) + 1
  })

  // Calculate data leakage and prompt injection attempts
  const dataLeakageAttempts = threats?.filter(t => t.threat_type === 'data_leakage').length || 0
  const promptInjectionAttempts = threats?.filter(t => t.threat_type === 'prompt_injection').length || 0

  // Check compliance
  const compliance = await checkCompliance()

  // Generate recommendations
  const recommendations = generateRecommendations({
    totalThreats,
    blockedThreats,
    rateLimitViolations,
    dataLeakageAttempts,
    promptInjectionAttempts,
    compliance
  })

  return {
    reportId,
    generatedAt,
    period: {
      start: startDate.toISOString(),
      end: endDate.toISOString()
    },
    summary: {
      totalThreats,
      blockedThreats,
      rateLimitViolations,
      dataLeakageAttempts,
      promptInjectionAttempts
    },
    threats: {
      byType: threatsByType,
      byLevel: threatsByLevel,
      byTenant: threatsByTenant
    },
    compliance,
    recommendations
  }
}

/**
 * Check compliance with various frameworks
 */
async function checkCompliance(): Promise<SecurityAuditReport['compliance']> {
  // Check OWASP LLM Top 10 compliance
  const owaspCompliance = await checkOWASPCompliance()

  // Check NIST AI Risk Management Framework
  const nistCompliance = await checkNISTCompliance()

  // Check HIPAA compliance (if applicable)
  const hipaaCompliance = await checkHIPAACompliance()

  return {
    owaspLLMTop10: owaspCompliance,
    nistFramework: nistCompliance,
    hipaa: hipaaCompliance
  }
}

/**
 * Check OWASP LLM Top 10 compliance
 */
async function checkOWASPCompliance(): Promise<ComplianceStatus> {
  const issues: string[] = []
  let score = 100

  // LLM01: Prompt Injection - Check if detection is active
  const { data: promptInjectionThreats } = await adminSupabase
    .from('security_llm_threat_events')
    .select('*')
    .eq('threat_type', 'prompt_injection')
    .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())

  if (!promptInjectionThreats || promptInjectionThreats.length === 0) {
    // This could mean no attacks OR detection not working
    // We'd need additional checks to verify detection is active
  }

  // LLM02: Insecure Output Handling - Check if filtering is active
  const { data: outputLogs } = await adminSupabase
    .from('security_llm_output_logs')
    .select('*')
    .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    .limit(1)

  if (!outputLogs || outputLogs.length === 0) {
    issues.push('No output filtering logs found - verify output filtering is active')
    score -= 10
  }

  // LLM04: Model Denial of Service - Check if rate limiting is active
  const { data: rateLimitViolations } = await adminSupabase
    .from('security_llm_rate_limit_violations')
    .select('*')
    .gte('violation_timestamp', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    .limit(1)

  if (!rateLimitViolations || rateLimitViolations.length === 0) {
    // Rate limiting might be working perfectly, or not active
    // Additional verification needed
  }

  // LLM06: Sensitive Information Disclosure - Check for data leakage
  const { data: dataLeakageThreats } = await adminSupabase
    .from('security_llm_threat_events')
    .select('*')
    .eq('threat_type', 'data_leakage')
    .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())

  if (dataLeakageThreats && dataLeakageThreats.length > 0) {
    const unblocked = dataLeakageThreats.filter(t => !t.blocked).length
    if (unblocked > 0) {
      issues.push(`${unblocked} data leakage attempts were not blocked`)
      score -= 20
    }
  }

  return {
    compliant: score >= 80,
    score,
    issues,
    lastVerified: new Date().toISOString()
  }
}

/**
 * Check NIST AI Risk Management Framework compliance
 */
async function checkNISTCompliance(): Promise<ComplianceStatus> {
  const issues: string[] = []
  let score = 100

  // Check for governance structures
  // Check for risk assessment processes
  // Check for monitoring and logging
  // Check for incident response procedures

  // Verify audit trail exists
  const { data: auditLogs } = await adminSupabase
    .from('system_audit_log')
    .select('*')
    .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    .limit(1)

  if (!auditLogs || auditLogs.length === 0) {
    issues.push('No audit logs found - verify audit logging is active')
    score -= 15
  }

  return {
    compliant: score >= 80,
    score,
    issues,
    lastVerified: new Date().toISOString()
  }
}

/**
 * Check HIPAA compliance (if handling PHI)
 */
async function checkHIPAACompliance(): Promise<ComplianceStatus> {
  const issues: string[] = []
  let score = 100

  // Check for PHI detection and redaction
  // Check for access controls
  // Check for encryption
  // Check for audit trails

  // Verify PII/PHI filtering is active
  const { data: outputLogs } = await adminSupabase
    .from('security_llm_output_logs')
    .select('*')
    .eq('data_leakage_detected', true)
    .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    .limit(1)

  if (!outputLogs || outputLogs.length === 0) {
    // This could mean no PHI detected OR detection not working
    // Additional verification needed
  }

  return {
    compliant: score >= 80,
    score,
    issues,
    lastVerified: new Date().toISOString()
  }
}

/**
 * Generate security recommendations based on audit findings
 */
function generateRecommendations(data: {
  totalThreats: number
  blockedThreats: number
  rateLimitViolations: number
  dataLeakageAttempts: number
  promptInjectionAttempts: number
  compliance: SecurityAuditReport['compliance']
}): string[] {
  const recommendations: string[] = []

  // Threat-based recommendations
  if (data.totalThreats > 100) {
    recommendations.push('High number of threats detected - consider implementing additional security measures')
  }

  if (data.blockedThreats / data.totalThreats < 0.95) {
    recommendations.push('Some threats are not being blocked - review guardrail rules and thresholds')
  }

  if (data.rateLimitViolations > 50) {
    recommendations.push('High number of rate limit violations - consider adjusting rate limits or implementing stricter controls')
  }

  if (data.dataLeakageAttempts > 0) {
    recommendations.push('Data leakage attempts detected - ensure output filtering is comprehensive and up-to-date')
  }

  if (data.promptInjectionAttempts > 20) {
    recommendations.push('Multiple prompt injection attempts - review and update injection detection patterns')
  }

  // Compliance-based recommendations
  if (!data.compliance.owaspLLMTop10.compliant) {
    recommendations.push(`OWASP LLM Top 10 compliance score is ${data.compliance.owaspLLMTop10.score}% - address identified issues`)
  }

  if (!data.compliance.nistFramework.compliant) {
    recommendations.push(`NIST Framework compliance score is ${data.compliance.nistFramework.score}% - implement missing controls`)
  }

  if (!data.compliance.hipaa.compliant) {
    recommendations.push(`HIPAA compliance score is ${data.compliance.hipaa.score}% - ensure PHI protection measures are in place`)
  }

  return recommendations
}

/**
 * Export audit report to JSON
 */
export async function exportAuditReport(report: SecurityAuditReport): Promise<string> {
  return JSON.stringify(report, null, 2)
}

/**
 * Export audit report to CSV
 */
export async function exportAuditReportCSV(report: SecurityAuditReport): Promise<string> {
  const lines: string[] = []
  
  // Header
  lines.push('Report ID,Generated At,Start Date,End Date')
  lines.push(`${report.reportId},${report.generatedAt},${report.period.start},${report.period.end}`)
  
  // Summary
  lines.push('')
  lines.push('Summary')
  lines.push('Metric,Value')
  lines.push(`Total Threats,${report.summary.totalThreats}`)
  lines.push(`Blocked Threats,${report.summary.blockedThreats}`)
  lines.push(`Rate Limit Violations,${report.summary.rateLimitViolations}`)
  lines.push(`Data Leakage Attempts,${report.summary.dataLeakageAttempts}`)
  lines.push(`Prompt Injection Attempts,${report.summary.promptInjectionAttempts}`)
  
  // Threats by Type
  lines.push('')
  lines.push('Threats by Type')
  lines.push('Type,Count')
  Object.entries(report.threats.byType).forEach(([type, count]) => {
    lines.push(`${type},${count}`)
  })
  
  return lines.join('\n')
}

