import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import Stripe from 'stripe'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-11-20.acacia',
})

/**
 * POST /api/v1/billing/stripe/create-subscription
 * Create a Stripe subscription for a tenant
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tenant_id, price_id, payment_method_id } = body

    if (!tenant_id || !price_id) {
      return NextResponse.json(
        { error: 'Missing required fields: tenant_id, price_id' },
        { status: 400 }
      )
    }

    // Get tenant info
    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id, firm_name, primary_contact_email')
      .eq('tenant_id', tenant_id)
      .single()

    if (tenantError || !tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Create or get Stripe customer
    let customerId: string

    // Check if tenant already has a Stripe customer ID
    const { data: existingSubscription } = await adminSupabase
      .from('pricing_subscriptions')
      .select('stripe_customer_id')
      .eq('tenant_id', tenant_id)
      .single()

    if (existingSubscription?.stripe_customer_id) {
      customerId = existingSubscription.stripe_customer_id
    } else {
      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: tenant.primary_contact_email,
        name: tenant.firm_name,
        metadata: {
          tenant_id: tenant_id,
        },
      })
      customerId = customer.id
    }

    // Attach payment method if provided
    if (payment_method_id) {
      await stripe.paymentMethods.attach(payment_method_id, {
        customer: customerId,
      })
      await stripe.customers.update(customerId, {
        invoice_settings: {
          default_payment_method: payment_method_id,
        },
      })
    }

    // Create subscription
    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: price_id }],
      metadata: {
        tenant_id: tenant_id,
      },
      expand: ['latest_invoice.payment_intent'],
    })

    // Store subscription in database
    await adminSupabase.from('pricing_subscriptions').upsert({
      tenant_id: tenant_id,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      status: subscription.status,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'tenant_id',
    })

    return NextResponse.json({
      subscription_id: subscription.id,
      customer_id: customerId,
      status: subscription.status,
    })
  } catch (error: any) {
    logger.error('Error creating Stripe subscription:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

