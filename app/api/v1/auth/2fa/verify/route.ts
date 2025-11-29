import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { authenticator } from 'otplib'
import crypto from 'crypto'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/auth/2fa/verify
 * Verify 2FA code and enable 2FA for user
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { code, method = 'totp' } = body

    if (!code) {
      return NextResponse.json({ error: 'Verification code is required' }, { status: 400 })
    }

    if (method !== 'totp') {
      return NextResponse.json({ error: 'Only TOTP method is currently supported' }, { status: 400 })
    }

    // Get 2FA settings
    const { data: setting, error: settingError } = await adminSupabase
      .from('user_2fa_settings')
      .select('*')
      .eq('user_id', user.id)
      .eq('method', 'totp')
      .single()

    if (settingError || !setting) {
      return NextResponse.json({ error: '2FA not set up. Please set up 2FA first.' }, { status: 404 })
    }

    // Decrypt secret
    const encryptionKey = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'
    const decipher = crypto.createDecipher('aes-256-cbc', encryptionKey)
    let decryptedSecret = decipher.update(setting.totp_secret_encrypted, 'hex', 'utf8')
    decryptedSecret += decipher.final('utf8')

    // Verify code
    const isValid = authenticator.verify({ token: code, secret: decryptedSecret })

    // Also check backup codes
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
        // Remove used backup code
        const updatedBackupCodes = decryptedBackupCodes.filter((c: string) => c !== code)
        const encryptedUpdatedCodes = updatedBackupCodes.map((code: string) => {
          const cipher = crypto.createCipher('aes-256-cbc', encryptionKey)
          let encrypted = cipher.update(code, 'utf8', 'hex')
          encrypted += cipher.final('hex')
          return encrypted
        })

        await adminSupabase
          .from('user_2fa_settings')
          .update({ totp_backup_codes_encrypted: encryptedUpdatedCodes })
          .eq('setting_id', setting.setting_id)
      }
    }

    if (!isValid && !isBackupCode) {
      // Log failed attempt
      await adminSupabase
        .from('user_2fa_verification_attempts')
        .insert({
          user_id: user.id,
          method: 'totp',
          code_entered: crypto.createHash('sha256').update(code).digest('hex'),  // Hash for audit
          is_successful: false,
          ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
          user_agent: request.headers.get('user-agent') || null,
        })

      return NextResponse.json({ error: 'Invalid verification code' }, { status: 401 })
    }

    // Log successful attempt
    await adminSupabase
      .from('user_2fa_verification_attempts')
      .insert({
        user_id: user.id,
        method: 'totp',
        code_entered: crypto.createHash('sha256').update(code).digest('hex'),
        is_successful: true,
        ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
        user_agent: request.headers.get('user-agent') || null,
      })

    // Enable 2FA if this is the initial verification
    if (!setting.is_verified) {
      await adminSupabase
        .from('user_2fa_settings')
        .update({
          is_enabled: true,
          is_verified: true,
          setup_completed_at: new Date().toISOString(),
        })
        .eq('setting_id', setting.setting_id)
    }

    return NextResponse.json({
      success: true,
      message: '2FA verified and enabled',
      used_backup_code: isBackupCode,
    })
  } catch (error: any) {
    logger.error('Error verifying 2FA:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

