import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import crypto from 'crypto'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/customer-portal/auth/validate
 * Validate a magic link token and create a session
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token } = body

    if (!token) {
      return NextResponse.json({ error: 'Missing token' }, { status: 400 })
    }

    // Validate token using database function
    const { data: validationResult, error: validationError } = await adminSupabase.rpc('validate_customer_portal_token', {
      p_token: token,
    })

    if (validationError || !validationResult || validationResult.length === 0 || !validationResult[0].is_valid) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 })
    }

    const { tenant_id, ticket_id, customer_email } = validationResult[0]

    // Generate session token
    const sessionToken = crypto.randomBytes(32).toString('base64')
    const sessionTokenHash = crypto.createHash('sha256').update(sessionToken).digest('hex')
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7) // 7 days

    // Create session
    const { data: session, error: sessionError } = await adminSupabase
      .from('customer_portal_sessions')
      .insert({
        tenant_id,
        customer_email,
        access_token_hash: sessionTokenHash,
        expires_at: expiresAt.toISOString(),
        ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
        user_agent: request.headers.get('user-agent') || null,
      })
      .select()
      .single()

    if (sessionError) {
      logger.error('Error creating session:', sessionError)
      return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      session_token: sessionToken,  // Return plain token (only time it's exposed)
      expires_at: expiresAt.toISOString(),
      tenant_id,
      ticket_id,
      customer_email,
    })
  } catch (error: any) {
    logger.error('Error validating token:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

