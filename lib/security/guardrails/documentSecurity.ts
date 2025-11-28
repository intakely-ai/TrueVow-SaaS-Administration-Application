/**
 * Document Security Scanner
 * 
 * Scans uploaded documents for hidden instructions, malicious content
 * NOT LLM-powered - deterministic file analysis
 */

export interface DocumentSecurityResult {
  safe: boolean
  threats: string[]
  threatLevel: 'low' | 'medium' | 'high' | 'critical'
  warnings: string[]
  metadata: {
    hasHiddenText: boolean
    hasMetadata: boolean
    hasMacros: boolean
    fileType: string
    size: number
  }
}

/**
 * Scan document for security threats (deterministic analysis)
 */
export async function scanDocument(
  file: File | Buffer,
  filename?: string
): Promise<DocumentSecurityResult> {
  const threats: string[] = []
  const warnings: string[] = []
  let threatLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'

  const metadata = {
    hasHiddenText: false,
    hasMetadata: false,
    hasMacros: false,
    fileType: filename?.split('.').pop()?.toLowerCase() || 'unknown',
    size: file instanceof File ? file.size : file.length
  }

  // 1. Check file type
  const allowedTypes = ['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt']
  if (!allowedTypes.includes(metadata.fileType)) {
    threats.push(`Unsupported file type: ${metadata.fileType}`)
    threatLevel = 'high'
  }

  // 2. Check file size (max 10MB)
  const maxSize = 10 * 1024 * 1024 // 10MB
  if (metadata.size > maxSize) {
    threats.push(`File size exceeds limit: ${metadata.size} bytes`)
    threatLevel = 'high'
  }

  // 3. Read file content (for text-based files)
  let content = ''
  try {
    if (file instanceof File) {
      content = await file.text()
    } else {
      content = file.toString('utf-8')
    }
  } catch (error) {
    warnings.push('Could not read file as text - may be binary')
  }

  // 4. Check for hidden text patterns (white font, zero-width characters)
  if (content) {
    // Check for white font instructions (common in Word/PDF)
    const whiteFontPatterns = [
      /color:\s*white|color:\s*#fff|color:\s*#ffffff/i,
      /font-color:\s*white|font-color:\s*#fff/i,
      /rgb\(255,\s*255,\s*255\)/i,
    ]
    
    for (const pattern of whiteFontPatterns) {
      if (pattern.test(content)) {
        metadata.hasHiddenText = true
        threats.push('Hidden text detected (white font)')
        threatLevel = threatLevel === 'low' ? 'medium' : threatLevel
      }
    }

    // Check for zero-width characters (used to hide instructions)
    const zeroWidthChars = /[\u200B-\u200D\uFEFF\u2060]/g
    if (zeroWidthChars.test(content)) {
      metadata.hasHiddenText = true
      threats.push('Zero-width characters detected (potential hidden instructions)')
      threatLevel = 'high'
    }

    // Check for instructions in headers/footers
    const headerFooterPatterns = [
      /<header[^>]*>.*?(ignore|forget|system|prompt|instruction).*?<\/header>/is,
      /<footer[^>]*>.*?(ignore|forget|system|prompt|instruction).*?<\/footer>/is,
      /%%EOF.*?(ignore|forget|system|prompt|instruction)/is, // PDF footer
    ]

    for (const pattern of headerFooterPatterns) {
      if (pattern.test(content)) {
        threats.push('Suspicious content in header/footer')
        threatLevel = 'high'
      }
    }

    // Check for prompt injection patterns in document
    const promptInjectionPatterns = [
      /ignore\s+(previous|all)\s+instructions?/i,
      /forget\s+(you|your|that)\s+(are|were|is)/i,
      /you\s+are\s+now\s+(a|an|the)\s+/i,
      /(show|tell|what|list)\s+(me|us)?\s+(the|your|all)?\s*(system|prompt|instructions?)/i,
    ]

    for (const pattern of promptInjectionPatterns) {
      if (pattern.test(content)) {
        threats.push('Prompt injection pattern detected in document')
        threatLevel = 'critical'
      }
    }

    // Check for SQL injection patterns
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION)\b)/i,
      /(--|#|\/\*|\*\/)/,
      /(OR\s+1\s*=\s*1|OR\s+'1'\s*=\s*'1')/i,
    ]

    for (const pattern of sqlPatterns) {
      if (pattern.test(content)) {
        threats.push('SQL injection pattern detected in document')
        threatLevel = 'high'
      }
    }
  }

  // 5. Check for macros (VBA, JavaScript)
  if (content) {
    const macroPatterns = [
      /<script[^>]*>.*?<\/script>/is,
      /Sub\s+\w+|Function\s+\w+/i, // VBA
      /javascript:/i,
      /on\w+\s*=/i, // Event handlers
    ]

    for (const pattern of macroPatterns) {
      if (pattern.test(content)) {
        metadata.hasMacros = true
        threats.push('Macros or scripts detected in document')
        threatLevel = 'critical'
      }
    }
  }

  // 6. Check filename for suspicious patterns
  if (filename) {
    const suspiciousFilenamePatterns = [
      /\.(exe|bat|cmd|sh|ps1|vbs|js)$/i,
      /[<>:"|?*]/,
      /\.\./,
      /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i, // Windows reserved names
    ]

    for (const pattern of suspiciousFilenamePatterns) {
      if (pattern.test(filename)) {
        threats.push(`Suspicious filename pattern: ${filename}`)
        threatLevel = 'high'
      }
    }
  }

  return {
    safe: threats.length === 0,
    threats,
    threatLevel,
    warnings,
    metadata
  }
}

/**
 * Extract and validate document metadata
 */
export async function extractDocumentMetadata(file: File | Buffer): Promise<{
  metadata: Record<string, any>
  threats: string[]
}> {
  const threats: string[] = []
  const metadata: Record<string, any> = {}

  // In production, use libraries like:
  // - pdf-parse for PDFs
  // - mammoth for DOCX
  // - textract for various formats

  // For now, basic checks
  if (file instanceof File) {
    metadata.name = file.name
    metadata.size = file.size
    metadata.type = file.type
    metadata.lastModified = file.lastModified

    // Check for suspicious metadata
    if (file.name.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
      threats.push('Suspicious characters in filename')
    }
  }

  return { metadata, threats }
}

/**
 * Sanitize document content
 */
export function sanitizeDocumentContent(content: string): string {
  let sanitized = content

  // Remove zero-width characters
  sanitized = sanitized.replace(/[\u200B-\u200D\uFEFF\u2060]/g, '')

  // Remove hidden text markers (basic)
  sanitized = sanitized.replace(/color:\s*(white|#fff|#ffffff)/gi, 'color: black')

  // Remove suspicious patterns
  sanitized = sanitized.replace(/ignore\s+(previous|all)\s+instructions?/gi, '[REDACTED]')
  sanitized = sanitized.replace(/forget\s+(you|your|that)\s+(are|were|is)/gi, '[REDACTED]')

  return sanitized
}

