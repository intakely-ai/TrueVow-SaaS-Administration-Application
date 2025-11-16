/**
 * TrueVow SaaS Admin - Supabase Client Configuration
 * 
 * This file configures the Supabase client for the centralized admin database.
 * 
 * Database: TrueVow-Saas-Admin
 * Access: TrueVow internal staff only
 */

import { createClient } from '@supabase/supabase-js'

// Validate environment variables
// In Next.js 14, client-side env vars need NEXT_PUBLIC_ prefix
// But we also support the non-prefixed version for server-side
const supabaseUrl = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL || process.env.ADMIN_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY || process.env.ADMIN_SUPABASE_ANON_KEY

// Debug logging (only in development)
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  console.log('🔧 Supabase Client Initialization:')
  console.log('  NEXT_PUBLIC_ADMIN_SUPABASE_URL:', process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL ? '✅ Set' : '❌ Missing')
  console.log('  ADMIN_SUPABASE_URL:', process.env.ADMIN_SUPABASE_URL ? '✅ Set' : '❌ Missing')
  console.log('  NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY:', process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY ? '✅ Set' : '❌ Missing')
  console.log('  ADMIN_SUPABASE_ANON_KEY:', process.env.ADMIN_SUPABASE_ANON_KEY ? '✅ Set' : '❌ Missing')
  console.log('  Final URL:', supabaseUrl ? '✅ ' + supabaseUrl.substring(0, 30) + '...' : '❌ Missing')
  console.log('  Final Key:', supabaseAnonKey ? '✅ ' + supabaseAnonKey.substring(0, 20) + '...' : '❌ Missing')
}

if (!supabaseUrl) {
  const errorMsg = 'Missing ADMIN_SUPABASE_URL environment variable. Add it to .env.local as ADMIN_SUPABASE_URL or NEXT_PUBLIC_ADMIN_SUPABASE_URL'
  console.error('❌', errorMsg)
  throw new Error(errorMsg)
}

if (!supabaseAnonKey) {
  const errorMsg = 'Missing ADMIN_SUPABASE_ANON_KEY environment variable. Add it to .env.local as ADMIN_SUPABASE_ANON_KEY or NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY'
  console.error('❌', errorMsg)
  throw new Error(errorMsg)
}

// =====================================================
// CLIENT-SIDE: Admin Supabase Client (with Anon Key)
// =====================================================
// Use this in React components, API routes with user context
// Respects Row Level Security (RLS) policies

export const adminSupabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
)

// =====================================================
// SERVER-SIDE: Admin Supabase Client (with Service Role Key)
// =====================================================
// Use this for backend operations that bypass RLS
// NEVER expose this to the client

let adminSupabaseService: ReturnType<typeof createClient> | null = null

if (process.env.ADMIN_SUPABASE_SERVICE_KEY) {
  adminSupabaseService = createClient(
    process.env.ADMIN_SUPABASE_URL,
    process.env.ADMIN_SUPABASE_SERVICE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    }
  )
}

export { adminSupabaseService }

// =====================================================
// HELPER FUNCTIONS
// =====================================================

/**
 * Check if a tenant exists
 */
export async function tenantExists(tenantId: string): Promise<boolean> {
  const { data, error } = await adminSupabase
    .from('tenant_accounts')
    .select('tenant_id')
    .eq('tenant_id', tenantId)
    .single()

  return !error && !!data
}

/**
 * Get tenant with subscription details
 */
export async function getTenantOverview(tenantId: string) {
  const { data, error } = await adminSupabase
    .from('view_tenant_overview')
    .select('*')
    .eq('tenant_id', tenantId)
    .single()

  if (error) throw error
  return data
}

/**
 * Get all active tenants
 */
