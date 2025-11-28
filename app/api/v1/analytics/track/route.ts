import { NextRequest, NextResponse } from 'next/server'
import { adminSupabase } from '@/lib/supabaseClient'

/**
 * POST /api/v1/analytics/track
 * 
 * Track custom analytics events server-side
 * Useful for:
 * - Scroll depth tracking
 * - Form submissions
 * - Button clicks
 * - Conversion events
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      event_type,
      event_name,
      page_path,
      user_id,
      session_id,
      metadata,
      timestamp,
    } = body

    if (!event_type || !event_name) {
      return NextResponse.json(
        { error: 'Missing required fields: event_type, event_name' },
        { status: 400 }
      )
    }

    // Store in database for custom analytics
    const { error } = await adminSupabase.from('analytics_events').insert({
      event_type,
      event_name,
      page_path: page_path || null,
      user_id: user_id || null,
      session_id: session_id || null,
      metadata: metadata || {},
      created_at: timestamp || new Date().toISOString(),
    })

    if (error) {
      console.error('Error tracking analytics event:', error)
      // Don't fail the request if analytics tracking fails
      return NextResponse.json({ success: true, warning: 'Analytics tracking failed' })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error in analytics tracking:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

