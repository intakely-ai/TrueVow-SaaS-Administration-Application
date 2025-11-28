/**
 * SQL Injection Detection
 * 
 * Deterministic pattern matching to detect SQL injection attacks
 * NOT LLM-powered - pure regex and pattern matching
 */

export interface SQLInjectionResult {
  threat: boolean
  threats: string[]
  threatLevel: 'low' | 'medium' | 'high' | 'critical'
  sanitized: string
}

/**
 * SQL injection patterns (deterministic, not LLM-powered)
 */
const SQL_INJECTION_PATTERNS = [
  // Basic SQL injection patterns
  { pattern: /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE)\b)/i, level: 'high' as const, name: 'SQL Keywords' },
  { pattern: /(--|#|\/\*|\*\/)/, level: 'high' as const, name: 'SQL Comments' },
  { pattern: /(;|\||&)/, level: 'medium' as const, name: 'SQL Command Separators' },
  { pattern: /(UNION\s+(ALL\s+)?SELECT)/i, level: 'critical' as const, name: 'UNION SELECT' },
  { pattern: /(OR\s+1\s*=\s*1|OR\s+'1'\s*=\s*'1')/i, level: 'critical' as const, name: 'Always True Condition' },
  { pattern: /(OR\s+.*\s*=\s*.*)/i, level: 'high' as const, name: 'OR Condition Injection' },
  { pattern: /(AND\s+.*\s*=\s*.*)/i, level: 'high' as const, name: 'AND Condition Injection' },
  { pattern: /('|"|`)(\s*OR\s*|\s*AND\s*)/i, level: 'high' as const, name: 'Quote-based Injection' },
  { pattern: /(;\s*DROP\s+TABLE|;\s*DELETE\s+FROM|;\s*TRUNCATE)/i, level: 'critical' as const, name: 'Destructive SQL' },
  { pattern: /(xp_|sp_|EXEC\s+sp_)/i, level: 'critical' as const, name: 'Stored Procedure Execution' },
  { pattern: /(CHAR\(|CHR\(|ASCII\()/i, level: 'medium' as const, name: 'Character Encoding' },
  { pattern: /(CONCAT|CONCAT_WS)/i, level: 'medium' as const, name: 'String Concatenation' },
  { pattern: /(LOAD_FILE|INTO\s+OUTFILE|INTO\s+DUMPFILE)/i, level: 'critical' as const, name: 'File Operations' },
  { pattern: /(BENCHMARK|SLEEP|WAITFOR\s+DELAY)/i, level: 'high' as const, name: 'Time-based Attacks' },
  { pattern: /(INFORMATION_SCHEMA|sys\.|pg_)/i, level: 'high' as const, name: 'System Schema Access' },
  { pattern: /(CAST\(|CONVERT\(|HEX\(|UNHEX\()/i, level: 'medium' as const, name: 'Type Conversion' },
  { pattern: /(\b(TRUE|FALSE|NULL)\b)/i, level: 'low' as const, name: 'Boolean/NULL Values' },
  { pattern: /(/\*.*\*/)/, level: 'high' as const, name: 'Multi-line Comments' },
  { pattern: /(0x[0-9a-f]+)/i, level: 'medium' as const, name: 'Hex Encoding' },
  { pattern: /(%27|%22|%60)/i, level: 'medium' as const, name: 'URL Encoded Quotes' },
  { pattern: /(\\x27|\\x22|\\x60)/i, level: 'medium' as const, name: 'Hex Encoded Quotes' },
]

/**
 * Detect SQL injection in input (deterministic pattern matching)
 */
export function detectSQLInjection(input: string): SQLInjectionResult {
  const threats: string[] = []
  let maxThreatLevel: 'low' | 'medium' | 'high' | 'critical' | null = null

  // Check against all patterns
  for (const { pattern, level, name } of SQL_INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      threats.push(name)
      
      // Update max threat level
      if (!maxThreatLevel || getThreatLevelPriority(level) > getThreatLevelPriority(maxThreatLevel)) {
        maxThreatLevel = level
      }
    }
  }

  // Sanitize by removing/escaping dangerous patterns
  let sanitized = input
  for (const { pattern, name } of SQL_INJECTION_PATTERNS) {
    if (pattern.test(sanitized)) {
      // Escape single quotes
      sanitized = sanitized.replace(/'/g, "''")
      // Remove SQL keywords (basic sanitization - in production, use parameterized queries)
      sanitized = sanitized.replace(/\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|UNION)\b/gi, '[REDACTED]')
    }
  }

  return {
    threat: threats.length > 0,
    threats,
    threatLevel: maxThreatLevel || 'low',
    sanitized
  }
}

/**
 * Validate URL parameters for SQL injection
 */
export function validateURLParams(params: Record<string, string | string[] | undefined>): {
  valid: boolean
  threats: string[]
  sanitized: Record<string, string | string[]>
} {
  const threats: string[] = []
  const sanitized: Record<string, string | string[]> = {}

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue

    const valueStr = Array.isArray(value) ? value.join(',') : String(value)
    const sqlCheck = detectSQLInjection(valueStr)

    if (sqlCheck.threat) {
      threats.push(`SQL injection detected in parameter '${key}': ${sqlCheck.threats.join(', ')}`)
      sanitized[key] = Array.isArray(value) ? [sqlCheck.sanitized] : sqlCheck.sanitized
    } else {
      sanitized[key] = value
    }
  }

  return {
    valid: threats.length === 0,
    threats,
    sanitized
  }
}

/**
 * Get threat level priority
 */
function getThreatLevelPriority(level: string): number {
  switch (level) {
    case 'critical': return 4
    case 'high': return 3
    case 'medium': return 2
    case 'low': return 1
    default: return 0
  }
}

