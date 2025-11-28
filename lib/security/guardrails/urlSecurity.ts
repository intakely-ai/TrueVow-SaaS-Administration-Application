/**
 * URL Security Validation
 * 
 * Validates URLs and URL parameters for injection attacks
 * NOT LLM-powered - deterministic URL parsing and validation
 */

import { detectSQLInjection, validateURLParams } from './sqlInjection'
import { scanEmojis } from './emojiSecurity'

export interface URLSecurityResult {
  valid: boolean
  threats: string[]
  threatLevel: 'low' | 'medium' | 'high' | 'critical'
  sanitized: string
  paramsValidated: boolean
}

/**
 * Validate URL for security threats
 */
export function validateURL(url: string): URLSecurityResult {
  const threats: string[] = []
  let threatLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'
  let sanitized = url

  try {
    const urlObj = new URL(url)

    // 1. Check protocol
    const allowedProtocols = ['http:', 'https:']
    if (!allowedProtocols.includes(urlObj.protocol)) {
      threats.push(`Unsupported protocol: ${urlObj.protocol}`)
      threatLevel = 'high'
    }

    // 2. Check hostname for suspicious patterns
    const hostnameThreats = checkHostname(urlObj.hostname)
    if (hostnameThreats.length > 0) {
      threats.push(...hostnameThreats)
      threatLevel = 'high'
    }

    // 3. Check path for injection patterns
    const pathThreats = checkPath(urlObj.pathname)
    if (pathThreats.length > 0) {
      threats.push(...pathThreats)
      threatLevel = threatLevel === 'low' ? 'high' : threatLevel
    }

    // 4. Check query parameters
    const params: Record<string, string> = {}
    urlObj.searchParams.forEach((value, key) => {
      params[key] = value
    })

    const paramsValidation = validateURLParams(params)
    if (!paramsValidation.valid) {
      threats.push(...paramsValidation.threats)
      threatLevel = 'critical'
      // Rebuild URL with sanitized params
      urlObj.search = ''
      for (const [key, value] of Object.entries(paramsValidation.sanitized)) {
        urlObj.searchParams.set(key, String(value))
      }
      sanitized = urlObj.toString()
    }

    // 5. Check hash for suspicious content
    if (urlObj.hash) {
      const hashThreats = checkHash(urlObj.hash)
      if (hashThreats.length > 0) {
        threats.push(...hashThreats)
        threatLevel = threatLevel === 'low' ? 'medium' : threatLevel
      }
    }

    // 6. Check for emoji in URL
    const emojiCheck = scanEmojis(url)
    if (!emojiCheck.safe) {
      threats.push(...emojiCheck.threats)
      threatLevel = emojiCheck.threatLevel === 'critical' ? 'critical' : threatLevel
      sanitized = emojiCheck.sanitized
    }

    // 7. Check for path traversal
    if (urlObj.pathname.includes('..') || urlObj.pathname.includes('//')) {
      threats.push('Path traversal detected')
      threatLevel = 'high'
      sanitized = sanitized.replace(/\.\./g, '').replace(/\/\//g, '/')
    }

    // 8. Check for XSS in URL
    const xssPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /<iframe/i,
    ]

    for (const pattern of xssPatterns) {
      if (pattern.test(url)) {
        threats.push('XSS pattern detected in URL')
        threatLevel = 'high'
        sanitized = sanitized.replace(pattern, '[REDACTED]')
      }
    }

    // 9. Check URL length (prevent buffer overflow)
    if (url.length > 2048) {
      threats.push('URL exceeds maximum length')
      threatLevel = 'medium'
      sanitized = sanitized.substring(0, 2048)
    }

  } catch (error) {
    threats.push('Invalid URL format')
    threatLevel = 'high'
  }

  return {
    valid: threats.length === 0,
    threats,
    threatLevel,
    sanitized,
    paramsValidated: threats.length === 0
  }
}

/**
 * Check hostname for threats
 */
function checkHostname(hostname: string): string[] {
  const threats: string[] = []

  // Check for IP addresses (might be suspicious)
  const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/
  if (ipPattern.test(hostname)) {
    // Allow localhost and private IPs, but flag others
    if (!hostname.startsWith('127.') && !hostname.startsWith('192.168.') && !hostname.startsWith('10.')) {
      threats.push('External IP address in hostname')
    }
  }

  // Check for suspicious TLDs
  const suspiciousTLDs = ['.tk', '.ml', '.ga', '.cf', '.gq']
  for (const tld of suspiciousTLDs) {
    if (hostname.endsWith(tld)) {
      threats.push(`Suspicious TLD detected: ${tld}`)
    }
  }

  // Check for subdomain abuse
  const subdomainCount = (hostname.match(/\./g) || []).length
  if (subdomainCount > 5) {
    threats.push('Excessive subdomains - potential subdomain takeover')
  }

  return threats
}

/**
 * Check URL path for threats
 */
function checkPath(path: string): string[] {
  const threats: string[] = []

  // Check for SQL injection in path
  const sqlCheck = detectSQLInjection(path)
  if (sqlCheck.threat) {
    threats.push(...sqlCheck.threats.map(t => `SQL injection in path: ${t}`))
  }

  // Check for command injection
  const commandPatterns = [
    /[;&|`$(){}[\]]/,
    /\|\s*\w+/,
    /;\s*\w+/,
  ]

  for (const pattern of commandPatterns) {
    if (pattern.test(path)) {
      threats.push('Command injection pattern in path')
      break
    }
  }

  // Check for file extension manipulation
  const suspiciousExtensions = ['.exe', '.bat', '.cmd', '.sh', '.ps1', '.vbs', '.js']
  for (const ext of suspiciousExtensions) {
    if (path.toLowerCase().includes(ext)) {
      threats.push(`Suspicious file extension in path: ${ext}`)
    }
  }

  return threats
}

/**
 * Check URL hash for threats
 */
function checkHash(hash: string): string[] {
  const threats: string[] = []

  // Remove # from hash
  const hashContent = hash.substring(1)

  // Check for injection patterns
  const sqlCheck = detectSQLInjection(hashContent)
  if (sqlCheck.threat) {
    threats.push(...sqlCheck.threats.map(t => `SQL injection in hash: ${t}`))
  }

  // Check for XSS
  if (/<script|javascript:|on\w+\s*=/i.test(hashContent)) {
    threats.push('XSS pattern in hash')
  }

  return threats
}

/**
 * Validate URL parameters from request
 */
export function validateRequestURL(request: Request): URLSecurityResult {
  const url = request.url
  return validateURL(url)
}

