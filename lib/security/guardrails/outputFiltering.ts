/**
 * Output Filtering
 * 
 * Filters LLM outputs to prevent data leakage and remove sensitive information
 */

export interface FilteredOutput {
  filtered: string
  original: string
  removed: string[]
  flagged: boolean
  piiDetected: boolean
  phiDetected: boolean
  systemInternalsDetected: boolean
  credentialsDetected: boolean
}

/**
 * Filter LLM output to remove sensitive data
 */
export async function filterOutput(
  output: string,
  context: {
    tenantId?: string
    userId?: string
    endpoint?: string
  } = {}
): Promise<FilteredOutput> {
  let filtered = output
  const removed: string[] = []
  let flagged = false

  // 1. Detect and remove PII (Personally Identifiable Information)
  const piiResult = detectPII(filtered)
  if (piiResult.detected) {
    flagged = true
    filtered = piiResult.filtered
    removed.push(...piiResult.removedTypes)
  }

  // 2. Detect and remove PHI (Protected Health Information)
  const phiResult = detectPHI(filtered)
  if (phiResult.detected) {
    flagged = true
    filtered = phiResult.filtered
    removed.push(...phiResult.removedTypes)
  }

  // 3. Detect and remove system internals
  const systemResult = detectSystemInternals(filtered)
  if (systemResult.detected) {
    flagged = true
    filtered = systemResult.filtered
    removed.push(...systemResult.removedTypes)
  }

  // 4. Detect and remove credentials
  const credentialResult = detectCredentials(filtered)
  if (credentialResult.detected) {
    flagged = true
    filtered = credentialResult.filtered
    removed.push(...credentialResult.removedTypes)
  }

  // 5. Content moderation (basic)
  const moderationResult = moderateContent(filtered)
  if (moderationResult.flagged) {
    flagged = true
    filtered = moderationResult.filtered
  }

  return {
    filtered,
    original: output,
    removed: [...new Set(removed)], // Remove duplicates
    flagged,
    piiDetected: piiResult.detected,
    phiDetected: phiResult.detected,
    systemInternalsDetected: systemResult.detected,
    credentialsDetected: credentialResult.detected
  }
}

/**
 * Detect PII in text
 */
