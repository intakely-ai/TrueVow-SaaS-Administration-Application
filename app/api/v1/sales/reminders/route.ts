import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/sales/reminders
 * Get all reminders
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const leadId = searchParams.get('lead_id')
    const status = searchParams.get('status')
    const assignedTo = searchParams.get('assigned_to')
    const dueBefore = searchParams.get('due_before')

    let query = adminSupabase
      .from('sales_reminders')
      .select(`
        *,
        sales_leads:lead_id (
          lead_id,
          firm_name,
          contact_name,
          contact_email
        )
      `)
      .order('due_date', { ascending: true })

    if (leadId) {
      query = query.eq('lead_id', leadId)
    }
    if (status) {
      query = query.eq('reminder_status', status)
    }
    if (assignedTo) {
      query = query.eq('assigned_to', assignedTo)
    }
    if (dueBefore) {
      query = query.lte('due_date', dueBefore)
    }

    const { data, error } = await query

    if (error) {
      logger.error('Error fetching reminders:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ reminders: data || []  })
  } catch (error: any) {
    logger.error('Error in GET /api/v1/sales/reminders:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/sales/reminders
 * Create new reminder
 */
export const POST = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const body = await request.json()
    const {
      lead_id,
      reminder_type,
      reminder_message,
      due_date,
      assigned_to
    } = body

    if (!lead_id || !reminder_type || !reminder_message || !due_date) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: lead_id, reminder_type, reminder_message, due_date')
    }

    const { data, error } = await adminSupabase
      .from('sales_reminders')
      .insert({
        lead_id,
        reminder_type,
        reminder_message,
        due_date,
        assigned_to: assigned_to || user.id,
        reminder_status: 'pending'
      })
      .select()
      .single()

    if (error) {
      logger.error('Error creating reminder:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    return createSuccessResponse({ reminder: data  }, 201)
  } catch (error: any) {
    logger.error('Error in POST /api/v1/sales/reminders:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

