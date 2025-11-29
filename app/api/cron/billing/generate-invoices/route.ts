import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { formatCurrency } from '@/lib/utils/formatters'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/cron/billing/generate-invoices
 * 
 * Scheduled job to generate invoices for active subscriptions
 * This endpoint should be called by a cron job (e.g., Vercel Cron, external scheduler)
 * 
 * Runs daily to:
 * 1. Find subscriptions with next_billing_date = today
 * 2. Generate invoice for each subscription
 * 3. Update subscription billing cycle dates
 * 4. Send invoice notifications
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret (if using Vercel Cron or similar)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const today = new Date().toISOString().split('T')[0]
    const invoicesGenerated: string[] = []
    const errors: string[] = []

    // Find all subscriptions that need invoicing today
    const { data: subscriptions, error: subError } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        pricing_tiers!inner(*),
        core_tenants!inner(firm_name, primary_contact_email)
      `)
      .eq('status', 'active')
      .eq('next_billing_date', today)
      .is('deleted_at', null)

    if (subError) {
      logger.error('Error fetching subscriptions:', subError)
      return NextResponse.json({ error: subError.message }, { status: 500 })
    }

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No subscriptions due for invoicing today',
        invoices_generated: 0,
      })
    }

    // Generate invoice for each subscription
    for (const subscription of subscriptions) {
      try {
        const plan = subscription.pricing_tiers
        const tenant = subscription.core_tenants

        // Calculate invoice amount
        const subtotal = parseFloat(String(subscription.effective_price_monthly || subscription.actual_price_monthly || 0))
        const discount = parseFloat(String(subscription.discount_amount || 0))
        const subtotalAfterDiscount = subtotal - discount

        // Calculate tax
        const { calculateTax } = await import('@/lib/billing/taxCalculator')
        const taxCalculation = await calculateTax(
          subscription.tenant_id,
          subtotalAfterDiscount,
          subscription.tax_exempt || false
        )

        const total = subtotalAfterDiscount + taxCalculation.taxAmount

        // Generate invoice number (format: INV-YYYYMMDD-XXXX)
        const invoiceNumber = `INV-${today.replace(/-/g, '')}-${subscription.subscription_id.substring(0, 4).toUpperCase()}`

        // Create invoice
        const { data: invoice, error: invoiceError } = await adminSupabase
          .from('billing_invoices')
          .insert({
            tenant_id: subscription.tenant_id,
            invoice_number: invoiceNumber,
            invoice_date: today,
            due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from today
            subtotal_amount: subtotal,
            tax_amount: taxCalculation.taxAmount,
            tax_rate: taxCalculation.taxRate,
            tax_type: taxCalculation.taxType,
            discount_amount: discount,
            total_amount: total,
            currency: subscription.currency || 'USD',
            status: 'pending',
            billing_period_start: subscription.billing_cycle_start,
            billing_period_end: subscription.billing_cycle_end,
            stripe_invoice_id: null, // Will be set when synced with Stripe
          })
          .select()
          .single()

        if (invoiceError) {
          logger.error(`Error creating invoice for subscription ${subscription.subscription_id}:`, { invoiceError })
          errors.push(`Subscription ${subscription.subscription_id}: ${invoiceError.message}`)
          continue
        }

        // Create invoice line item
        await adminSupabase.from('billing_invoice_line_items').insert({
          invoice_id: invoice.invoice_id,
          line_item_number: 1,
          line_item_type: 'subscription',
          description: `${plan.plan_name} - ${subscription.billing_cycle_start} to ${subscription.billing_cycle_end}`,
          quantity: 1,
          unit_price: subtotal,
          line_total: subtotal,
        })

        // Update subscription billing cycle
        const newBillingCycleStart = new Date(subscription.billing_cycle_end)
        newBillingCycleStart.setDate(newBillingCycleStart.getDate() + 1)
        const newBillingCycleEnd = new Date(newBillingCycleStart)
        newBillingCycleEnd.setMonth(newBillingCycleEnd.getMonth() + 1)
        newBillingCycleEnd.setDate(0) // Last day of next month

        const nextBillingDate = new Date(newBillingCycleEnd)
        nextBillingDate.setDate(nextBillingDate.getDate() + 1)

        await adminSupabase
          .from('pricing_subscriptions')
          .update({
            billing_cycle_start: newBillingCycleStart.toISOString().split('T')[0],
            billing_cycle_end: newBillingCycleEnd.toISOString().split('T')[0],
            next_billing_date: nextBillingDate.toISOString().split('T')[0],
            updated_at: new Date().toISOString(),
          })
          .eq('subscription_id', subscription.subscription_id)

        // Queue notification (will be sent by notification service)
        await adminSupabase.from('system_notifications').insert({
          target_type: 'tenant',
          target_id: subscription.tenant_id,
          target_email: tenant.primary_contact_email,
          notification_type: 'billing_invoice',
          subject: `Invoice ${invoiceNumber} - ${tenant.firm_name}`,
          message: `Your invoice ${invoiceNumber} for ${formatCurrency(total)} is ready. Due date: ${invoice.due_date}`,
          delivery_method: 'email',
          priority: 'normal',
        } as any)

        invoicesGenerated.push(invoice.invoice_id)
      } catch (error: any) {
        logger.error(`Error processing subscription ${subscription.subscription_id}:`, { error })
        errors.push(`Subscription ${subscription.subscription_id}: ${error.message}`)
      }
    }

    return NextResponse.json({
      success: true,
      invoices_generated: invoicesGenerated.length,
      invoice_ids: invoicesGenerated,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error: any) {
    logger.error('Error in billing invoice generation job:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

