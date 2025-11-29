import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/billing/usage/invoice-items
 * Generate usage-based invoice items for a billing period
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
      usage_period_start,
      usage_period_end,
      invoice_id
    } = body

    if (!tenant_id || !subscription_id || !usage_period_start || !usage_period_end) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, subscription_id, usage_period_start, usage_period_end' },
        { status: 400 }
      )
    }

    // Get subscription and plan
    const { data: subscription, error: subError } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        pricing_tiers:tier_id (
          tier_id,
          tier_name
        )
      `)
      .eq('subscription_id', subscription_id)
      .single()

    if (subError || !subscription) {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 })
    }

    // Get pricing rules for this plan
    const { data: pricingRules, error: rulesError } = await adminSupabase
      .from('billing_usage_pricing_rules')
      .select('*')
      .eq('plan_id', subscription.plan_id)
      .eq('is_active', true)

    if (rulesError) {
      logger.error('Error fetching pricing rules:', rulesError)
      return NextResponse.json({ error: rulesError.message }, { status: 500 })
    }

    // Get usage metrics for the period
    const { data: usageMetrics, error: usageError } = await adminSupabase
      .from('usage_metrics')
      .select('*')
      .eq('tenant_id', tenant_id)
      .gte('metric_date', usage_period_start)
      .lte('metric_date', usage_period_end)

    if (usageError) {
      logger.error('Error fetching usage metrics:', usageError)
      return NextResponse.json({ error: usageError.message }, { status: 500 })
    }

    // Group usage by metric type and calculate totals
    const usageByType: Record<string, number> = {}
    usageMetrics?.forEach(metric => {
      if (!usageByType[metric.metric_type]) {
        usageByType[metric.metric_type] = 0
      }
      usageByType[metric.metric_type] += parseFloat(metric.metric_value.toString())
    })

    // Generate invoice items for each metric type with pricing rules
    const invoiceItems = []
    for (const [metricType, unitsConsumed] of Object.entries(usageByType)) {
      const rule = pricingRules?.find(r => r.metric_type === metricType)
      if (!rule) continue

      const includedUnits = rule.included_units || 0
      const billableUnits = Math.max(unitsConsumed - includedUnits, 0)

      if (billableUnits <= 0) continue

      // Calculate price based on pricing model
      let unitPrice = rule.base_price_per_unit
      if (rule.pricing_model === 'tiered' && rule.tier_1_max) {
        if (billableUnits <= rule.tier_1_max) {
          unitPrice = rule.tier_1_price || unitPrice
        } else if (rule.tier_2_max && billableUnits <= rule.tier_2_max) {
          unitPrice = rule.tier_2_price || unitPrice
        } else {
          unitPrice = rule.tier_3_price || unitPrice
        }
      }

      const lineTotal = billableUnits * unitPrice

      invoiceItems.push({
        invoice_id: invoice_id || null,
        subscription_id,
        metric_type: metricType,
        usage_period_start,
        usage_period_end,
        units_consumed: unitsConsumed,
        included_units: includedUnits,
        unit_price: unitPrice,
        pricing_rule_id: rule.rule_id
      })
    }

    // Insert invoice items
    if (invoiceItems.length > 0) {
      const { data: insertedItems, error: insertError } = await adminSupabase
        .from('billing_usage_invoice_items')
        .insert(invoiceItems)
        .select()

      if (insertError) {
        logger.error('Error inserting invoice items:', insertError)
        return NextResponse.json({ error: insertError.message }, { status: 500 })
      }

      return NextResponse.json({
        items: insertedItems,
        total_items: insertedItems.length,
        total_amount: insertedItems.reduce((sum, item) => sum + parseFloat(item.line_total.toString()), 0)
      }, { status: 201 })
    }

    return NextResponse.json({ items: [], total_items: 0, total_amount: 0 })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/billing/usage/invoice-items:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/v1/billing/usage/invoice-items
 * Get usage invoice items with filters
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const invoiceId = searchParams.get('invoice_id')
    const subscriptionId = searchParams.get('subscription_id')
    const tenantId = searchParams.get('tenant_id')

    let query = adminSupabase
      .from('billing_usage_invoice_items')
      .select(`
        *,
        billing_invoices:invoice_id (
          invoice_id,
          invoice_number,
          status
        ),
        pricing_subscriptions:subscription_id (
          subscription_id,
          status
        )
      `)
      .order('created_at', { ascending: false })

    if (invoiceId) {
      query = query.eq('invoice_id', invoiceId)
    }
    if (subscriptionId) {
      query = query.eq('subscription_id', subscriptionId)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching usage invoice items:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Filter by tenant if provided (through subscription)
    let filteredData = data
    if (tenantId && data) {
      const { data: subscriptions } = await adminSupabase
        .from('pricing_subscriptions')
        .select('subscription_id')
        .eq('tenant_id', tenantId)

      const subscriptionIds = subscriptions?.map(s => s.subscription_id) || []
      filteredData = data.filter(item => subscriptionIds.includes(item.subscription_id))
    }

    return NextResponse.json({ items: filteredData || [] })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/billing/usage/invoice-items:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

