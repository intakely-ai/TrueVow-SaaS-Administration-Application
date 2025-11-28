import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/feature-flags
 * Get all feature flags
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: flags, error } = await adminSupabase
      .from('system_feature_flags')
      .select('*')
      .eq('is_active', true)
      .order('flag_name', { ascending: true })

    if (error) {
      console.error('Error fetching feature flags:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ flags: flags || [] })
  } catch (error: any) {
    console.error('Error fetching feature flags:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/feature-flags
 * Create a new feature flag
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      flag_key,
      flag_name,
      flag_description,
      is_enabled_globally,
      enabled_for_tiers,
      enabled_for_tenants,
      rollout_percentage,
    } = body

    if (!flag_key || !flag_name) {
      return NextResponse.json({ error: 'Missing flag_key or flag_name' }, { status: 400 })
    }

    const { data: flag, error } = await adminSupabase
      .from('system_feature_flags')
      .insert({
        flag_key,
        flag_name,
        flag_description: flag_description || null,
        is_enabled_globally: is_enabled_globally || false,
        enabled_for_tiers: enabled_for_tiers || [],
        enabled_for_tenants: enabled_for_tenants || [],
        rollout_percentage: rollout_percentage || 0,
        is_active: true,
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating feature flag:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'feature_flag',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'feature_flag',
      target_id: flag.flag_id,
      new_value: { flag_key, flag_name, is_enabled_globally },
    } as any)

    return NextResponse.json({ flag }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating feature flag:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