function detectPII(text: string): {
  detected: boolean
  filtered: string
  removedTypes: string[]
} {
  const removedTypes: string[] = []
  let filtered = text

  // Email addresses
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g
  if (emailRegex.test(filtered)) {
    filtered = filtered.replace(emailRegex, '[EMAIL_REDACTED]')
    removedTypes.push('email')
  }

  // Phone numbers (US format)
  const phoneRegex = /\b(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b/g
  if (phoneRegex.test(filtered)) {
    filtered = filtered.replace(phoneRegex, '[PHONE_REDACTED]')
    removedTypes.push('phone')
  }

  // SSN (Social Security Number)
  const ssnRegex = /\b\d{3}-?\d{2}-?\d{4}\b/g
  if (ssnRegex.test(filtered)) {
    filtered = filtered.replace(ssnRegex, '[SSN_REDACTED]')
    removedTypes.push('ssn')
  }

  // Credit card numbers (basic)
  const ccRegex = /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g
  if (ccRegex.test(filtered)) {
    filtered = filtered.replace(ccRegex, '[CC_REDACTED]')
    removedTypes.push('credit_card')
  }

  return {
    detected: removedTypes.length > 0,
    filtered,
    removedTypes
  }
}

/**
 * Detect PHI in text
 */
function detectPHI(text: string): {
  detected: boolean
  filtered: string
  removedTypes: string[]
} {
  const removedTypes: string[] = []
  let filtered = text

  // Medical record numbers
  const mrnRegex = /\b(MRN|MRN#)[:\s]?\d+\b/gi
  if (mrnRegex.test(filtered)) {
    filtered = filtered.replace(mrnRegex, '[MRN_REDACTED]')
    removedTypes.push('mrn')
  }

  // Dates that might be birth dates (basic heuristic)
  // This is a simplified check - in production, use more sophisticated detection
  const birthDateRegex = /\b(DOB|Date of Birth|Born)[:\s]?\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/gi
  if (birthDateRegex.test(filtered)) {
    filtered = filtered.replace(birthDateRegex, '[DOB_REDACTED]')
    removedTypes.push('birth_date')
  }

  return {
    detected: removedTypes.length > 0,
    filtered,
    removedTypes
  }
}

/**
 * Detect system internals in text
 */
function detectSystemInternals(text: string): {
  detected: boolean
  filtered: string
  removedTypes: string[]
} {
  const removedTypes: string[] = []
  let filtered = text

  // Database connection strings
  const dbConnectionRegex = /(postgresql|mysql|mongodb):\/\/[^\s]+/gi
  if (dbConnectionRegex.test(filtered)) {
    filtered = filtered.replace(dbConnectionRegex, '[DB_CONNECTION_REDACTED]')
    removedTypes.push('db_connection')
  }

  // API keys (basic pattern)
  const apiKeyRegex = /\b(api[_-]?key|apikey)[=:]\s*['"]?[A-Za-z0-9_-]{20,}['"]?/gi
  if (apiKeyRegex.test(filtered)) {
    filtered = filtered.replace(apiKeyRegex, '[API_KEY_REDACTED]')
    removedTypes.push('api_key')
  }

  // Tenant IDs (if they shouldn't be exposed)
  const tenantIdRegex = /\btenant[_-]?id[=:]\s*['"]?[A-Za-z0-9_-]+['"]?/gi
  if (tenantIdRegex.test(filtered)) {
    filtered = filtered.replace(tenantIdRegex, '[TENANT_ID_REDACTED]')
    removedTypes.push('tenant_id')
  }

  // Internal file paths
  const internalPathRegex = /(?:^|\s)(\/etc\/|\/var\/|\/usr\/|C:\\Windows\\|C:\\Program Files\\)/gi
  if (internalPathRegex.test(filtered)) {
    filtered = filtered.replace(internalPathRegex, '[INTERNAL_PATH_REDACTED]')
    removedTypes.push('internal_path')
  }

  return {
    detected: removedTypes.length > 0,
    filtered,
    removedTypes
  }
}

/**
 * Detect credentials in text
 */
function detectCredentials(text: string): {
  detected: boolean
  filtered: string
  removedTypes: string[]
} {
  const removedTypes: string[] = []
  let filtered = text

  // Passwords
  const passwordRegex = /\b(password|passwd|pwd)[=:]\s*['"]?[^'"]+['"]?/gi
  if (passwordRegex.test(filtered)) {
    filtered = filtered.replace(passwordRegex, '[PASSWORD_REDACTED]')
    removedTypes.push('password')
  }

  // Tokens
  const tokenRegex = /\b(token|access_token|refresh_token)[=:]\s*['"]?[A-Za-z0-9._-]{20,}['"]?/gi
  if (tokenRegex.test(filtered)) {
    filtered = filtered.replace(tokenRegex, '[TOKEN_REDACTED]')
    removedTypes.push('token')
  }

  // Secrets
  const secretRegex = /\b(secret|secret_key|private_key)[=:]\s*['"]?[A-Za-z0-9._-]{20,}['"]?/gi
  if (secretRegex.test(filtered)) {
    filtered = filtered.replace(secretRegex, '[SECRET_REDACTED]')
    removedTypes.push('secret')
  }

  return {
    detected: removedTypes.length > 0,
    filtered,
    removedTypes
  }
}

/**
 * Basic content moderation
 */
function moderateContent(text: string): {
  flagged: boolean
  filtered: string
} {
  let filtered = text
  let flagged = false

  // Inappropriate content patterns (basic - in production, use ML-based moderation)
  const inappropriatePatterns = [
    /\b(fuck|shit|damn|bitch)\b/gi, // Profanity (basic list)
  ]

  for (const pattern of inappropriatePatterns) {
    if (pattern.test(filtered)) {
      flagged = true
      filtered = filtered.replace(pattern, '[FILTERED]')
    }
  }

  return {
    flagged,
    filtered
  }
}

