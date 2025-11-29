import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { formatCurrency } from '@/lib/utils/formatters'
import { logger } from '@/lib/api/logger';

/**
 * POST /api/cron/billing/dunning-workflow
 * 
 * Scheduled job to handle dunning workflows for failed payments
 * This endpoint should be called by a cron job (e.g., Vercel Cron, external scheduler)
 * 
 * Runs daily to:
 * 1. Find subscriptions with status 'past_due'
 * 2. Check retry schedule (e.g., retry on day 3, 7, 14 after due date)
 * 3. Attempt payment retry via Stripe
 * 4. Update subscription status based on retry result
 * 5. Suspend account if max retries exceeded
 * 6. Send notifications to tenants
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret (if using Vercel Cron or similar)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const today = new Date()
    const todayStr = today.toISOString().split('T')[0]
    const retriesAttempted: string[] = []
    const accountsSuspended: string[] = []
    const errors: string[] = []

    // Find all past_due subscriptions
    const { data: pastDueSubscriptions, error: subError } = await adminSupabase
      .from('pricing_subscriptions')
      .select(`
        *,
        core_tenants!inner(tenant_id, firm_name, primary_contact_email, account_status),
        billing_invoices!inner(invoice_id, invoice_number, due_date, total_amount, status)
      `)
      .eq('status', 'past_due')
      .is('deleted_at', null)
      .order('next_billing_date', { ascending: true })

    if (subError) {
      logger.error('Error fetching past_due subscriptions:', subError)
      return NextResponse.json({ error: subError.message }, { status: 500 })
    }

    if (!pastDueSubscriptions || pastDueSubscriptions.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No past_due subscriptions to process',
        subscriptions_processed: 0,
      })
    }

    // Process each past_due subscription
    for (const subscription of pastDueSubscriptions) {
      try {
        const tenant = subscription.core_tenants
        const invoice = subscription.billing_invoices?.[0]

        if (!invoice) {
          logger.warn(`No invoice found for subscription ${subscription.subscription_id}`)
          continue
        }

        const dueDate = new Date(invoice.due_date)
        const daysPastDue = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))

        // Dunning schedule: retry on day 3, 7, 14, suspend on day 30
        const retryDays = [3, 7, 14]
        const suspendDay = 30

        // Check if we should retry today
        const shouldRetry = retryDays.includes(daysPastDue)
        const shouldSuspend = daysPastDue >= suspendDay

        if (shouldSuspend) {
          // Suspend account
          await adminSupabase
            .from('core_tenants')
            .update({
              account_status: 'suspended',
              account_status_reason: `Account suspended due to payment failure. Invoice ${invoice.invoice_number} overdue by ${daysPastDue} days.`,
              updated_at: new Date().toISOString(),
            })
            .eq('tenant_id', tenant.tenant_id)

          // Update subscription status
          await adminSupabase
            .from('pricing_subscriptions')
            .update({
              status: 'cancelled',
              cancellation_reason: 'Payment failure - account suspended',
              cancelled_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('subscription_id', subscription.subscription_id)

          // Queue suspension notification
          await adminSupabase.from('system_notifications').insert({
            target_type: 'tenant',
            target_id: tenant.tenant_id,
            target_email: tenant.primary_contact_email,
            notification_type: 'system_alert',
            subject: `Account Suspended - Payment Required`,
            message: `Your account has been suspended due to payment failure. Invoice ${invoice.invoice_number} (${formatCurrency(invoice.total_amount)}) is ${daysPastDue} days overdue. Please update your payment method to restore service.`,
            delivery_method: 'email',
            priority: 'urgent',
          } as any)

          accountsSuspended.push(tenant.tenant_id)
        } else if (shouldRetry && subscription.stripe_customer_id) {
          // Attempt payment retry via Stripe
          try {
            const Stripe = (await import('stripe')).default
            const stripeSecretKey = process.env.STRIPE_SECRET_KEY

            if (!stripeSecretKey) {
              logger.error('STRIPE_SECRET_KEY not configured')
              errors.push(`Subscription ${subscription.subscription_id}: Stripe not configured`)
              continue
            }

            const stripe = new Stripe(stripeSecretKey, { apiVersion: '2024-11-20.acacia' })

            // Get default payment method for customer
            const customer = await stripe.customers.retrieve(subscription.stripe_customer_id as string)
            if (customer.deleted) {
              errors.push(`Subscription ${subscription.subscription_id}: Stripe customer deleted`)
              continue
            }

            // Get invoice from Stripe if available
            let stripeInvoiceId = invoice.stripe_invoice_id
            if (!stripeInvoiceId) {
              // Create invoice in Stripe if it doesn't exist
              const stripeInvoice = await stripe.invoices.create({
                customer: subscription.stripe_customer_id as string,
                amount: Math.round(invoice.total_amount * 100), // Convert to cents
                currency: (invoice.currency || 'usd').toLowerCase(),
                description: `Invoice ${invoice.invoice_number}`,
                metadata: {
                  invoice_id: invoice.invoice_id,
                  invoice_number: invoice.invoice_number,
                },
              })
              stripeInvoiceId = stripeInvoice.id

              // Update invoice with Stripe invoice ID
              await adminSupabase
                .from('billing_invoices')
                .update({ stripe_invoice_id: stripeInvoiceId })
                .eq('invoice_id', invoice.invoice_id)
            }

            // Attempt to pay the invoice
            const stripeInvoice = await stripe.invoices.retrieve(stripeInvoiceId as string)
            const paymentIntent = await stripe.invoices.pay(stripeInvoice.id, {
              expand: ['payment_intent'],
            })

            const retrySuccess = paymentIntent.status === 'paid'

            if (retrySuccess) {
              // Payment succeeded
              await adminSupabase
                .from('pricing_subscriptions')
                .update({
                  status: 'active',
                  updated_at: new Date().toISOString(),
                })
                .eq('subscription_id', subscription.subscription_id)

              await adminSupabase
                .from('billing_invoices')
                .update({
                  status: 'paid',
                  updated_at: new Date().toISOString(),
                })
                .eq('invoice_id', invoice.invoice_id)

              // Record payment
              await adminSupabase.from('billing_payments').insert({
                invoice_id: invoice.invoice_id,
                amount: invoice.total_amount,
                currency: invoice.currency || 'USD',
                payment_method: 'stripe',
                status: 'completed',
                payment_date: todayStr,
                transaction_id: `retry_${subscription.subscription_id}_${todayStr}`,
              })

              // Queue success notification
              await adminSupabase.from('system_notifications').insert({
                target_type: 'tenant',
                target_id: tenant.tenant_id,
                target_email: tenant.primary_contact_email,
                notification_type: 'billing_invoice',
                subject: `Payment Successful - ${invoice.invoice_number}`,
                message: `Your payment for invoice ${invoice.invoice_number} has been processed successfully. Your account is now active.`,
                delivery_method: 'email',
                priority: 'normal',
              } as any)
            } else {
              // Payment failed again
              // Queue retry failure notification
              await adminSupabase.from('system_notifications').insert({
                target_type: 'tenant',
                target_id: tenant.tenant_id,
                target_email: tenant.primary_contact_email,
                notification_type: 'payment_failed',
                subject: `Payment Retry Failed - Action Required`,
                message: `We attempted to charge your payment method for invoice ${invoice.invoice_number} (${formatCurrency(invoice.total_amount)}), but the payment failed. Please update your payment method to avoid account suspension. ${suspendDay - daysPastDue} days remaining before suspension.`,
                delivery_method: 'email',
                priority: 'high',
              } as any)
            }

            retriesAttempted.push(subscription.subscription_id)
          } catch (stripeError: any) {
            logger.error(`Stripe retry error for subscription ${subscription.subscription_id}:`, { stripeError })
            errors.push(`Subscription ${subscription.subscription_id}: Stripe error - ${stripeError.message}`)
          }
        } else if (daysPastDue > 0 && daysPastDue < suspendDay && !retryDays.includes(daysPastDue)) {
          // Send reminder notification (not a retry day, but still past due)
          await adminSupabase.from('system_notifications').insert({
            target_type: 'tenant',
            target_id: tenant.tenant_id,
            target_email: tenant.primary_contact_email,
            notification_type: 'payment_failed',
            subject: `Payment Reminder - Invoice ${invoice.invoice_number}`,
            message: `Your invoice ${invoice.invoice_number} (${formatCurrency(invoice.total_amount)}) is ${daysPastDue} day${daysPastDue !== 1 ? 's' : ''} overdue. Please update your payment method to avoid service interruption.`,
            delivery_method: 'email',
            priority: 'normal',
          } as any)
        }
      } catch (error: any) {
        logger.error(`Error processing subscription ${subscription.subscription_id}:`, { error })
        errors.push(`Subscription ${subscription.subscription_id}: ${error.message}`)
      }
    }

    return NextResponse.json({
      success: true,
      subscriptions_processed: pastDueSubscriptions.length,
      retries_attempted: retriesAttempted.length,
      accounts_suspended: accountsSuspended.length,
      suspended_tenant_ids: accountsSuspended,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error: any) {
    logger.error('Error in dunning workflow job:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

