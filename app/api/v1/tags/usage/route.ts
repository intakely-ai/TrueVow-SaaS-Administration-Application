import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/tags/usage
 * Get tag usage across all entities (where tags are used)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const tagId = searchParams.get('tag_id')

    if (!tagId) {
      throw ApiErrors.BAD_REQUEST('Missing tag_id')
    }

    // Search for tag usage across all tables
    const usage: any = {
      support_tickets: [],
      contacts: [],
      leads: [],
      tenants: [],
      // Add more entities as needed
    }

    // Check support_tickets
    const { data: tickets } = await adminSupabase
      .from('support_tickets')
      .select('ticket_id, ticket_number, subject')
      .contains('tags', [tagId])
      .is('deleted_at', null)

    if (tickets) {
      usage.support_tickets = tickets
    }

    // Check contacts (if tags column exists)
    // NOTE: Add tags column to core_contacts if not exists
    // const { data: contacts } = await adminSupabase
    //   .from('core_contacts')
    //   .select('contact_id, first_name, last_name, email')
    //   .contains('tags', [tagId])
    //   .is('deleted_at', null)

    // Check leads (if tags column exists)
    // NOTE: Add tags column to leads table if not exists

    // Check tenants (if tags column exists)
    // NOTE: Add tags column to core_tenants if not exists

    return createSuccessResponse({ usage  })
  } catch (error: any) {
    logger.error('Error fetching tag usage:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

