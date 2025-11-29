import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/billing/prepaid/apply
 * Apply prepaid credits to an invoice
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { invoice_id, amount_to_apply } = body

    if (!invoice_id || !amount_to_apply || amount_to_apply <= 0) {
      return NextResponse.json(
        { error: 'Missing or invalid fields: invoice_id, amount_to_apply (must be > 0)' },
        { status: 400 }
      )
    }

    // Get invoice
    const { data: invoice, error: invoiceError } = await adminSupabase
      .from('billing_invoices')
      .select('*')
      .eq('invoice_id', invoice_id)
      .single()

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    // Get tenant balance
    const { data: balance, error: balanceError } = await adminSupabase
      .from('billing_prepaid_balance')
      .select('*')
      .eq('tenant_id', invoice.tenant_id)
      .single()

    if (balanceError || !balance) {
      return NextResponse.json({ error: 'Prepaid balance not found' }, { status: 404 })
    }

    const availableCredits = parseFloat(balance.available_credits.toString())
    if (amount_to_apply > availableCredits) {
      return NextResponse.json(
        { error: `Insufficient credits. Available: ${availableCredits}, Requested: ${amount_to_apply}` },
        { status: 400 }
      )
    }

    // Get active credits (FIFO - oldest first)
    const { data: credits, error: creditsError } = await adminSupabase
      .from('billing_prepaid_credits')
      .select('*')
      .eq('tenant_id', invoice.tenant_id)
      .eq('status', 'active')
      .order('purchased_at', { ascending: true })

    if (creditsError) {
      logger.error('Error fetching credits:', creditsError)
      return NextResponse.json({ error: creditsError.message }, { status: 500 })
    }

    // Apply credits (FIFO)
    let remainingToApply = amount_to_apply
    const appliedCredits = []

    for (const credit of credits || []) {
      if (remainingToApply <= 0) break

      const creditRemaining = parseFloat(credit.remaining_amount.toString())
      if (creditRemaining <= 0) continue

      const toApply = Math.min(remainingToApply, creditRemaining)
      const newUsedAmount = parseFloat(credit.used_amount.toString()) + toApply
      const newStatus = newUsedAmount >= parseFloat(credit.credit_amount.toString()) ? 'depleted' : 'active'

      await adminSupabase
        .from('billing_prepaid_credits')
        .update({
          used_amount: newUsedAmount,
          status: newStatus
        })
        .eq('credit_id', credit.credit_id)

      appliedCredits.push({
        credit_id: credit.credit_id,
        amount_applied: toApply
      })

      remainingToApply -= toApply
    }

    // Update balance
    const newUsedCredits = parseFloat(balance.used_credits.toString()) + amount_to_apply
    await adminSupabase
      .from('billing_prepaid_balance')
      .update({
        used_credits: newUsedCredits,
        last_updated: new Date().toISOString()
      })
      .eq('balance_id', balance.balance_id)

    // Update invoice
    const newAmountPaid = parseFloat(invoice.amount_paid.toString()) + amount_to_apply
    const newStatus = newAmountPaid >= parseFloat(invoice.total_amount.toString()) ? 'paid' : 'partially_paid'

    await adminSupabase
      .from('billing_invoices')
      .update({
        amount_paid: newAmountPaid,
        status: newStatus,
        updated_at: new Date().toISOString()
      })
      .eq('invoice_id', invoice_id)

    return NextResponse.json({
      message: `Applied ${amount_to_apply} credits to invoice`,
      applied_credits: appliedCredits,
      invoice_amount_paid: newAmountPaid,
      invoice_status: newStatus
    })
  } catch (error: any) {
    logger.error('Error in POST /api/v1/billing/prepaid/apply:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

