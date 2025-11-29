import { NextRequest } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'
import { getCurrentUser } from '@/lib/auth'
import { logger } from '@/lib/api/logger';
import { withErrorHandler, withAuth } from '@/lib/api/middleware'
import { ApiErrors, createSuccessResponse, createPaginatedResponse } from '@/lib/api/errors'
import { validateQuery, validateBody, validateParams, CommonSchemas } from '@/lib/api/validation'
import { z } from 'zod'

/**
 * GET /api/v1/appointments
 * Get appointments (from calendar integration)
 */
export const GET = withErrorHandler(
  withAuth(async (request: NextRequest) => {
try {
    const user = await getCurrentUser()
    if (!user) {
      return ApiErrors.UNAUTHORIZED('Unauthorized')
    }

    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenant_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const staffId = searchParams.get('staff_id')
    const status = searchParams.get('status')

    if (!tenantId) {
      throw ApiErrors.BAD_REQUEST('tenant_id is required')
    }

    let query = adminSupabase
      .from('tenant_appointments')
      .select(`
        *,
        core_contacts (
          contact_id,
          first_name,
          last_name,
          email
        ),
        core_users (
          user_id,
          first_name,
          last_name,
          email
        )
      `)
      .eq('tenant_id', tenantId)
      .is('deleted_at', null)
      .order('start_time', { ascending: true })

    if (startDate) {
      query = query.gte('start_time', startDate)
    }

    if (endDate) {
      query = query.lte('end_time', endDate)
    }

    if (staffId) {
      query = query.eq('attorney_id', staffId)
    }

    if (status) {
      query = query.eq('status', status)
    }

    const { data: appointments, error } = await query

    if (error) {
      logger.error('Error fetching appointments:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // Transform to frontend format
    const transformed = (appointments || []).map((apt: any) => ({
      id: apt.appointment_id,
      title: apt.title,
      clientName: apt.client_name || apt.core_contacts ? `${apt.core_contacts?.first_name || ''} ${apt.core_contacts?.last_name || ''}`.trim() : 'Unknown',
      clientEmail: apt.client_email || apt.core_contacts?.email || '',
      staffName: apt.attorney_name || apt.core_users ? `${apt.core_users?.first_name || ''} ${apt.core_users?.last_name || ''}`.trim() : 'Unassigned',
      staffEmail: apt.core_users?.email || '',
      type: apt.event_type || 'other',
      date: apt.start_time.split('T')[0],
      startTime: apt.start_time.split('T')[1]?.substring(0, 5) || '',
      endTime: apt.end_time.split('T')[1]?.substring(0, 5) || '',
      status: apt.status || 'scheduled',
      location: apt.location || '',
      notes: apt.notes || '',
      attendees: apt.attendees || [],
      eventType: apt.event_type || 'other',
      meetingUrl: apt.meeting_url,
      locationType: apt.location_type,
    }))

    return createSuccessResponse({ appointments: transformed, count: transformed.length  })
  } catch (error: any) {
    logger.error('Error fetching appointments:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

/**
 * POST /api/v1/appointments
 * Create a new appointment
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
      tenant_id,
      title,
      description,
      event_type,
      start_time,
      end_time,
      timezone,
      all_day,
      client_id,
      client_name,
      client_email,
      attorney_id,
      attorney_name,
      location,
      location_type,
      meeting_url,
      notes,
      reminder_minutes,
    } = body

    if (!tenant_id || !title || !start_time || !end_time) {
      throw ApiErrors.BAD_REQUEST('Missing required fields: tenant_id, title, start_time, end_time')
    }

    const appointmentData: any = {
      tenant_id,
      title,
      description: description || null,
      event_type: event_type || 'other',
      start_time,
      end_time,
      timezone: timezone || 'UTC',
      all_day: all_day || false,
      client_id: client_id || null,
      client_name: client_name || null,
      client_email: client_email || null,
      attorney_id: attorney_id || null,
      attorney_name: attorney_name || null,
      location: location || null,
      location_type: location_type || null,
      meeting_url: meeting_url || null,
      notes: notes || null,
      reminder_minutes: reminder_minutes || [],
      status: 'scheduled',
      created_by: user.id,
    }

    const { data: appointment, error } = await adminSupabase
      .from('tenant_appointments')
      .insert(appointmentData)
      .select()
      .single()

    if (error) {
      logger.error('Error creating appointment:', error)
      throw ApiErrors.DATABASE_ERROR('Database error', error)
    }

    // NOTE: Sync to external calendar if connection exists

    return createSuccessResponse({ appointment  }, 201)
  } catch (error: any) {
    logger.error('Error creating appointment:', error)
    throw ApiErrors.DATABASE_ERROR('Database error', error)
  }
  })
)

