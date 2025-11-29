import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { hasPermission, Permissions } from '@/lib/rbac'
import { ZoomClient } from '@/lib/integrations/video/zoom'
import { logger } from '@/lib/api/logger';
import { validateQuery, validateBody, CommonSchemas } from '@/lib/api/validation';
import { z } from 'zod';

/**
 * POST /api/v1/support/video/zoom/meeting
 * Create Zoom meeting for support consultation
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
      return NextResponse.json({ error: 'Forbidden: No permission to create meetings' }, { status: 403 })
    }

    const accountId = process.env.ZOOM_ACCOUNT_ID
    const clientId = process.env.ZOOM_CLIENT_ID
    const clientSecret = process.env.ZOOM_CLIENT_SECRET

    if (!accountId || !clientId || !clientSecret) {
      return NextResponse.json({ error: 'Zoom credentials not configured' }, { status: 500 })
    }

    const body = await request.json()
    const { topic, start_time, duration_minutes = 30, customer_email, ticket_id } = body

    if (!topic || !start_time) {
      return NextResponse.json({ error: 'Missing required fields: topic, start_time' }, { status: 400 })
    }

    const zoomClient = new ZoomClient({
      accountId,
      clientId,
      clientSecret,
    })

    const meeting = await zoomClient.createSupportMeeting(topic, start_time, duration_minutes, customer_email)

    // Optionally link meeting to ticket
    if (ticket_id) {
      // Store meeting link in ticket or create attachment
      // Implementation depends on your schema
    }

    return NextResponse.json({
      success: true,
      meeting: {
        id: meeting.meetingId,
        join_url: meeting.joinUrl,
        start_url: meeting.startUrl,
        password: meeting.password,
      },
    })
  } catch (error: any) {
    logger.error('Error creating Zoom meeting:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

