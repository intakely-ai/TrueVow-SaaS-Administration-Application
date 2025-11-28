import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * POST /api/v1/billing/settlement-contributions
 * Submit settlement data contribution for Founding Member eligibility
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
      settlement_case_id,
      settlement_amount,
      settlement_date,
      practice_area,
      jurisdiction,
      anonymized_data
    } = body

    if (!tenant_id || !settlement_amount || !settlement_date) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, settlement_amount, settlement_date' },
        { status: 400 }
      )
    }

    const { data, error } = await adminSupabase
      .from('billing_settlement_contributions')
      .insert({
        tenant_id,
        settlement_case_id,
        settlement_amount,
        settlement_date,
        practice_area,
        jurisdiction,
        is_anonymized: true,
        anonymized_data: anonymized_data || {},
        contribution_status: 'pending'
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating settlement contribution:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Update founding member status if applicable
    const { data: foundingMember } = await adminSupabase
      .from('sales_founding_members')
      .select('*')
      .eq('tenant_id', tenant_id)
      .single()

    if (foundingMember) {
      await adminSupabase
        .from('sales_founding_members')
        .update({
          has_settlement_contribution: true,
          last_settlement_date: settlement_date,
          updated_at: new Date().toISOString()
        })
        .eq('founding_member_id', foundingMember.founding_member_id)
    }

    return NextResponse.json({ contribution: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/billing/settlement-contributions:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/billing/settlement-contributions
 * Get settlement contributions
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const status = searchParams.get('contribution_status')

    let query = adminSupabase
      .from('billing_settlement_contributions')
      .select('*')
      .order('settlement_date', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    if (status) {
      query = query.eq('contribution_status', status)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching settlement contributions:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ contributions: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/billing/settlement-contributions:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

