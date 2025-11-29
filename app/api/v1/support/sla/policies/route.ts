import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/sla/policies
 * Get SLA policies
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const priorityLevel = searchParams.get('priority_level')

    let query = adminSupabase
      .from('support_sla_policies')
      .select('*')
      .eq('is_active', true)
      .order('priority_level', { ascending: true })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (priorityLevel) {
      query = query.eq('priority_level', priorityLevel)
    }

    const { data: policies, error } = await query

    if (error) {
      logger.error('Error fetching SLA policies:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ policies: policies || [] })
  } catch (error: any) {
    logger.error('Error fetching SLA policies:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/sla/policies
 * Create or update SLA policy
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to manage SLA policies' }, { status: 403 })
    }

    const body = await request.json()
    const {
      tenant_id,
      policy_name,
      priority_level,
      first_response_sla_minutes,
      resolution_sla_hours,
      escalation_tiers,
      applies_to_categories,
      applies_to_channels,
      business_hours_enabled,
      business_hours_start,
      business_hours_end,
      business_days,
      timezone,
    } = body

    if (!policy_name || !priority_level || !first_response_sla_minutes) {
      return NextResponse.json({ error: 'Missing required fields: policy_name, priority_level, first_response_sla_minutes' }, { status: 400 })
    }

    // Default escalation tiers if not provided
    const defaultTiers = escalation_tiers || [
      { tier: 1, time_minutes: 30, escalate_to: 'team', notification_channels: ['email', 'slack'] },
      { tier: 2, time_minutes: 60, escalate_to: 'cs_rep', notification_channels: ['email', 'slack', 'sms'] },
      { tier: 3, time_minutes: 90, escalate_to: 'senior_manager', notification_channels: ['email', 'slack', 'sms'] },
      { tier: 4, time_minutes: 180, escalate_to: 'senior_management', notification_channels: ['email', 'slack', 'sms'] },
    ]

    const { data: policy, error } = await adminSupabase
      .from('support_sla_policies')
      .insert({
        tenant_id: tenant_id || null,
        policy_name,
        priority_level,
        first_response_sla_minutes,
        resolution_sla_hours: resolution_sla_hours || null,
        escalation_tiers: defaultTiers,
        applies_to_categories: applies_to_categories || [],
        applies_to_channels: applies_to_channels || [],
        business_hours_enabled: business_hours_enabled !== false,
        business_hours_start: business_hours_start || '09:00:00',
        business_hours_end: business_hours_end || '17:00:00',
        business_days: business_days || [1, 2, 3, 4, 5],
        timezone: timezone || 'UTC',
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating SLA policy:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ policy }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating SLA policy:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

