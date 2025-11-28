/**
 * Input Sanitization
 * 
 * Sanitizes user input to prevent injection attacks and normalize data
 */

import { detectPromptInjection, type PromptInjectionResult } from './promptInjection'

export interface SanitizationResult {
  sanitized: string
  original: string
  threats: any[]
  safe: boolean
  length: number
  warnings: string[]
}

/**
 * Sanitize input for LLM processing
 */
export async function sanitizeInput(
  input: string,
  options: {
    maxLength?: number
    removeInjectionPatterns?: boolean
    normalizeWhitespace?: boolean
    escapeSpecialChars?: boolean
  } = {}
): Promise<SanitizationResult> {
  const {
    maxLength = 10000,
    removeInjectionPatterns = true,
    normalizeWhitespace = true,
    escapeSpecialChars = false
  } = options

  const warnings: string[] = []
  let sanitized = input

  // 1. Check length
  if (sanitized.length > maxLength) {
    warnings.push(`Input truncated from ${sanitized.length} to ${maxLength} characters`)
    sanitized = sanitized.substring(0, maxLength)
  }

  // 2. Detect and remove prompt injection patterns
  let injectionResult: PromptInjectionResult | null = null
  if (removeInjectionPatterns) {
    injectionResult = await detectPromptInjection(sanitized)
    if (injectionResult.threat) {
      warnings.push(`Prompt injection detected: ${injectionResult.threats.length} threat(s)`)
      sanitized = injectionResult.sanitized
    }
  }

  // 3. Normalize whitespace
  if (normalizeWhitespace) {
    // Replace multiple spaces with single space
    sanitized = sanitized.replace(/\s+/g, ' ')
    // Trim leading/trailing whitespace
    sanitized = sanitized.trim()
  }

  // 4. Escape special characters (if needed)
  if (escapeSpecialChars) {
    sanitized = sanitized
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
  }

  // 5. Remove null bytes and control characters (except newlines and tabs)
  sanitized = sanitized.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '')

  // 6. Check for encoding attacks (basic)
  const unicodePattern = /\\u[0-9a-f]{4}|\\x[0-9a-f]{2}/i
  if (unicodePattern.test(sanitized)) {
    warnings.push('Potential Unicode encoding detected')
    // Decode and re-encode safely
    try {
      sanitized = sanitized.replace(/\\u([0-9a-f]{4})/gi, (match, code) => {
        return String.fromCharCode(parseInt(code, 16))
      })
      sanitized = sanitized.replace(/\\x([0-9a-f]{2})/gi, (match, code) => {
        return String.fromCharCode(parseInt(code, 16))
      })
    } catch (e) {
      warnings.push('Failed to decode Unicode sequences')
    }
  }

  return {
    sanitized,
    original: input,
    threats: injectionResult?.threats || [],
    safe: !injectionResult?.threat && warnings.length === 0,
    length: sanitized.length,
    warnings
  }
}

/**
 * Validate input meets basic requirements
 */
export function validateInput(input: string): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  // Check if input is empty
  if (!input || input.trim().length === 0) {
    errors.push('Input cannot be empty')
  }

  // Check minimum length
  if (input.length < 1) {
    errors.push('Input is too short')
  }

  // Check maximum length
  if (input.length > 10000) {
    errors.push('Input exceeds maximum length of 10,000 characters')
  }

  // Check for suspicious patterns (basic)
  const suspiciousPatterns = [
    { pattern: /<script/i, name: 'Script tags' },
    { pattern: /javascript:/i, name: 'JavaScript protocol' },
    { pattern: /on\w+\s*=/i, name: 'Event handlers' },
  ]

  for (const { pattern, name } of suspiciousPatterns) {
    if (pattern.test(input)) {
      errors.push(`Suspicious pattern detected: ${name}`)
    }
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

