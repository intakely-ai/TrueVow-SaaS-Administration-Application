import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'

/**
 * GET /api/v1/support/automation-rules
 * Get all automation rules
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission - only admins can manage automation rules
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view automation rules' }, { status: 403 })
    }

    // For now, return hardcoded rules (in production, these would be stored in DB)
    const rules = [
      {
        rule_id: 'round_robin',
        name: 'Round Robin Assignment',
        description: 'Assign tickets to team members with the least open tickets',
        rule_type: 'round_robin',
        enabled: true,
        conditions: {},
        actions: { assign_method: 'round_robin' },
      },
      {
        rule_id: 'by_category',
        name: 'Assign by Category',
        description: 'Assign tickets based on category (technical → support, billing → admin)',
        rule_type: 'by_category',
        enabled: true,
        conditions: {},
        actions: {
          category_map: {
            technical: ['support'],
            billing: ['admin'],
            feature_request: ['admin'],
          },
        },
      },
      {
        rule_id: 'by_priority',
        name: 'Assign by Priority',
        description: 'High priority tickets → senior support, urgent → on-call',
        rule_type: 'by_priority',
        enabled: true,
        conditions: {},
        actions: {
          priority_map: {
            urgent: ['admin'],
            high: ['admin'],
          },
        },
      },
    ]

    return NextResponse.json({ rules })
  } catch (error: any) {
    console.error('Error fetching automation rules:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/v1/support/automation-rules
 * Create a new automation rule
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
      return NextResponse.json({ error: 'Forbidden: No permission to create automation rules' }, { status: 403 })
    }

    const body = await request.json()
    const { name, description, rule_type, enabled, conditions, actions } = body

    if (!name || !rule_type) {
      return NextResponse.json({ error: 'Missing required fields: name, rule_type' }, { status: 400 })
    }

    // TODO: Store in database table `support_automation_rules`
    // For now, return success
    const newRule = {
      rule_id: `rule_${Date.now()}`,
      name,
      description: description || '',
      rule_type,
      enabled: enabled !== false,
      conditions: conditions || {},
      actions: actions || {},
      created_at: new Date().toISOString(),
      created_by: user.id,
    }

    return NextResponse.json({ rule: newRule }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating automation rule:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

