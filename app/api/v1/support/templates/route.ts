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
 * GET /api/v1/support/templates
 * Get email templates and canned responses
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to view templates')
    }

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const templateType = searchParams.get('type')
    const search = searchParams.get('search')
    const includePersonal = searchParams.get('include_personal') === 'true'

    let query = adminSupabase
      .from('support_email_templates')
      .select('*')
      .eq('is_active', true)
      .is('deleted_at', null)
      .order('usage_count', { ascending: false })
      .order('template_name', { ascending: true })

    // Filter by shared/personal
    if (!includePersonal) {
      query = query.eq('is_shared', true)
    } else {
      // Include personal templates created by current user
      query = query.or(`is_shared.eq.true,created_by.eq.${user.id}`)
    }

    if (category) {
      query = query.eq('category', category)
    }

    if (templateType) {
      query = query.eq('template_type', templateType)
    }

    if (search) {
      query = query.or(`template_name.ilike.%${search}%,template_body.ilike.%${search}%`)
    }

    const { data: templates, error } = await query

    if (error) {
      logger.error('Error fetching templates:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ templates: templates || []  })
  } catch (error: any) {
    logger.error('Error fetching templates:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/support/templates
 * Create a new email template
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Check permission
    const hasReplyPermission = await hasPermission(user.id, Permissions.REPLY_TO_TICKETS)
    if (!hasReplyPermission) {
      return ApiErrors.FORBIDDEN('Forbidden: No permission to create templates')
    }

    const body = await request.json()
    const { template_name, template_subject, template_body, template_type, category, tags, is_shared, team_id } = body

    if (!template_name || !template_body) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: template_name, template_body')
    }

    // Extract variables from template body
    const variableRegex = /\{\{(\w+)\}\}/g
    const variables: string[] = []
    let match
    while ((match = variableRegex.exec(template_body)) !== null) {
      if (!variables.includes(match[1])) {
        variables.push(match[1])
      }
    }
    if (template_subject) {
      while ((match = variableRegex.exec(template_subject)) !== null) {
        if (!variables.includes(match[1])) {
          variables.push(match[1])
        }
      }
    }

    const { data: template, error } = await adminSupabase
      .from('support_email_templates')
      .insert({
        template_name,
        template_subject: template_subject || null,
        template_body,
        template_type: template_type || 'canned_response',
        category: category || null,
        tags: tags || [],
        is_shared: is_shared !== false,
        created_by: user.id,
        team_id: team_id || null,
        variables: variables.length > 0 ? variables : null,
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating template:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ template  }, 201)
  } catch (error: any) {
    logger.error('Error creating template:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

