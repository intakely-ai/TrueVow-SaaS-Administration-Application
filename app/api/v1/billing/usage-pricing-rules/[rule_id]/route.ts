import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/billing/usage-pricing-rules/[rule_id]
 * Get specific usage pricing rule
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { rule_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data, error } = await adminSupabase
      .from('billing_usage_pricing_rules')
      .select(`
        *,
        pricing_tiers:tier_id (
          tier_id,
          tier_name,
          tier_code
        )
      `)
      .eq('rule_id', params.rule_id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Rule not found' }, { status: 404 })
      }
      logger.error('Error fetching usage pricing rule:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ rule: data })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/billing/usage-pricing-rules/[rule_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PUT /api/v1/billing/usage-pricing-rules/[rule_id]
 * Update usage pricing rule
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { rule_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const updateData: any = {
      updated_by: user.id,
      updated_at: new Date().toISOString()
    }

    // Only update provided fields
    if (body.pricing_model !== undefined) updateData.pricing_model = body.pricing_model
    if (body.base_price_per_unit !== undefined) updateData.base_price_per_unit = body.base_price_per_unit
    if (body.included_units !== undefined) updateData.included_units = body.included_units
    if (body.tier_1_max !== undefined) updateData.tier_1_max = body.tier_1_max
    if (body.tier_1_price !== undefined) updateData.tier_1_price = body.tier_1_price
    if (body.tier_2_max !== undefined) updateData.tier_2_max = body.tier_2_max
    if (body.tier_2_price !== undefined) updateData.tier_2_price = body.tier_2_price
    if (body.tier_3_price !== undefined) updateData.tier_3_price = body.tier_3_price
    if (body.is_active !== undefined) updateData.is_active = body.is_active
    if (body.effective_date !== undefined) updateData.effective_date = body.effective_date
    if (body.expires_date !== undefined) updateData.expires_date = body.expires_date

    const { data, error } = await adminSupabase
      .from('billing_usage_pricing_rules')
      .update(updateData)
      .eq('rule_id', params.rule_id)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Rule not found' }, { status: 404 })
      }
      logger.error('Error updating usage pricing rule:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ rule: data })
  } catch (error: any) {
    logger.error('Error in PUT /api/v1/billing/usage-pricing-rules/[rule_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/billing/usage-pricing-rules/[rule_id]
 * Delete usage pricing rule (soft delete by setting is_active = false)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { rule_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data, error } = await adminSupabase
      .from('billing_usage_pricing_rules')
      .update({
        is_active: false,
        updated_by: user.id,
        updated_at: new Date().toISOString()
      })
      .eq('rule_id', params.rule_id)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Rule not found' }, { status: 404 })
      }
      logger.error('Error deleting usage pricing rule:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ message: 'Rule deactivated successfully', rule: data })
  } catch (error: any) {
    logger.error('Error in DELETE /api/v1/billing/usage-pricing-rules/[rule_id]:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

