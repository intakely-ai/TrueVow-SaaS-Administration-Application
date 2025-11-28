import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * POST /api/v1/sales/founding-members
 * Apply for or create Founding Member status
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      tenant_id,
      intake_services_opted_in = true,
      settle_services_opted_in = false,
      draft_services_opted_in = false,
      web_voice_chatbot_opted_in = true,
      connect_services_opted_in = false,
      customer_notes
    } = body

    if (!tenant_id) {
      return NextResponse.json(
        { error: 'Missing required field: tenant_id' },
        { status: 400 }
      )
    }

    // Check if already a founding member
    const { data: existing } = await adminSupabase
      .from('sales_founding_members')
      .select('*')
      .eq('tenant_id', tenant_id)
      .single()

    if (existing) {
      return NextResponse.json(
        { error: 'Founding Member application already exists', founding_member: existing },
        { status: 400 }
      )
    }

    // Check if tenant is a paid member
    const { data: subscription } = await adminSupabase
      .from('pricing_subscriptions')
      .select('*')
      .eq('tenant_id', tenant_id)
      .eq('status', 'active')
      .single()

    const isPaidMember = !!subscription

    // Create founding member application
    const { data, error } = await adminSupabase
      .from('sales_founding_members')
      .insert({
        tenant_id,
        membership_status: 'pending',
        application_date: new Date().toISOString().split('T')[0],
        is_paid_member: isPaidMember,
        booking_price: 19.00, // Founding Member rate
        monthly_free_bookings: 3,
        intake_services_opted_in,
        settle_services_opted_in,
        draft_services_opted_in,
        web_voice_chatbot_opted_in,
        connect_services_opted_in,
        customer_notes,
        custom_toggle_condition: {},
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating founding member:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ founding_member: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/sales/founding-members:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/sales/founding-members
 * Get founding member status
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const status = searchParams.get('membership_status')

    let query = adminSupabase
      .from('sales_founding_members')
      .select('*')
      .order('application_date', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    if (status) {
      query = query.eq('membership_status', status)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching founding members:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ founding_members: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/sales/founding-members:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

