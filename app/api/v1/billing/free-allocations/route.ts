import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * POST /api/v1/billing/free-allocations
 * Create a free booking allocation (11 free bookings, founding member monthly, trial period)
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
      subscription_id,
      allocation_type,
      total_allocated,
      period_start_date,
      period_end_date,
      trial_days
    } = body

    if (!tenant_id || !allocation_type || !total_allocated || !period_start_date) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, allocation_type, total_allocated, period_start_date' },
        { status: 400 }
      )
    }

    // Calculate trial end date if trial_days provided
    let trialStartDate = null
    let trialEndDate = null
    if (trial_days) {
      trialStartDate = period_start_date
      const start = new Date(period_start_date)
      start.setDate(start.getDate() + trial_days)
      trialEndDate = start.toISOString().split('T')[0]
    }

    const { data, error } = await adminSupabase
      .from('billing_free_allocations')
      .insert({
        tenant_id,
        subscription_id,
        allocation_type,
        total_allocated,
        period_start_date,
        period_end_date,
        trial_days,
        trial_start_date: trialStartDate,
        trial_end_date: trialEndDate,
        is_active: true,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating free allocation:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ allocation: data }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/v1/billing/free-allocations:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/billing/free-allocations
 * Get free allocations for a tenant
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const isActive = searchParams.get('is_active')

    let query = adminSupabase
      .from('billing_free_allocations')
      .select('*')
      .order('created_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching free allocations:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ allocations: data || [] })
  } catch (error: any) {
    console.error('Error in GET /api/v1/billing/free-allocations:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

