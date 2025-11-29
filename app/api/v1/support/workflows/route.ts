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
 * GET /api/v1/support/workflows
 * Get all automation workflows
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_AUTOMATION_RULES)
    if (!hasManagePermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to view workflows')
    }

    const { searchParams } = new URL(request.url)
    const isActive = searchParams.get('is_active')
    const triggerType = searchParams.get('trigger_type')

    let query = adminSupabase
      .from('support_automation_workflows')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    if (triggerType) {
      query = query.eq('trigger_type', triggerType)
    }

    const { data: workflows, error } = await query

    if (error) {
      logger.error('Error fetching workflows:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ workflows: workflows || []  })
  } catch (error: any) {
    logger.error('Error fetching workflows:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/support/workflows
 * Create a new automation workflow
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasManagePermission = await hasPermission(user.id, Permissions.MANAGE_AUTOMATION_RULES)
    if (!hasManagePermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to create workflows')
    }

    const body = await request.json()
    const { workflow_name, workflow_description, workflow_definition, trigger_type, is_active, is_draft } = body

    if (!workflow_name || !workflow_definition || !trigger_type) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: workflow_name, workflow_definition, trigger_type')
    }

    // Validate workflow_definition structure
    if (!workflow_definition.nodes || !Array.isArray(workflow_definition.nodes)) {
      throw ApiErrors.BAD_REQUEST('Invalid workflow_definition: missing nodes array')
    }

    const { data: workflow, error } = await adminSupabase
      .from('support_automation_workflows')
      .insert({
        workflow_name,
        workflow_description: workflow_description || null,
        workflow_definition,
        trigger_type,
        is_active: is_active !== false,
        is_draft: is_draft || false,
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating workflow:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ workflow  }, 201)
  } catch (error: any) {
    logger.error('Error creating workflow:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

