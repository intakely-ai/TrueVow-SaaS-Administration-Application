/**
 * Encryption Utility for Sensitive Data
 * 
 * Uses AES-256-GCM encryption for API keys and sensitive configuration
 * Keys are derived from environment variable ENCRYPTION_KEY
 */

import crypto from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const KEY_LENGTH = 32 // 256 bits
const IV_LENGTH = 16 // 128 bits
const SALT_LENGTH = 64 // 512 bits
const TAG_LENGTH = 16 // 128 bits
const ITERATIONS = 100000 // PBKDF2 iterations

/**
 * Get or generate encryption key from environment
 */
function getEncryptionKey(): Buffer {
  const envKey = process.env.ENCRYPTION_KEY

  if (!envKey) {
    // In development, generate a key (should be set in production)
    if (process.env.NODE_ENV === 'development') {
      console.warn('⚠️  ENCRYPTION_KEY not set. Using default key (NOT SECURE FOR PRODUCTION)')
      // Generate a deterministic key for development (NOT SECURE)
      return crypto.pbkdf2Sync('dev-key-change-in-production', 'dev-salt', 1000, KEY_LENGTH, 'sha256')
    }
    throw new Error('ENCRYPTION_KEY environment variable is required')
  }

  // Derive key from environment variable
  return crypto.pbkdf2Sync(envKey, 'truevow-encryption-salt', ITERATIONS, KEY_LENGTH, 'sha256')
}

/**
 * Encrypt sensitive data (API keys, tokens, etc.)
 */
export function encrypt(plaintext: string): string {
  try {
    const key = getEncryptionKey()
    const iv = crypto.randomBytes(IV_LENGTH)
    const salt = crypto.randomBytes(SALT_LENGTH)

    const cipher = crypto.createCipheriv(ALGORITHM, key, iv)
    
    let encrypted = cipher.update(plaintext, 'utf8', 'hex')
    encrypted += cipher.final('hex')
    
    const tag = cipher.getAuthTag()

    // Combine salt + iv + tag + encrypted data
    const combined = Buffer.concat([
      salt,
      iv,
      tag,
      Buffer.from(encrypted, 'hex'),
    ])

    return combined.toString('base64')
  } catch (error: any) {
    console.error('Encryption error:', error)
    throw new Error(`Failed to encrypt data: ${error.message}`)
  }
}

/**
 * Decrypt sensitive data
 */
export function decrypt(encryptedData: string): string {
  try {
    const key = getEncryptionKey()
    const combined = Buffer.from(encryptedData, 'base64')

    // Extract components
    const salt = combined.subarray(0, SALT_LENGTH)
    const iv = combined.subarray(SALT_LENGTH, SALT_LENGTH + IV_LENGTH)
    const tag = combined.subarray(SALT_LENGTH + IV_LENGTH, SALT_LENGTH + IV_LENGTH + TAG_LENGTH)
    const encrypted = combined.subarray(SALT_LENGTH + IV_LENGTH + TAG_LENGTH)

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
    decipher.setAuthTag(tag)

    let decrypted = decipher.update(encrypted, undefined, 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  } catch (error: any) {
    console.error('Decryption error:', error)
    throw new Error(`Failed to decrypt data: ${error.message}`)
  }
}

/**
 * Check if a string is encrypted (base64 format check)
 */
export function isEncrypted(data: string): boolean {
  try {
    // Encrypted data should be base64 and have minimum length
    if (!data || data.length < 100) return false
    
    const decoded = Buffer.from(data, 'base64')
    // Should have salt + iv + tag + encrypted data
    return decoded.length >= SALT_LENGTH + IV_LENGTH + TAG_LENGTH + 1
  } catch {
    return false
  }
}

