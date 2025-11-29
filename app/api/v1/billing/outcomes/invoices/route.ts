import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/billing/outcomes/invoices
 * Generate outcome-based invoice for a billing period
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
      billing_period_start,
      billing_period_end
    } = body

    if (!tenant_id || !billing_period_start || !billing_period_end) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, billing_period_start, billing_period_end' },
        { status: 400 }
      )
    }

    // Get all qualified bookings in the period
    const { data: outcomes, error: outcomesError } = await adminSupabase
      .from('billing_outcome_tracking')
      .select('*')
      .eq('tenant_id', tenant_id)
      .eq('outcome_type', 'qualified_booking')
      .gte('booking_date', billing_period_start)
      .lte('booking_date', billing_period_end)

    if (outcomesError) {
      logger.error('Error fetching outcomes:', outcomesError)
      return NextResponse.json({ error: outcomesError.message }, { status: 500 })
    }

    // Check if founding member
    const { data: foundingMember } = await adminSupabase
      .from('sales_founding_members')
      .select('*')
      .eq('tenant_id', tenant_id)
      .eq('membership_status', 'active')
      .single()

    const pricePerBooking = foundingMember ? foundingMember.booking_price : 29.00
    const foundingMemberDiscount = foundingMember ? 10.00 : 0 // $10 discount per booking

    // Calculate totals
    const qualifiedBookings = outcomes?.filter(o => o.is_qualified && !o.is_free_allocation_used) || []
    const freeBookingsUsed = outcomes?.filter(o => o.is_free_allocation_used).length || 0
    const billableBookings = qualifiedBookings.length
    const totalBillableAmount = billableBookings * pricePerBooking

    // Generate invoice number
    const invoiceNumber = `OUT-${tenant_id.substring(0, 8)}-${Date.now()}`

    // Create line items
    const lineItems = qualifiedBookings.map((outcome, idx) => ({
      description: `Qualified Booking #${idx + 1} - ${outcome.qualification_rating || 'N/A'} Rating`,
      quantity: 1,
      unit_price: pricePerBooking,
      total: pricePerBooking,
      outcome_id: outcome.outcome_id
    }))

    const { data: invoice, error: invoiceError } = await adminSupabase
      .from('billing_outcome_invoices')
      .insert({
        tenant_id,
        subscription_id,
        billing_period_start,
        billing_period_end,
        qualified_bookings_count: qualifiedBookings.length,
        free_bookings_used: freeBookingsUsed,
        billable_bookings_count: billableBookings,
        total_billable_amount: totalBillableAmount,
        price_per_booking: pricePerBooking,
        founding_member_discount: foundingMemberDiscount * billableBookings,
        invoice_number: invoiceNumber,
        invoice_date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days
        status: 'draft',
        subtotal: totalBillableAmount,
        total_amount: totalBillableAmount,
        line_items: lineItems,
        created_by: user.id
      })
      .select()
      .single()

    if (invoiceError) {
      logger.error('Error creating outcome invoice:', invoiceError)
      return NextResponse.json({ error: invoiceError.message }, { status: 500 })
    }

    return NextResponse.json({ invoice }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/billing/outcomes/invoices:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/billing/outcomes/invoices
 * Get outcome-based invoices
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const status = searchParams.get('status')

    let query = adminSupabase
      .from('billing_outcome_invoices')
      .select('*')
      .order('invoice_date', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching outcome invoices:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ invoices: data || [] })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/billing/outcomes/invoices:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

