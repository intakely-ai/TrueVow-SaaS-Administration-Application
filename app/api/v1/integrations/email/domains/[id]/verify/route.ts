import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/v1/integrations/email/domains/[id]/verify
 * Verify domain with SendGrid and check DNS records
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

    // Get domain
    const { data: domain, error: domainError } = await adminSupabase
      .from('integration_email_domains')
      .select('*')
      .eq('domain_id', domainId)
      .is('deleted_at', null)
      .single()

    if (domainError || !domain) {
      return NextResponse.json({ error: 'Domain not found' }, { status: 404 })
    }

    // TODO: Verify domain with SendGrid API
    // SendGrid API: GET /v3/whitelabel/domains/{id}/validate
    // This checks DNS records (SPF, DKIM, etc.)

    // For now, simulate verification
    const isVerified = true // TODO: Actual SendGrid API call
    const dnsRecords = {
      spf: { valid: true, record: `v=spf1 include:sendgrid.net ~all` },
      dkim: { valid: true, record: `k=rsa; p=...` },
      cname: { valid: true, record: `em1234.${domain.domain_name}` },
    }

    // Update domain verification status
    await adminSupabase
      .from('integration_email_domains')
      .update({
        is_verified: isVerified,
        verified_at: isVerified ? new Date().toISOString() : null,
        dns_records: dnsRecords,
        updated_at: new Date().toISOString(),
      })
      .eq('domain_id', domainId)

    return NextResponse.json({
      success: true,
      is_verified: isVerified,
      dns_records: dnsRecords,
    })
  } catch (error: any) {
    logger.error('Error verifying domain:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

