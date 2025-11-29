import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/billing/prepaid/credits
 * Purchase prepaid credits for a tenant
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
      credit_amount,
      credit_type = 'general',
      expires_at,
      purchase_invoice_id,
      notes
    } = body

    if (!tenant_id || !credit_amount || credit_amount <= 0) {
      return NextResponse.json(
        { error: 'Missing or invalid fields: tenant_id, credit_amount (must be > 0)' },
        { status: 400 }
      )
    }

    // Verify tenant exists
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('tenant_id', tenant_id)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Create credit record
    const { data: credit, error: creditError } = await adminSupabase
      .from('billing_prepaid_credits')
      .insert({
        tenant_id,
        credit_amount,
        credit_type,
        expires_at,
        purchase_invoice_id,
        notes,
        status: 'active'
      })
      .select()
      .single()

    if (creditError) {
      logger.error('Error creating prepaid credit:', creditError)
      return NextResponse.json({ error: creditError.message }, { status: 500 })
    }

    // Update or create balance record
    const { data: existingBalance } = await adminSupabase
      .from('billing_prepaid_balance')
      .select('*')
      .eq('tenant_id', tenant_id)
      .single()

    if (existingBalance) {
      // Update existing balance
      const { error: updateError } = await adminSupabase
        .from('billing_prepaid_balance')
        .update({
          total_credits: parseFloat(existingBalance.total_credits.toString()) + credit_amount,
          last_updated: new Date().toISOString()
        })
        .eq('balance_id', existingBalance.balance_id)

      if (updateError) {
        logger.error('Error updating prepaid balance:', updateError)
        // Don't fail the request, just log the error
      }
    } else {
      // Create new balance record
      await adminSupabase
        .from('billing_prepaid_balance')
        .insert({
          tenant_id,
          total_credits: credit_amount,
          used_credits: 0
        })
    }

    return NextResponse.json({ credit }, { status: 201 })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/billing/prepaid/credits:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/billing/prepaid/credits
 * Get prepaid credits with filters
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
    const creditType = searchParams.get('credit_type')

    let query = adminSupabase
      .from('billing_prepaid_credits')
      .select('*')
      .order('purchased_at', { ascending: false })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }
    if (status) {
      query = query.eq('status', status)
    }
    if (creditType) {
      query = query.eq('credit_type', creditType)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching prepaid credits:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ credits: data || [] })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/billing/prepaid/credits:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

