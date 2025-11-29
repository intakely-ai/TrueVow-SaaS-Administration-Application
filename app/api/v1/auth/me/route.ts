import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { adminSupabase } from '@/lib/supabaseClient'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/auth/me
 * Get current authenticated user
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    // Get full user data from database
    const { data: userData, error } = await adminSupabase
      .from('core_users')
      .select('user_id, email, first_name, last_name, role, tenant_id, status')
      .eq('id', user.id)
      .single()

    if (error || !userData) {
      // Fallback to session user if not in database
      return NextResponse.json({
        user: {
          id: user.id,
          email: user.email || '',
          role: 'user',
          first_name: user.user_metadata?.first_name,
          last_name: user.user_metadata?.last_name,
        },
      })
    }

    return NextResponse.json({
      user: {
        id: userData.user_id || user.id,
        email: userData.email || user.email || '',
        role: userData.role || 'user',
        first_name: userData.first_name,
        last_name: userData.last_name,
        tenant_id: userData.tenant_id,
        status: userData.status,
      },
    })
  } catch (error: any) {
    logger.error('Error fetching user:', error)
    throw ApiErrors.INTERNAL_ERROR()
  }
  })
)

