import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/integrations/email/domains
 * Get all email domains configured for outreach
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: domains, error } = await adminSupabase
      .from('integration_email_domains')
      .select('*')
      .is('deleted_at', null)
      .order('domain_name', { ascending: true })

    if (error) {
      logger.error('Error fetching email domains:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ domains: domains || [] })
  } catch (error: any) {
    logger.error('Error fetching email domains:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/integrations/email/domains
 * Add a new email domain for outreach
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { domain_name, sendgrid_domain_id, ip_addresses, is_verified, is_active } = body

    if (!domain_name) {
      return NextResponse.json({ error: 'Missing required field: domain_name' }, { status: 400 })
    }

    const { data: domain, error } = await adminSupabase
      .from('integration_email_domains')
      .insert({
        domain_name,
        sendgrid_domain_id: sendgrid_domain_id || null,
        ip_addresses: ip_addresses || [],
        is_verified: is_verified || false,
        is_active: is_active !== undefined ? is_active : true,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating email domain:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ domain }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating email domain:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

