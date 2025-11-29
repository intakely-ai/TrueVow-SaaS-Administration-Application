import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { GoogleCalendarClient } from '@/lib/integrations/calendar/googleCalendar'
import { OutlookCalendarClient } from '@/lib/integrations/calendar/outlookCalendar'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/calendar/events
 * Create calendar event (appointment/meeting)
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const hasReplyPermission = await hasPermission(user.id, Permissions.REPLY_TO_TICKETS)
    if (!hasReplyPermission) {
      return NextResponse.json({ error: 'Forbidden: No permission to create events' }, { status: 403 })
    }

    const body = await request.json()
    const {
      provider = 'google', // 'google' | 'outlook'
      calendar_id = 'primary',
      access_token,
      summary,
      description,
      start_time,
      end_time,
      attendees = [],
      location,
      create_meeting = false, // Create video meeting link
    } = body

    if (!access_token || !summary || !start_time || !end_time) {
      return NextResponse.json(
        { error: 'Missing required fields: access_token, summary, start_time, end_time' },
        { status: 400 }
      )
    }

    let event: any
    let meetLink: string | undefined

    if (provider === 'google') {
      const client = new GoogleCalendarClient({ accessToken: access_token })

      if (create_meeting) {
        const result = await client.createMeeting(
          calendar_id,
          summary,
          start_time,
          end_time,
          attendees,
          description
        )
        event = result.event
        meetLink = result.meetLink
      } else {
        event = await client.createEvent(calendar_id, {
          summary,
          description,
          start: { dateTime: start_time, timeZone: 'UTC' },
          end: { dateTime: end_time, timeZone: 'UTC' },
          attendees: attendees.map((email: string) => ({ email })),
          location,
        })
      }
    } else if (provider === 'outlook') {
      const client = new OutlookCalendarClient({ accessToken: access_token })

      if (create_meeting) {
        const result = await client.createTeamsMeeting(
          calendar_id,
          summary,
          start_time,
          end_time,
          attendees,
          description
        )
        event = result.event
        meetLink = result.joinUrl
      } else {
        event = await client.createEvent(calendar_id, {
          subject: summary,
          body: description ? { contentType: 'html', content: description } : undefined,
          start: { dateTime: start_time, timeZone: 'UTC' },
          end: { dateTime: end_time, timeZone: 'UTC' },
          attendees: attendees.map((email: string) => ({
            emailAddress: { address: email },
            type: 'required',
          })),
          location: location ? { displayName: location } : undefined,
        })
      }
    } else {
      return NextResponse.json({ error: 'Invalid provider. Use "google" or "outlook"' }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      event: {
        id: event.id,
        summary: event.summary || event.subject,
        start: event.start?.dateTime || event.start?.dateTime,
        end: event.end?.dateTime || event.end?.dateTime,
        attendees: event.attendees || [],
      },
      meet_link: meetLink,
    })
  } catch (error: any) {
    logger.error('Error creating calendar event:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

