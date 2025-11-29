import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/support/team-members
 * Get list of team members who can be assigned to tickets
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Get all users who can handle support (support role or admin)
    const { data: teamMembers, error } = await adminSupabase
      .from('core_users')
      .select('user_id, first_name, last_name, email, role')
      .in('role', ['support', 'admin', 'super_admin'])
      .is('deleted_at', null)
      .order('first_name', { ascending: true })

    if (error) {
      logger.error('Error fetching team members:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    const formatted = (teamMembers || []).map((member: any) => ({
      id: member.user_id,
      name: `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.email,
      email: member.email,
      role: member.role,
    }))

    return createSuccessResponse({ teamMembers: formatted  })
  } catch (error: any) {
    logger.error('Error fetching team members:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

