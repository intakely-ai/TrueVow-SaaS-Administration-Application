import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/integrations/email/domains/[id]/ip-addresses
 * Get IP addresses assigned to a domain
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const domainId = params.id

    const { data: domain, error } = await adminSupabase
      .from('integration_email_domains')
      .select('ip_addresses')
      .eq('domain_id', domainId)
      .is('deleted_at', null)
      .single()

    if (error || !domain) {
      return NextResponse.json({ error: 'Domain not found' }, { status: 404 })
    }

    return NextResponse.json({ ip_addresses: domain.ip_addresses || [] })
  } catch (error: any) {
    logger.error('Error fetching IP addresses:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/integrations/email/domains/[id]/ip-addresses
 * Assign IP addresses to a domain for email sending
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const domainId = params.id
    const body = await request.json()
    const { ip_addresses } = body

    if (!ip_addresses || !Array.isArray(ip_addresses)) {
      return NextResponse.json({ error: 'Missing or invalid ip_addresses array' }, { status: 400 })
    }

    // Get current domain
    const { data: domain, error: domainError } = await adminSupabase
      .from('integration_email_domains')
      .select('ip_addresses')
      .eq('domain_id', domainId)
      .is('deleted_at', null)
      .single()

    if (domainError || !domain) {
      return NextResponse.json({ error: 'Domain not found' }, { status: 404 })
    }

    // TODO: Verify IP addresses with SendGrid
    // SendGrid API: POST /v3/ips - Create dedicated IP
    // SendGrid API: POST /v3/whitelabel/domains/{id}/ips - Assign IP to domain

    // Update domain with IP addresses
    const { error: updateError } = await adminSupabase
      .from('integration_email_domains')
      .update({
        ip_addresses: ip_addresses,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('domain_id', domainId)

    if (updateError) {
      logger.error('Error updating IP addresses:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      ip_addresses: ip_addresses,
    })
  } catch (error: any) {
    logger.error('Error assigning IP addresses:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

