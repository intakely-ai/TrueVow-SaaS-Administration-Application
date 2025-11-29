import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/leads/[lead_id]/convert-to-tenant
 * Convert a lead to a tenant account
 * 
 * This endpoint:
 * 1. Creates a core_tenants record
 * 2. Initializes tenant_settings, tenant_compliance, tenant_integrations
 * 3. Creates a pricing_subscriptions record
 * 4. Updates the lead with converted_to_tenant_id
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { lead_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get the lead
    const { data: lead, error: leadError } = await adminSupabase
      .from('sales_leads')
      .select('*')
      .eq('lead_id', params.lead_id)
      .is('deleted_at', null)
      .single()

    if (leadError || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    if (lead.converted_to_tenant_id) {
      return NextResponse.json(
        { error: 'Lead already converted to tenant', tenant_id: lead.converted_to_tenant_id },
        { status: 400 }
      )
    }

    const body = await request.json()
    const {
      plan_slug = 'free_trial',  // Default to free trial
      account_status = 'trial',
      trial_days = 14,
      region = 'US · CA',
    } = body

    // Generate tenant slug from firm name
    const slug = lead.firm_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')

    // Check if slug already exists
    const { data: existingTenant } = await adminSupabase
      .from('core_tenants')
      .select('tenant_id')
      .eq('slug', slug)
      .is('deleted_at', null)
      .single()

    if (existingTenant) {
      return NextResponse.json(
        { error: 'A tenant with this firm name already exists' },
        { status: 400 }
      )
    }

    // Calculate trial dates
    const trialStart = new Date()
    const trialEnd = new Date()
    trialEnd.setDate(trialEnd.getDate() + trial_days)

    // 1. Create core_tenants record
    const tenantData: any = {
      firm_name: lead.firm_name,
      firm_slug: slug,
      slug: slug,  // Also set slug field for compatibility
      primary_contact_email: lead.contact_email,
      primary_contact_name: lead.contact_name || null,
      primary_contact_phone: lead.contact_phone || null,
      account_status,
      region,
      practice_areas: lead.practice_areas || [],
      trial_start_date: account_status === 'trial' ? trialStart.toISOString().split('T')[0] : null,
      trial_end_date: account_status === 'trial' ? trialEnd.toISOString().split('T')[0] : null,
      tenant_database_url: `postgresql://tenant_${slug}@localhost:5432/tenant_${slug}`,  // Placeholder - will be set during provisioning
      created_by: user.id,
    }

    const { data: tenant, error: tenantError } = await adminSupabase
      .from('core_tenants')
      .insert(tenantData)
      .select()
      .single()

    if (tenantError) {
      logger.error('Error creating tenant:', tenantError)
      return NextResponse.json({ error: tenantError.message }, { status: 500 })
    }

    // 2. Get the plan
    const { data: plan } = await adminSupabase
      .from('pricing_tiers')
      .select('*')
      .eq('plan_slug', plan_slug)
      .eq('is_active', true)
      .single()

    if (!plan) {
      // Rollback tenant creation
      await adminSupabase.from('core_tenants').delete().eq('tenant_id', tenant.tenant_id)
      return NextResponse.json({ error: 'Plan not found' }, { status: 400 })
    }

    // 3. Create pricing_subscriptions record
    const billingCycleStart = new Date()
    const billingCycleEnd = new Date()
    billingCycleEnd.setMonth(billingCycleEnd.getMonth() + 1)

    const subscriptionData: any = {
      tenant_id: tenant.tenant_id,
      plan_id: plan.plan_id,
      status: account_status === 'trial' ? 'trialing' : 'active',
      billing_cycle_start: billingCycleStart.toISOString().split('T')[0],
      billing_cycle_end: billingCycleEnd.toISOString().split('T')[0],
      next_billing_date: billingCycleEnd.toISOString().split('T')[0],
      effective_price_monthly: plan.base_price_monthly,
      actual_price_monthly: plan.base_price_monthly,  // For compatibility
      currency: 'USD',
      created_by: user.id,
    }

    const { data: subscription, error: subscriptionError } = await adminSupabase
      .from('pricing_subscriptions')
      .insert(subscriptionData)
      .select()
      .single()

    if (subscriptionError) {
      logger.error('Error creating subscription:', subscriptionError)
      // Rollback tenant creation
      await adminSupabase.from('core_tenants').delete().eq('tenant_id', tenant.tenant_id)
      return NextResponse.json({ error: subscriptionError.message }, { status: 500 })
    }

    // 4. Initialize tenant_settings
    await adminSupabase.from('tenant_settings').insert({
      tenant_id: tenant.tenant_id,
      category: 'general',
      setting_key: 'firm_name',
      setting_value: lead.firm_name,
      setting_type: 'string',
      created_by: user.id,
    })

    // 5. Initialize tenant_compliance (if table exists)
    try {
      await adminSupabase.from('tenant_compliance').insert({
        tenant_id: tenant.tenant_id,
        tcpa_consent_text: 'Default TCPA consent text',
        hipaa_redaction_enabled: true,
        upl_disclaimer_text: 'Default UPL disclaimer',
        llm_enabled: false,  // Always false per compliance requirements
        created_by: user.id,
      })
    } catch (error) {
      // Table might not exist yet, that's okay
      logger.warn('tenant_compliance table might not exist:', error)
    }

    // 6. Initialize tenant_integrations (if table exists)
    try {
      await adminSupabase.from('tenant_integrations').insert({
        tenant_id: tenant.tenant_id,
        enabled_channels: ['phone', 'web_chat'],  // Default channels
        created_by: user.id,
      })
    } catch (error) {
      // Table might not exist yet, that's okay
      logger.warn('tenant_integrations table might not exist:', error)
    }

    // 7. Update lead with converted_to_tenant_id and move to 'won' stage
    await adminSupabase
      .from('sales_leads')
      .update({
        converted_to_tenant_id: tenant.tenant_id,
        converted_at: new Date().toISOString(),
        pipeline_stage: 'won',
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('lead_id', params.lead_id)

    // 8. Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'tenant_management',
      event_category: 'lead_converted',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'tenant',
      target_id: tenant.tenant_id,
      old_value: { lead_id: params.lead_id, pipeline_stage: lead.pipeline_stage },
      new_value: { tenant_id: tenant.tenant_id, account_status, plan_slug },
    } as any)

    return NextResponse.json({
      success: true,
      tenant: {
        tenant_id: tenant.tenant_id,
        firm_name: tenant.firm_name,
        slug: tenant.slug,
        account_status: tenant.account_status,
      },
      subscription: {
        subscription_id: subscription.subscription_id,
        plan_name: plan.plan_name,
        status: subscription.status,
      },
    })
  } catch (error: any) {
    logger.error('Error converting lead to tenant:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

