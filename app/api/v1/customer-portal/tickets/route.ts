import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import crypto from 'crypto'

/**
 * GET /api/v1/customer-portal/tickets
 * Get customer's tickets (requires session token)
 */
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 })
    }

    const sessionToken = authHeader.replace('Bearer ', '')
    const sessionTokenHash = crypto.createHash('sha256').update(sessionToken).digest('hex')

    // Validate session
    const { data: session, error: sessionError } = await adminSupabase
      .from('customer_portal_sessions')
      .select('tenant_id, customer_email, expires_at')
      .eq('access_token_hash', sessionTokenHash)
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString())
      .single()

    if (sessionError || !session) {
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 })
    }

    // Update last activity
    await adminSupabase
      .from('customer_portal_sessions')
      .update({ last_activity_at: new Date().toISOString() })
      .eq('access_token_hash', sessionTokenHash)

    // Get customer's tickets
    const { data: tickets, error: ticketsError } = await adminSupabase
      .from('support_tickets')
      .select(`
        ticket_id,
        ticket_number,
        subject,
        status,
        priority,
        channel,
        created_at,
        updated_at,
        resolved_at,
        assigned_to_user:assigned_to (
          first_name,
          last_name,
          email
        )
      `)
      .eq('tenant_id', session.tenant_id)
      .eq('customer_email', session.customer_email)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (ticketsError) {
      console.error('Error fetching tickets:', ticketsError)
      return NextResponse.json({ error: ticketsError.message }, { status: 500 })
    }

    return NextResponse.json({ tickets: tickets || [] })
  } catch (error: any) {
    console.error('Error fetching customer tickets:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

