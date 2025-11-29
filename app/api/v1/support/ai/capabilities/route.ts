import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/ai/capabilities
 * Get AI customer service capabilities
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const category = searchParams.get('category')

    let query = adminSupabase
      .from('ai_customer_service_capabilities')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: false })
      .order('capability_name', { ascending: true })

    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (category) {
      query = query.eq('capability_category', category)
    }

    const { data: capabilities, error } = await query

    if (error) {
      logger.error('Error fetching capabilities:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ capabilities: capabilities || [] })
  } catch (error: any) {
    logger.error('Error fetching capabilities:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/ai/capabilities
 * Create a new AI capability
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
      return NextResponse.json({ error: 'Forbidden: No permission to create capabilities' }, { status: 403 })
    }

    const body = await request.json()
    const {
      tenant_id,
      capability_name,
      capability_category,
      capability_description,
      can_handle,
      requires_verification,
      auto_escalate,
      limitations,
      conditions,
      success_message_template,
      limitation_message_template,
      escalation_message_template,
      priority,
    } = body

    if (!capability_name || !capability_category) {
      return NextResponse.json({ error: 'Missing required fields: capability_name, capability_category' }, { status: 400 })
    }

    const { data: capability, error } = await adminSupabase
      .from('ai_customer_service_capabilities')
      .insert({
        tenant_id: tenant_id || null,
        capability_name,
        capability_category,
        capability_description: capability_description || null,
        can_handle: can_handle !== false,
        requires_verification: requires_verification || false,
        auto_escalate: auto_escalate || false,
        limitations: limitations || [],
        conditions: conditions || {},
        success_message_template: success_message_template || null,
        limitation_message_template: limitation_message_template || null,
        escalation_message_template: escalation_message_template || null,
        priority: priority || 0,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating capability:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ capability }, { status: 201 })
  } catch (error: any) {
    logger.error('Error creating capability:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

