import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { authenticator } from 'otplib'
import crypto from 'crypto'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/auth/2fa/disable
 * Disable 2FA for a user (requires verification code)
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { code } = body

    if (!code) {
      return NextResponse.json({ error: 'Verification code is required to disable 2FA' }, { status: 400 })
    }

    // Get 2FA settings
    const { data: setting, error: settingError } = await adminSupabase
      .from('user_2fa_settings')
      .select('*')
      .eq('user_id', user.id)
      .eq('method', 'totp')
      .single()

    if (settingError || !setting || !setting.is_enabled) {
      return NextResponse.json({ error: '2FA is not enabled' }, { status: 400 })
    }

    // Decrypt secret
    const encryptionKey = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'
    const decipher = crypto.createDecipher('aes-256-cbc', encryptionKey)
    let decryptedSecret = decipher.update(setting.totp_secret_encrypted, 'hex', 'utf8')
    decryptedSecret += decipher.final('utf8')

    // Verify code
    const isValid = authenticator.verify({ token: code, secret: decryptedSecret })

    // Check backup codes
    let isBackupCode = false
    if (!isValid && setting.totp_backup_codes_encrypted) {
      const decryptedBackupCodes = setting.totp_backup_codes_encrypted.map((encrypted: string) => {
        const decipher = crypto.createDecipher('aes-256-cbc', encryptionKey)
        let decrypted = decipher.update(encrypted, 'hex', 'utf8')
        decrypted += decipher.final('utf8')
        return decrypted
      })

      if (decryptedBackupCodes.includes(code)) {
        isBackupCode = true
      }
    }

    if (!isValid && !isBackupCode) {
      return NextResponse.json({ error: 'Invalid verification code' }, { status: 401 })
    }

    // Disable 2FA
    await adminSupabase
      .from('user_2fa_settings')
      .update({
        is_enabled: false,
        is_verified: false,
      })
      .eq('setting_id', setting.setting_id)

    return NextResponse.json({
      success: true,
      message: '2FA has been disabled',
    })
  } catch (error: any) {
    logger.error('Error disabling 2FA:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

