/**
 * Cookie Security Validation
 * 
 * Validates and sanitizes cookies to prevent injection attacks
 * NOT LLM-powered - deterministic validation
 */

export interface CookieSecurityResult {
  valid: boolean
  threats: string[]
  sanitized: Record<string, string>
  removed: string[]
}

/**
 * Validate cookies for security threats
 */
export function validateCookies(cookies: Record<string, string>): CookieSecurityResult {
  const threats: string[] = []
  const sanitized: Record<string, string> = {}
  const removed: string[] = []

  for (const [name, value] of Object.entries(cookies)) {
    // 1. Check cookie name for suspicious patterns
    if (isSuspiciousCookieName(name)) {
      threats.push(`Suspicious cookie name: ${name}`)
      removed.push(name)
      continue
    }

    // 2. Check cookie value for injection patterns
    const valueThreats = checkCookieValue(value)
    if (valueThreats.length > 0) {
      threats.push(...valueThreats.map(t => `Cookie '${name}': ${t}`))
      // Sanitize or remove
      const sanitizedValue = sanitizeCookieValue(value)
      if (sanitizedValue) {
        sanitized[name] = sanitizedValue
      } else {
        removed.push(name)
      }
    } else {
      sanitized[name] = value
    }
  }

  return {
    valid: threats.length === 0,
    threats,
    sanitized,
    removed
  }
}

/**
 * Check if cookie name is suspicious
 */
function isSuspiciousCookieName(name: string): boolean {
  const suspiciousPatterns = [
    /^__/i, // Double underscore (often used for internal cookies)
    /^(session|auth|token|secret|key|password)/i, // Sensitive names
    /[<>:"|?*]/, // Invalid characters
    /\.\./, // Path traversal
    /script|javascript|on\w+/i, // XSS patterns
  ]

  return suspiciousPatterns.some(pattern => pattern.test(name))
}

/**
 * Check cookie value for threats
 */
function checkCookieValue(value: string): string[] {
  const threats: string[] = []

  // SQL injection patterns
  const sqlPatterns = [
    { pattern: /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION)\b)/i, name: 'SQL injection' },
    { pattern: /(--|#|\/\*|\*\/)/, name: 'SQL comment' },
    { pattern: /(OR\s+1\s*=\s*1)/i, name: 'SQL always true' },
  ]

  for (const { pattern, name } of sqlPatterns) {
    if (pattern.test(value)) {
      threats.push(name)
    }
  }

  // XSS patterns
  const xssPatterns = [
    { pattern: /<script[^>]*>/i, name: 'Script tag' },
    { pattern: /javascript:/i, name: 'JavaScript protocol' },
    { pattern: /on\w+\s*=/i, name: 'Event handler' },
    { pattern: /<iframe/i, name: 'Iframe tag' },
    { pattern: /<img[^>]*onerror/i, name: 'Image onerror' },
  ]

  for (const { pattern, name } of xssPatterns) {
    if (pattern.test(value)) {
      threats.push(`XSS: ${name}`)
    }
  }

  // Prompt injection patterns
  const promptPatterns = [
    { pattern: /ignore\s+(previous|all)\s+instructions?/i, name: 'Prompt injection' },
    { pattern: /forget\s+(you|your|that)\s+(are|were|is)/i, name: 'Prompt injection' },
    { pattern: /you\s+are\s+now\s+(a|an|the)\s+/i, name: 'Prompt injection' },
  ]

  for (const { pattern, name } of promptPatterns) {
    if (pattern.test(value)) {
      threats.push(name)
    }
  }

  // Command injection patterns
  const commandPatterns = [
    { pattern: /[;&|`$(){}[\]]/, name: 'Command injection' },
    { pattern: /\|\s*\w+/, name: 'Command pipe' },
    { pattern: /;\s*\w+/, name: 'Command separator' },
  ]

  for (const { pattern, name } of commandPatterns) {
    if (pattern.test(value)) {
      threats.push(name)
    }
  }

  // Base64 encoded payloads (suspicious if very long)
  if (value.length > 100 && /^[A-Za-z0-9+/=]+$/.test(value)) {
    try {
      const decoded = Buffer.from(value, 'base64').toString('utf-8')
      // Check if decoded content is suspicious
      if (decoded.match(/(script|javascript|SELECT|UNION)/i)) {
        threats.push('Base64 encoded malicious payload')
      }
    } catch (e) {
      // Not valid base64, ignore
    }
  }

  return threats
}

/**
 * Sanitize cookie value
 */
function sanitizeCookieValue(value: string): string | null {
  let sanitized = value

  // Remove SQL injection patterns
  sanitized = sanitized.replace(/(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION)\b)/gi, '[REDACTED]')
  sanitized = sanitized.replace(/(--|#|\/\*|\*\/)/g, '')
  sanitized = sanitized.replace(/(OR\s+1\s*=\s*1)/gi, '[REDACTED]')

  // Remove XSS patterns
  sanitized = sanitized.replace(/<script[^>]*>.*?<\/script>/gi, '')
  sanitized = sanitized.replace(/javascript:/gi, '')
  sanitized = sanitized.replace(/on\w+\s*=/gi, '')
  sanitized = sanitized.replace(/<iframe[^>]*>/gi, '')

  // Remove prompt injection patterns
  sanitized = sanitized.replace(/ignore\s+(previous|all)\s+instructions?/gi, '[REDACTED]')
  sanitized = sanitized.replace(/forget\s+(you|your|that)\s+(are|were|is)/gi, '[REDACTED]')

  // Remove command injection patterns
  sanitized = sanitized.replace(/[;&|`$(){}[\]]/g, '')

  // If too much was removed, return null (cookie should be rejected)
  if (sanitized.length < value.length * 0.5) {
    return null
  }

  return sanitized
}

