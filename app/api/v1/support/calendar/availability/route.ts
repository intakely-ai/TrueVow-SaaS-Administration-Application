import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { GoogleCalendarClient } from '@/lib/integrations/calendar/googleCalendar'
import { OutlookCalendarClient } from '@/lib/integrations/calendar/outlookCalendar'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * GET /api/v1/support/calendar/availability
 * Get calendar availability for scheduling
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasViewPermission = await hasPermission(user.id, Permissions.VIEW_INBOX)
    if (!hasViewPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to view calendar' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const provider = searchParams.get('provider') || 'google' // 'google' | 'outlook'
    const calendarId = searchParams.get('calendar_id') || 'primary'
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const durationMinutes = parseInt(searchParams.get('duration_minutes') || '30')
    const accessToken = searchParams.get('access_token')

    if (!startDate || !endDate || !accessToken) {
      return NextResponse.json(
        { error: 'Missing required fields: start_date, end_date, access_token' },
        { status: 400 }
      )
    }

    let availableSlots: any[] = []

    if (provider === 'google') {
      const client = new GoogleCalendarClient({ accessToken })
      availableSlots = await client.getAvailableSlots(calendarId, startDate, endDate, durationMinutes)
    } else if (provider === 'outlook') {
      const client = new OutlookCalendarClient({ accessToken })
      availableSlots = await client.getCalendarAvailability(startDate, endDate)
    } else {
      return NextResponse.json({ error: 'Invalid provider. Use "google" or "outlook"' }, { status: 400 })
    }

    return NextResponse.json({
      provider,
      calendar_id: calendarId,
      available_slots: availableSlots,
      start_date: startDate,
      end_date: endDate,
    })
  } catch (error: any) {
    logger.error('Error fetching calendar availability:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

