import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { authenticator } from 'otplib'
import crypto from 'crypto'
import QRCode from 'qrcode'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/auth/2fa/setup
 * Initialize 2FA setup for a user (generate TOTP secret and QR code)
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { method = 'totp' } = body

    if (method !== 'totp') {
      return NextResponse.json({ error: 'Only TOTP method is currently supported' }, { status: 400 })
    }

    // Check if 2FA is already enabled
    const { data: existing } = await adminSupabase
      .from('user_2fa_settings')
      .select('setting_id, is_enabled')
      .eq('user_id', user.id)
      .eq('method', 'totp')
      .single()

    if (existing && existing.is_enabled) {
      return NextResponse.json({ error: '2FA is already enabled for this user' }, { status: 400 })
    }

    // Generate TOTP secret
    const secret = authenticator.generateSecret()
    
    // Encrypt secret (in production, use proper encryption)
    const encryptionKey = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'
    const cipher = crypto.createCipher('aes-256-cbc', encryptionKey)
    let encryptedSecret = cipher.update(secret, 'utf8', 'hex')
    encryptedSecret += cipher.final('hex')

    // Get user email for QR code
    const { data: userData } = await adminSupabase
      .from('system_admin_users')
      .select('email, first_name, last_name')
      .eq('admin_id', user.id)
      .single()

    const userEmail = userData?.email || user.email || 'user@example.com'
    const userName = userData?.first_name && userData?.last_name
      ? `${userData.first_name} ${userData.last_name}`
      : userEmail

    // Generate QR code data
    const issuer = 'TrueVow'
    const otpAuthUrl = authenticator.keyuri(userEmail, issuer, secret)

    // Generate QR code as data URL
    const qrCodeDataUrl = await QRCode.toDataURL(otpAuthUrl)

    // Generate backup codes
    const { data: backupCodesResult } = await adminSupabase.rpc('generate_2fa_backup_codes', { count: 10 })
    const backupCodes = backupCodesResult || []

    // Encrypt backup codes
    const encryptedBackupCodes = backupCodes.map((code: string) => {
      const cipher = crypto.createCipher('aes-256-cbc', encryptionKey)
      let encrypted = cipher.update(code, 'utf8', 'hex')
      encrypted += cipher.final('hex')
      return encrypted
    })

    // Store 2FA settings (not yet verified)
    const { data: setting, error: settingError } = await adminSupabase
      .from('user_2fa_settings')
      .upsert({
        user_id: user.id,
        method: 'totp',
        totp_secret_encrypted: encryptedSecret,
        totp_backup_codes_encrypted: encryptedBackupCodes,
        is_enabled: false,
        is_verified: false,
      }, {
        onConflict: 'user_id,method',
      })
      .select()
      .single()

    if (settingError) {
      logger.error('Error saving 2FA settings:', settingError)
      return NextResponse.json({ error: 'Failed to save 2FA settings' }, { status: 500 })
    }

    return NextResponse.json({
      secret,  // Return plain secret only during setup
      qr_code: qrCodeDataUrl,
      backup_codes: backupCodes,  // Return plain codes only during setup
      manual_entry_key: secret,  // For manual entry
    })
  } catch (error: any) {
    logger.error('Error setting up 2FA:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
