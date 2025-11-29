import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { sendEmail } from '@/lib/email/sender'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/customer-portal/auth/magic-link
 * Generate and send a magic link to customer for portal access
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { tenant_id, ticket_id, customer_email, expires_in_hours = 168 } = body

    if (!tenant_id || !customer_email) {
      return NextResponse.json({ error: 'Missing required fields: tenant_id, customer_email' }, { status: 400 })
    }

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name')
      .eq('tenant_id', tenant_id)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Verify ticket exists and belongs to customer
    if (ticket_id) {
      const { data: ticket, error: ticketError } = await adminSupabase
        .from('support_tickets')
        .select('ticket_id, customer_email, tenant_id')
        .eq('ticket_id', ticket_id)
        .eq('tenant_id', tenant_id)
        .single()

      if (ticketError || !ticket) {
        return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
      }

      // Verify customer email matches
      if (ticket.customer_email !== customer_email) {
        return NextResponse.json({ error: 'Customer email does not match ticket' }, { status: 403 })
      }
    }

    // Generate magic link token using database function
    const { data: tokenResult, error: tokenError } = await adminSupabase.rpc('generate_customer_portal_token', {
      p_tenant_id: tenant_id,
      p_ticket_id: ticket_id || null,
      p_customer_email: customer_email,
      p_expires_in_hours: expires_in_hours,
    })

    if (tokenError || !tokenResult) {
      logger.error('Error generating token:', tokenError)
      return NextResponse.json({ error: 'Failed to generate access token' }, { status: 500 })
    }

    const token = tokenResult

    // Build magic link URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.truevow.com'
    const magicLink = `${baseUrl}/customer-portal/access?token=${encodeURIComponent(token)}${ticket_id ? `&ticket_id=${ticket_id}` : ''}`

    // Send magic link email
    try {
      await sendEmail({
        to: customer_email,
        subject: `Access Your Support Ticket - ${tenant.firm_name}`,
        html: `
          <h2>Access Your Support Ticket</h2>
          <p>Click the link below to access your support ticket and track its status:</p>
          <p><a href="${magicLink}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Ticket</a></p>
          <p>Or copy and paste this link: ${magicLink}</p>
          <p><small>This link will expire in ${expires_in_hours} hours.</small></p>
        `,
        from: process.env.SUPPORT_EMAIL || 'support@truevow.com',
      })
    } catch (emailError) {
      logger.error('Error sending magic link email:', emailError)
      // Don't fail the request, token is still generated
    }

    return NextResponse.json({
      success: true,
      message: 'Magic link sent successfully',
      expires_in_hours,
    })
  } catch (error: any) {
    logger.error('Error generating magic link:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

