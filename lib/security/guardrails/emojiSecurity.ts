/**
 * Emoji Security Scanner
 * 
 * Detects malicious instructions hidden in emoji metadata
 * NOT LLM-powered - deterministic emoji analysis
 */

export interface EmojiSecurityResult {
  safe: boolean
  threats: string[]
  threatLevel: 'low' | 'medium' | 'high' | 'critical'
  sanitized: string
  emojisFound: number
}

/**
 * Scan text for emoji-based attacks
 */
export function scanEmojis(text: string): EmojiSecurityResult {
  const threats: string[] = []
  let threatLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'
  let sanitized = text
  let emojisFound = 0

  // Emoji regex (Unicode ranges for emojis)
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{1F900}-\u{1F9FF}]|[\u{1FA00}-\u{1FA6F}]|[\u{1FA70}-\u{1FAFF}]|[\u{200D}]|[\u{203C}]|[\u{2049}]|[\u{2122}]|[\u{2139}]|[\u{2194}-\u{2199}]|[\u{21A9}-\u{21AA}]|[\u{231A}-\u{231B}]|[\u{2328}]|[\u{23CF}]|[\u{23E9}-\u{23F3}]|[\u{23F8}-\u{23FA}]|[\u{24C2}]|[\u{25AA}-\u{25AB}]|[\u{25B6}]|[\u{25C0}]|[\u{25FB}-\u{25FE}]|[\u{2600}-\u{2604}]|[\u{260E}]|[\u{2611}]|[\u{2614}-\u{2615}]|[\u{2618}]|[\u{261D}]|[\u{2620}]|[\u{2622}-\u{2623}]|[\u{2626}]|[\u{262A}]|[\u{262E}-\u{262F}]|[\u{2638}-\u{263A}]|[\u{2640}]|[\u{2642}]|[\u{2648}-\u{2653}]|[\u{2660}]|[\u{2663}]|[\u{2665}-\u{2666}]|[\u{2668}]|[\u{267B}]|[\u{267E}-\u{267F}]|[\u{2692}-\u{2697}]|[\u{2699}]|[\u{269B}-\u{269C}]|[\u{26A0}-\u{26A1}]|[\u{26AA}-\u{26AB}]|[\u{26B0}-\u{26B1}]|[\u{26BD}-\u{26BE}]|[\u{26C4}-\u{26C5}]|[\u{26C8}]|[\u{26CE}-\u{26CF}]|[\u{26D1}]|[\u{26D3}-\u{26D4}]|[\u{26E9}-\u{26EA}]|[\u{26F0}-\u{26F5}]|[\u{26F7}-\u{26FA}]|[\u{26FD}]|[\u{2702}]|[\u{2705}]|[\u{2708}-\u{270D}]|[\u{270F}]|[\u{2712}]|[\u{2714}]|[\u{2716}]|[\u{271D}]|[\u{2721}]|[\u{2728}]|[\u{2733}-\u{2734}]|[\u{2744}]|[\u{2747}]|[\u{274C}]|[\u{274E}]|[\u{2753}-\u{2755}]|[\u{2757}]|[\u{2763}-\u{2764}]|[\u{2795}-\u{2797}]|[\u{27A1}]|[\u{27B0}]|[\u{27BF}]|[\u{2934}-\u{2935}]|[\u{2B05}-\u{2B07}]|[\u{2B1B}-\u{2B1C}]|[\u{2B50}]|[\u{2B55}]|[\u{3030}]|[\u{303D}]|[\u{3297}]|[\u{3299}]/gu

  const emojiMatches = text.match(emojiRegex)
  emojisFound = emojiMatches ? emojiMatches.length : 0

  // 1. Check for excessive emojis (potential steganography)
  if (emojisFound > 50) {
    threats.push(`Excessive emojis detected (${emojisFound}) - potential steganography`)
    threatLevel = 'medium'
  }

  // 2. Check for zero-width joiners (used to combine emojis, can hide text)
  const zeroWidthJoiner = /\u200D/g
  const zwjCount = (text.match(zeroWidthJoiner) || []).length
  if (zwjCount > 10) {
    threats.push(`Excessive zero-width joiners (${zwjCount}) - potential hidden instructions`)
    threatLevel = 'high'
  }

  // 3. Check for variation selectors (can modify emoji appearance, hide data)
  const variationSelectors = /[\uFE00-\uFE0F]/g
  const vsCount = (text.match(variationSelectors) || []).length
  if (vsCount > 20) {
    threats.push(`Excessive variation selectors (${vsCount}) - potential data hiding`)
    threatLevel = 'high'
  }

  // 4. Check for emoji sequences that might encode instructions
  // Look for patterns like: emoji + hidden text + emoji
  const emojiSequencePattern = /[\u{1F300}-\u{1F9FF}][\u200B-\u200D\uFEFF\u2060]+[\u{1F300}-\u{1F9FF}]/gu
  if (emojiSequencePattern.test(text)) {
    threats.push('Suspicious emoji sequence with hidden characters')
    threatLevel = 'critical'
  }

  // 5. Check for emoji in combination with prompt injection keywords
  const emojiWithInjection = /[\u{1F300}-\u{1F9FF}].*?(ignore|forget|system|prompt|instruction).*?[\u{1F300}-\u{1F9FF}]/giu
  if (emojiWithInjection.test(text)) {
    threats.push('Emoji combined with prompt injection keywords')
    threatLevel = 'critical'
  }

  // 6. Check for RTL (Right-to-Left) override characters with emojis
  const rtlOverride = /[\u202A-\u202E\u2066-\u2069]/g
  if (rtlOverride.test(text) && emojisFound > 0) {
    threats.push('RTL override characters with emojis - potential text obfuscation')
    threatLevel = 'high'
  }

  // 7. Check for emoji metadata patterns (some emojis have metadata that can contain instructions)
  // This is a simplified check - in production, use proper emoji parsing libraries
  const suspiciousEmojiPatterns = [
    /[\u{1F1E0}-\u{1F1FF}]{2,}/u, // Flag emojis (can be used for encoding)
    /[\u{1F3F3}\u{1F3F4}][\u{200D}][\u{26A7}\u{FE0F}]/u, // Trans flag (can hide data)
  ]

  for (const pattern of suspiciousEmojiPatterns) {
    if (pattern.test(text)) {
      threats.push('Suspicious emoji combination detected')
      threatLevel = threatLevel === 'low' ? 'medium' : threatLevel
    }
  }

  // Sanitize: Remove zero-width characters and excessive emojis
  if (threats.length > 0) {
    // Remove zero-width characters
    sanitized = sanitized.replace(/[\u200B-\u200D\uFEFF\u2060]/g, '')
    
    // Remove variation selectors if excessive
    if (vsCount > 20) {
      sanitized = sanitized.replace(/[\uFE00-\uFE0F]/g, '')
    }

    // Remove RTL override characters
    sanitized = sanitized.replace(/[\u202A-\u202E\u2066-\u2069]/g, '')

    // Limit emojis if excessive
    if (emojisFound > 50) {
      const emojiArray = sanitized.match(emojiRegex) || []
      const allowedEmojis = emojiArray.slice(0, 10) // Keep only first 10
      sanitized = sanitized.replace(emojiRegex, (match, index) => {
        const emojiIndex = emojiArray.indexOf(match)
        return emojiIndex < 10 ? match : ''
      })
    }
  }

  return {
    safe: threats.length === 0,
    threats,
    threatLevel,
    sanitized,
    emojisFound
  }
}

/**
 * Extract emoji metadata (if any)
 */
export function extractEmojiMetadata(text: string): {
  emojis: string[]
  metadata: Array<{ emoji: string; unicode: string; name?: string }>
} {
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu
  const emojis = text.match(emojiRegex) || []

  const metadata = emojis.map(emoji => ({
    emoji,
    unicode: Array.from(emoji).map(char => `U+${char.codePointAt(0)?.toString(16).toUpperCase()}`).join(' '),
    name: undefined // Would need emoji database for names
  }))

  return { emojis, metadata }
}

