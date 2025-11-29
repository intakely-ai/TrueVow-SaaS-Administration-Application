import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/support/automation-rules
 * Get all automation rules
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission - only admins can manage automation rules
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to view automation rules')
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

    return createSuccessResponse({ rules  })
  } catch (error: any) {
    logger.error('Error fetching automation rules:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/support/automation-rules
 * Create a new automation rule
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_SETTINGS)
    if (!hasManagePermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to create automation rules')
    }

    const body = await request.json()
    const { name, description, rule_type, enabled, conditions, actions } = body

    if (!name || !rule_type) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: name, rule_type')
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

    return createSuccessResponse({ rule: newRule  }, 201)
  } catch (error: any) {
    logger.error('Error creating automation rule:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

