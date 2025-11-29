import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/billing/outcomes/tracking
 * Track a qualified booking, closed case, or settlement contribution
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
      outcome_type,
      booking_id,
      booking_date,
      qualification_rating,
      case_id,
      case_value,
      case_closed_date,
      settlement_id,
      settlement_amount,
      settlement_date
    } = body

    if (!tenant_id || !outcome_type) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, outcome_type' },
        { status: 400 }
      )
    }

    // Check if free allocation should be used
    let isFreeAllocationUsed = false
    let freeAllocationId = null
    let isBillable = true

    if (outcome_type === 'qualified_booking') {
      // Check for available free allocations
      const { data: freeAllocation } = await adminSupabase
        .from('billing_free_allocations')
        .select('*')
        .eq('tenant_id', tenant_id)
        .eq('is_active', true)
        .gt('remaining_count', 0)
        .order('period_start_date', { ascending: true })
        .limit(1)
        .single()

      if (freeAllocation) {
        isFreeAllocationUsed = true
        freeAllocationId = freeAllocation.allocation_id
        isBillable = false

        // Update allocation
        await adminSupabase
          .from('billing_free_allocations')
          .update({
            used_count: freeAllocation.used_count + 1,
            updated_at: new Date().toISOString()
          })
          .eq('allocation_id', freeAllocation.allocation_id)
      }
    }

    // Calculate billing amount based on outcome type
    let billingAmount = 0
    if (outcome_type === 'qualified_booking' && isBillable) {
      // Check if tenant is a founding member
      const { data: foundingMember } = await adminSupabase
        .from('sales_founding_members')
        .select('*')
        .eq('tenant_id', tenant_id)
        .eq('membership_status', 'active')
        .single()

      billingAmount = foundingMember ? foundingMember.booking_price : 29.00 // $29 standard, $19 founding member
    }

    const { data, error } = await adminSupabase
      .from('billing_outcome_tracking')
      .insert({
        tenant_id,
        subscription_id,
        outcome_type,
        booking_id,
        booking_date: booking_date || new Date().toISOString().split('T')[0],
        qualification_rating,
        is_qualified: qualification_rating && ['A', 'B', 'C'].includes(qualification_rating),
        case_id,
        case_value,
        case_closed_date,
        settlement_id,
        settlement_amount,
        settlement_date,
        billing_amount: billingAmount,
        is_billable: isBillable,
        is_free_allocation_used: isFreeAllocationUsed,
        free_allocation_id: freeAllocationId,
        created_by: user.id
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating outcome tracking:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ outcome: data }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/billing/outcomes/tracking:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/billing/outcomes/tracking
 * Get outcome tracking records
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const outcomeType = searchParams.get('outcome_type')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    let query = adminSupabase
      .from('billing_outcome_tracking')
      .select('*')
      .order('created_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    if (outcomeType) {
      query = query.eq('outcome_type', outcomeType)
    }
    if (startDate) {
      query = query.gte('booking_date', startDate)
    }
    if (endDate) {
      query = query.lte('booking_date', endDate)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching outcome tracking:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ outcomes: data || [] })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/billing/outcomes/tracking:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