export async function getActiveTenants() {
  const { data, error } = await adminSupabase
    .from('tenant_accounts')
    .select('*')
    .in('account_status', ['trial', 'active'])
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Get monthly recurring revenue (MRR)
 */
export async function getMonthlyRevenue() {
  const { data, error } = await adminSupabase
    .from('view_revenue_metrics')
    .select('*')
    .order('month', { ascending: false })
    .limit(12)

  if (error) throw error
  return data
}

/**
 * Get tenant usage for current month
 */
export async function getTenantUsage(tenantId: string) {
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const { data, error } = await adminSupabase
    .from('usage_metrics')
    .select('*')
    .eq('tenant_id', tenantId)
    .gte('date', startOfMonth.toISOString().split('T')[0])

  if (error) throw error

  // Aggregate by metric type
  const usage: Record<string, number> = {}
  
  data.forEach((metric) => {
    if (!usage[metric.metric_type]) {
      usage[metric.metric_type] = 0
    }
    usage[metric.metric_type] += parseFloat(metric.metric_value)
  })

  return usage
}

/**
 * Check if feature flag is enabled for tenant
 */
export async function isFeatureEnabled(
  tenantId: string,
  flagKey: string
): Promise<boolean> {
  const { data: flag, error } = await adminSupabase
    .from('system_feature_flags')
    .select('*')
    .eq('flag_key', flagKey)
    .single()

  if (error || !flag.is_active) return false

  // Check if globally enabled
  if (flag.is_enabled_globally) return true

  // Check if explicitly enabled for this tenant
  if (flag.enabled_for_tenants?.includes(tenantId)) return true

  // Check if tenant's tier is enabled
  const tenant = await getTenantOverview(tenantId)
  if (flag.enabled_for_tiers?.includes(tenant.tier_name)) return true

  // Check if tenant is explicitly disabled
  if (flag.disabled_for_tenants?.includes(tenantId)) return false

  return false
}

/**
 * Update tenant account status
 */
export async function updateTenantStatus(
  tenantId: string,
  newStatus: string,
  reason?: string
) {
  if (!adminSupabaseService) {
    throw new Error('Service role key not configured')
  }

  const { data, error } = await adminSupabaseService
    .from('tenant_accounts')
    .update({
      account_status: newStatus,
      account_status_reason: reason,
      updated_at: new Date().toISOString()
    } as any)
    .eq('tenant_id', tenantId)
    .select()
    .single()

  if (error) throw error

  // Log to audit trail
  await adminSupabaseService.from('system_audit_log').insert({
    event_type: 'account_status_changed',
    event_category: 'tenant_management',
    actor_type: 'system_admin',
    target_type: 'tenant',
    target_id: tenantId,
    new_value: { status: newStatus, reason }
  } as any)

  return data
}

/**
 * Create a new tenant account
 */
export async function createTenant(tenantData: {
  firm_name: string
  firm_slug: string
  primary_contact_email: string
  primary_contact_phone?: string
  plan_slug?: string
}) {
  if (!adminSupabaseService) {
    throw new Error('Service role key not configured')
  }

  // Create tenant account
  const { data: tenant, error: tenantError } = await adminSupabaseService
    .from('tenant_accounts')
    .insert({
      ...tenantData,
      account_status: 'trial',
      trial_start_date: new Date().toISOString().split('T')[0],
      trial_end_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
      tenant_database_url: `postgresql://supabase.co/truevow-${tenantData.firm_slug}-app`
    } as any)
    .select()
    .single()

  if (tenantError) throw tenantError

  // Assign to plan
  const planSlug = tenantData.plan_slug || 'free-trial'
  const { data: plan } = await adminSupabaseService
    .from('subscription_plans')
    .select('plan_id, base_price_monthly')
    .eq('plan_slug', planSlug)
    .single()

  if (plan && tenant) {
    await adminSupabaseService.from('subscription_tenants').insert({
      tenant_id: (tenant as any).tenant_id,
      plan_id: (plan as any).plan_id,
      status: 'active',
      billing_cycle_start: new Date().toISOString().split('T')[0],
      billing_cycle_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
      actual_price_monthly: (plan as any).base_price_monthly
    } as any)
  }

  // Log to audit trail
  if (tenant) {
    await adminSupabaseService.from('system_audit_log').insert({
      event_type: 'tenant_created',
      event_category: 'tenant_management',
      actor_type: 'system_admin',
      target_type: 'tenant',
      target_id: (tenant as any).tenant_id,
      new_value: { firm_name: (tenant as any).firm_name, plan: planSlug }
    } as any)
  }

  return tenant
}

// =====================================================
// TYPE DEFINITIONS
// =====================================================

export type TenantAccount = {
  tenant_id: string
  firm_name: string
  firm_slug: string
  primary_contact_email: string
  account_status: string
  trial_end_date?: string
  created_at: string
}

export type SubscriptionPlan = {
  plan_id: string
  plan_name: string
  plan_slug: string
  base_price_monthly: number
  tier_name: string
}

export type UsageMetric = {
  metric_id: string
  tenant_id: string
  date: string
  metric_type: string
  metric_value: number
  limit_value?: number
  limit_exceeded: boolean
}

