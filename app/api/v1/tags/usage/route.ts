import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/tags/usage
 * Get tag usage across all entities (where tags are used)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tagId = searchParams.get('tag_id')

    if (!tagId) {
      return NextResponse.json({ error: 'Missing tag_id' }, { status: 400 })
    }

    // Search for tag usage across all tables
    const usage: any = {
      support_tickets: [],
      contacts: [],
      leads: [],
      tenants: [],
      // Add more entities as needed
    }

    // Check support_tickets
    const { data: tickets } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, ticket_number, subject')
      .contains('tags', [tagId])
      .is('deleted_at', null)

    if (tickets) {
      usage.support_tickets = tickets
    }

    // Check contacts (if tags column exists)
    // TODO: Add tags column to core_contacts if not exists
    // const { data: contacts } = await adminSupabase
    //   .from('core_contacts')
    //   .select('contact_id, first_name, last_name, email')
    //   .contains('tags', [tagId])
    //   .is('deleted_at', null)

    // Check leads (if tags column exists)
    // TODO: Add tags column to leads table if not exists

    // Check tenants (if tags column exists)
    // TODO: Add tags column to core_tenants if not exists

    return NextResponse.json({ usage })
  } catch (error: any) {
    console.error('Error fetching tag usage:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

