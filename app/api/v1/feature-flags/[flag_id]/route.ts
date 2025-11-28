import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'

/**
 * GET /api/v1/feature-flags/[flag_id]
 * Get a single feature flag
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { flag_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: flag, error } = await adminSupabase
      .from('system_feature_flags')
      .select('*')
      .eq('flag_id', params.flag_id)
      .single()

    if (error || !flag) {
      return NextResponse.json({ error: 'Feature flag not found' }, { status: 404 })
    }

    return NextResponse.json({ flag })
  } catch (error: any) {
    console.error('Error fetching feature flag:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * PATCH /api/v1/feature-flags/[flag_id]
 * Update a feature flag
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { flag_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get current flag for audit log
    const { data: currentFlag } = await adminSupabase
      .from('system_feature_flags')
      .select('*')
      .eq('flag_id', params.flag_id)
      .single()

    if (!currentFlag) {
      return NextResponse.json({ error: 'Feature flag not found' }, { status: 404 })
    }

    const body = await request.json()
    const {
      flag_name,
      flag_description,
      is_enabled_globally,
      enabled_for_tiers,
      enabled_for_tenants,
      rollout_percentage,
      is_active,
    } = body

    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    if (flag_name !== undefined) updateData.flag_name = flag_name
    if (flag_description !== undefined) updateData.flag_description = flag_description
    if (is_enabled_globally !== undefined) updateData.is_enabled_globally = is_enabled_globally
    if (enabled_for_tiers !== undefined) updateData.enabled_for_tiers = enabled_for_tiers
    if (enabled_for_tenants !== undefined) updateData.enabled_for_tenants = enabled_for_tenants
    if (rollout_percentage !== undefined) updateData.rollout_percentage = rollout_percentage
    if (is_active !== undefined) updateData.is_active = is_active

    const { data: flag, error } = await adminSupabase
      .from('system_feature_flags')
      .update(updateData)
      .eq('flag_id', params.flag_id)
      .select()
      .single()

    if (error) {
      console.error('Error updating feature flag:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Log audit event
    await adminSupabase.from('system_audit_log').insert({
      event_type: 'configuration',
      event_category: 'feature_flag',
      actor_type: 'system_admin',
      actor_email: user.email,
      target_type: 'feature_flag',
      target_id: params.flag_id,
      old_value: currentFlag,
      new_value: flag,
    } as any)

    return NextResponse.json({ flag })
  } catch (error: any) {
    console.error('Error updating feature flag:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/v1/feature-flags/[flag_id]
 * Delete (deactivate) a feature flag
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { flag_id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { error } = await adminSupabase
      .from('system_feature_flags')
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      })
      .eq('flag_id', params.flag_id)

    if (error) {
      console.error('Error deleting feature flag:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting feature flag:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

