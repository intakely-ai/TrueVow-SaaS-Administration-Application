import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import Stripe from 'stripe'
import { logger } from '@/lib/api/logger';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-11-20.acacia',
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

/**
 * POST /api/v1/billing/stripe/webhook
 * Handle Stripe webhook events
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get('stripe-signature')

    if (!signature || !webhookSecret) {
      return NextResponse.json({ error: 'Missing signature or webhook secret' }, { status: 400 })
    }

    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err: any) {
      logger.error('Webhook signature verification failed:', err.message)
      return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 })
    }

    // Handle different event types
    switch (event.type) {
      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object as Stripe.Invoice)
        break
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice)
        break
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object as Stripe.Subscription)
        break
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent)
        break
      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent)
        break
      default:
        logger.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error: any) {
    logger.error('Error processing webhook:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

async function handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
  try {
    const tenantId = invoice.metadata?.tenant_id
    if (!tenantId) {
      logger.error('No tenant_id in invoice metadata')
      return
    }

    // Update invoice status
    await adminSupabase
      .from('billing_invoices')
      .update({
        status: 'paid',
        amount_paid: invoice.amount_paid / 100, // Convert from cents
        paid_at: new Date(invoice.status_transitions?.paid_at * 1000).toISOString(),
        stripe_invoice_id: invoice.id,
        stripe_charge_id: invoice.charge as string,
        updated_at: new Date().toISOString(),
      })
      .eq('stripe_invoice_id', invoice.id)
      .or(`tenant_id.eq.${tenantId},stripe_invoice_id.is.null`)

    // Create payment record
    await adminSupabase.from('billing_payments').insert({
      tenant_id: tenantId,
      amount: invoice.amount_paid / 100,
      currency: invoice.currency.toUpperCase(),
      payment_method: 'stripe',
      status: 'completed',
      stripe_payment_intent_id: invoice.payment_intent as string,
      stripe_charge_id: invoice.charge as string,
      payment_date: new Date().toISOString(),
    })
  } catch (error) {
    logger.error('Error handling invoice payment succeeded:', error)
  }
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  try {
    const tenantId = invoice.metadata?.tenant_id
    if (!tenantId) return

    await adminSupabase
      .from('billing_invoices')
      .update({
        status: 'overdue',
        updated_at: new Date().toISOString(),
      })
      .eq('stripe_invoice_id', invoice.id)
  } catch (error) {
    logger.error('Error handling invoice payment failed:', error)
  }
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  try {
    const tenantId = subscription.metadata?.tenant_id
    if (!tenantId) return

    // Update subscription in database
    await adminSupabase
      .from('pricing_subscriptions')
      .update({
        status: subscription.status,
        current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
        current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
        stripe_subscription_id: subscription.id,
        updated_at: new Date().toISOString(),
      })
      .eq('tenant_id', tenantId)
  } catch (error) {
    logger.error('Error handling subscription updated:', error)
  }
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  try {
    const tenantId = subscription.metadata?.tenant_id
    if (!tenantId) return

    await adminSupabase
      .from('pricing_subscriptions')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('tenant_id', tenantId)
  } catch (error) {
    logger.error('Error handling subscription deleted:', error)
  }
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  try {
    const tenantId = paymentIntent.metadata?.tenant_id
    if (!tenantId) return

    // Payment intent succeeded - invoice webhook will handle the rest
    logger.log(`Payment intent succeeded for tenant ${tenantId}`)
  } catch (error) {
    logger.error('Error handling payment intent succeeded:', error)
  }
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  try {
    const tenantId = paymentIntent.metadata?.tenant_id
    if (!tenantId) return

    await adminSupabase.from('billing_payments').insert({
      tenant_id: tenantId,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency.toUpperCase(),
      payment_method: 'stripe',
      status: 'failed',
      stripe_payment_intent_id: paymentIntent.id,
      failure_code: paymentIntent.last_payment_error?.code || 'unknown',
      failure_message: paymentIntent.last_payment_error?.message || 'Payment failed',
    })
  } catch (error) {
    logger.error('Error handling payment intent failed:', error)
  }
}

