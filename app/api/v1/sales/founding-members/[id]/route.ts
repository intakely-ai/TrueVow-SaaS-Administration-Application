import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * PUT /api/v1/sales/founding-members/[id]
 * Update Founding Member status (activate, verify eligibility, etc.)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      membership_status,
      activation_date,
      referral_count,
      has_settlement_contribution,
      activity_requirement_met,
      intake_services_opted_in,
      settle_services_opted_in,
      draft_services_opted_in,
      web_voice_chatbot_opted_in,
      connect_services_opted_in,
      custom_toggle_condition,
      customer_notes
    } = body

    const updateData: any = {
      updated_by: user.id,
      updated_at: new Date().toISOString()
    }

    if (membership_status !== undefined) updateData.membership_status = membership_status
    if (activation_date !== undefined) updateData.activation_date = activation_date
    if (referral_count !== undefined) updateData.referral_count = referral_count
    if (has_settlement_contribution !== undefined) updateData.has_settlement_contribution = has_settlement_contribution
    if (activity_requirement_met !== undefined) updateData.activity_requirement_met = activity_requirement_met
    if (intake_services_opted_in !== undefined) updateData.intake_services_opted_in = intake_services_opted_in
    if (settle_services_opted_in !== undefined) updateData.settle_services_opted_in = settle_services_opted_in
    if (draft_services_opted_in !== undefined) updateData.draft_services_opted_in = draft_services_opted_in
    if (web_voice_chatbot_opted_in !== undefined) updateData.web_voice_chatbot_opted_in = web_voice_chatbot_opted_in
    if (connect_services_opted_in !== undefined) updateData.connect_services_opted_in = connect_services_opted_in
    if (customer_notes !== undefined) updateData.customer_notes = customer_notes
    
    // Handle custom toggle condition (set by TrueVow team/success manager)
    if (custom_toggle_condition !== undefined) {
      updateData.custom_toggle_condition = custom_toggle_condition
      updateData.custom_toggle_set_by = user.id
      updateData.custom_toggle_set_at = new Date().toISOString()
    }

    // If activating, set activation date
    if (membership_status === 'active' && !activation_date) {
      updateData.activation_date = new Date().toISOString().split('T')[0]
    }

    const { data, error } = await adminSupabase
      .from('sales_founding_members')
      .update(updateData)
      .eq('founding_member_id', params.id)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Founding Member not found' }, { status: 404 })
      }
      logger.error('Error updating founding member:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // If activated, create monthly free allocation
    if (membership_status === 'active' && data.membership_status === 'active') {
      const now = new Date()
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]

      // Check if allocation already exists for this month
      const { data: existingAllocation } = await adminSupabase
        .from('billing_free_allocations')
        .select('*')
        .eq('tenant_id', data.tenant_id)
        .eq('allocation_type', 'founding_member_monthly')
        .eq('period_start_date', monthStart)
        .single()

      if (!existingAllocation) {
        await adminSupabase
          .from('billing_free_allocations')
          .insert({
            tenant_id: data.tenant_id,
            allocation_type: 'founding_member_monthly',
            total_allocated: 3, // 3 free bookings per month
            period_start_date: monthStart,
            period_end_date: monthEnd,
            is_active: true,
            created_by: user.id
          })
      }
    }

    return NextResponse.json({ founding_member: data })
  } catch (error: any) {
    logger.error('Error in PUT /api/v1/sales/founding-members/[id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/sales/founding-members/[id]
 * Get specific Founding Member details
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

    const { data, error } = await adminSupabase
      .from('sales_founding_members')
      .select(`
        *,
        core_tenants:tenant_id (
          tenant_id,
          firm_name
        )
      `)
      .eq('founding_member_id', params.id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Founding Member not found' }, { status: 404 })
      }
      logger.error('Error fetching founding member:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ founding_member: data })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/founding-members/[id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

